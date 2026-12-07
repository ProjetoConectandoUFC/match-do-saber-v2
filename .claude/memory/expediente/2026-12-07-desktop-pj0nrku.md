---
name: expediente-2026-12-07-desktop-pj0nrku
description: Expediente de 2026-12-07 no DESKTOP-PJ0NRKU — v13.5.0 publicada na web e como release do GitHub (exe); performance (#17), juice (#18), barra de tempo no feedback (#23); banco com 77 notícias e fontes conferidas (#19); fluxo de lotes (#21); branches limpas
metadata:
  type: project
---

# Expediente 2026-12-07 (DESKTOP-PJ0NRKU)

## Relatório do dia

**Onde estamos:** a versão **v13.5.0** está publicada na web (<https://projetoconectandoufc.github.io/match-do-saber-v2/>) e como release do GitHub, com o app de desktop para Windows (<https://github.com/ProjetoConectandoUFC/match-do-saber-v2/releases/tag/v13.5.0>). `develop` e `main` estão iguais, e não sobrou nenhuma outra branch.

| Frente | Entregue hoje | PR |
|---|---|---|
| Performance | A detecção de pose roda num Web Worker, e a tela não anda mais no ritmo dela (v13.3.1) | #17 |
| Juice | Cartas como padrão; carimbo, confete, carta que amassa, "Sequência ×N" e sons; ajuste "Intensidade dos efeitos" (v13.4.0) | #18 |
| Feedback | Barra de tempo na base: "Próxima em N s" (v13.5.0, AC-4.11), a mudança mais pedida no teste de 18/11 | #23 |
| Conteúdo | O banco foi de 28 para **77 notícias** (76 jogáveis, 38 V / 38 F); lotes 4, 5 e 6 revisados por Levi; fontes das 77 conferidas, com 30 frases corrigidas | #19 |
| Processo | Fluxo de lotes (redigir → conferir fontes → revisar na página → importar → PR), comandos `npm run lote:*` e README atualizado | #21, #23 |
| Releases | Web: v13.4.0 (#20) e v13.5.0 (#24). GitHub: release v13.5.0 com `Match-do-Saber-v13.5.0-windows.zip` | #20, #24 |

**Verificação:**
- Unitários: 1084/1084. Build ok.
- E2E do juice: 85 passaram, 0 falhas. E2E desktop: 4/4.
- E2E da barra: todos os testes do feedback passam.
- Web conferida no ar: a barra está no código publicado, e o banco tem 77 notícias.

**Pendências:**
1. **Testar no notebook do estande (Ryzen), ainda não feito.** É preciso sentir os efeitos e a barra e ver as leituras por segundo em ☰ › Diagnóstico.
   - O app não troca um banco que já existe em `Documentos\Match do Saber\noticias.csv`. Para ter as 77 notícias, guarde o arquivo antigo em `backups\` e apague-o antes de abrir o app novo.
2. **Trello.** Neste computador não há ferramenta do Trello, então nada foi marcado. Já estão comprovados:
   - os itens que citam o README;
   - a parte "barra no feedback" de "Aplicar os ajustes";
   - os itens de lote, revisão e fontes do banco.
3. **Mecânica (decisões de 23/11).** Faltam a resposta pelos quadris e os gestos de braço.

## Código
- **#16 fechado sem merge**, porque o #17 o substitui.
- **#17 mesclado:** performance v13.3.1, com a detecção num Web Worker.
- **#18 mesclado:** juice v13.4.0, com Cartas como padrão e os efeitos do feedback.
  - O commit dos efeitos (`60a8c58`) dizia "não verificado". A verificação foi feita nesta máquina antes do merge: 1062/1062 unitários, E2E web com 85 passaram, 2 pulados e 0 falhas, e E2E desktop 4/4.
  - Cadência com o modelo real: mediana de 16,2 ms entre quadros. Thread principal: de 1,2 a 1,9 ms por quadro.
- **#20 e #24 mesclados a pedido do responsável:** releases `develop` → `main` (v13.4.0 e v13.5.0). O workflow "Publicar jogo" passou nas duas vezes.
- **Release v13.5.0 do GitHub:** tag `v13.5.0` em `aa124b0` (main), com o `.zip` do app (126 MB).
  - O app foi conferido por dentro: versão 13.5.0, 77 notícias e a barra no feedback.
  - As notas da release explicam a troca do banco no notebook que já tem o jogo.

## Conteúdo (#19 mesclado)
- **Lote 5:** 24 aprovadas.
  - A mds-0073 ("Mulher casada precisava da permissão do marido…") foi descartada.
  - **Critério novo do responsável:** nenhuma manchete pode ser verdadeira só no passado, porque o jogador decide pela manchete, sem ler o contexto.
- **Lote 6:** escrito hoje pelo agente-noticias, já com o critério novo. 24 aprovadas.
  - A mds-0084 (senador sem voto) ficou em stand-by, a pedido do responsável, e entrou como rascunho.
- **Lote 4:** as 12 notícias (mds-0047 a mds-0058), que estavam como rascunho desde 16/11, foram aprovadas.
- **Fontes conferidas, as 77:** cada link foi aberto por um agente que não escreveu a notícia. Todos os vereditos se sustentam e todos os links abrem. Foram 30 frases corrigidas, por atribuição a outro veículo, número ou detalhe.
  - Na mds-0035, o Hyperallergic (atrás de cadastro) deu lugar ao DFRLab.
- **Banco do desktop desta máquina** (`Documentos/Match do Saber`): trocado pelo de 77, com backups `antes-do-lote-5`, `antes-do-lote-6` e `antes-do-lote-4-e-conferencia`.

## Fluxo novo dos lotes
O fluxo está descrito em `docs/operacao.md`, na seção "Lotes de notícias": redigir, conferir as fontes com outro agente, revisar na página, importar e abrir o PR.
- **Página de revisão:** artifact privado <https://claude.ai/artifact/FKU9ZE4ZN19n4McX4pxVJh>, com as coleções `noticias` e `revisoes`. O código fica em `docs/noticias/pagina-revisao.html`.
- **Comandos:** `npm run lote:importar` e `npm run lote:aplicar` (`scripts/lotes/`, 12 testes).
- **Permissões:** o WebFetch e o WebSearch foram liberados no `.claude/settings.local.json`, que não vai para o git, para os conferentes não pedirem permissão a cada página. O responsável pediu "sem abrir nada na tela".

## Barra de tempo no feedback (v13.5.0, #23)
- **Spec v13.5.0, AC-4.11, Fase 55:** no feedback, uma barra fina na base mostra "Próxima em N s", "Placar em N s" no último card e "Próximo em N s" no treino.
  - Ela esvazia no tempo do resultado (carimbada + tempo configurado) e fica cheia durante a saída do card. Nenhum tempo muda.
- **Implementação:** `tempoDoResultado` no reducer; `BarraFeedback` desenhada pelo App, fora do `TelaFeedback` memorizado (FR-20).
  - Só `transform` e sem transição: com `transition: width`, o E2E do juice (AC-19.7, nenhuma animação rodando depois do golpe) falhou.
- **Testes:** 1084/1084 unitários. Os E2E do feedback passaram (12 passaram, 2 pulados).
  - Capturas em 1366×768: a barra é legível no verde e no vermelho.
- **Lição:** rodar `npx playwright test` direto, depois de um `package:win`, usa o banco real em `public/content` e quebra uns 10 E2E. Use `npm run e2e`, que grava o banco de teste antes.
- **README e CLAUDE.md** atualizados: Cartas como padrão, efeitos, banco com 77 notícias, fluxo de lotes e versão publicada.

## Branches
- Apagadas no local e no GitHub, todas já contidas na develop: `001-performance-rapida`, `001-v13-4-juice`, `001-v13-4-juice-efeitos`, `001-lote-5-noticias`, `001-lote-6-noticias`, `001-lotes-ferramentas`, `001-expediente-release` e `001-v13-5-barra-feedback`.
- Restam só `develop` e `main`. As pastas extras `Desktop/mds-lote-5` e `mds-lote-6` foram removidas. Não há stash.
