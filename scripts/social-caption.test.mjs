/**
 * Testes do módulo de legendas (`social-caption.mjs`).
 *
 * Roda com o test runner nativo do Node — sem vitest, sem dependência
 * nova, sem mexer no lockfile. O diretório `scripts/` não é pacote do
 * pnpm workspace, então não tinha cobertura nenhuma; este arquivo é o
 * que fecha isso.
 *
 * Testa-se a INTERFACE (`buildCaption` e `buildThreadsCaption`), não os
 * helpers internos. Cortar por frase, escolher a referência mais curta e
 * capitalizar citação são implementação — o contrato é o que a legenda
 * final diz, e é isso que muda na prática quando alguém edita o acervo.
 *
 * Comando: `pnpm test:scripts`
 */

import { readFileSync } from 'node:fs';
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import { buildCaption, buildThreadsCaption } from './social-caption.mjs';

const WEB = 'https://exemplo.test';

function obra(overrides = {}) {
  return {
    id: 'abc-123',
    title: 'Jesus e a mulher Samaritana',
    year: 1890,
    artistOrDirector: 'Henryk Siemiradzki',
    description: 'Encontro inesperado à beira do poço.\n\n### Contexto Histórico\nBloco histórico que não deve aparecer na legenda.',
    location: 'Nápoles, 1890',
    references: [
      // A PRIMEIRA da lista é a mais longa de propósito: `pickReference`
      // tem que escolher a mais curta, não a primeira.
      { book: 'João', chapter: 4, verses: '7-30', passageText: 'Se alguém me desse a beber, eu não teria sede.' },
      { book: 'João', chapter: 4, verses: '6', passageText: 'Disse-lhe Jesus: Se eu te conhecesse, e tu me conhecesses, e a mulher te desse a beber.' },
    ],
    ...overrides,
  };
}

describe('buildCaption (Instagram/Facebook)', () => {
  test('monta a legenda completa na ordem esperada', () => {
    const out = buildCaption(obra(), { webBase: WEB });
    assert.equal(
      out,
      [
        'Jesus e a mulher Samaritana (1890)',
        'Henryk Siemiradzki',
        '',
        'Encontro inesperado à beira do poço.',
        '',
        '"Se alguém me desse a beber, eu não teria sede."',
        '— João 4:7-30',
        '',
        'Nápoles, 1890',
        '',
        'Para quem você enviaria esta imagem?',
        'Siga para receber uma pintura bíblica por dia. Mais obras no link da bio.',
        '',
        '#BíbliaNaArte #ArteCristã #ArteSacra #Devocional',
      ].join('\n'),
    );
  });

  test('Instagram não leva URL na legenda (não é clicável); a ponte é o link da bio', () => {
    const ig = buildCaption(obra(), { webBase: WEB });
    assert.ok(!/https?:\/\//.test(ig), 'URL na legenda do Instagram');
    assert.ok(ig.includes('Mais obras no link da bio.'));
  });

  test('Facebook mantém o link com UTM da própria source (links clicam lá)', () => {
    const fb = buildCaption(obra(), { source: 'facebook', webBase: WEB });
    assert.match(fb, /utm_source=facebook&utm_medium=post&utm_campaign=artecristadiaria/);
    assert.ok(!fb.includes('link da bio'));
  });

  test('UTM tem campaign fixo, sem o id da obra', () => {
    // Campaign por obra criaria uma linha nova por dia no relatório sem
    // responder pergunta. O id fica no path, que é onde se segmenta.
    const a = buildCaption(obra({ id: 'obra-um' }), { source: 'facebook', webBase: WEB });
    const b = buildCaption(obra({ id: 'obra-dois' }), { source: 'facebook', webBase: WEB });
    const campaign = (s) => s.match(/utm_campaign=([^&\s]+)/)[1];
    assert.equal(campaign(a), campaign(b));
    assert.ok(a.includes('/obra/obra-um'));
    assert.ok(b.includes('/obra/obra-dois'));
  });

  test('obra sem ano omite o parêntese do ano', () => {
    const out = buildCaption(obra({ year: null }), { webBase: WEB });
    assert.equal(out.split('\n')[0], 'Jesus e a mulher Samaritana');
    assert.ok(!out.includes('null'));
  });

  test('descrição longa corta no fim de uma frase inteira, sem "(…)"', () => {
    const resto = 'palavra '.repeat(80);
    const longa = `${'Início da frase longa '.repeat(14)}termina aqui. Segunda frase que passa do teto. ${resto}`;
    const out = buildCaption(obra({ description: longa }), { webBase: WEB });
    const intro = out.split('\n')[3];
    assert.ok(intro.length <= 450, `intro muito longa: ${intro.length}`);
    assert.ok(intro.endsWith('termina aqui.'), intro.slice(-40));
    assert.ok(!intro.includes('(…)'));
  });

  test('abreviação "c." e "séc." não vira fim de frase', () => {
    const longa = `${'Texto de apoio da obra '.repeat(15)}pintado no séc. XVI e datado de c. 1609 em Antuérpia. ${'Mais um trecho comprido. '.repeat(30)}`;
    const out = buildCaption(obra({ description: longa }), { webBase: WEB });
    const intro = out.split('\n')[3];
    assert.ok(intro.length <= 450);
    assert.ok(!/(séc\.|\bc\.)$/.test(intro), intro.slice(-30));
    assert.ok(/[.!?]$/.test(intro), intro.slice(-30));
  });

  test('sem frase completa que caiba, corta na última palavra e marca com reticências', () => {
    const longa = 'palavra '.repeat(200);
    const out = buildCaption(obra({ description: longa }), { webBase: WEB });
    const intro = out.split('\n')[3];
    assert.ok(intro.length <= 451, `intro muito longa: ${intro.length}`);
    assert.ok(intro.endsWith('palavra…'), intro.slice(-20));
    assert.ok(!intro.includes('(…)'));
  });

  test('markdown da linha de local não vaza (asteriscos de itálico)', () => {
    const out = buildCaption(obra({ location: 'Publicada em *La Sainte Bible*, Tours, 1866' }), { webBase: WEB });
    assert.ok(out.includes('Publicada em La Sainte Bible, Tours, 1866'));
    assert.ok(!out.includes('*'));
  });

  test('localização "Não confirmada" ou bibliográfica longa não entra na legenda', () => {
    const nao = buildCaption(obra({ location: 'Não confirmada (reprodução impressa; a loja X a atribui à Y)' }), { webBase: WEB });
    assert.ok(!nao.includes('Não confirmada'));
    const longa = buildCaption(obra({ location: `Gravura original, ${'La Sainte Bible, '.repeat(8)}Tours` }), { webBase: WEB });
    assert.ok(!longa.includes('La Sainte Bible'));
    assert.ok(!/\n\n\n/.test(nao + longa));
  });

  test('versículos com vírgula sobrando no catálogo não deixam vírgula na referência', () => {
    const out = buildCaption(
      obra({ references: [{ book: 'Atos', chapter: 2, verses: '14,', passageText: 'Pedro levantou a voz.' }] }),
      { webBase: WEB },
    );
    assert.ok(out.includes('— Atos 2:14\n'));
  });

  test('markdown da descrição não vaza pra legenda', () => {
    const out = buildCaption(obra({ description: '**Negrito** e um **trecho**.' }), { webBase: WEB });
    assert.ok(out.includes('Negrito e um trecho.'));
    assert.ok(!out.includes('**'));
  });

  test('cabeçalho "### Contexto Histórico" é cortado da intro', () => {
    const out = buildCaption(obra(), { webBase: WEB });
    assert.ok(!out.includes('Contexto Histórico'));
    assert.ok(!out.includes('não deve aparecer'));
  });

  test('obra sem descrição não deixa linha em branco sobrando', () => {
    const out = buildCaption(obra({ description: null }), { webBase: WEB });
    assert.equal(out.split('\n')[2], '');
    assert.equal(out.split('\n')[3], '"Se alguém me desse a beber, eu não teria sede."');
  });

  test('referência sem versículos mostra só livro e capítulo', () => {
    const out = buildCaption(
      obra({ references: [{ book: 'Salmo', chapter: 23, passageText: 'O Senhor é o meu pastor.' }] }),
      { webBase: WEB },
    );
    assert.ok(out.includes('— Salmo 23\n'));
    assert.ok(!out.includes('Salmo 23:'));
  });

  test('citação que começa no meio de frase é capitalizada', () => {
    // O ACF traz o versículo como continuação: "eis que a mão do Senhor…".
    // Na fonte vem minúsculo; como citação isolada, parece erro de digitação.
    const out = buildCaption(
      obra({ references: [{ book: 'Isaías', chapter: 59, verses: '1', passageText: 'eis que a mão do Senhor não é curta para salvar' }] }),
      { webBase: WEB },
    );
    assert.ok(out.includes('"Eis que a mão do Senhor não é curta para salvar"'));
  });

  test('escolhe a citação mais curta, não a primeira da lista', () => {
    const out = buildCaption(obra(), { webBase: WEB });
    assert.ok(out.includes('Se alguém me desse a beber'));
    assert.ok(!out.includes('Se eu te conhecesse'));
  });
});

describe('buildCaption - obra com gancho curado (fora dos tempos litúrgicos)', () => {
  const hooks = {
    'abc-123': {
      gancho: 'Repare na mulher com o cântaro, que olha para Jesus sem se mexer.',
      pergunta: 'Que pergunta você faria a ele neste poço?',
    },
  };

  test('abre com título e artista, depois o gancho; a descrição longa fica de fora', () => {
    const out = buildCaption(obra(), { webBase: WEB, hooks });
    assert.equal(
      out,
      [
        'Jesus e a mulher Samaritana (1890)',
        'Henryk Siemiradzki',
        '',
        'Repare na mulher com o cântaro, que olha para Jesus sem se mexer.',
        '',
        '"Se alguém me desse a beber, eu não teria sede."',
        '— João 4:7-30',
        '',
        'Nápoles, 1890',
        '',
        'Que pergunta você faria a ele neste poço?',
        'Siga para receber uma pintura bíblica por dia. Mais obras no link da bio.',
        '',
        '#BíbliaNaArte #ArteCristã #ArteSacra #Devocional',
      ].join('\n'),
    );
  });

  test('gancho sem pergunta própria usa a pergunta padrão da obra', () => {
    const out = buildCaption(obra(), { webBase: WEB, hooks: { 'abc-123': { gancho: 'Repare no poço.' } } });
    assert.ok(out.includes('Repare no poço.'));
    assert.ok(/\n(Que detalhe|O que esta cena|Em qual personagem|Você já conhecia|Para quem)[^\n]*\nSiga para receber/.test(out));
  });

  test('obra sem gancho cai na descrição, com teto menor que o antigo', () => {
    const longa = 'Uma frase curta. ' + 'Outra frase que continua a descrição da obra com mais detalhes. '.repeat(20);
    const out = buildCaption(obra({ description: longa }), { webBase: WEB, hooks: {} });
    const linhaDescricao = out.split('\n')[3];
    assert.ok(linhaDescricao.startsWith('Uma frase curta.'));
    assert.ok(linhaDescricao.length <= 450);
  });

  test('tempo litúrgico continua mandando: gancho da obra não aparece no Advento', () => {
    const out = buildCaption(obra(), { webBase: WEB, hooks, date: '2026-12-21' });
    assert.ok(!out.includes('Repare na mulher com o cântaro'));
  });
});

describe('buildCaption - tempos litúrgicos da Páscoa (Quaresma a Pentecostes)', () => {
  const hooks = { 'abc-123': { gancho: 'Repare na mulher com o cântaro.', pergunta: 'Que pergunta você faria a ele?' } };

  test('semana comum: período e obra na abertura, gancho, reflexão da semana e o versículo da obra', () => {
    const out = buildCaption(obra(), { webBase: WEB, hooks, date: '2027-02-16' });
    assert.equal(
      out,
      [
        'Quaresma, 1ª semana: deserto e tentação',
        'Jesus e a mulher Samaritana (1890), Henryk Siemiradzki',
        '',
        'Repare na mulher com o cântaro.',
        '',
        'Jesus jejuou quarenta dias no deserto e respondeu à tentação com a Palavra de Deus. A Quaresma começa com essa mesma fome e essa mesma resposta.',
        '',
        '"Se alguém me desse a beber, eu não teria sede."',
        '— João 4:7-30',
        '',
        'Nápoles, 1890',
        '',
        'Que pergunta você faria a ele?',
        'Siga para receber uma pintura bíblica por dia. Mais obras no link da bio.',
        '',
        '#Quaresma #BíbliaNaArte #ArteCristã #ArteSacra #Devocional',
      ].join('\n'),
    );
  });

  test('dia-chave usa o versículo e a pergunta do dia, não os da obra', () => {
    const out = buildCaption(obra(), { webBase: WEB, hooks, date: '2027-03-26' });
    assert.ok(out.startsWith('Sexta-feira Santa\nJesus e a mulher Samaritana (1890), Henryk Siemiradzki'));
    assert.ok(out.includes('"E, quando Jesus tomou o vinagre, disse: Está consumado.'));
    assert.ok(out.includes('— João 19:30'));
    assert.ok(!out.includes('— João 4:7-30'));
    assert.ok(out.includes('O que a cruz diz a você hoje?'));
    assert.ok(out.includes('#SemanaSanta #BíbliaNaArte'));
  });

  test('sem gancho cai na descrição da obra', () => {
    const out = buildCaption(obra(), { webBase: WEB, hooks: {}, date: '2027-04-06' });
    assert.ok(out.includes('Encontro inesperado à beira do poço.'));
    assert.ok(out.startsWith('Páscoa, 2ª semana: ver e crer'));
  });

  test('Tempo Comum continua sem linha sazonal', () => {
    const out = buildCaption(obra(), { webBase: WEB, hooks, date: '2027-01-20' });
    assert.ok(out.startsWith('Jesus e a mulher Samaritana (1890)\nHenryk Siemiradzki'));
  });

  test('Threads em dia comum de Quaresma não imprime "undefined"', () => {
    const out = buildThreadsCaption(obra(), { webBase: WEB, date: '2027-02-16' });
    assert.ok(!out.includes('undefined'));
    assert.ok(out.length <= 500);
    assert.ok(out.startsWith('Quaresma, 1ª semana'));
  });
});

describe('buildCaption - citação bíblica nunca sai cortada com "(…)"', () => {
  const passagem =
    'Mas o anjo do Senhor subiu de Gilgal a Boquim e disse: Do Egito vos fiz subir. ' +
    'Nunca invalidarei o meu concerto convosco. ' +
    'E vós não fareis concerto com os moradores desta terra; derrubareis os seus altares. ' +
    'Contudo não obedecestes à minha voz. Por que fizestes isto?';

  test('passagem longa termina em frase inteira, sem "(…)"', () => {
    const out = buildCaption(
      obra({ references: [{ book: 'Juízes', chapter: 2, verses: '1-5', passageText: passagem }] }),
      { webBase: WEB },
    );
    const linha = out.split('\n').find((l) => l.startsWith('"Mas o anjo'));
    assert.ok(linha, 'citação presente');
    assert.ok(!out.includes('(…)'));
    assert.ok(linha.endsWith('."'));
    assert.ok(linha.length <= 255);
  });

  test('se nenhuma frase inteira cabe, usa a primeira frase inteira até o dobro do teto', () => {
    const umaFrase = 'Disse o Senhor ' + 'a quem quisesse ouvir '.repeat(14) + 'e foi assim.';
    const out = buildCaption(
      obra({ references: [{ book: 'Isaías', chapter: 1, verses: '1', passageText: `${umaFrase} Segunda frase.` }] }),
      { webBase: WEB },
    );
    assert.ok(out.includes(`"${umaFrase}"`));
    assert.ok(!out.includes('(…)'));
  });

  test('frase única maior que o dobro do teto: a citação é omitida em vez de cortada', () => {
    const enorme = 'palavra '.repeat(80).trim() + '.';
    const out = buildCaption(
      obra({ references: [{ book: 'Isaías', chapter: 1, verses: '1', passageText: enorme }] }),
      { webBase: WEB },
    );
    assert.ok(!out.includes('— Isaías'));
    assert.ok(!out.includes('(…)'));
  });
});

describe('buildThreadsCaption', () => {
  test('formato enxuto: título, autor e referência, sem link e sem hashtags', () => {
    const out = buildThreadsCaption(obra(), { webBase: WEB });
    assert.equal(
      out,
      [
        'Jesus e a mulher Samaritana (1890) — Henryk Siemiradzki',
        'João 4:7-30',
        '',
        'Para quem você enviaria esta imagem?',
      ].join('\n'),
    );
    assert.ok(!out.includes('#'));
  });

  test('não leva URL (o link fica na bio do perfil)', () => {
    const out = buildThreadsCaption(obra(), { webBase: WEB });
    assert.ok(!/https?:\/\//.test(out));
  });

  test('legenda fica dentro do teto de 500 mesmo com título enorme', () => {
    for (const title of [
      'A Ressurreição de Lázaro na Capela Sistina, detalhe do registro inferior direito, Michelangelo Buonarroti',
      'T'.repeat(450),
    ]) {
      const out = buildThreadsCaption(obra({ title }), { webBase: WEB });
      assert.ok(out.length <= 500, `legenda passou do teto: ${out.length}`);
    }
  });

  test('legenda com referência ausente não quebra', () => {
    const out = buildThreadsCaption(obra({ references: [] }), { webBase: WEB });
    assert.equal(out, 'Jesus e a mulher Samaritana (1890) — Henryk Siemiradzki\n\nPara quem você enviaria esta imagem?');
  });
});

describe('scripts/data/hooks.json', () => {
  const hooks = JSON.parse(readFileSync(new URL('./data/hooks.json', import.meta.url), 'utf8'));

  test('toda entrada tem id de obra, gancho curto e pergunta curta', () => {
    for (const [id, h] of Object.entries(hooks)) {
      assert.match(id, /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/, `id inválido: ${id}`);
      assert.ok(h.gancho && h.gancho.length <= 200, `gancho ausente ou longo (${h.obra})`);
      assert.ok(/[.!?]$/.test(h.gancho), `gancho sem ponto final (${h.obra})`);
      assert.ok(!h.pergunta || (h.pergunta.length <= 110 && h.pergunta.endsWith('?')), `pergunta fora do padrão (${h.obra})`);
    }
  });
});
