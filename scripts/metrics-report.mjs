/**
 * Lógica pura do relatório de métricas do @artecristadiaria.
 * Sem rede: recebe os posts já com os números e devolve o texto.
 * O coletor (collect-metrics.mjs) busca os dados na Graph API.
 */

const soma = (xs) => xs.reduce((a, b) => a + b, 0);

/** Pontuação que reflete o que o Instagram usa para recomendar a não seguidores. */
export function pontuacao(p) {
  return (p.saved ?? 0) * 3 + (p.shares ?? 0) * 3 + (p.comments ?? 0) * 2 + (p.likes ?? 0);
}

export function primeiraLinha(legenda = '') {
  return String(legenda).split('\n').find((l) => l.trim())?.trim().slice(0, 90) ?? '';
}

export function resumo(posts) {
  const comAlcance = posts.filter((p) => typeof p.reach === 'number');
  const media = (campo) =>
    posts.length ? Math.round(soma(posts.map((p) => p[campo] ?? 0)) / posts.length) : 0;
  return {
    posts: posts.length,
    curtidasMedia: media('likes'),
    comentariosMedia: media('comments'),
    salvamentosMedia: media('saved'),
    compartilhamentosMedia: media('shares'),
    alcanceMedia: comAlcance.length
      ? Math.round(soma(comAlcance.map((p) => p.reach)) / comAlcance.length)
      : null,
  };
}

function linhaPost(p) {
  const d = String(p.timestamp ?? '').slice(0, 10);
  return `| ${d} | ${p.likes ?? '-'} | ${p.comments ?? '-'} | ${p.saved ?? '-'} | ${p.shares ?? '-'} | ${p.reach ?? '-'} | ${primeiraLinha(p.caption)} |`;
}

export function montarRelatorio({ conta, posts, contaInsights, geradoEm, avisos = [] }) {
  const ordenados = [...posts].sort((a, b) => pontuacao(b) - pontuacao(a));
  const r = resumo(posts);
  const cab = '| Data | Curtidas | Coment. | Salvos | Compart. | Alcance | Primeira linha |\n|---|---|---|---|---|---|---|';
  const out = [];
  out.push(`# Métricas @${conta.username ?? 'artecristadiaria'} (${geradoEm.slice(0, 10)})`);
  out.push('');
  out.push(`Seguidores: ${conta.followers_count ?? '?'} · Posts: ${conta.media_count ?? '?'}`);
  if (contaInsights?.reach != null) out.push(`Alcance da conta (30 dias): ${contaInsights.reach}`);
  if (contaInsights?.naoSeguidoresPct != null)
    out.push(`Alcance vindo de quem não segue: ${contaInsights.naoSeguidoresPct}%`);
  out.push('');
  out.push(`## Média dos últimos ${r.posts} posts`);
  out.push(`Curtidas ${r.curtidasMedia} · Comentários ${r.comentariosMedia} · Salvamentos ${r.salvamentosMedia} · Compartilhamentos ${r.compartilhamentosMedia} · Alcance ${r.alcanceMedia ?? 'indisponível'}`);
  out.push('');
  out.push('## Os 5 melhores (peso: salvar e compartilhar valem 3, comentar 2, curtir 1)');
  out.push(cab);
  ordenados.slice(0, 5).forEach((p) => out.push(linhaPost(p)));
  out.push('');
  out.push('## Os 5 piores');
  out.push(cab);
  ordenados.slice(-5).reverse().forEach((p) => out.push(linhaPost(p)));
  if (avisos.length) {
    out.push('');
    out.push('## Avisos');
    avisos.forEach((a) => out.push(`- ${a}`));
  }
  return out.join('\n') + '\n';
}
