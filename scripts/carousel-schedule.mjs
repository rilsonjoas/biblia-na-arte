/**
 * Lógica pura dos carrosséis agendados (@artecristadiaria).
 *
 * O calendário vive em `social/carrosseis/schedule.json`: uma entrada por
 * carrossel, com `date` (AAAA-MM-DD, dia em São Paulo), `slides` (quantidade;
 * os arquivos são `NN.jpg` na pasta do `id`) e a `caption` pronta.
 *
 * Separado do script que publica para poder ser testado sem rede.
 */

const RAW_BASE = 'https://raw.githubusercontent.com/rilsonjoas/biblia-na-arte/main/social/carrosseis';

/** Data de hoje em São Paulo no formato AAAA-MM-DD (fuso fixo, como a Pintura do Dia). */
export function todayInSaoPaulo(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(now);
}

/** Valida o calendário: ids únicos, datas válidas, 2 a 10 slides, legenda dentro do limite. */
export function validateSchedule(entries) {
  const errors = [];
  const ids = new Set();
  const dates = new Set();
  for (const e of entries) {
    if (!e.id || !/^[a-z0-9-]+$/.test(e.id)) errors.push(`id inválido: ${e.id}`);
    if (ids.has(e.id)) errors.push(`id repetido: ${e.id}`);
    ids.add(e.id);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(e.date ?? '')) errors.push(`${e.id}: data inválida (${e.date})`);
    if (dates.has(e.date)) errors.push(`${e.id}: data repetida (${e.date})`);
    dates.add(e.date);
    if (!Number.isInteger(e.slides) || e.slides < 2 || e.slides > 10) errors.push(`${e.id}: slides deve ser de 2 a 10`);
    if (!e.caption || e.caption.length > 2200) errors.push(`${e.id}: legenda vazia ou acima de 2200 caracteres`);
    if ((e.caption.match(/#\w/g) ?? []).length > 30) errors.push(`${e.id}: mais de 30 hashtags`);
  }
  return errors;
}

/** Escolhe o carrossel a publicar: o `id` pedido, ou o do dia. */
export function pickCarousel(entries, { id, today }) {
  if (id) {
    const found = entries.find((e) => e.id === id);
    if (!found) throw new Error(`carrossel "${id}" não existe no calendário`);
    return found;
  }
  return entries.find((e) => e.date === today) ?? null;
}

/** URLs públicas dos slides, em ordem. */
export function slideUrls(entry, base = RAW_BASE) {
  return Array.from({ length: entry.slides }, (_, i) => `${base}/${entry.id}/${String(i + 1).padStart(2, '0')}.jpg`);
}

/** Primeira linha da legenda: usada para reconhecer um post já publicado. */
export function captionKey(caption) {
  return caption.split('\n')[0].trim();
}

/** Já existe um post recente com a mesma primeira linha? */
export function alreadyPublished(recentMedia, caption) {
  const key = captionKey(caption);
  return recentMedia.some((m) => (m.caption ?? '').split('\n')[0].trim() === key);
}
