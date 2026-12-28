import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pontuacao, resumo, montarRelatorio, primeiraLinha } from './metrics-report.mjs';

const posts = [
  { timestamp: '2026-12-01T10:00:00Z', caption: 'Bom\nresto', likes: 10, comments: 1, saved: 5, shares: 4, reach: 300 },
  { timestamp: '2026-12-02T10:00:00Z', caption: 'Fraco', likes: 3, comments: 0, saved: 0, shares: 0, reach: 100 },
  { timestamp: '2026-12-03T10:00:00Z', caption: 'Meio', likes: 8, comments: 0, saved: 1, shares: 0 },
];

test('salvar e compartilhar pesam mais que curtir', () => {
  assert.equal(pontuacao({ likes: 10, saved: 1 }), 13);
  assert.ok(pontuacao(posts[0]) > pontuacao(posts[2]));
});

test('resumo tira a média e ignora post sem alcance na média de alcance', () => {
  const r = resumo(posts);
  assert.equal(r.posts, 3);
  assert.equal(r.alcanceMedia, 200);
  assert.equal(resumo([{ likes: 1 }]).alcanceMedia, null);
});

test('relatório lista melhor primeiro e traz avisos', () => {
  const t = montarRelatorio({ conta: { username: 'x', followers_count: 851, media_count: 702 }, posts, contaInsights: { reach: 1000, naoSeguidoresPct: 40 }, geradoEm: '2026-12-28T00:00:00Z', avisos: ['falta permissão'] });
  assert.match(t, /Seguidores: 851/);
  assert.match(t, /não segue: 40%/);
  assert.ok(t.indexOf('Bom') < t.indexOf('Fraco'));
  assert.match(t, /falta permissão/);
});

test('primeiraLinha pula linhas vazias', () => assert.equal(primeiraLinha('\n\nOi\nx'), 'Oi'));
