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
        'Mais obras no link da bio.',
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
    const longa = `${'Início da frase longa '.repeat(18)}termina aqui. Segunda frase que passa do teto. ${resto}`;
    const out = buildCaption(obra({ description: longa }), { webBase: WEB });
    const intro = out.split('\n')[3];
    assert.ok(intro.length <= 700, `intro muito longa: ${intro.length}`);
    assert.ok(intro.endsWith('termina aqui.'), intro.slice(-40));
    assert.ok(!intro.includes('(…)'));
  });

  test('abreviação "c." e "séc." não vira fim de frase', () => {
    const longa = `${'Texto de apoio da obra '.repeat(20)}pintado no séc. XVI e datado de c. 1609 em Antuérpia. ${'Mais um trecho comprido. '.repeat(30)}`;
    const out = buildCaption(obra({ description: longa }), { webBase: WEB });
    const intro = out.split('\n')[3];
    assert.ok(intro.length <= 700);
    assert.ok(!/(séc\.|\bc\.)$/.test(intro), intro.slice(-30));
    assert.ok(/[.!?]$/.test(intro), intro.slice(-30));
  });

  test('sem frase completa que caiba, corta na última palavra e marca com reticências', () => {
    const longa = 'palavra '.repeat(200);
    const out = buildCaption(obra({ description: longa }), { webBase: WEB });
    const intro = out.split('\n')[3];
    assert.ok(intro.length <= 701, `intro muito longa: ${intro.length}`);
    assert.ok(intro.endsWith('palavra…'), intro.slice(-20));
    assert.ok(!intro.includes('(…)'));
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
