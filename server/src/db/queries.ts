import { and, desc, eq, gte, inArray, isNotNull, lt, sql } from 'drizzle-orm';
import { db } from './client.js';
import {
  artists,
  artworkRedirects,
  artworks,
  artworkThemes,
  bibleBooks,
  bibleReferences,
  dailyArtwork,
  themes,
  submissions,
  users,
} from './schema.js';
import type { ListArtworksQuery, SearchArtworksQuery } from '../schemas/artwork.schema.js';
import type { CreateSubmissionInput, UpdateSubmissionInput } from '../schemas/submission.schema.js';
import { getLectionaryEntry, SEASON_THEME_SLUGS, todaySaoPaulo } from '../lib/lectionary-refs.js';
import { getAdventPlanSlugs } from '../lib/advent-plan.js';
import { getLiturgicalPlanSlugs } from '../lib/liturgical-plan.js';
import {
  DAILY_NO_REPEAT_WINDOW_DAYS,
  DAILY_PERSIST_AHEAD_DAYS,
  buildDailyTiers,
  chapterKey,
  getDateSeed,
  parseDayRefs,
  pickDailyArtworkId,
} from '../lib/daily-artwork.js';
import { looksLikeUuid } from '../lib/deterministic-uuid.js';
import { slugify } from '../lib/vault-parse.js';
import { THEMATIC_COLLECTIONS } from '../lib/collections-data.js';

type ArtworkRow = typeof artworks.$inferSelect;
type ReferenceRow = typeof bibleReferences.$inferSelect;

export type ArtworkWithReferences = ArtworkRow & { references: ReferenceRow[] };

export interface ExploreArtwork {
  id: string;
  slug: string | null;
  title: string;
  subtitle: string | null;
  artistOrDirector: string;
  year: string | null;
  category: (typeof artworks.$inferSelect)['category'];
  imageUrl: string | null;
  themes: { slug: string; name: string }[];
  references: ReferenceRow[];
}

export interface ExploreChapterRow {
  chapter: number;
  chapterCount: number;
  coverImageUrl: string | null;
}

export interface ExploreThemeRow {
  slug: string;
  name: string;
  artworkCount: number;
}

/** Busca as referências bíblicas de um conjunto de obras e agrupa por artwork_id.
 *  Mesmo padrão em duas queries que o supabase-data.ts original usava —
 *  mantido de propósito por ser simples e já validado em produção, em vez
 *  de tentar um JOIN + agregação JSON só pra economizar uma query. */
async function attachReferences(rows: ArtworkRow[]): Promise<ArtworkWithReferences[]> {
  if (rows.length === 0) return [];

  const ids = rows.map((row) => row.id);
  const refs = await db
    .select()
    .from(bibleReferences)
    .where(inArray(bibleReferences.artworkId, ids));

  const refsByArtwork = new Map<string, ReferenceRow[]>();
  for (const ref of refs) {
    const list = refsByArtwork.get(ref.artworkId) ?? [];
    list.push(ref);
    refsByArtwork.set(ref.artworkId, list);
  }

  return rows.map((row) => ({ ...row, references: refsByArtwork.get(row.id) ?? [] }));
}

export async function listArtworks(filters: ListArtworksQuery) {
  const conditions = [eq(artworks.active, true)];

  if (filters.category) conditions.push(eq(artworks.category, filters.category));
  if (filters.artists?.length) conditions.push(inArray(artworks.artistOrDirector, filters.artists));

  // Filtro por referência bíblica exige olhar bible_references primeiro,
  // depois restringir artworks pelos IDs encontrados.
  if (filters.bookSlug) {
    const refConditions = [eq(bibleReferences.bookSlug, filters.bookSlug)];
    if (filters.chapter) refConditions.push(eq(bibleReferences.chapter, filters.chapter));
    if (filters.verses) refConditions.push(eq(bibleReferences.verses, filters.verses));

    const matchingRefs = await db
      .select({ artworkId: bibleReferences.artworkId })
      .from(bibleReferences)
      .where(and(...refConditions));

    const artworkIds = [...new Set(matchingRefs.map((r) => r.artworkId))];
    if (artworkIds.length === 0) return { items: [], total: 0 };

    conditions.push(inArray(artworks.id, artworkIds));
  }

  // "Filtros Avançados" (roadmap, Passo 2, 2026-09-02) — "ou" entre os
  // temas escolhidos (mesma semântica do multiselect de artista), mesmo
  // padrão de subquery-depois-inArray do filtro de bookSlug acima.
  if (filters.themes?.length) {
    const matchingThemes = await db
      .select({ artworkId: artworkThemes.artworkId })
      .from(artworkThemes)
      .where(inArray(artworkThemes.themeSlug, filters.themes));

    const artworkIds = [...new Set(matchingThemes.map((r) => r.artworkId))];
    if (artworkIds.length === 0) return { items: [], total: 0 };

    conditions.push(inArray(artworks.id, artworkIds));
  }

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const [rows, countResult] = await Promise.all([
    db
      .select()
      .from(artworks)
      .where(where)
      .orderBy(desc(artworks.createdAt))
      .limit(filters.limit)
      .offset((filters.page - 1) * filters.limit),
    db.select({ count: sql<number>`count(*)::int` }).from(artworks).where(where),
  ]);

  return { items: await attachReferences(rows), total: countResult[0]?.count ?? 0 };
}

export async function getArtworkById(id: string): Promise<ArtworkWithReferences | undefined> {
  const [row] = await db
    .select()
    .from(artworks)
    .where(and(eq(artworks.id, id), eq(artworks.active, true)))
    .limit(1);
  if (!row) return undefined;

  const [withRefs] = await attachReferences([row]);
  return withRefs;
}

/** `/obra/:id` (rota e preview de link) aceita UUID ou slug no mesmo
 *  parâmetro — link antigo já indexado no Google continua funcionando,
 *  slug novo é o padrão amigável (roadmap, 2026-09-19). `artworks.id` é
 *  `uuid` nativo do Postgres: mandar um slug direto pra `eq(artworks.id,
 *  ...)` estoura "invalid input syntax for type uuid" em vez de só não
 *  achar nada, então a coluna certa tem que ser decidida ANTES da query. */
export async function getArtworkBySlugOrId(idOrSlug: string): Promise<ArtworkWithReferences | undefined> {
  let row = await findActiveArtwork(idOrSlug);

  // ADR 007: obra que mudou de slug. SÓ consulta o redirecionamento quando a
  // busca normal não achou nada, então um slug ou UUID vivo nunca é sombreado, e
  // com a tabela vazia o comportamento é idêntico ao de antes. Um salto só: o
  // reseed achata cadeias. Destino inativo ou inexistente continua 404.
  if (!row) {
    const newSlug = await findRedirectTargetSlug(idOrSlug);
    if (newSlug) row = await findActiveArtwork(newSlug);
  }
  if (!row) return undefined;

  const [withRefs] = await attachReferences([row]);
  return withRefs;
}

async function findActiveArtwork(idOrSlug: string): Promise<ArtworkRow | undefined> {
  const [row] = await db
    .select()
    .from(artworks)
    .where(
      and(
        looksLikeUuid(idOrSlug) ? eq(artworks.id, idOrSlug) : eq(artworks.slug, idOrSlug),
        eq(artworks.active, true),
      ),
    )
    .limit(1);
  return row;
}

/** Slug atual de uma obra que mudou de slug, achado pelo slug OU pelo UUID
 *  antigo (`old_id`) — mesma decisão de coluna de `findActiveArtwork`: um slug
 *  mandado pra uma coluna `uuid` estoura em vez de só não achar. */
async function findRedirectTargetSlug(idOrSlug: string): Promise<string | undefined> {
  try {
    const [row] = await db
      .select({ newSlug: artworkRedirects.newSlug })
      .from(artworkRedirects)
      .where(looksLikeUuid(idOrSlug) ? eq(artworkRedirects.oldId, idOrSlug) : eq(artworkRedirects.oldSlug, idOrSlug))
      .limit(1);
    return row?.newSlug;
  } catch (error) {
    // O redirecionamento é um recurso a mais: se a tabela falhar (ausente, banco
    // engasgado), o pior caso tem que ser o 404 de sempre, nunca um 500. A busca
    // normal já rodou antes e, se o banco estivesse fora, teria falhado ali.
    console.error('[redirect] falha ao consultar artwork_redirects; seguindo como 404', error);
    return undefined;
  }
}

/** Slug único pra uma obra nova (aprovação de submissão, ver
 *  `approveSubmission`) — mesma receita de `export-vault-data.ts`
 *  (`slugify(artista-título)`, ADR 004), mas o desempate aqui consulta o
 *  banco direto em vez de uma lista de slugs já vistos na mesma
 *  passada, porque cada submissão é aprovada isoladamente, não em lote. */
type QueryExecutor = Pick<typeof db, 'select'>;

async function generateUniqueArtworkSlug(
  artistOrDirector: string,
  title: string,
  executor: QueryExecutor = db,
): Promise<string> {
  const baseSlug = slugify(`${artistOrDirector}-${title}`);
  let slug = baseSlug;
  let suffix = 2;
  for (;;) {
    const [existing] = await executor
      .select({ id: artworks.id })
      .from(artworks)
      .where(eq(artworks.slug, slug))
      .limit(1);
    if (!existing) return slug;
    slug = `${baseSlug}-${suffix}`;
    suffix += 1;
  }
}

/** Feature "Me surpreenda" (roadmap Fase 5, item de menor esforço).
 *  ORDER BY RANDOM() faz table scan completo, mas com ~850 obras isso é
 *  irrelevante (<1ms de diferença real) — não vale a complexidade de
 *  TABLESAMPLE só pra essa escala. Revisitar só se o acervo crescer bem
 *  além de milhares de linhas. */
export async function getRandomArtwork(): Promise<ArtworkWithReferences | undefined> {
  const [row] = await db
    .select()
    .from(artworks)
    .where(eq(artworks.active, true))
    .orderBy(sql`RANDOM()`)
    .limit(1);
  if (!row) return undefined;

  const [withRefs] = await attachReferences([row]);
  return withRefs;
}

/** Pool de obras catalogadas num livro+capítulo, só as com imagem
 *  publicável — mesmo espírito do filtro de `listArtworks`, mas sem
 *  paginação/contagem (não precisa aqui) e com o `imageUrl IS NOT NULL`
 *  que lá não existe (aqui importa: nunca queremos escolher "a obra do
 *  dia" e ela não ter imagem pra mostrar). `orderBy(artworks.id)` pra
 *  ordem estável — o `seed % length` precisa ser reprodutível entre
 *  chamadas. Devolve só os ids. */
async function getArtworkIdsForReference(bookSlug: string, chapter: number, exec: Executor = db): Promise<string[]> {
  const rows = await exec
    .selectDistinct({ id: artworks.id })
    .from(bibleReferences)
    .innerJoin(artworks, eq(artworks.id, bibleReferences.artworkId))
    .where(
      and(
        eq(bibleReferences.bookSlug, bookSlug),
        eq(bibleReferences.chapter, chapter),
        eq(artworks.active, true),
        isNotNull(artworks.imageUrl),
      ),
    )
    .orderBy(artworks.id);
  return rows.map((row) => row.id);
}

/** Obras publicáveis com alguma referência no livro (qualquer capítulo). */
async function getArtworkIdsForBook(bookSlug: string, exec: Executor = db): Promise<string[]> {
  const rows = await exec
    .selectDistinct({ id: artworks.id })
    .from(bibleReferences)
    .innerJoin(artworks, eq(artworks.id, bibleReferences.artworkId))
    .where(and(eq(bibleReferences.bookSlug, bookSlug), eq(artworks.active, true), isNotNull(artworks.imageUrl)))
    .orderBy(artworks.id);
  return rows.map((row) => row.id);
}

/** Acervo inteiro publicável (ativo e com imagem) — o último recurso da
 *  escolha do dia. Antes o sorteio global não exigia imagem, e o script de
 *  publicação aborta em obra sem imagem. */
async function getPublishableArtworkIds(exec: Executor = db): Promise<string[]> {
  const rows = await exec
    .select({ id: artworks.id })
    .from(artworks)
    .where(and(eq(artworks.active, true), isNotNull(artworks.imageUrl)))
    .orderBy(artworks.id);
  return rows.map((row) => row.id);
}

/** Refinamento OPCIONAL pela estação litúrgica (ROADMAP "Afinidade
 *  litúrgica da Pintura do Dia", 2026-09-03): quais obras do pool têm um dos
 *  temas da estação. Quem usa (`buildDailyTiers`) ignora o refinamento se
 *  ele zerar o pool — estritamente aditivo, nunca perde candidato. */
async function getThemedArtworkIds(ids: string[], themeSlugs: string[], exec: Executor = db): Promise<Set<string>> {
  if (ids.length === 0 || themeSlugs.length === 0) return new Set();
  const matches = await exec
    .select({ artworkId: artworkThemes.artworkId })
    .from(artworkThemes)
    .where(and(inArray(artworkThemes.artworkId, ids), inArray(artworkThemes.themeSlug, themeSlugs)));
  return new Set(matches.map((m) => m.artworkId));
}

function shiftDate(dateStr: string, days: number): string {
  const date = new Date(`${dateStr}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** `db` ou a transação em andamento: a gravação sequencial da janela precisa ler as linhas que ela
 *  mesma acabou de gravar, e isso só é visível dentro da transação. */
type Executor = Pick<typeof db, 'select' | 'selectDistinct' | 'delete' | 'insert' | 'execute'>;

/** Obras mostradas nos `DAILY_NO_REPEAT_WINDOW_DAYS` dias antes de `dateStr`
 *  (o próprio dia fica de fora). Dia sem linha simplesmente não exclui nada
 *  — ninguém viu obra nenhuma nele. Com `bothSides`, olha também os dias
 *  DEPOIS: usado ao recalcular um dia no meio de uma janela já gravada (obra
 *  retirada por direitos), para a nova escolha não repetir a de um dia seguinte. */
async function getRecentDailyArtworkIds(
  dateStr: string,
  exec: Executor = db,
  bothSides = false,
): Promise<Set<string>> {
  const rows = await exec
    .select({ artworkId: dailyArtwork.artworkId, date: dailyArtwork.date })
    .from(dailyArtwork)
    .where(
      and(
        gte(dailyArtwork.date, shiftDate(dateStr, -DAILY_NO_REPEAT_WINDOW_DAYS)),
        bothSides ? lt(dailyArtwork.date, shiftDate(dateStr, DAILY_NO_REPEAT_WINDOW_DAYS + 1)) : lt(dailyArtwork.date, dateStr),
      ),
    );
  return new Set(rows.filter((r) => r.date !== dateStr).map((r) => r.artworkId));
}

/** Obra gravada pra essa data, só se ainda for publicável — obra desativada
 *  depois (ex.: retirada por direitos autorais, docs/AUDITORIA-COPYRIGHT.md)
 *  não pode continuar sendo servida por já estar gravada. */
async function findPersistedDailyArtwork(dateStr: string, exec: Executor = db): Promise<ArtworkRow | undefined> {
  const [row] = await exec
    .select({ artwork: artworks })
    .from(dailyArtwork)
    .innerJoin(artworks, eq(artworks.id, dailyArtwork.artworkId))
    .where(and(eq(dailyArtwork.date, dateStr), eq(artworks.active, true), isNotNull(artworks.imageUrl)));
  return row?.artwork;
}

/** Obra do plano curado do Advento ao Natal (`advent-plan.ts`) para cada data de `de` a `ate`: a primeira
 *  candidata do dia que ainda é publicável (ativa e com imagem). Data sem plano, ou sem nenhuma candidata
 *  publicável, fica de fora e segue a escolha pelo lecionário. */
async function getPlannedArtworkIds(de: string, ate: string, exec: Executor = db): Promise<Map<string, string>> {
  const slugsPorData = new Map<string, readonly string[]>();
  for (let d = de; d <= ate; d = shiftDate(d, 1)) {
    const slugs = getAdventPlanSlugs(d) ?? getLiturgicalPlanSlugs(d);
    if (slugs) slugsPorData.set(d, slugs);
  }
  if (slugsPorData.size === 0) return new Map();

  const rows = await exec
    .select({ id: artworks.id, slug: artworks.slug })
    .from(artworks)
    .where(
      and(
        inArray(artworks.slug, [...new Set([...slugsPorData.values()].flat())]),
        eq(artworks.active, true),
        isNotNull(artworks.imageUrl),
      ),
    );
  const idPorSlug = new Map(rows.map((r) => [r.slug, r.id]));

  const planejadas = new Map<string, string>();
  for (const [data, slugs] of slugsPorData) {
    const id = slugs.map((slug) => idPorSlug.get(slug)).find((candidato) => candidato !== undefined);
    if (id) planejadas.set(data, id);
  }
  return planejadas;
}

/** Calcula (sem gravar) a obra da data: candidatas da leitura litúrgica do
 *  dia, da mais ligada à leitura pra menos (`buildDailyTiers`), pulando as
 *  que saíram na janela de não-repetição. */
async function computeDailyArtworkId(
  dateStr: string,
  exec: Executor = db,
  bothSides = false,
): Promise<string | undefined> {
  // Advento e Natal (até 06/01) e dias-chave da Quaresma à Páscoa e Pentecostes: lista curada, por cima do lecionário e da janela de não repetição.
  const planejada = (await getPlannedArtworkIds(dateStr, dateStr, exec)).get(dateStr);
  if (planejada) return planejada;

  const [recentIds, globalPool] = await Promise.all([
    getRecentDailyArtworkIds(dateStr, exec, bothSides),
    getPublishableArtworkIds(exec),
  ]);

  const entry = getLectionaryEntry(dateStr);
  const refs = entry?.refs ?? [];
  const { chapters, books } = parseDayRefs(refs);

  const chapterPools = new Map<string, string[]>();
  const bookPools = new Map<string, string[]>();
  await Promise.all([
    ...chapters.map(async (c) => {
      chapterPools.set(chapterKey(c.bookSlug, c.chapter), await getArtworkIdsForReference(c.bookSlug, c.chapter, exec));
    }),
    ...books.map(async (book) => {
      bookPools.set(book, await getArtworkIdsForBook(book, exec));
    }),
  ]);

  const themeSlugs = (entry && SEASON_THEME_SLUGS[entry.season]) ?? [];
  const themedIds =
    themeSlugs.length > 0
      ? await getThemedArtworkIds([...new Set([...chapterPools.values()].flat())], themeSlugs, exec)
      : undefined;

  const tiers = buildDailyTiers(refs, { chapterPools, bookPools, ...(themedIds ? { themedIds } : {}) }, globalPool);
  return pickDailyArtworkId(getDateSeed(dateStr), tiers, recentIds);
}

/** "Pintura do Dia" — mesma obra pra todo mundo que visitar no mesmo
 *  `dateStr` (quem decide QUAL data é "hoje" é quem chama — a rota usa
 *  `todaySaoPaulo()`, não UTC; ver achado real em `lectionary-refs.ts`).
 *
 *  Escolha (`computeDailyArtworkId`): primeiro tenta ligar à leitura litúrgica
 *  do dia (tabela copiada do Lecionário, ROADMAP "Pintura do Dia sumindo...",
 *  2026-09-02) — as duas pontas mostram a MESMA obra porque só esta função
 *  calcula, o Lecionário só consome o endpoint. A obra sai do capítulo da
 *  leitura, refinada pelo tema da estação (2026-09-03). DELIBERADAMENTE sem
 *  alargar pra estação inteira: caso real de 03/09/2026 — pool correto de 2
 *  obras foi trocado por um "estação inteira" de tempo comum e caiu numa obra
 *  de Páscoa sem relação nenhuma. Sem leitura catalogada, sorteio sobre o
 *  acervo publicável.
 *
 *  Não-repetição (2026-09-29): a mesma pintura saiu em 28 e 29/09 porque
 *  Êxodo 18 tinha 1 obra e a leitura ficou no mesmo capítulo. Nada que saiu
 *  nos últimos `DAILY_NO_REPEAT_WINDOW_DAYS` dias volta; quando o pool do
 *  capítulo esgota, cai pras outras leituras do dia, depois pro livro, depois
 *  pro acervo (`buildDailyTiers`).
 *
 *  Persistência: a escolha de HOJE é gravada em `daily_artwork` na primeira
 *  consulta e nunca mais recalculada — `seed % pool.length` muda quando o
 *  acervo cresce, o que trocaria a obra depois do post e o site divergiria
 *  das redes. Só `dateStr === today` grava; datas passadas/futuras (`?date=`)
 *  devolvem o gravado se existir, senão só calculam, pra uma requisição
 *  qualquer não escrever no banco. `today` é parâmetro só pra teste. */
export async function getDailyArtwork(
  dateStr: string,
  today: string = todaySaoPaulo(),
): Promise<ArtworkWithReferences | undefined> {
  const naJanela = dateStr >= today && dateStr <= shiftDate(today, DAILY_PERSIST_AHEAD_DAYS);
  if (naJanela) await garantirEscolhasAte(dateStr, today);

  const persisted = await findPersistedDailyArtwork(dateStr);
  if (persisted) {
    const [withRefs] = await attachReferences([persisted]);
    return withRefs;
  }
  // Dentro da janela, sem linha depois de garantir = nenhuma obra calculável para o dia.
  if (naJanela) return undefined;

  const artworkId = await computeDailyArtworkId(dateStr);
  if (!artworkId) return undefined;

  const [row] = await db.select().from(artworks).where(eq(artworks.id, artworkId));
  if (!row) return undefined;

  const [withRefs] = await attachReferences([row]);
  return withRefs;
}

function diasEntre(de: string, ate: string): number {
  return Math.round((Date.parse(`${ate}T00:00:00Z`) - Date.parse(`${de}T00:00:00Z`)) / 86_400_000) + 1;
}

/** Quantos dias de `de` a `ate` têm linha gravada com obra ainda publicável. */
async function diasGravadosValidos(de: string, ate: string): Promise<number> {
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(dailyArtwork)
    .innerJoin(artworks, eq(artworks.id, dailyArtwork.artworkId))
    .where(
      and(gte(dailyArtwork.date, de), lt(dailyArtwork.date, shiftDate(ate, 1)), eq(artworks.active, true), isNotNull(artworks.imageUrl)),
    );
  return row?.n ?? 0;
}

/** Algum dia com plano curado entre `de` e `ate` tem gravada uma obra diferente da planejada (ou nenhuma). */
async function planoDivergeDoGravado(de: string, ate: string): Promise<boolean> {
  const planejadas = await getPlannedArtworkIds(de, ate);
  if (planejadas.size === 0) return false;
  const gravadas = await db
    .select({ date: dailyArtwork.date, artworkId: dailyArtwork.artworkId })
    .from(dailyArtwork)
    .where(and(gte(dailyArtwork.date, de), lt(dailyArtwork.date, shiftDate(ate, 1))));
  const idPorData = new Map(gravadas.map((g) => [g.date, g.artworkId]));
  return [...planejadas].some(([data, id]) => idPorData.get(data) !== id);
}

/** Grava a escolha de cada dia de `today` até `dateStr`, em ordem. A ordem é o ponto: a janela de
 *  não repetição de um dia lê as linhas dos dias anteriores, então calcular D+5 sem ter gravado
 *  D+1..D+4 daria uma obra diferente da sequência dia a dia. Uma transação com trava consultiva
 *  serializa quem chega junto (as chamadas seguintes encontram tudo gravado). Dia cuja obra
 *  gravada deixou de ser publicável é apagado e recalculado olhando os dois lados da janela. */
async function garantirEscolhasAte(dateStr: string, today: string): Promise<void> {
  // Caminho comum (tudo já gravado e conforme o plano): leituras, sem transação nem trava.
  if (
    (await diasGravadosValidos(today, dateStr)) === diasEntre(today, dateStr) &&
    !(await planoDivergeDoGravado(today, dateStr))
  ) {
    return;
  }
  // Toda a leitura abaixo usa a conexão da transação: quem espera a trava ocupa uma conexão do
  // pool (10), e quem a segura não pode depender de uma conexão a mais para terminar.
  await db.transaction(async (tx) => {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext('daily_artwork'))`);
    const planejadas = await getPlannedArtworkIds(today, dateStr, tx);
    for (let d = today; d <= dateStr; d = shiftDate(d, 1)) {
      const planejada = planejadas.get(d);
      if (planejada) {
        // O plano manda: troca o que já estava gravado (escolha antiga pelo lecionário) pela obra curada.
        const gravada = await findPersistedDailyArtwork(d, tx);
        if (gravada?.id === planejada) continue;
        await tx.delete(dailyArtwork).where(eq(dailyArtwork.date, d));
        await tx.insert(dailyArtwork).values({ date: d, artworkId: planejada }).onConflictDoNothing();
        continue;
      }
      if (await findPersistedDailyArtwork(d, tx)) continue;
      const removidas = await tx.delete(dailyArtwork).where(eq(dailyArtwork.date, d)).returning({ date: dailyArtwork.date });
      const artworkId = await computeDailyArtworkId(d, tx, removidas.length > 0);
      if (!artworkId) continue;
      await tx.insert(dailyArtwork).values({ date: d, artworkId }).onConflictDoNothing();
    }
  });
}

/** Usa a função search_artworks() (full-text search em português, com
 *  ranking) definida em db/custom-sql/functions.sql — SQL puro, não dá
 *  pra expressar ts_rank no query builder do Drizzle de forma limpa.
 *  Aliases explícitos pra devolver camelCase — sem isso, `db.execute` traz
 *  os nomes de coluna crus do Postgres (snake_case), inconsistente com o
 *  resto da API que passa pelo query builder do Drizzle. */
export async function searchArtworks({ q, limit }: SearchArtworksQuery) {
  const rows = await db.execute<ArtworkRow>(
    sql`SELECT
          id, slug, title, subtitle,
          artist_or_director AS "artistOrDirector",
          year, category,
          medium_or_genre AS "mediumOrGenre",
          description,
          image_url AS "imageUrl",
          embed_url AS "embedUrl",
          source_url AS "sourceUrl",
          dimensions_or_duration AS "dimensionsOrDuration",
          license_type AS "licenseType",
          attribution_text AS "attributionText",
          location,
          period,
          tradition,
          technique,
          country,
          classic_commentary_author AS "classicCommentaryAuthor",
          classic_commentary AS "classicCommentary",
          created_at AS "createdAt",
          updated_at AS "updatedAt"
        FROM search_artworks(${q})
        WHERE active
        LIMIT ${limit}`,
  );

  return attachReferences(rows as unknown as ArtworkRow[]);
}

export interface BibleBookWithCount {
  id: string;
  name: string;
  slug: string;
  chapters: number;
  testament: 'old' | 'new';
  order: number;
  createdAt: string | null;
  artworkCount: number;
  // "Capa" translúcida no cardzinho de livro (roadmap, pedido do Rilson
  // 2026-09-02) — 1 imagem representativa por livro. Política de escolha
  // deliberadamente simples pro MVP: a obra ativa mais antiga cadastrada
  // pra esse livro que tenha imagem (ORDER BY created_at ASC), não a
  // "mais bonita" nem sorteio — sem esse tipo de sinal curado ainda. Fácil
  // de trocar depois (ex.: aleatório com seed estável, ou campo manual de
  // curadoria no vault) sem mudar o formato da resposta.
  coverImageUrl: string | null;
}

// Achado 2026-09-01 (pedido do Rilson): o card de livro na Galeria só
// mostrava "N capítulos" — sem noção de quanto do acervo cobre aquele
// livro. LEFT JOIN em vez de INNER pra livro sem nenhuma pintura ainda
// aparecer com 0, não sumir da lista; `a.active` filtra as excluídas pela
// auditoria de direitos autorais (mesma regra do resto da API).
export async function listBibleBooks(testament?: 'old' | 'new'): Promise<BibleBookWithCount[]> {
  const rows = await db.execute<Record<string, unknown>>(
    sql`SELECT
          bb.id, bb.name, bb.slug, bb.chapters, bb.testament, bb."order", bb.created_at AS "createdAt",
          count(DISTINCT br.artwork_id) FILTER (WHERE a.active)::int AS "artworkCount",
          (
            SELECT a2.image_url
            FROM bible_references br2
            JOIN artworks a2 ON a2.id = br2.artwork_id
            WHERE br2.book_slug = bb.slug AND a2.active AND a2.image_url IS NOT NULL
            ORDER BY a2.created_at ASC
            LIMIT 1
          ) AS "coverImageUrl"
        FROM bible_books bb
        LEFT JOIN bible_references br ON br.book_slug = bb.slug
        LEFT JOIN artworks a ON a.id = br.artwork_id
        WHERE ${testament ? sql`bb.testament = ${testament}` : sql`true`}
        GROUP BY bb.id
        ORDER BY bb."order"`,
  );
  return rows as unknown as BibleBookWithCount[];
}

// Achado 2026-09-01 (produção, HTTP 500 real em /bible-books/titus): ao
// adicionar `artworkCount` obrigatório no bibleBookResponseSchema, esqueci
// que ESSA função (usada pela rota de detalhe de 1 livro) também precisa
// dele — ela ainda fazia um select simples sem o campo, então a validação
// de resposta do Fastify rejeitava tudo com 500 (schema exige o campo,
// dado não tinha). Mesma lógica de contagem de `listBibleBooks`, só que
// filtrando por slug em vez de listar todos.
export async function getBibleBookBySlug(slug: string): Promise<BibleBookWithCount | undefined> {
  const rows = await db.execute<Record<string, unknown>>(
    sql`SELECT
          bb.id, bb.name, bb.slug, bb.chapters, bb.testament, bb."order", bb.created_at AS "createdAt",
          count(DISTINCT br.artwork_id) FILTER (WHERE a.active)::int AS "artworkCount",
          (
            SELECT a2.image_url
            FROM bible_references br2
            JOIN artworks a2 ON a2.id = br2.artwork_id
            WHERE br2.book_slug = bb.slug AND a2.active AND a2.image_url IS NOT NULL
            ORDER BY a2.created_at ASC
            LIMIT 1
          ) AS "coverImageUrl"
        FROM bible_books bb
        LEFT JOIN bible_references br ON br.book_slug = bb.slug
        LEFT JOIN artworks a ON a.id = br.artwork_id
        WHERE bb.slug = ${slug}
        GROUP BY bb.id`,
  );
  return (rows as unknown as BibleBookWithCount[])[0];
}

export interface ArtistAggregate {
  name: string;
  artworkCount: number;
}

export async function listArtists(): Promise<ArtistAggregate[]> {
  const rows = await db.execute<{ name: string; artworkCount: number }>(
    sql`SELECT
          artist_or_director AS "name",
          count(*)::int AS "artworkCount"
        FROM artworks
        WHERE active AND artist_or_director IS NOT NULL AND artist_or_director != ''
        GROUP BY artist_or_director
        ORDER BY count(*) DESC, artist_or_director ASC`
  );
  return rows as unknown as ArtistAggregate[];
}

export interface ThemeAggregate {
  slug: string;
  name: string;
  artworkCount: number;
}

// "Filtros Avançados" (roadmap, Passo 2, 2026-09-02) — mesmo padrão de
// `listArtists()`: contagem sempre calculada ao vivo via JOIN, nunca
// guardada. LEFT JOIN (não INNER) pra um tema sem obra ativa ainda
// aparecer com artworkCount=0 em vez de sumir da lista.
export async function listThemes(): Promise<ThemeAggregate[]> {
  const rows = await db.execute<{ slug: string; name: string; artworkCount: number }>(
    sql`SELECT
          t.slug, t.name,
          count(DISTINCT at.artwork_id) FILTER (WHERE a.active)::int AS "artworkCount"
        FROM themes t
        LEFT JOIN artwork_themes at ON at.theme_slug = t.slug
        LEFT JOIN artworks a ON a.id = at.artwork_id
        GROUP BY t.slug, t.name
        ORDER BY "artworkCount" DESC, t.name ASC`,
  );
  return rows as unknown as ThemeAggregate[];
}

export interface PeriodAggregate {
  century: number;
  artworkCount: number;
}

// Filtro "Período" da busca avançada (achado 2026-09-02, Rilson: a lista de
// séculos no front era hardcoded e ficou obsoleta — faltavam IV, XII-XIV,
// XIX (quase metade do acervo, todo o Doré), XX e XXI, e "século IX" não
// tem nenhuma obra). Mesmo padrão de `listArtists()`/`listThemes()`:
// calculado ao vivo a partir do `year` (texto livre, ex. "c.1635"),
// nunca hardcoded de novo. Extrai o primeiro número de 3-4 dígitos e
// converte pra século usando a convenção "início da década" já documentada
// em `CENTURY_RANGES` no frontend (ex. "século XVII" = 1600-1699), não a
// convenção estrita de historiador (1601-1700) — os dois cálculos
// concordam pra qualquer ano exceto múltiplos exatos de 100.
export async function listPeriods(): Promise<PeriodAggregate[]> {
  const rows = await db.execute<{ century: number; artworkCount: number }>(
    sql`SELECT
          (substring(year FROM '\\d{3,4}')::int / 100) + 1 AS century,
          count(*)::int AS "artworkCount"
        FROM artworks
        WHERE active AND year IS NOT NULL AND year ~ '\\d{3,4}'
        GROUP BY century
        ORDER BY century ASC`,
  );
  return rows as unknown as PeriodAggregate[];
}

export interface ArtistDetail {
  id: string;
  name: string;
  slug: string;
  bio: string | null;
  artworks: ArtworkWithReferences[];
}

// "Páginas de Artista Ricas" (roadmap, aprovada 2026-08-23). Casa a
// galeria de obras por NOME exato (`eq`, não `ilike` parcial como o
// filtro de busca usa) — a página de um artista específico não deve
// puxar obra de outro artista com nome parecido.
export async function getArtistBySlug(slug: string): Promise<ArtistDetail | undefined> {
  const [artist] = await db.select().from(artists).where(eq(artists.slug, slug)).limit(1);
  if (!artist) return undefined;

  const rows = await db
    .select()
    .from(artworks)
    .where(and(eq(artworks.active, true), eq(artworks.artistOrDirector, artist.name)))
    .orderBy(desc(artworks.createdAt));

  return {
    id: artist.id,
    name: artist.name,
    slug: artist.slug,
    bio: artist.bio,
    artworks: await attachReferences(rows),
  };
}

// "Mapa de obras ↔ referências bíblicas" (/explorar, aprovada 2026-09-02).
// Expressa o grafo da passagem como dados prontos pra uma página navegável:
// as obras daquele capítulo (com temas e referências) + uma visão agregada
// de por onde dá pra continuar navegando (outros capítulos do livro com
// arte; temas presentes no grupo). Nada novo de schema — só conectividade
// derivada das tabelas existentes. `chapters` vem de bible_books pra página
// validar capítulo fora do intervalo; se o livro não existir, retorna
// undefined (rota responde 404).
export async function getExploreByChapter(
  bookSlug: string,
  chapter: number,
): Promise<
  | {
      bookName: string;
      testament: 'old' | 'new';
      chapters: number;
      artworks: ExploreArtwork[];
      relatedChapters: ExploreChapterRow[];
      themes: ExploreThemeRow[];
    }
  | undefined
> {
  const [book] = await db
    .select({ name: bibleBooks.name, testament: bibleBooks.testament, chapters: bibleBooks.chapters })
    .from(bibleBooks)
    .where(eq(bibleBooks.slug, bookSlug))
    .limit(1);
  if (!book) return undefined;

  const [activeRows, relatedRows, themeRows] = await Promise.all([
    // Obras ativas do capítulo.
    db
      .select()
      .from(artworks)
      .where(
        and(
          eq(artworks.active, true),
          inArray(
            artworks.id,
            sql`(SELECT art_id FROM (
              SELECT br.artwork_id AS art_id
              FROM bible_references br
              JOIN artworks a ON a.id = br.artwork_id
              WHERE br.book_slug = ${bookSlug} AND br.chapter = ${chapter} AND a.active
            ) sub)`,
          ),
        ),
      )
      .orderBy(desc(artworks.createdAt)),
    // Outros capítulos do mesmo livro com pelo menos 1 obra ativa, com
    // contagem e uma obra-exemplo com imagem pra miniatura (mesma política
    // de "capa" do BibleBook: a mais antiga com imagem).
    db.execute<Record<string, unknown>>(sql`
      SELECT br.chapter AS "chapter",
             count(DISTINCT br.artwork_id)::int AS "chapterCount",
             (
               SELECT a2.image_url
               FROM bible_references br2
               JOIN artworks a2 ON a2.id = br2.artwork_id
               WHERE br2.book_slug = ${bookSlug} AND br2.chapter = br.chapter
                 AND a2.active AND a2.image_url IS NOT NULL
               ORDER BY a2.created_at ASC
               LIMIT 1
             ) AS "coverImageUrl"
      FROM bible_references br
      JOIN artworks a ON a.id = br.artwork_id
      WHERE br.book_slug = ${bookSlug}
        AND br.chapter <> ${chapter}
        AND a.active
      GROUP BY br.chapter
      ORDER BY br.chapter ASC`),
    // Temas presentes nas obras deste capítulo, com contagem ao vivo
    // (mesmo princípio de artists/themes: nunca guardar contagem).
    db.execute<Record<string, unknown>>(sql`
      SELECT t.slug, t.name,
             count(DISTINCT at.artwork_id)::int AS "artworkCount"
      FROM themes t
      JOIN artwork_themes at ON at.theme_slug = t.slug
      JOIN artworks a ON a.id = at.artwork_id
      JOIN bible_references br ON br.artwork_id = a.id
      WHERE br.book_slug = ${bookSlug} AND br.chapter = ${chapter} AND a.active
      GROUP BY t.slug, t.name
      ORDER BY "artworkCount" DESC, t.name ASC`),
  ]);

  // Anexa temas + referências a cada obra do capítulo.
  const artworksWithRefs = await attachReferences(activeRows);
  const themeIds = [...new Set(activeRows.map((r) => r.id))];
  const themeLinks = themeIds.length
    ? await db
        .select({ artworkId: artworkThemes.artworkId, slug: themes.slug, name: themes.name })
        .from(artworkThemes)
        .innerJoin(themes, eq(themes.slug, artworkThemes.themeSlug))
        .where(inArray(artworkThemes.artworkId, themeIds))
    : [];

  const themesByArtwork = new Map<string, { slug: string; name: string }[]>();
  for (const link of themeLinks) {
    const list = themesByArtwork.get(link.artworkId) ?? [];
    list.push({ slug: link.slug, name: link.name });
    themesByArtwork.set(link.artworkId, list);
  }

  const artworksOut: ExploreArtwork[] = artworksWithRefs.map((art) => ({
    id: art.id,
    slug: art.slug,
    title: art.title,
    subtitle: art.subtitle,
    artistOrDirector: art.artistOrDirector,
    year: art.year,
    category: art.category,
    imageUrl: art.imageUrl,
    themes: themesByArtwork.get(art.id) ?? [],
    references: art.references,
  }));

  return {
    bookName: book.name,
    testament: book.testament,
    chapters: book.chapters,
    artworks: artworksOut,
    relatedChapters: relatedRows as unknown as ExploreChapterRow[],
    themes: themeRows as unknown as ExploreThemeRow[],
  };
}

// ---------------------------------------------------------------------
// Submissão de artistas + painel administrativo (roadmap, 2026-09-05)
// ---------------------------------------------------------------------

export type SubmissionRow = typeof submissions.$inferSelect;
export type UserRow = typeof users.$inferSelect;

export async function findUserByEmail(email: string): Promise<UserRow | undefined> {
  const [row] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  return row;
}

// Usado no preHandler de auth (jwt-auth.ts) pra revalidar contra o
// banco a cada requisição — achado real 2026-09-06: sem isso, apagar
// um usuário não revogava nada na prática, o token JWT dele (até 7
// dias de validade) continuava passando em authenticate/requireAdmin,
// que só conferiam a assinatura, nunca se a conta ainda existe.
export async function findUserById(id: string): Promise<UserRow | undefined> {
  const [row] = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return row;
}

export type SafeUser = Omit<UserRow, 'passwordHash'>;

export async function listUsers(): Promise<SafeUser[]> {
  return db
    .select({ id: users.id, email: users.email, role: users.role, createdAt: users.createdAt })
    .from(users)
    .orderBy(users.createdAt);
}

export async function createUser(email: string, passwordHash: string, role: 'admin' | 'revisor'): Promise<SafeUser> {
  const [row] = await db
    .insert(users)
    .values({ email, passwordHash, role })
    .returning({ id: users.id, email: users.email, role: users.role, createdAt: users.createdAt });
  if (!row) throw new Error('Falha ao criar usuário');
  return row;
}

export async function deleteUser(id: string): Promise<void> {
  await db.delete(users).where(eq(users.id, id));
}

export async function countAdmins(): Promise<number> {
  const [result] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(users)
    .where(eq(users.role, 'admin'));
  return result?.count ?? 0;
}

export async function createSubmission(
  input: CreateSubmissionInput & { imagePath: string },
): Promise<SubmissionRow> {
  const [row] = await db
    .insert(submissions)
    .values({
      submitterName: input.submitterName,
      submitterEmail: input.submitterEmail,
      submitterContact: input.submitterContact,
      rightsConfirmed: input.rightsConfirmed,
      rightsConfirmedAt: new Date(),
      title: input.title,
      subtitle: input.subtitle,
      artistName: input.artistName,
      year: input.year,
      description: input.description,
      location: input.location,
      sourceUrl: input.sourceUrl || undefined,
      imagePath: input.imagePath,
      suggestedBook: input.suggestedBook,
      suggestedChapter: input.suggestedChapter,
      suggestedVerses: input.suggestedVerses,
      suggestedPassageText: input.suggestedPassageText,
    })
    .returning();

  if (!row) throw new Error('Falha ao criar submissão');
  return row;
}

export async function listSubmissions(status?: SubmissionRow['status']): Promise<SubmissionRow[]> {
  const query = db.select().from(submissions).orderBy(desc(submissions.createdAt));
  if (status) {
    return query.where(eq(submissions.status, status));
  }
  return query;
}

export async function getSubmissionById(id: string): Promise<SubmissionRow | undefined> {
  const [row] = await db.select().from(submissions).where(eq(submissions.id, id)).limit(1);
  return row;
}

export async function updateSubmission(
  id: string,
  data: UpdateSubmissionInput,
): Promise<SubmissionRow | undefined> {
  const [row] = await db.update(submissions).set(data).where(eq(submissions.id, id)).returning();
  return row;
}

export async function rejectSubmission(
  id: string,
  reviewerId: string,
  reason?: string,
): Promise<SubmissionRow | undefined> {
  const [row] = await db
    .update(submissions)
    .set({
      status: 'rejeitado',
      reviewedBy: reviewerId,
      reviewedAt: new Date(),
      reviewerNotes: reason,
    })
    .where(eq(submissions.id, id))
    .returning();
  return row;
}

/** Aprova uma submissão: cria a obra de verdade (origem 'submissao') +
 *  a referência bíblica sugerida (se o livro bater com um `bible_books`
 *  existente — nome digitado livre pelo artista, não confiar sem
 *  conferir), e marca a submissão como aprovada com o link pra obra
 *  criada. Tudo numa transação — nunca fica pela metade (obra criada
 *  sem a submissão marcada, ou vice-versa). Recebe `imageUrl` e
 *  `bookSlug` já resolvidos por quem chama (rota) — mover arquivo em
 *  disco e casar nome de livro não são responsabilidade de uma query. */
export async function approveSubmission(
  id: string,
  reviewerId: string,
  imageUrl: string,
  bookSlug: string | null,
): Promise<{ submission: SubmissionRow; artworkId: string }> {
  return db.transaction(async (tx) => {
    const [submission] = await tx.select().from(submissions).where(eq(submissions.id, id)).limit(1);
    if (!submission) throw new Error('Submissão não encontrada');

    const artistOrDirector = submission.artistName || 'Autor Desconhecido';
    // Obra de submissão nunca passa pelo export do vault (só o
    // `export-vault-data.ts` calcula slug do lado de lá) — gera aqui, na
    // aprovação, pra também ter URL amigável desde o dia 1.
    const slug = await generateUniqueArtworkSlug(artistOrDirector, submission.title, tx);

    const [artwork] = await tx
      .insert(artworks)
      .values({
        title: submission.title,
        subtitle: submission.subtitle,
        artistOrDirector,
        year: submission.year,
        category: submission.category,
        description: submission.description || submission.title,
        imageUrl,
        sourceUrl: submission.sourceUrl,
        location: submission.location,
        licenseType: 'submission-confirmed', // ver ROADMAP: confirmado via checkbox, não domínio público
        origem: 'submissao',
        slug,
      })
      .returning();

    if (!artwork) throw new Error('Falha ao criar obra a partir da submissão');

    if (submission.suggestedBook && submission.suggestedChapter && bookSlug) {
      await tx.insert(bibleReferences).values({
        artworkId: artwork.id,
        book: submission.suggestedBook,
        bookSlug,
        chapter: submission.suggestedChapter,
        verses: submission.suggestedVerses,
        passageText: submission.suggestedPassageText,
      });
    }

    const [updated] = await tx
      .update(submissions)
      .set({
        status: 'aprovado',
        reviewedBy: reviewerId,
        reviewedAt: new Date(),
        approvedArtworkId: artwork.id,
      })
      .where(eq(submissions.id, id))
      .returning();

    if (!updated) throw new Error('Falha ao atualizar submissão após aprovação');

    return { submission: updated, artworkId: artwork.id };
  });
}

/** Apaga uma submissão de vez — se já tinha sido aprovada, apaga também
 *  a obra publicada (referências bíblicas somem em cascata, FK
 *  `onDelete: 'cascade'`). Achado real 2026-09-05: o painel não tinha
 *  nenhum jeito de desfazer uma aprovação/submissão de teste — quem
 *  revisa só tem "aprovar" e "rejeitar", nenhum dos dois remove nada.
 *  Devolve o que existe em disco pra apagar (rota cuida do arquivo —
 *  mesma separação de responsabilidade de approveSubmission). */
export async function deleteSubmission(id: string): Promise<
  | {
      pendingImagePath: string | null;
      approvedImageUrl: string | null;
    }
  | undefined
> {
  return db.transaction(async (tx) => {
    const [submission] = await tx.select().from(submissions).where(eq(submissions.id, id)).limit(1);
    if (!submission) return undefined;

    let approvedImageUrl: string | null = null;
    if (submission.approvedArtworkId) {
      const [artwork] = await tx
        .select({ imageUrl: artworks.imageUrl })
        .from(artworks)
        .where(eq(artworks.id, submission.approvedArtworkId))
        .limit(1);
      approvedImageUrl = artwork?.imageUrl ?? null;
    }

    // Ordem importa: submissions.approved_artwork_id referencia
    // artworks.id, então apagar a obra primeiro viola a FK. Achado
    // real (2026-09-05) — bati nesse mesmo erro fazendo limpeza manual
    // mais cedo hoje e repeti o descuido aqui na primeira versão desta
    // função; a transação reverteu tudo, nada ficou pela metade, mas
    // devolvia 500.
    await tx.delete(submissions).where(eq(submissions.id, id));
    if (submission.approvedArtworkId) {
      await tx.delete(artworks).where(eq(artworks.id, submission.approvedArtworkId));
    }

    // Se foi aprovada, o arquivo pendente já foi movido (rename, não
    // cópia) por promoteSubmissionImage — não existe mais nesse
    // caminho, só a versão aprovada precisa ser removida.
    return {
      pendingImagePath: submission.approvedArtworkId ? null : submission.imagePath,
      approvedImageUrl,
    };
  });
}

/** Resolve o nome de livro digitado livre pelo artista pro slug oficial
 *  — casamento exato por nome (mesma robustez que o resto do projeto
 *  aplica: nunca inventar um slug a partir de texto livre sem conferir
 *  contra a lista real de livros). Retorna null se não bater com nada
 *  — nesse caso a obra é aprovada mesmo assim, só sem referência
 *  bíblica estruturada (o revisor pode adicionar depois via `PATCH`,
 *  corrigindo `suggestedBook` antes de aprovar, se preferir).*/
export async function findBibleBookSlugByName(name: string): Promise<string | null> {
  const [row] = await db
    .select({ slug: bibleBooks.slug })
    .from(bibleBooks)
    .where(eq(bibleBooks.name, name.trim()))
    .limit(1);
  return row?.slug ?? null;
}

export async function listCollections() {
  const collectionsWithCount = await Promise.all(
    THEMATIC_COLLECTIONS.map(async (col) => {
      const detail = await getCollectionDetail(col.slug);
      return {
        slug: col.slug,
        title: col.title,
        subtitle: col.subtitle,
        description: col.description,
        coverImage: col.coverImage || (detail && detail.artworks[0]?.imageUrl) || null,
        artworkCount: detail ? detail.artworks.length : 0,
      };
    })
  );
  return collectionsWithCount;
}

export async function getCollectionDetail(slug: string) {
  const def = THEMATIC_COLLECTIONS.find((c) => c.slug === slug);
  if (!def) return null;

  const baseQuery = db
    .selectDistinct({ id: artworks.id })
    .from(artworks)
    .leftJoin(bibleReferences, eq(bibleReferences.artworkId, artworks.id))
    .leftJoin(artworkThemes, eq(artworkThemes.artworkId, artworks.id))
    .where(eq(artworks.active, true));

  const conditions = [];

  if (def.bookSlugs && def.bookSlugs.length > 0) {
    conditions.push(inArray(bibleReferences.bookSlug, def.bookSlugs));
  }

  if (def.themeSlugs && def.themeSlugs.length > 0) {
    conditions.push(inArray(artworkThemes.themeSlug, def.themeSlugs));
  }

  if (conditions.length > 0) {
    const matchedIds = await db
      .selectDistinct({ id: artworks.id })
      .from(artworks)
      .leftJoin(bibleReferences, eq(bibleReferences.artworkId, artworks.id))
      .leftJoin(artworkThemes, eq(artworkThemes.artworkId, artworks.id))
      .where(and(eq(artworks.active, true), sql`(${sql.join(conditions, sql` OR `)})`));

    const ids = matchedIds.map((r) => r.id);
    if (ids.length === 0) {
      return {
        ...def,
        artworks: [],
      };
    }

    const rows = await db
      .select()
      .from(artworks)
      .where(inArray(artworks.id, ids))
      .orderBy(artworks.year, artworks.createdAt);

    const artworksWithRefs = await attachReferences(rows);

    return {
      slug: def.slug,
      title: def.title,
      subtitle: def.subtitle,
      description: def.description,
      coverImage: def.coverImage || artworksWithRefs[0]?.imageUrl || null,
      artworks: artworksWithRefs,
    };
  }

  return {
    slug: def.slug,
    title: def.title,
    subtitle: def.subtitle,
    description: def.description,
    coverImage: def.coverImage || null,
    artworks: [],
  };
}
