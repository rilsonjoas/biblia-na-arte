import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { todayInSaoPaulo, validateSchedule, pickCarousel, slideUrls, alreadyPublished, captionKey } from './carousel-schedule.mjs';

const sample = [
  { id: 'a', date: '2027-01-02', slides: 3, caption: 'Primeira linha\n\ncorpo #x' },
  { id: 'b', date: '2027-01-03', slides: 2, caption: 'Outra' },
];

test('data de hoje usa o fuso de São Paulo, não o UTC', () => {
  // 02:30 UTC de 3 jan ainda é 23:30 de 2 jan em São Paulo
  assert.equal(todayInSaoPaulo(new Date('2027-01-03T02:30:00Z')), '2027-01-02');
});

test('escolhe pelo id ou pelo dia, e devolve null quando não há nada hoje', () => {
  assert.equal(pickCarousel(sample, { today: '2027-01-03' }).id, 'b');
  assert.equal(pickCarousel(sample, { today: '2027-02-01' }), null);
  assert.equal(pickCarousel(sample, { id: 'a', today: 'x' }).id, 'a');
  assert.throws(() => pickCarousel(sample, { id: 'zzz', today: 'x' }), /não existe/);
});

test('monta as URLs dos slides com dois dígitos', () => {
  assert.deepEqual(slideUrls(sample[0], 'https://h/x'), ['https://h/x/a/01.jpg', 'https://h/x/a/02.jpg', 'https://h/x/a/03.jpg']);
});

test('reconhece post já publicado pela primeira linha da legenda', () => {
  assert.equal(captionKey(sample[0].caption), 'Primeira linha');
  assert.equal(alreadyPublished([{ caption: 'Primeira linha\noutra coisa' }], sample[0].caption), true);
  assert.equal(alreadyPublished([{ caption: 'Diferente' }, {}], sample[0].caption), false);
});

test('validação pega repetição, data ruim e limite do Instagram', () => {
  assert.deepEqual(validateSchedule(sample), []);
  const bad = [{ id: 'a', date: '2027-01-02', slides: 1, caption: '' }, { id: 'a', date: '2027-01-02', slides: 11, caption: 'x'.repeat(2300) }];
  const errors = validateSchedule(bad).join('|');
  assert.match(errors, /id repetido/);
  assert.match(errors, /data repetida/);
  assert.match(errors, /slides deve ser/);
  assert.match(errors, /acima de 2200/);
});

test('o calendário real passa na validação e todos os slides existem', () => {
  const entries = JSON.parse(readFileSync(new URL('../social/carrosseis/schedule.json', import.meta.url), 'utf8'));
  assert.deepEqual(validateSchedule(entries), []);
  for (const e of entries) {
    for (const url of slideUrls(e, new URL('../social/carrosseis', import.meta.url).href.replace(/\/$/, ''))) {
      readFileSync(new URL(url)); // lança se o arquivo não existir
    }
  }
});
