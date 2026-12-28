# Runbook — Bíblia na Arte

> Procedimentos operacionais específicos deste projeto. Pra recuperação de
> desastre no VPS (clone, `.env`, containers, DNS, restore de backup),
> ver `hetzner-infra/RECUPERACAO.md` — não duplicado aqui.

## Pipeline de dados (curadoria → produção)

Esse fluxo é o que torna este projeto diferente de qualquer outro do
cluster: o catálogo inteiro nasce de notas do Obsidian, não de um painel
admin. Roda do **desktop do Rilson**, nunca em CI — o vault não existe no
servidor nem no repo.

```bash
# 1. Curadoria: editar/criar notas em "10 - Arte e literatura/Pinturas"
#    no vault Obsidian. Ver checklist em ROADMAP.md § "Qualidade de
#    Conteúdo" antes de publicar obra nova.

# 2. Export: lê o vault, converte imagem pra WebP (1600px, qualidade 82),
#    escreve web/public/images/ + server/scripts/vault-export.json
pnpm --filter server export:vault

# 3. Conferir localmente antes de mandar pra produção
pnpm --filter web dev   # olhar as obras novas/alteradas em localhost

# 4. Deploy do código (se mudou algo em web/ ou server/): o push pro main
#    dispara o CI (testes + build) e, **se os 6 passos passarem**, o job
#    `deploy` (git pull + make deploy service=biblia-na-arte, que builda as
#    imagens no próprio VPS). Não há mais push no GHCR (removido 2026-09-27,
#    nunca foi usado).
#    ATENÇÃO até 01/10/2026: cota de LFS estourada, não commitar imagem
#    nova (ver "Cota de banda do Git LFS").

# 4b. ATUALIZAR O CATÁLOGO A PARTIR DO VAULT, EM UM COMANDO (ADR 008). No computador onde
#     está o vault, num clone do repositório. Preparo (uma vez):
#       GIT_LFS_SKIP_SMUDGE=1 git clone git@github.com:rilsonjoas/biblia-na-arte.git ~/Projetos/biblia-na-arte
#       (SKIP_SMUDGE: o exportador regenera todas as imagens; baixar as ~1000 do LFS só gasta cota.)
#       cd ~/Projetos/biblia-na-arte && pnpm install
#     Uso, sempre que o vault mudar:
#       scripts/publicar-catalogo.sh
#     Ele cria a branch dados/AAAA-MM-DD, exporta o vault (preservando createdAt), compara
#     com o export anterior, fecha os redirecionamentos de mesmo título, regenera o sitemap,
#     mostra o resumo e PERGUNTA antes de commitar, dar push e abrir o PR. Se sobrar obra que
#     sumiu sem explicação, ele para e diz o que fazer (removed-slugs.json, `direitos:` na
#     nota ou slug-redirects.json). Depois: mesclar o PR, ler o ensaio no log do deploy e rodar
#     o workflow "Reseed do catálogo". Imagens de slugs aposentados saem do repositório no
#     mesmo PR (o diretório de imagens é 100% derivado do export).
#
# ATENÇÃO (ADR 008): o reseed agora é em dois tempos. O job `deploy` roda o ENSAIO sozinho
#    quando vault-export.json, slug-redirects.json ou removed-slugs.json mudam (relatório no
#    log do job); gravar é o workflow manual "Reseed do catálogo" (Actions → Run workflow →
#    GRAVAR). O comando abaixo só é necessário fora desse fluxo (reparo).
#
# 5. Seed dos dados no Postgres de produção — via SSH, container one-off
#    na proxy-network (não roda local contra prod). Espera o job `deploy` do "CI"
#    (dispara sozinho no push) terminar primeiro — reseed usa o código já
#    deployado (schema/queries.ts precisam bater com as colunas do seed).
ssh narniano@debian13-4gb-narniano
cd /opt/biblia-na-arte
docker run --rm --network proxy-network \
  --env-file server/.env \
  -e NODE_ENV=development -e CI=true \
  -v $(pwd):/app -w /app \
  node:22-alpine sh -c "corepack enable && pnpm install --frozen-lockfile --filter server && pnpm --filter server db:seed"
# NODE_ENV=development é necessário só pra tsx instalar certo — não afeta
# o app rodando (containers biblianaarte-api/web seguem com NODE_ENV real).
#
# NÃO adicionar de volta "--config.dangerously-allow-all-builds=true"
# (achado 2026-08-23, REVERTIDO 2026-09-03) — aquela flag resolvia
# ERR_PNPM_IGNORED_BUILDS especificamente no pnpm 11.x, versão que o
# comando pegava sem querer por não fixar nenhuma (corepack sempre baixava
# "latest"). Agora que `package.json` tem `packageManager: "pnpm@10.30.1"`
# fixando a versão de verdade, essa flag CONFLITA com o
# `onlyBuiltDependencies` do `pnpm-workspace.yaml`
# (ERR_PNPM_CONFIG_CONFLICT_BUILT_DEPENDENCIES: "Cannot have both
# neverBuiltDependencies and onlyBuiltDependencies") — o
# `onlyBuiltDependencies` já existente (esbuild/sharp/@swc/core) resolve
# sozinho com a versão fixada, sem precisar de flag nenhuma.
#
# ⚠️ Esse comando escreve DIRETO no checkout do VPS (`-v $(pwd):/app`
# monta o diretório de verdade, não uma cópia) — se der erro no meio do
# `pnpm install`, pode deixar `pnpm-workspace.yaml`/`node_modules`
# modificados localmente ali, o que trava o PRÓXIMO `git pull --ff-only`
# (do humano ou do job `deploy` do "CI" automático) até alguém rodar
# `git checkout -- pnpm-workspace.yaml` manualmente. Se o reseed falhar,
# conferir `git status` em `/opt/biblia-na-arte` antes de tentar de novo.

# 5a. ENSAIO ANTES DE QUALQUER RESEED REAL (ADR 007). Mesmo comando do passo 5, com
#     `-e DRY_RUN=1`: faz o reseed inteiro DENTRO de uma transação, imprime o relatório
#     e DESFAZ. Nada é gravado. Relatório: obras novas, obras removidas (ativas e
#     inativas), linhas do histórico da Pintura do Dia remapeadas, redirecionamentos.
#
#     Se o ensaio ABORTAR com "N obra(s) ativa(s) sumiriam do site sem explicação", é a
#     trava funcionando: aquele slug existe no banco, não está no export e ninguém
#     decidiu o que fazer. Duas saídas, ambas em server/scripts/ e revisadas em PR:
#       - o slug MUDOU (nota renomeada, artista corrigido): "antigo": "novo" em
#         slug-redirects.json (o destino tem que estar no export; cadeia A→B→C é
#         achatada; ciclo e slug vivo como origem são recusados);
#       - a obra saiu DE PROPÓSITO (ex.: direitos autorais): o slug em removed-slugs.json.
#     Para achar o par de cada slug que sumiu: o mesmo título no export velho e no novo
#     (cuidado com atribuição corrigida, ex.: Jan Bruegel → Pieter Bruegel).
#
# 5b. ENSAIO GERAL (obrigatório antes do PRIMEIRO reseed com redirecionamentos, e sempre
#     que o reseed mudar). Num Postgres descartável (docker run ... --tmpfs):
#       1. dump de produção SEM o conteúdo de users e submissions (senhas e e-mails):
#          pg_dump -Fc --no-owner --no-privileges \
#            --exclude-table-data=users --exclude-table-data=submissions
#       2. pg_restore e `pnpm --filter server db:migrate` (aplica as migrations pendentes,
#          como o deploy faria);
#       3. DRY_RUN SEM o mapa (tem que abortar listando os slugs) e COM o mapa;
#       4. reseed de verdade; checar pela API real (app.inject): slug antigo e UUID antigo
#          dão 200 com a obra nova, obras vivas seguem vivas, obras de artistas excluídos
#          dão 404, histórico da Pintura do Dia preservado (linhas remapeadas, nenhuma
#          perdida sem motivo), IDs das obras não renomeadas idênticos;
#       5. rodar o reseed de novo: 0 novas, 0 removidas (idempotente).
#     Apagar o dump no fim. Resultado do ensaio de 2026-10-12 em docs/adr/007-*.md.
#
#     ATENÇÃO, efeito colateral conhecido: o reseed grava `created_at` a partir da data
#     de criação do ARQUIVO da nota. Notas regravadas por edição ganham data nova e a
#     ordenação "Mais Recentes" (listagens e busca) é reembaralhada para elas.

# 5c. ENSAIO DO PRÓPRIO SCRIPT DE RESEED (scripts/reseed-if-data-changed.sh), sempre que ele
#     mudar. Sem tocar na produção: Postgres descartável (docker run --tmpfs, porta livre),
#     um container qualquer com healthcheck fingindo ser a API, clone do repo em disco
#     (não em /tmp), migrations aplicadas, e as variáveis RESEED_NETWORK=host,
#     RESEED_API_CONTAINER=<container fake>, RESEED_ENV_FILE. Cenários validados em
#     2026-10-12: `dry` sem mudança de dados (nada a ensaiar); `dry` com RESEED_FORCE=1
#     (relatório, banco intacto); `apply` (grava 1084 obras); `apply` de novo (0 novas);
#     export sem uma obra ativa (trava aborta no `dry` e no `apply`, banco intacto).

# 6. Sitemap (se mudou quantidade de páginas indexáveis)
pnpm --filter server sitemap:generate
```

### Gotchas já vividos (não repetir)

- **`git-lfs` precisa estar instalado ANTES do clone**, no desktop e no
  VPS. Sem isso, toda imagem vira um ponteiro de texto de ~130 bytes em
  vez do binário — quebra a exibição de **todas** as pinturas
  silenciosamente (incidente real, 16/08). `sudo apt install git-lfs`
  (ou `dnf` fora do Debian) antes de clonar.
- **`rsync -az --delete` do repo local pro VPS apaga `server/.env`** — o
  arquivo só existe no VPS, nunca no repo local, e `--delete` espelha o
  destino igual à origem. Sempre `--exclude='.env'` explícito nesse
  rsync. Os containers já rodando não caem na hora (Compose só lê
  `env_file` na criação, não em restart), mas o próximo `docker compose
  up` sem o `.env` recriado vai falhar.
- **Migration e `functions.sql`/`data-fixes.sql` RODAM SOZINHOS no boot**
  (`server.ts` → `runMigrations()`) — confirmado ao vivo 2026-08-23 (2
  migrations novas + `functions.sql` atualizado aplicaram sozinhos no
  restart do job `deploy` do "CI", sem passo manual). Achado antigo (0001,
  16/08) que dizia o contrário está desatualizado — foi corrigido depois
  daquele incidente, exatamente pra nunca mais precisar de passo manual
  aqui. O que **continua** manual: o **seed** (dado, não schema — rodar
  em todo boot re-inseriria/duplicaria, por isso é deliberadamente um
  passo à parte, ver item 5 acima).
- **Função SQL com lista de coluna escrita à mão esquece coluna nova
  fácil** (achado 2026-08-23): `search_artworks()` em `functions.sql` +
  o wrapper em `queries.ts` (`SELECT` explícito de `search_artworks(...)`)
  listam cada coluna por fora — ao adicionar campo no `schema.ts`,
  `GET /artworks/:id` pega sozinho (Drizzle `select()` sem lista pega
  tudo), mas `GET /artworks/search` fica pra trás em silêncio até
  alguém notar campo faltando. Checklist ao adicionar coluna: `schema.ts`
  → migration → `export-vault-data.ts`/`import-seed-data.ts` →
  `response.schema.ts` → **`functions.sql` + `queries.ts` (search)** →
  frontend `types/index.ts` + UI.
- **`git commit --amend` + `--force-with-lease` depois que o "Deploy
  VPS" já rodou trava o próximo deploy** (achado real 2026-09-08): CI
  falhou (CVE "high" achada só na hora), corrigido local com
  `--amend`, force-pushed — mas o job `deploy` já tinha rodado em
  paralelo no push anterior e tinha feito `git pull --ff-only` com
  sucesso no checkout de `/opt/biblia-na-arte`, deixando-o num commit
  que não existe mais no histórico reescrito. Próximo `git pull
  --ff-only` do job `deploy` do "CI" falha com "Not possible to fast-forward"
  — branches divergentes, não uma continuação linear. Site não caiu
  (containers seguem rodando o código antigo), só o deploy trava.
  Resolvido com `git fetch origin main && git reset --hard
  origin/main` no checkout (`/opt/biblia-na-arte` é só destino de
  deploy, sem trabalho local que valha preservar — confirmar `git
  status` antes mesmo assim), seguido de `gh run rerun` no job que
  falhou. Lição: depois de um `--amend`+force-push num commit que já
  foi pro `main`, sempre checar se o job `deploy` do "CI" daquele push
  específico já rodou (`gh run list`) antes de assumir que o próximo
  push vai resolver sozinho.

- **`rsync` direto pro checkout do VPS antes de commitar/pushar trava o
  próximo `git pull` do job `deploy` do "CI"** (achado real, 2026-09-19): pra
  rodar o seed (passo 5) sem esperar o deploy de código, copiei
  `vault-export.json` + `web/public/images/` direto pro
  `/opt/biblia-na-arte` via `rsync`, sem passar por git. O seed funcionou
  (lê arquivo local, não liga pra git), mas isso deixou o checkout do VPS
  com mudanças locais/arquivos não rastreados; quando o commit normal foi
  pushado depois, o job `deploy` do "CI" falhou em `git pull` ("your local
  changes would be overwritten"). Resolvido com `git checkout --
  <arquivos> && git clean -fd web/public/images/` no VPS (escopado só
  nesses dois caminhos, sem tocar `.env`/`.pnpm-store`) seguido de
  `gh run rerun --failed`. **Ordem certa, sempre**: `export:vault` local
  → commit → push (dispara o CI, que encadeia o `deploy`, que já atualiza o
  checkout do VPS via `git pull`) → **depois** SSH pro VPS rodar o
  `docker run` do seed (passo 5). Nunca usar `rsync` pra "adiantar" o
  seed antes do push — o próprio passo 5 do runbook já supõe que o
  checkout está limpo e no commit certo quando ele roda.

### Cota de banda do Git LFS (incidente 2026-09-27)

- **O que aconteceu:** e-mail do GitHub, "You have used 100% of the Git
  LFS bandwidth", 10 GB de 10 GB no ciclo. A conta inteira fica sem LFS
  até o próximo ciclo. Texto da documentação do GitHub: *"Git LFS support
  is disabled on your account until the next month."*
- **Causa:** o `ci.yml` tinha `lfs: true` no checkout dos 3 jobs (`ci`,
  `docker-api`, `docker-web`). O repo tem 1.104 arquivos em LFS, ~228 MB,
  quase tudo em `web/public/images`. Cada job baixava tudo: **~680 MB por
  push**, e 10 GB acabam em ~15 pushes (setembro teve 83 execuções de
  CI). Download do Actions conta na cota. Documentação do GitHub: *"If
  GitHub Actions downloads a 500 MB file that is tracked with Git LFS, it
  will use 500 MB of the repository owner's bandwidth."*
- **Por que era desperdício puro:** nenhum dos 3 jobs usa as imagens.
  - Os testes geram os próprios arquivos (`image-processing.test.ts`).
  - O build do web só copia `web/public` para `dist`.
  - `server/Dockerfile` nem copia `web/`.
  - A imagem `ghcr.io/.../biblianaarte-web` que o `docker-web` publica
    **não é usada**: o VPS builda do próprio checkout em
    `/opt/biblia-na-arte` (`build: context:` no compose do
    `hetzner-infra`), então a imagem do GHCR não tem uso.
- **Correção:** `lfs: false` nos 3 checkouts e `GIT_LFS_SKIP_SMUDGE: '1'`
  no `env` do workflow. O gasto do CI com LFS vai a zero.
- **O que ainda gasta cota (pouco, e é necessário):** o `git pull` do
  o `deploy` baixa só os objetos LFS **novos** de cada push, ou seja,
  as pinturas de um lote novo do export. Clones novos (desktop ou VPS)
  baixam tudo.
- **Enquanto a cota estiver estourada:** não commitar lote novo de
  imagens. O `git pull` do VPS precisaria baixar os objetos LFS novos e
  falharia (`filter.lfs.required=true` no checkout), travando o deploy.
  Commit sem imagem nova passa normalmente.
- **Regra daqui pra frente:** workflow novo começa com `lfs: false`.
  `lfs: true` só com justificativa escrita de qual passo lê o binário.
  Ver checklist em `hetzner-infra/PADRAO-DE-ENGENHARIA.md`.
- **Jobs `docker-api` e `docker-web` removidos (mesmo dia, decisão do
  Rilson):** publicavam no GHCR imagens que ninguém usava. Conferido antes
  de remover: o `deploy.yml` é independente do CI; `make deploy` é
  `compose up -d --build`; o compose do VPS não tem `image:` do GHCR; as
  imagens rodando são as buildadas localmente; o repo não tem tag `v*`; e
  nada no repo nem no `hetzner-infra` referencia essas imagens. O CI ficou
  com um job só e sem `packages: write`. As imagens antigas continuam no
  GHCR, sem uso, e podem ser apagadas.
- **Quando a cota volta:** *"Usage resets on the first of the next
  month"* (documentação do GitHub), ou seja, 01/10/2026. Até lá, não
  clonar o repo de novo (desktop ou VPS), porque as imagens chegariam como
  ponteiros de texto.

### O workflow "Deploy VPS" não existe mais (2026-09-27)

Era um workflow separado, disparado pelo mesmo push em **paralelo** ao CI.
O resultado era uma leitura perigosa: o GitHub mostrava
`Deploy VPS ✅` ao lado de `CI ❌`, e "deploy com sucesso" ao lado de
"teste vermelho" é exatamente o que ninguém deveria inferir. Pior: o
código ia pro ar mesmo com os 6 passos reprovados.

Agora está tudo em `.github/workflows/ci.yml`, com o `deploy` tendo
`needs: ci` e `if: github.event_name == 'push'`. Três consequências:

- **Falha de teste impede deploy.** Não é mais "acho que passou": o job
  nem chega a começar.
- **Uma barra só** em vez de duas, o que elimina a leitura ambígua.
- **Em pull_request o `deploy` não roda** — não existe VPS para o PR. É
  o que o `if` garante, e é o motivo de ele ser explícito em vez de
  herdado.

O nome antigo ainda aparece em incidentes antigos deste arquivo e no
`hetzner-infra/INCIDENTES.md`; aquelas narrativas são registro do que
aconteceu na data e ficaram como estavam. Onde o texto era instrução
operacional, foi atualizado.

Se um dia o `deploy` precisar rodar sem passar por testes, isso é uma
decisão explícita — e o lugar de escrever isso é este arquivo, não um
`if:` silencioso no workflow.

## Threads: "Media Not Found" ao publicar (2026-09-18 e 2026-09-27)

- **Sintoma:** "Publicar Pintura do Dia" vermelho com `threads_publish
  falhou (400)`, `error_subcode 4279009`, "The media with id … cannot be
  found". O Instagram publica normalmente na mesma execução.
- **Causa:** o container do Threads respondeu `FINISHED` e o publish, 0,1s
  depois, não achou a mídia. Documentação da Meta
  (developers.facebook.com/docs/threads/posts): *"It is recommended to
  wait on average 30 seconds before publishing a Threads media container
  to give our server enough time to fully process the upload."* A Meta
  marca o erro como `is_transient: false`, então o retry não entrava.
- **Correção (2026-09-27):** espera mínima de 30s entre criar o container e
  publicar, e o subcode 4279009 passou a ser retentado (5 tentativas de 5s).
  O Threads roda em paralelo ao Instagram, então o post do Instagram não
  atrasa. **Em 2026-09-27 essa lógica foi extraída para
  `scripts/graph-api.mjs`** e coberta por 21 testes — a decisão
  "transitório ou permanente?" é o que mais já errou aqui, e era a única
  parte sem teste. Se for mexer em retry, o lugar é `graph-api.mjs`
  (`isGraphErrorTransient`), não o `post-daily-social.mjs`.
- **Repor o post do dia só no Threads:** `gh workflow run
  post-daily-social.yml -f platforms=threads`. Foi feito em 27/09.

## Instagram: "media is not ready" no media_publish (2026-10-01)

- **Sintoma:** "Publicar Pintura do Dia" vermelho com `Graph API
  /…/media_publish falhou (400)`, `code 9007`, `error_subcode 2207027`,
  "The media is not ready for publishing, please wait for a moment". O
  Threads publica normalmente na mesma execução (o contrário do caso acima).
- **Causa:** mesma corrida do Threads, no outro lado. No log, "Aguardando
  processamento" e "Publicando" ficaram 0,26s um do outro; com 5 consultas de
  2s, um container sem `FINISHED` teria levado ~10s. Ou seja, o poll leu
  `FINISHED` e o publish ainda foi recusado. Isso é inferência pelos tempos,
  o status do container não foi consultado na hora. A Meta marca o erro como
  `is_transient: false`, então o `graphPost` abortou na primeira tentativa.
  Os runs de 28/09 a 30/09 passaram; foi a primeira ocorrência.
- **Correção (2026-10-01):** o subcode 2207027 entrou em `isGraphErrorTransient`
  (`scripts/graph-api.mjs`), com teste. Dá até 5 tentativas de 5s (~25s) no
  `media_publish`. **Não** foi adicionada espera mínima fixa antes do publish
  do Instagram, para não atrasar todo dia por uma falha ocasional. Se o
  2207027 voltar mesmo com o retry, reavaliar.
- **Repor o post do dia só no Instagram:** `gh workflow run
  post-daily-social.yml -f platforms=instagram`. Foi feito em 01/10.

## Renovar o token do Threads ou do Instagram (60 dias)

Os tokens long-lived duram 60 dias. Quando o post falha com `OAuthException code 190`, olhe o `error_subcode` antes de
regerar nada (ver "Threads"/"Instagram" acima e `docs/ROADMAP.md`, seção "Publicação automática"). Para renovar de propósito,
**no seu terminal, nunca no chat**:

```
node scripts/renew-token.mjs threads      # ou: instagram
```

Ele pede o token (sem eco), confere de quem é (`/me`), renova pelo endpoint de refresh (só precisa do token, que tem de estar
válido e com mais de 24 h) e grava `THREADS_ACCESS_TOKEN` / `INSTAGRAM_ACCESS_TOKEN` com `gh secret set`. Se o refresh recusar
(token curto gerado no painel do app da Meta, ou já vencido), ele pede o App Secret (sem eco) e troca por um long-lived. Se o
token já venceu e a Meta recusar a troca, gere um novo no painel do app e rode de novo. `--dry-run` faz tudo menos gravar.
Depois de gravar, confira: `gh secret list --repo rilsonjoas/biblia-na-arte` (data nova) e o post do dia seguinte.

**Datas de referência (conferidas em 27/12/2026):** `INSTAGRAM_ACCESS_TOKEN` regravado em 28/11/2026, então vence por volta de
**27/01/2027**: renovar até meados de janeiro (os carrosséis de 30/01 em diante dependem disso). O `gh secret list` mostra só a data
de gravação; o vencimento real não é legível. O workflow `check-tokens.yml` roda todo dia às 08:00 UTC e fica vermelho se o token
estiver morto, mas **não avisa antes de vencer**. Threads está fora da publicação diária desde 20/12/2026.

## Carrosséis do Instagram (publicação agendada)

Além da Pintura do Dia (08:13), a conta publica carrosséis às **19:00 de São Paulo**, sem ninguém apertar nada.

**Como funciona**
1. O calendário é `social/carrosseis/schedule.json`: uma entrada por carrossel, com `id`, `date` (AAAA-MM-DD, dia em São Paulo),
   `slides` (quantidade) e `caption` (legenda pronta, até 2200 caracteres).
2. As imagens ficam em `social/carrosseis/<id>/01.jpg`, `02.jpg`... (1080 x 1350, JPEG). Não usam Git LFS: o `.gitattributes`
   desliga o filtro só nesse caminho, porque a Meta baixa a imagem por URL pública (`raw.githubusercontent.com`, branch `main`) e o
   LFS serviria só um ponteiro de texto.
3. Um cron na VPS (`0 22 * * *` UTC = 19:00 em São Paulo) roda `/opt/biblia-na-arte/scripts/trigger-carousel.sh`, que dispara o
   workflow `post-carousel.yml` pela API. O script `scripts/post-carousel.mjs` escolhe o carrossel com `date` igual a hoje e publica.
4. Dia sem carrossel: o workflow termina verde sem fazer nada.
5. Antes de postar, o script confere se os slides respondem e se já existe um post recente com a **mesma primeira linha de legenda**
   (se existir, não duplica). Por isso, **nunca repita a primeira linha de legenda entre dois carrosséis**.

**Rotinas**
- **Mudar a data ou a legenda de um carrossel:** editar `date`/`caption` no `schedule.json`, abrir PR, mesclar na `main`. Vale o que
  estiver na `main`. Duas entradas não podem ter a mesma data (o teste e o script recusam).
- **Adicionar um carrossel novo:** gerar os slides 1080 x 1350, salvar como JPEG em `social/carrosseis/<id>/NN.jpg` (`id` só com
  minúsculas, números e hífen), acrescentar a entrada no `schedule.json`, rodar `pnpm test:scripts` (valida o calendário e a existência
  dos arquivos), PR, merge. Os slides precisam estar na `main` **antes das 19h do dia**.
- **Testar sem postar:** `gh workflow run post-carousel.yml --repo rilsonjoas/biblia-na-arte -f id=<id> -f dry_run=true`.
  Localmente: `DRY_RUN=1 CAROUSEL_ID=<id> node scripts/post-carousel.mjs`.
- **Publicar um carrossel agora, fora do dia:** `gh workflow run post-carousel.yml --repo rilsonjoas/biblia-na-arte -f id=<id> -f dry_run=false`.
  Foi assim que a Natividade saiu em 27/12/2026. Depois, ajuste a `date` dele para o dia em que saiu (a checagem de duplicata já
  protege de um segundo post, mas o calendário deve refletir a realidade).
- **Pular um dia ou cancelar:** tire a entrada do `schedule.json` (ou mude a `date`) e mescle na `main` antes das 19h.
- **Ver se rodou:** `gh run list --repo rilsonjoas/biblia-na-arte --workflow post-carousel.yml --limit 5`, ou
  `ssh narniano@debian13-4gb-narniano cat /opt/biblia-na-arte/logs/trigger-carousel-status.log` (só diz se o gatilho foi aceito).
- **Desligar tudo:** `crontab -e` na VPS e apagar a linha do `trigger-carousel.sh`.

**Se um dia falhar**
- `Slide inacessível`: o JPEG não está na `main` ou o caminho/`id` está errado.
- `OAuthException code 190`: token vencido. Ver a seção de renovação acima. O carrossel do dia **não** é reposto sozinho: depois de
  renovar, publique-o com a rotina "publicar agora".
- `media is not ready` ou erro transitório: o script já retenta; se falhar mesmo assim, rode de novo o workflow com o `id`.
- A VPS fora do ar: o cron não dispara. Dispare à mão com `gh workflow run post-carousel.yml` (sem `id` publica o do dia).

**Estado em 27/12/2026:** 22 carrosséis agendados, de 27/12/2026 (Natividade, já publicada) a 28/03/2027 (túmulo vazio). Primeira
execução automática real: sábado 02/01/2027, 19h. Os fechos de versículo são copiados da ACF; a nota
`12 - Redes sociais/Arte Cristã Diária/05 - Calendário de teste dos carrosséis.md` do cofre guarda as pendências de conferência de
datas e atribuições de cada obra.

## Testes dos scripts de publicação

`scripts/` **não é pacote do pnpm workspace** (o `pnpm-workspace.yaml`
lista só `web` e `server/`), então `pnpm -r test` nunca cobriu esse
diretório. Desde 2026-09-27 a raiz tem `test:scripts`
(`node --test "scripts/*.test.mjs"`) e o `pnpm test` da raiz já chama —
antes disso, o único caminho do projeto que publica em conta de produção
rodava sem nenhum teste no CI.

| arquivo | estado |
|---|---|
| `social-caption.mjs` | coberto (montagem de legenda) |
| `graph-api.mjs` | coberto (retry, poll de container, `PLATFORMS`) |
| `post-daily-social.mjs` | orquestrador, sem teste próprio — o risco está nos módulos |
| `token-renewal.mjs` | coberto (URLs de refresh/troca e leitura da resposta da Meta) |
| `renew-token.mjs` | script interativo, sem teste automatizado: a leitura sem eco foi conferida num terminal falso e o caminho de erro com token inválido; o fluxo completo só roda com token real |

Rodar só os de script, que é bem mais rápido que a suíte toda:
`pnpm test:scripts`.

**Não usar `node --check` no `lint-staged` para isso.** Com vários
arquivos ele retorna 0 mesmo quando um deles está quebrado — só verifica
o primeiro. A decisão e o porquê estão no registro de 2026-09-27.

## Diagnóstico rápido — sintoma → causa provável

| Sintoma | Causa provável | Onde checar |
|---|---|---|
| Imagem quebrada (ícone de arquivo, não a pintura) | `git-lfs` não instalado no VPS, ou obra excluída da auditoria de copyright | `docker exec` no container, ver se o arquivo é ponteiro de texto (~130 bytes) ou binário real; conferir `AUDITORIA-COPYRIGHT.md` |
| `GET /api/v1/artworks` retorna `internal_error` | Coluna nova no schema sem migration correspondente gerada (`db:generate` esquecido) | Conferir `server/src/db/migrations/`; migration em si roda sozinha no boot, só falta ela existir |
| `GET /artworks/:id` mostra campo novo certo mas `GET /artworks/search` devolve `null` | `functions.sql`/`queries.ts` (search) não atualizados com a coluna nova | Ver achado 2026-08-23 acima — checklist de onde atualizar |
| Obra nova não aparece no site depois do export | Seed não rodou em produção, ou `autor` bate em `UNKNOWN_AUTHOR_VALUES` sem estar no `ALLOWED_UNKNOWN_AUTHOR_FILENAMES` | Rodar `export:vault` local e checar o log de `skipped` no console |
| Duas obras com a mesma imagem | Colisão de slug (mesmo artista+título, ano igual ou ausente) | Log `⚠️ Slug duplicado desambiguado` do `export:vault`; preencher `ano` na nota mais recente ajuda o dedupe |
| Busca não acha nada com filtro sem texto | Regressão específica já documentada — ver `Search.tsx` / achado 22/08 no ROADMAP | `ROADMAP.md` § "Buscar artista no /busca" |
| CI falha no checkout, ou o `deploy` falha no `git pull` com erro de LFS / "bandwidth" | Cota de banda do Git LFS estourada (LFS desligado na conta até o próximo ciclo) | GitHub → Settings → Billing → Git LFS; ver "Cota de banda do Git LFS" acima |
| "Publicar Pintura do Dia" vermelho só no Threads, subcode 4279009 | Publicou antes do container terminar de processar | Ver "Threads: Media Not Found" acima; repor com `-f platforms=threads` |
| "Publicar Pintura do Dia" vermelho só no Instagram, subcode 2207027 | `media_publish` chamado antes da mídia ficar pronta | Ver "Instagram: media is not ready" acima; repor com `-f platforms=instagram` |
| Site fora do ar mas `docker ps` mostra tudo `healthy` | Provavelmente não é este projeto — ver `hetzner-infra/RECUPERACAO.md` | Health checks: `/health`, `/health/live`, `/health/ready` |

## Onde cada coisa mora

- **Vault (fonte da curadoria)**: só no desktop do Rilson, `10 - Arte e
  literatura/Pinturas` + `0 - Anexos`. Nunca no repo, nunca no servidor.
- **`server/scripts/vault-export.json`**: saída derivada do vault,
  regenerada a cada `export:vault` — não editar à mão.
- **`web/public/images/`**: 100% derivado do vault (WebP), limpo e
  regenerado a cada export — não é fonte de verdade de nada.
- **Postgres de produção**: fonte de verdade do que está *publicado*, mas
  sempre reimportável do vault via seed — nunca editar dado direto no
  banco de produção pra corrigir conteúdo, corrigir na nota e reexportar.
