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

  test('Instagram: título do tempo, reflexão, versículo do dia e hashtag', () => {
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
      assert.ok(legenda.startsWith(legendaDoAdvento(dia).titulo), dia);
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
