---
name: expediente-2026-12-07-desktop-pj0nrku
description: Expediente de 2026-12-07 no DESKTOP-PJ0NRKU — performance (#17) e juice (#18) na develop; lotes 4, 5 e 6 revisados e fontes de todo o banco conferidas (#19, banco com 77); release v13.4.0 publicado (#20); fluxo de lotes com página de revisão e scripts/lotes
metadata:
  type: project
---

# Expediente 2026-12-07 (DESKTOP-PJ0NRKU)

## Código
- **#16 fechado sem merge**, porque o #17 o substitui.
- **#17 mesclado:** performance v13.3.1, com a detecção num Web Worker.
- **#18 mesclado:** juice v13.4.0, com Cartas como padrão, os efeitos do feedback e a versão 13.4.0 no `package.json`.
  - O commit dos efeitos (`60a8c58`) dizia "não verificado". A verificação foi feita nesta máquina antes do merge: 1062/1062 unitários, E2E web com 85 passaram, 2 pulados e 0 falhas, e E2E desktop 4/4.
  - Cadência com o modelo real: mediana de 16,2 ms entre quadros. Thread principal: de 1,2 a 1,9 ms por quadro.
- **#20 mesclado a pedido do responsável:** release `develop` → `main` (v13.4.0). O workflow "Publicar jogo" (build e deploy) passou, e a web em <https://projetoconectandoufc.github.io/match-do-saber-v2/> serve o banco de 77 notícias.
- **Executável:** `out/Match do Saber-win32-x64/` gerado da develop, com 77 notícias embutidas.
- **Ainda não testado no notebook Ryzen do estande:** o responsável não tem acesso a ele por agora.

## Conteúdo (#19 mesclado)
- **Lote 5:** 24 aprovadas.
  - A mds-0073 ("Mulher casada precisava da permissão do marido…") foi descartada.
  - **Critério novo do responsável:** nenhuma manchete pode ser verdadeira só no passado, porque o jogador decide pela manchete, sem ler o contexto.
- **Lote 6:** escrito hoje pelo agente-noticias, já com o critério novo. 24 aprovadas.
  - A mds-0084 (senador sem voto) ficou em stand-by, a pedido do responsável, e entrou como rascunho.
- **Lote 4:** as 12 notícias (mds-0047 a mds-0058), que estavam como rascunho desde 16/11, foram aprovadas.
- **Fontes conferidas, as 77:** todos os vereditos se sustentam e todos os links abrem. Foram 30 frases corrigidas, por atribuição a outro veículo, número ou detalhe.
  - Na mds-0035, o Hyperallergic (atrás de cadastro) deu lugar ao DFRLab.
- **Banco padrão:** 77 notícias, 76 jogáveis (38 V / 38 F).
- **Banco do desktop desta máquina** (`Documentos/Match do Saber`): trocado pelo de 77, com backups `antes-do-lote-5`, `antes-do-lote-6` e `antes-do-lote-4-e-conferencia`.

## Fluxo novo dos lotes
O fluxo está descrito em `docs/operacao.md`, na seção "Lotes de notícias": redigir, conferir as fontes com outro agente, revisar na página, importar e abrir o PR.
- **Página de revisão:** artifact privado <https://claude.ai/artifact/FKU9ZE4ZN19n4McX4pxVJh>, com as coleções `noticias` e `revisoes`. O código fica em `docs/noticias/pagina-revisao.html`.
- **Comandos:** `npm run lote:importar` e `npm run lote:aplicar` (`scripts/lotes/`, testados).
- **Permissões:** o WebFetch e o WebSearch foram liberados no `.claude/settings.local.json`, que não vai para o git, para os conferentes não pedirem permissão a cada página. O responsável pediu "sem abrir nada na tela".

## Branches
- Apagadas no local e no GitHub, todas já contidas na develop: `001-performance-rapida`, `001-v13-4-juice`, `001-v13-4-juice-efeitos`, `001-lote-5-noticias` e `001-lote-6-noticias`.
- As pastas extras `Desktop/mds-lote-5` e `mds-lote-6` foram removidas.

## Pendências
- Testar no notebook do estande: sentir os efeitos e ver as leituras por segundo no `?diagnostico`. Ao levar o executável para lá, copiar também o banco novo para `Documentos/Match do Saber`, porque o app não atualiza sozinho um arquivo que já existe.
- Mecânica (decisões de 23/11): resposta pelos quadris, gestos de braço e barra de tempo no feedback.
