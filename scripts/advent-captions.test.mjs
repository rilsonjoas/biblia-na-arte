import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import { dataEmSaoPaulo, legendaDoAdvento } from './advent-captions.mjs';
import { buildCaption, buildThreadsCaption } from './social-caption.mjs';

const WEB = 'https://exemplo.test';
const obra = {
  id: 'abc-123',
  title: 'O Profeta Isaías',
  year: 1866,
  artistOrDirector: 'Gustave Doré',
  description: 'Descrição da obra.',
  references: [{ book: 'Isaías', chapter: 6, verses: '1', passageText: 'No ano em que morreu o rei Uzias' }],
};

function diasEntre(de, ate) {
  const dias = [];
  for (let d = new Date(`${de}T12:00:00Z`); d <= new Date(`${ate}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + 1)) {
    dias.push(d.toISOString().slice(0, 10));
  }
  return dias;
}

describe('legendas do Advento', () => {
  test('cobre de 29/11/2026 a 06/01/2027 sem furo', () => {
    for (const dia of diasEntre('2026-11-29', '2027-01-06')) assert.ok(legendaDoAdvento(dia), dia);
    assert.equal(legendaDoAdvento('2026-11-28'), null);
    assert.equal(legendaDoAdvento('2027-01-07'), null);
  });

  test('de 25/12 em diante a hashtag é do Natal', () => {
    assert.equal(legendaDoAdvento('2026-12-24').hashtag, '#Advento');
    assert.equal(legendaDoAdvento('2026-12-25').hashtag, '#Natal');
  });

  test('a data é a de São Paulo, não a de UTC', () => {
    assert.equal(dataEmSaoPaulo(new Date('2026-12-01T01:00:00Z')), '2026-11-30');
  });

  test('Instagram: título do tempo, obra, reflexão, versículo do dia e hashtag', () => {
    const legenda = buildCaption(obra, { webBase: WEB, date: '2026-11-30' });
    assert.ok(legenda.startsWith('Advento, 1ª semana'));
    assert.match(legenda, /Emanuel, Deus conosco/);
    assert.match(legenda, /— Isaías 7:14/);
    assert.doesNotMatch(legenda, /Uzias/);
    assert.match(legenda, /#Advento/);
    assert.ok(legenda.length <= 2200);
  });

  test('Threads: leva o tempo litúrgico e o versículo do dia, sem link, e cabe em 500', () => {
    for (const dia of diasEntre('2026-11-29', '2027-01-06')) {
      const longa = { ...obra, title: 'A Sagrada Família com um Pastor e um título comprido', artistOrDirector: 'Bartolomé Esteban Murillo' };
      const legenda = buildThreadsCaption(longa, { webBase: WEB, date: dia });
      assert.ok(legenda.length <= 500, `${dia}: ${legenda.length}`);
      assert.ok(legenda.includes(legendaDoAdvento(dia).titulo), dia);
      assert.ok(legenda.includes(legendaDoAdvento(dia).referencia), dia);
      assert.ok(!/https?:\/\//.test(legenda), dia);
      assert.ok(legenda.includes(legendaDoAdvento(dia).reflexao), dia);
    }
  });

  test('fora do período a legenda não muda', () => {
    assert.equal(buildCaption(obra, { webBase: WEB, date: '2027-01-07' }), buildCaption(obra, { webBase: WEB }));
    assert.match(buildCaption(obra, { webBase: WEB }), /Uzias/);
  });
});

describe('formato do post (reflexão abre, pergunta fecha)', () => {
  const obra = {
    id: 'abc-123', title: 'Obra', year: '1500', artistOrDirector: 'Artista', location: 'Museu',
    description: `${'Uma frase de descrição da obra. '.repeat(40)}`, references: [],
  };
  const opts = { webBase: 'https://exemplo.test', date: '2026-12-08' };

  test('Instagram abre dizendo o período e a obra, e só depois traz a reflexão', () => {
    const t = legendaDoAdvento('2026-12-08');
    const linhas = buildCaption(obra, opts).split('\n');
    assert.equal(linhas[0], t.titulo);
    assert.equal(linhas[1], 'Obra (1500), Artista');
    assert.equal(linhas[2], '');
    assert.equal(linhas[3], t.reflexao);
  });

  test('Instagram fecha com a pergunta do dia, antes da linha da bio', () => {
    const t = legendaDoAdvento('2026-12-08');
    assert.ok(buildCaption(obra, opts).includes(`${t.pergunta}\nSiga para receber uma pintura bíblica por dia. Mais obras no link da bio.`));
  });

  test('no período do Advento a descrição fica curta (até 400)', () => {
    const desc = buildCaption(obra, opts).split('\n').find((l) => l.startsWith('Uma frase de descrição'));
    assert.ok(desc.length <= 400, String(desc.length));
    assert.ok(desc.endsWith('.'));
  });

  test('todo dia de 08/12 a 06/01 tem pergunta própria', () => {
    for (let d = new Date('2026-12-08T12:00:00Z'); d <= new Date('2027-01-06T12:00:00Z'); d.setUTCDate(d.getUTCDate() + 1)) {
      const dia = d.toISOString().slice(0, 10);
      assert.match(legendaDoAdvento(dia).pergunta ?? '', /\?$/, dia);
    }
  });

  test('fora do período, a pergunta vem de um conjunto fixo e não muda para a mesma obra', () => {
    const a = buildCaption(obra, { webBase: 'https://exemplo.test', date: '2027-01-20' });
    const b = buildCaption(obra, { webBase: 'https://exemplo.test', date: '2027-08-10' });
    assert.equal(a, b);
    assert.match(a, /\?\nSiga para receber uma pintura bíblica por dia\. Mais obras no link da bio\./);
  });

  test('Threads abre pela reflexão, fecha com a pergunta e cabe em 500 com título longo', () => {
    const t = legendaDoAdvento('2026-12-09');
    const curta = buildThreadsCaption(obra, { ...opts, date: '2026-12-09' });
    assert.ok(curta.startsWith(`${t.titulo}\nObra (1500), Artista\n\n${t.reflexao}`));
    assert.ok(curta.endsWith(t.pergunta));
    const longa = buildThreadsCaption({ ...obra, title: 'T'.repeat(450) }, { ...opts, date: '2026-12-09' });
    assert.ok(longa.length <= 500, String(longa.length));
    assert.ok(longa.startsWith(t.titulo));
    assert.ok(longa.endsWith(t.pergunta));
  });
});
