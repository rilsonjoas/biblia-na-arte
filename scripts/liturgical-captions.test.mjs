import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import { pascoa, legendaLiturgica } from './liturgical-captions.mjs';

describe('pascoa', () => {
  test('datas conhecidas', () => {
    assert.equal(pascoa(2026), '2026-04-05');
    assert.equal(pascoa(2027), '2027-03-28');
    assert.equal(pascoa(2028), '2028-04-16');
    assert.equal(pascoa(2029), '2029-04-01');
  });
});

describe('legendaLiturgica 2027', () => {
  const l = (d) => legendaLiturgica(d);

  test('Tempo Comum não tem legenda sazonal (07/01 a 09/02 e depois de Pentecostes)', () => {
    for (const d of ['2027-01-07', '2027-02-09', '2027-05-17', '2027-08-01']) assert.equal(l(d), null, d);
  });

  test('Quarta-feira de Cinzas abre a Quaresma com o versículo do dia', () => {
    const c = l('2027-02-10');
    assert.equal(c.titulo, 'Quarta-feira de Cinzas');
    assert.equal(c.referencia, 'Joel 2:13');
    assert.ok(c.texto.startsWith('E rasgai o vosso coração'));
    assert.equal(c.hashtag, '#Quaresma');
    assert.ok(c.pergunta.endsWith('?'));
  });

  test('semanas da Quaresma: início, domingos e semanas de 1 a 5', () => {
    assert.match(l('2027-02-11').titulo, /^Quaresma, primeiros dias/);
    assert.match(l('2027-02-14').titulo, /^1º domingo da Quaresma/);
    assert.match(l('2027-02-15').titulo, /^Quaresma, 1ª semana/);
    assert.match(l('2027-02-20').titulo, /^Quaresma, 1ª semana/);
    assert.match(l('2027-02-21').titulo, /^2º domingo da Quaresma/);
    assert.match(l('2027-03-14').titulo, /^5º domingo da Quaresma/);
    assert.match(l('2027-03-20').titulo, /^Quaresma, 5ª semana/);
    assert.equal(l('2027-02-15').texto, undefined, 'semana comum usa o versículo da obra');
    assert.equal(l('2027-02-15').hashtag, '#Quaresma');
  });

  test('Semana Santa: Ramos, dias, Quinta, Sexta, Sábado', () => {
    assert.equal(l('2027-03-21').titulo, 'Domingo de Ramos');
    assert.equal(l('2027-03-21').referencia, 'Mateus 21:9');
    assert.match(l('2027-03-22').titulo, /^Semana Santa: segunda-feira/);
    assert.match(l('2027-03-24').titulo, /^Semana Santa: quarta-feira/);
    assert.equal(l('2027-03-25').titulo, 'Quinta-feira Santa');
    assert.equal(l('2027-03-25').referencia, 'Lucas 22:19');
    assert.equal(l('2027-03-26').titulo, 'Sexta-feira Santa');
    assert.equal(l('2027-03-26').referencia, 'João 19:30');
    assert.equal(l('2027-03-27').titulo, 'Sábado Santo');
    assert.equal(l('2027-03-27').referencia, 'Mateus 27:60');
    assert.equal(l('2027-03-22').hashtag, '#SemanaSanta');
  });

  test('Páscoa, semanas pascais, Ascensão e Pentecostes', () => {
    assert.equal(l('2027-03-28').titulo, 'Domingo de Páscoa: Cristo ressuscitou');
    assert.equal(l('2027-03-28').referencia, 'Mateus 28:6');
    assert.match(l('2027-03-29').titulo, /^Páscoa, 1ª semana/);
    assert.match(l('2027-04-04').titulo, /^2º domingo da Páscoa/);
    assert.match(l('2027-04-05').titulo, /^Páscoa, 2ª semana/);
    assert.equal(l('2027-05-06').titulo, 'Ascensão do Senhor');
    assert.equal(l('2027-05-06').referencia, 'Atos 1:9');
    assert.match(l('2027-05-15').titulo, /^Páscoa, 7ª semana/);
    assert.equal(l('2027-05-16').titulo, 'Pentecostes: o Espírito Santo desceu');
    assert.equal(l('2027-05-16').referencia, 'Atos 2:4');
    assert.equal(l('2027-03-29').hashtag, '#Páscoa');
    assert.equal(l('2027-05-16').hashtag, '#Pentecostes');
  });

  test('toda legenda do período 2027 tem título, reflexão curta e hashtag; versículo só em dia próprio', () => {
    for (let ms = Date.parse('2027-02-10'); ms <= Date.parse('2027-05-16'); ms += 86400000) {
      const d = new Date(ms).toISOString().slice(0, 10);
      const t = l(d);
      assert.ok(t, `sem legenda em ${d}`);
      assert.ok(t.titulo && t.reflexao && t.hashtag, d);
      assert.ok(t.reflexao.length <= 260, `reflexão longa em ${d}`);
      assert.equal(Boolean(t.texto), Boolean(t.referencia), `texto/referência incompletos em ${d}`);
      assert.ok(!t.reflexao.includes('—'), `travessão em ${d}`);
    }
  });

  test('funciona em outro ano (2028: Páscoa em 16/04)', () => {
    assert.equal(legendaLiturgica('2028-04-16').titulo, 'Domingo de Páscoa: Cristo ressuscitou');
    assert.equal(legendaLiturgica('2028-03-01').titulo.startsWith('Quarta-feira de Cinzas'), true);
  });

  test('data ausente ou inválida devolve null', () => {
    assert.equal(legendaLiturgica(undefined), null);
    assert.equal(legendaLiturgica('xx'), null);
  });
});
