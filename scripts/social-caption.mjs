/**
 * Legendas do post diário — funções puras, sem efeito colateral.
 *
 * POR QUE ESTE ARQUIVO EXISTE (2026-09-27): as funções de legenda viviam
 * dentro de `post-daily-social.mjs`, que não dava pra importar em teste
 * por dois motivos cumulativos — `requireEnv()` roda no *module scope*
 * (não dentro de `main()`), então importar o arquivo sem as variáveis de
 * ambiente chamava `process.exit(1)`; e o `main()` é executado na
 * última linha, então importar publicava de verdade. Extrair deixa as
 * funções testáveis sem rede, sem token e sem risco de post acidental.
 *
 * A interface é deliberadamente pequena: só os dois builders são
 * exportados. `truncateAtSentence`, `pickReference`, `bareQuote` e cia.
 * são implementação — são testados pelo COMPORTAMENTO que produzem em
 * `buildCaption`/`buildThreadsCaption`, não exportados pra teste direto.
 * Exportar helper só pra testá-lo é como testar implementação e não
 * contrato, e trava a refatoração sem ganho.
 *
 * `webBase` chega por parâmetro (e não constante do módulo) pra duas
 * razões: o módulo não carrega configuração global, e o teste pode
 * afirmar a string exata sem depender do domínio real.
 */

import { readFileSync } from 'node:fs';
import { legendaDoAdvento } from './advent-captions.mjs';
import { legendaLiturgica } from './liturgical-captions.mjs';

/** Ganchos curados por obra (id → { gancho, pergunta? }), escritos olhando a imagem.
 *  Só os próximos 30 dias têm obra gravada na API, então o arquivo é renovado toda semana;
 *  obra sem entrada cai na descrição. */
function carregarGanchos() {
  try {
    return JSON.parse(readFileSync(new URL('./data/hooks.json', import.meta.url), 'utf8'));
  } catch {
    return {};
  }
}
const GANCHOS = carregarGanchos();

/** `utm_campaign` é FIXO de propósito: cada disparo é uma obra diferente,
 *  e um campaign por obra daria uma linha nova por dia no relatório sem
 *  responder pergunta nenhuma. O eixo "qual obra converte" já está no
 *  path (`/obra/:id`) — segmenta-se por path, que é o lugar certo. O que
 *  o UTM responde é "o Instagram gera clique?", e pra isso a campaign
 *  precisa ser o nome do funil, não da peça.
 *
 *  `utm_medium=post` segue a convenção já usada no resto do cluster
 *  (mesma forma nos posts da a-bancada-evangelica); `message` no WhatsApp,
 *  `social` no Reddit. */
const UTM_CAMPAIGN = 'artecristadiaria';

// Instagram e Facebook cortam em 2200 caracteres — usamos o mesmo teto
// pras duas (mesma voz, mesma legenda, sem motivo real pra divergir).
// Threads é bem mais curto (500 caracteres, link incluso, sem
// encurtamento automático de URL) — legenda própria, mais enxuta.
const MAX_DESCRIPTION_CHARS = 450;
// No Advento a reflexão do dia é o centro; a ficha da obra fica curta para não diluir o tema.
const MAX_DESCRIPTION_CHARS_SAZONAL = 400;
const MAX_QUOTE_CHARS = 250;
const MAX_LOCATION_CHARS = 100;
const THREADS_MAX_CHARS = 500;

/** Pergunta de fecho para os dias sem texto próprio. Escolhida pelo id da obra, para a
 *  mesma obra sempre receber a mesma pergunta. */
const PERGUNTAS = [
  'Que detalhe você viu primeiro?',
  'O que esta cena diz a você hoje?',
  'Em qual personagem você se vê?',
  'Você já conhecia esta obra?',
  'Para quem você enviaria esta imagem?',
];

function perguntaPadrao(artworkId) {
  const soma = [...String(artworkId)].reduce((acc, c) => acc + c.charCodeAt(0), 0);
  return PERGUNTAS[soma % PERGUNTAS.length];
}

/** "Título (ano), Artista": a abertura dos posts de tempo litúrgico. */
function tituloEAutor(artwork) {
  return `${artwork.title}${artwork.year ? ` (${artwork.year})` : ''}, ${artwork.artistOrDirector}`;
}

function withUtm(artworkId, source, webBase) {
  return `${webBase}/obra/${artworkId}?utm_source=${source}&utm_medium=post&utm_campaign=${UTM_CAMPAIGN}`;
}

/** Abreviações que terminam em ponto sem encerrar a frase ("séc. XVI", "c. 1609"). */
const ABREVIACOES = new Set(['c', 'ca', 'séc', 'sec', 'cf', 'aprox', 'fig', 'vol', 'p', 'pp', 'n', 'nº', 'dr', 'dra', 'sr', 'sra', 'st', 'sta', 'são', 'a', 'd', 'ed', 'etc', 'ex']);

function fimsDeFrase(text) {
  const fins = [];
  for (const m of text.matchAll(/[.!?…]+(?=\s+["“'(]?[A-ZÁÉÍÓÚÂÊÔÃÕÀÇ0-9]|$)/g)) {
    const antes = text.slice(0, m.index).match(/([\p{L}º]+)$/u)?.[1]?.toLowerCase();
    if (m[0] === '.' && antes && ABREVIACOES.has(antes)) continue;
    fins.push(m.index + m[0].length);
  }
  return fins;
}

/** Citação bíblica para legenda: sempre termina em frase inteira, sem "(…)". Se nenhuma frase
 *  fecha dentro do teto, aceita a primeira frase inteira até o dobro dele; se nem essa cabe,
 *  devolve null e a legenda sai sem citação. */
function trimQuote(text, maxChars) {
  if (text.length <= maxChars) return text;
  const fins = fimsDeFrase(text);
  const cabem = fins.filter((i) => i <= maxChars);
  if (cabem.length) return text.slice(0, cabem[cabem.length - 1]).trim();
  const primeira = fins[0];
  return primeira && primeira <= maxChars * 2 ? text.slice(0, primeira).trim() : null;
}

/** Descrição para legenda: termina sempre numa frase inteira, sem "(…)". Se nenhuma frase
 *  inteira cabe em pelo menos 40% do teto, corta na última palavra e marca com "…". */
function trimDescription(text, maxChars) {
  if (text.length <= maxChars) return text;
  const cabem = fimsDeFrase(text).filter((i) => i <= maxChars);
  const ultimo = cabem[cabem.length - 1];
  if (ultimo && ultimo >= maxChars * 0.4) return text.slice(0, ultimo).trim();
  const corte = text.slice(0, maxChars);
  const espaco = corte.lastIndexOf(' ');
  return `${corte.slice(0, espaco > 0 ? espaco : maxChars).replace(/[\s,;:]+$/, '')}…`;
}

/** A `description` da obra é markdown (tem "**negrito**" e um cabeçalho
 *  "### Contexto Histórico" mais pra frente) — pra legenda queremos só
 *  o parágrafo introdutório (a descrição real da obra em si, sem o
 *  aprofundamento histórico) e sem sintaxe de markdown, que nenhuma das
 *  redes renderiza. */
function extractDescriptionIntro(description) {
  if (!description) return null;
  const headerIndex = description.search(/\n#{2,3} /);
  const intro = headerIndex === -1 ? description : description.slice(0, headerIndex);
  return intro.replace(/\*\*/g, '').trim();
}

/** Entre as referências catalogadas da obra, prefere a de citação MAIS
 *  CURTA com texto real — dá uma citação mais "de legenda", não a
 *  passagem inteira de um capítulo só porque veio primeiro na lista. */
function pickReference(references) {
  const withText = references.filter((r) => r.passageText);
  if (withText.length === 0) return references[0] ?? null;
  return withText.reduce((shortest, r) =>
    r.passageText.length < shortest.passageText.length ? r : shortest,
  );
}

function formatReference(ref) {
  const versos = ref.verses?.replace(/[\s,;]+$/, '');
  return versos ? `${ref.book} ${ref.chapter}:${versos}` : `${ref.book} ${ref.chapter}`;
}

/** Alguns trechos de `passageText` são o MEIO de uma frase maior (ex.:
 *  "eis que a mão do Senhor...", de um versículo que na tradução ACF
 *  completa começa com "Eis") e vêm em minúscula na fonte. Como citação
 *  isolada na legenda, isso lê como erro de digitação — capitaliza a
 *  primeira letra visível (ignora aspas/parênteses na frente). */
function capitalizeFirstLetter(text) {
  const match = text.match(/[a-zà-ÿ]/i);
  if (!match) return text;
  const index = match.index;
  return text.slice(0, index) + text[index].toUpperCase() + text.slice(index + 1);
}

function bareQuote(ref) {
  return capitalizeFirstLetter(ref.passageText.trim().replace(/^["“]|["”]$/g, ''));
}

/** Legenda do Instagram (e do Facebook, quando ele voltar a ser
 *  disparado — mesma voz, mesmo teto de 2200, sem motivo pra divergir).
 *  Com `date` dentro do Advento ao Natal, abre com o tempo litúrgico e usa o
 *  versículo do dia no lugar da referência da obra (advent-captions.mjs). */
export function buildCaption(artwork, { source = 'instagram', webBase, date, hooks = GANCHOS }) {
  const advento = legendaDoAdvento(date);
  const liturgico = advento ? null : legendaLiturgica(date);
  const tempo = advento ?? liturgico;
  // O Advento tem texto próprio por dia e versículo do dia; nos demais períodos o versículo é o da obra, salvo dia-chave.
  const versiculoDoDia = tempo?.texto ? { texto: tempo.texto, referencia: tempo.referencia } : null;
  const ref = versiculoDoDia ? null : pickReference(artwork.references ?? []);
  const gancho = advento ? null : hooks[artwork.id] ?? null;
  const intro = extractDescriptionIntro(artwork.description);
  const lines = [];

  if (advento) {
    // Quem vê o post precisa saber de cara o período e qual é a obra; a reflexão vem depois.
    lines.push(tempo.titulo, tituloEAutor(artwork), '', tempo.reflexao, '', `"${tempo.texto}"`, `— ${tempo.referencia}`);
  } else if (liturgico) {
    lines.push(tempo.titulo, tituloEAutor(artwork));
  } else {
    lines.push(`${artwork.title}${artwork.year ? ` (${artwork.year})` : ''}`);
    lines.push(artwork.artistOrDirector);
  }

  if (gancho?.gancho) {
    lines.push('', gancho.gancho);
  } else if (intro && !advento) {
    lines.push('', trimDescription(intro, liturgico ? MAX_DESCRIPTION_CHARS_SAZONAL : MAX_DESCRIPTION_CHARS));
  } else if (intro) {
    lines.push('', trimDescription(intro, MAX_DESCRIPTION_CHARS_SAZONAL));
  }

  if (liturgico) {
    lines.push('', tempo.reflexao);
    if (versiculoDoDia) lines.push('', `"${versiculoDoDia.texto}"`, `— ${versiculoDoDia.referencia}`);
  }

  const citacao = ref?.passageText ? trimQuote(bareQuote(ref), MAX_QUOTE_CHARS) : null;
  if (citacao) {
    lines.push('');
    lines.push(`"${citacao}"`);
    lines.push(`— ${formatReference(ref)}`);
  }

  const local = artwork.location?.replace(/\*+/g, '').trim();
  // Localização "Não confirmada" é nota interna do acervo e a bibliográfica longa vira parede de texto.
  if (local && !/^não confirmad/i.test(local) && local.length <= MAX_LOCATION_CHARS) {
    lines.push('');
    lines.push(local);
  }

  lines.push('');
  lines.push(tempo?.pergunta ?? gancho?.pergunta ?? perguntaPadrao(artwork.id));
  // Instagram não torna URL de legenda clicável e a rede não incentiva links: a ponte é o link da bio.
  // O Facebook (hoje fora do disparo padrão) clica, e mantém o link com UTM.
  lines.push(
    source === 'instagram'
      ? 'Siga para receber uma pintura bíblica por dia. Mais obras no link da bio.'
      : `Veja a obra completa (contexto histórico, outras referências) em ${withUtm(artwork.id, source, webBase)}`,
  );
  lines.push('');
  const hashtags = '#BíbliaNaArte #ArteCristã #ArteSacra #Devocional';
  lines.push(tempo ? `${tempo.hashtag} ${hashtags}` : hashtags);

  return lines.join('\n');
}

/** Legenda do Threads: 500 caracteres, link incluso, sem encurtamento
 *  de URL — só o essencial (título, autor, a CITAÇÃO da referência e o
 *  link), sem descrição longa e sem os hashtags do Instagram.
 *
 *  O corte de segurança é por fronteira de frase e a última linha é
 *  uma URL nua — por isso o teste `buildThreadsCaption - título longo`
 *  em `social-caption.test.mjs` existe: ele trava o comportamento de
 *  "legenda dentro do teto" e de "link presente", que é o contrato real
 *  desta função. Sem ele, um título catalogado com 400+ caracteres
 *  publicaria um post sem link e o cron reportaria sucesso. */
export function buildThreadsCaption(artwork, { webBase, date }) {
  const tempo = legendaDoAdvento(date) ?? legendaLiturgica(date);
  const ref = tempo?.referencia ? null : pickReference(artwork.references ?? []);
  const lines = [];

  if (tempo) lines.push(tempo.titulo, tituloEAutor(artwork), '', tempo.reflexao, ...(tempo.referencia ? [tempo.referencia] : []));
  else lines.push(`${artwork.title}${artwork.year ? ` (${artwork.year})` : ''} — ${artwork.artistOrDirector}`);
  if (ref) {
    lines.push(formatReference(ref));
  }

  // Sem URL: o link do acervo fica na bio do perfil.
  const pergunta = tempo?.pergunta ?? perguntaPadrao(artwork.id);
  const fecho = `\n\n${pergunta}`;
  const corpo = lines.join('\n').trim();
  // Rede de segurança dos 500: quem encolhe é o corpo (título muito longo);
  // a reflexão abre e a pergunta fecha, as duas ficam inteiras.
  const teto = THREADS_MAX_CHARS - fecho.length;
  const ajustado = corpo.length <= teto ? corpo : `${corpo.slice(0, teto - 1).trimEnd()}…`;
  return `${ajustado}${fecho}`;
}
