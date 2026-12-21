/** Plano curado da Pintura do Dia nos dias-chave da Quaresma à Páscoa e em Pentecostes.
 *
 *  Por que existe: o texto da legenda desses dias (`scripts/liturgical-captions.mjs`) fala de Cinzas,
 *  Ramos, Ceia, cruz, sepulcro, ressurreição, Ascensão e Pentecostes. A escolha pelo lecionário
 *  (`daily-artwork.ts`) liga a obra à leitura do dia e pode trazer uma pintura sem relação com o dia.
 *  Nos demais dias o lecionário continua valendo, e a legenda traz só a reflexão da semana.
 *
 *  As datas são relativas à Páscoa do ano (`pascoa`), então o plano vale para qualquer ano. Cada dia
 *  tem 2 a 4 candidatas em ordem; 2027 usa a 1ª, 2028 a 2ª e assim por diante, para não repetir o
 *  mesmo quadro todo ano. Módulo puro: só devolve slugs. Quem decide se a obra ainda é publicável
 *  (ativa, com imagem) é `queries.ts`, que cai na próxima candidata e, por último, no lecionário. */

const ANO_BASE = 2027;
const DIA_MS = 86_400_000;

/** Dias desde a Páscoa (negativo = antes) => candidatas. */
const POR_DIA_DA_PASCOA: Record<number, readonly string[]> = {
  // Quarta-feira de Cinzas
  [-46]: ['gustave-dore-jonas-prega-aos-ninivitas', 'ivan-kramskoi-cristo-no-deserto'],
  // Domingos da Quaresma, cada um com o tema da semana
  [-42]: [
    'ivan-kramskoi-cristo-no-deserto',
    'briton-riviere-a-tentacao-no-deserto',
    'felix-joseph-barrias-a-tentacao-de-cristo-pelo-diabo',
    'sandro-botticelli-as-tres-tentacoes-de-cristo',
  ],
  [-35]: ['fra-angelico-a-transfiguracao', 'carl-bloch-a-transfiguracao-de-jesus', 'giovanni-bellini-transfiguracao-de-cristo', 'rafael-sanzio-transfiguracao'],
  [-28]: ['carl-bloch-a-mulher-do-poco', 'guercino-cristo-e-a-mulher-de-samaria-no-poco', 'gustave-dore-jesus-e-a-mulher-samaritana', 'giovanni-lanfranco-jesus-e-a-mulher-no-poco'],
  [-21]: ['carl-bloch-cristo-curando-o-cego', 'el-greco-jesus-curando-o-cego', 'cristoforo-de-predis-jesus-curando-dois-cegos'],
  [-14]: ['rembrandt-van-rijn-a-ressurreicao-de-lazaro', 'carl-bloch-a-ressurreicao-de-lazaro', 'duccio-a-ressurreicao-de-lazaro', 'henry-ossawa-tanner-a-ressurreicao-de-lazaro'],
  // Semana Santa
  [-7]: [
    'antoon-van-dyck-entrada-de-cristo-em-jerusalem',
    'gustave-dore-a-entrada-de-jesus-em-jerusalem',
    'mikhail-nesterov-a-entrada-de-cristo-em-jerusalem',
    'jean-leon-gerome-entrada-de-jesus-em-jerusalem',
  ],
  [-6]: ['autor-desconhecido-maria-unge-os-pes-de-jesus'],
  [-5]: ['enrique-simonet-jesus-chora-por-jerusalem', 'david-roberts-jerusalem-a-partir-do-monte-das-oliveiras'],
  [-4]: ['giotto-di-bondone-o-beijo-de-judas', 'eilif-peterssen-o-beijo-de-judas', 'giuseppe-diotti-o-beijo-de-judas'],
  [-3]: ['carl-bloch-a-ultima-ceia', 'dirck-bouts-a-ultima-ceia', 'el-greco-a-ultima-ceia', 'fritz-von-uhde-a-ultima-ceia'],
  [-2]: ['gustave-dore-a-crucificacao', 'diego-velazquez-cristo-na-cruz', 'peter-paul-rubens-cristo-na-cruz', 'gerard-david-a-crucificacao-de-cristo'],
  [-1]: ['carl-bloch-o-sepultamento-de-jesus', 'ticiano-o-sepultamento-de-cristo', 'fra-angelico-o-sepultamento-de-cristo', 'mikhail-nesterov-o-sepultamento-de-cristo'],
  // Páscoa e as semanas seguintes
  0: ['albrecht-durer-a-ressurreicao', 'dirck-bouts-a-ressurreicao', 'andrea-mantegna-ressurreicao', 'gustave-dore-a-ressurreicao'],
  1: [
    'fra-angelico-noli-me-tangere',
    'alexander-ivanov-cristo-aparece-a-maria-madalena-depois-da-ressurreicao',
    'rembrandt-van-rijn-cristo-e-maria-madalena-no-tumulo-vazio',
  ],
  2: ['william-adolphe-bouguereau-as-mulheres-no-tumulo', 'fra-angelico-as-mulheres-no-tumulo-vazio', 'irma-martin-as-tres-mulheres-no-tumulo-de-cristo'],
  3: ['william-blake-cristo-aparecendo-a-seus-discipulos-apos-a-ressurreicao'],
  7: ['caravaggio-a-incredulidade-de-sao-tome', 'rembrandt-van-rijn-a-incredulidade-de-tome', 'carl-bloch-a-incredulidade-de-tome', 'giovanni-battista-cima-da-conegliano-a-incredulidade-de-sao-tome'],
  14: ['caravaggio-a-ceia-em-emaus', 'rembrandt-van-rijn-a-ceia-em-emaus', 'diego-velazquez-a-ceia-em-emaus', 'francisco-de-zurbaran-ceia-em-emaus'],
  21: ['gebhard-fugel-o-bom-pastor', 'william-dyce-o-bom-pastor', 'autor-desconhecido-o-bom-pastor'],
  // Ascensão (40º dia) e Pentecostes (50º dia)
  39: ['rembrandt-van-rijn-ascensao', 'gustave-dore-a-ascensao', 'dosso-dossi-a-ascensao'],
  49: ['francisco-de-zurbaran-pentecostes', 'ticiano-o-descer-do-espirito-santo', 'gustave-dore-o-descer-do-espirito', 'autor-desconhecido-pentecoste'],
};

/** Todos os slugs que o plano pode usar (para conferir contra o catálogo). */
export const SLUGS_DO_PLANO_LITURGICO: readonly string[] = [...new Set(Object.values(POR_DIA_DA_PASCOA).flat())];

/** Domingo de Páscoa (calendário gregoriano; Meeus/Jones/Butcher) como `YYYY-MM-DD`. */
export function pascoa(ano: number): string {
  const a = ano % 19;
  const b = Math.floor(ano / 100);
  const c = ano % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31);
  const dia = ((h + l - 7 * m + 114) % 31) + 1;
  return `${ano}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
}

/** Candidatas do plano para a data (`YYYY-MM-DD`), a escolhida do ano primeiro; `undefined` nos dias sem plano. */
export function getLiturgicalPlanSlugs(dateStr: string): readonly string[] | undefined {
  const ano = Number(dateStr.slice(0, 4));
  if (!Number.isInteger(ano) || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return undefined;
  const dias = Math.round((Date.parse(`${dateStr}T00:00:00Z`) - Date.parse(`${pascoa(ano)}T00:00:00Z`)) / DIA_MS);
  const lista = POR_DIA_DA_PASCOA[dias];
  if (!lista) return undefined;
  const desloc = (((ano - ANO_BASE) % lista.length) + lista.length) % lista.length;
  return [...lista.slice(desloc), ...lista.slice(0, desloc)];
}
