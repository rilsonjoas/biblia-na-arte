/**
 * Publica no Instagram (@artecristadiaria) o carrossel agendado para hoje
 * (dia de São Paulo) ou o `CAROUSEL_ID` pedido.
 *
 * Calendário: social/carrosseis/schedule.json. Imagens: social/carrosseis/<id>/NN.jpg,
 * servidas pelo raw.githubusercontent.com (a Meta baixa por URL pública, então
 * o arquivo precisa estar na `main`).
 *
 * Variáveis:
 *   INSTAGRAM_ACCESS_TOKEN, INSTAGRAM_ACCOUNT_ID — os mesmos da Pintura do Dia
 *   CAROUSEL_ID  — opcional: publica esse e ignora a data
 *   DRY_RUN=1    — só mostra o que faria, sem token e sem postar
 *
 * Idempotente: antes de publicar, lê os últimos posts da conta e não repete um
 * que já tenha a mesma primeira linha de legenda. Se o gatilho disparar duas
 * vezes, ou se alguém já tiver postado à mão, o segundo não duplica.
 */
import { readFileSync } from 'node:fs';
import { graphPost, waitForContainerReady } from './graph-api.mjs';
import { todayInSaoPaulo, validateSchedule, pickCarousel, slideUrls, alreadyPublished } from './carousel-schedule.mjs';

const IG_GRAPH_BASE = 'https://graph.instagram.com/v21.0';
const DRY_RUN = process.env.DRY_RUN === '1';
const entries = JSON.parse(readFileSync(new URL('../social/carrosseis/schedule.json', import.meta.url), 'utf8'));

const errors = validateSchedule(entries);
if (errors.length) {
  console.error('❌ Calendário inválido:\n- ' + errors.join('\n- '));
  process.exit(1);
}

const today = todayInSaoPaulo();
const entry = pickCarousel(entries, { id: process.env.CAROUSEL_ID || undefined, today });
if (!entry) {
  console.log(`ℹ️ Nenhum carrossel agendado para ${today}. Nada a fazer.`);
  process.exit(0);
}

const urls = slideUrls(entry);
console.log(`▶ Carrossel "${entry.id}" (${urls.length} slides), data do calendário ${entry.date}.`);
console.log('▶ Legenda:\n' + entry.caption);

if (DRY_RUN) {
  console.log('DRY_RUN: não publicado. Slides:\n' + urls.join('\n'));
  process.exit(0);
}

const token = process.env.INSTAGRAM_ACCESS_TOKEN;
const accountId = process.env.INSTAGRAM_ACCOUNT_ID;
if (!token || !accountId) {
  console.error('❌ INSTAGRAM_ACCESS_TOKEN e INSTAGRAM_ACCOUNT_ID são obrigatórios.');
  process.exit(1);
}

// Confere que cada slide está acessível antes de gastar chamadas da Meta.
for (const url of urls) {
  const res = await fetch(url, { method: 'HEAD' });
  if (!res.ok) {
    console.error(`❌ Slide inacessível (${res.status}): ${url}`);
    process.exit(1);
  }
}

const recentUrl = new URL(`${IG_GRAPH_BASE}/${accountId}/media`);
recentUrl.searchParams.set('fields', 'caption,timestamp');
recentUrl.searchParams.set('limit', '25');
recentUrl.searchParams.set('access_token', token);
const recent = await (await fetch(recentUrl)).json();
if (!Array.isArray(recent.data)) {
  console.error('❌ Não consegui ler os posts recentes: ' + JSON.stringify(recent));
  process.exit(1);
}
if (alreadyPublished(recent.data, entry.caption)) {
  console.log('✅ Já existe um post recente com essa legenda. Nada a fazer.');
  process.exit(0);
}

const log = (m) => console.log(m);
const children = [];
for (const [i, url] of urls.entries()) {
  console.log(`▶ Slide ${i + 1}/${urls.length}: criando item...`);
  const item = await graphPost(IG_GRAPH_BASE, `/${accountId}/media`, {
    image_url: url,
    is_carousel_item: 'true',
    access_token: token,
  }, { log });
  const ready = await waitForContainerReady(IG_GRAPH_BASE, item.id, token, 'status_code', { attempts: 15, delayMs: 2000 });
  if (!ready) console.log(`⚠️ Slide ${i + 1}: não confirmou FINISHED, seguindo mesmo assim.`);
  children.push(item.id);
}

console.log('▶ Criando o carrossel...');
const container = await graphPost(IG_GRAPH_BASE, `/${accountId}/media`, {
  media_type: 'CAROUSEL',
  children: children.join(','),
  caption: entry.caption,
  access_token: token,
}, { log });
await waitForContainerReady(IG_GRAPH_BASE, container.id, token, 'status_code', { attempts: 15, delayMs: 2000 });

console.log('▶ Publicando...');
const published = await graphPost(IG_GRAPH_BASE, `/${accountId}/media_publish`, {
  creation_id: container.id,
  access_token: token,
}, { log });
console.log(`✅ Carrossel "${entry.id}" publicado (id ${published.id}).`);
