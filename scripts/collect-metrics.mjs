/**
 * Coleta as métricas do @artecristadiaria na Graph API do Instagram e
 * imprime um relatório em Markdown (stdout e, no Actions, o resumo da
 * execução). Só LÊ: não publica nada.
 *
 * Variáveis: INSTAGRAM_ACCESS_TOKEN, INSTAGRAM_ACCOUNT_ID, METRICS_LIMIT (padrão 30).
 * Se o token não tiver a permissão instagram_manage_insights, o relatório sai
 * só com curtidas e comentários e avisa o que faltou.
 */
import { appendFileSync, writeFileSync } from 'node:fs';
import { montarRelatorio } from './metrics-report.mjs';

const BASE = 'https://graph.instagram.com/v21.0';
const TOKEN = process.env.INSTAGRAM_ACCESS_TOKEN;
const ID = process.env.INSTAGRAM_ACCOUNT_ID;
const LIMIT = Number(process.env.METRICS_LIMIT ?? 30);
if (!TOKEN || !ID) {
  console.error('Faltam INSTAGRAM_ACCESS_TOKEN e/ou INSTAGRAM_ACCOUNT_ID.');
  process.exit(1);
}

async function get(path, params = {}) {
  const url = new URL(BASE + path);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  url.searchParams.set('access_token', TOKEN);
  const res = await fetch(url);
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body?.error?.message ?? `HTTP ${res.status}`);
  return body;
}

const avisos = [];

const conta = await get(`/${ID}`, { fields: 'username,followers_count,media_count' });
const lista = await get(`/${ID}/media`, {
  fields: 'id,caption,timestamp,media_type,permalink,like_count,comments_count',
  limit: String(LIMIT),
});

const posts = [];
for (const m of lista.data ?? []) {
  const p = { id: m.id, caption: m.caption, timestamp: m.timestamp, permalink: m.permalink,
    likes: m.like_count, comments: m.comments_count };
  try {
    const ins = await get(`/${m.id}/insights`, { metric: 'reach,saved,shares' });
    for (const x of ins.data ?? []) p[x.name === 'saved' ? 'saved' : x.name] = x.values?.[0]?.value;
  } catch (e) {
    if (!avisos.length) avisos.push(`Insights por post indisponíveis: ${e.message}`);
  }
  posts.push(p);
}

let contaInsights = null;
try {
  const since = Math.floor(Date.now() / 1000) - 30 * 86400;
  const until = Math.floor(Date.now() / 1000);
  const total = await get(`/${ID}/insights`, { metric: 'reach', period: 'day', metric_type: 'total_value', since: String(since), until: String(until) });
  const reach = total.data?.[0]?.total_value?.value;
  const quebra = await get(`/${ID}/insights`, { metric: 'reach', period: 'day', metric_type: 'total_value', breakdown: 'follow_type', since: String(since), until: String(until) });
  const partes = quebra.data?.[0]?.total_value?.breakdowns?.[0]?.results ?? [];
  const nao = partes.find((r) => /NON_FOLLOWER/i.test(r.dimension_values?.[0]))?.value;
  contaInsights = { reach, naoSeguidoresPct: reach && nao != null ? Math.round((nao / reach) * 100) : null };
} catch (e) {
  avisos.push(`Insights da conta indisponíveis: ${e.message}`);
}

const relatorio = montarRelatorio({ conta, posts, contaInsights, geradoEm: new Date().toISOString(), avisos });
console.log(relatorio);
writeFileSync('metricas.md', relatorio);
writeFileSync('metricas.json', JSON.stringify({ conta, posts, contaInsights }, null, 2));
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, relatorio);
