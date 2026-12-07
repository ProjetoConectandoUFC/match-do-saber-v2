// Acrescenta ao banco um lote revisado (docs/operacao.md, "Lotes de notícias").
// npm run lote:importar -- <lote.json> <revisoes.json|pasta> --revisor "Nome" [--banco conteudo/noticias.csv]
import { BANCO_PADRAO, gravarBanco, lerBanco, lerJson, lerRevisoes, opcao } from './arquivos';
import { importarLote, type NoticiaLote } from './lotes';

const args = process.argv.slice(2);
const [loteArq, revisoesArq] = args;
const revisor = opcao(args, 'revisor') ?? '';
const bancoArq = opcao(args, 'banco') ?? BANCO_PADRAO;
if (!loteArq || !revisoesArq) {
  console.error('Uso: npm run lote:importar -- <lote.json> <revisoes.json|pasta> --revisor "Nome" [--banco arquivo.csv]');
  process.exit(1);
}
try {
  const { noticias } = lerJson<{ noticias: NoticiaLote[] }>(loteArq);
  const { banco, resumo } = importarLote(lerBanco(bancoArq), noticias, lerRevisoes(revisoesArq), revisor);
  gravarBanco(bancoArq, banco);
  console.log(`${bancoArq}: ${resumo.aprovada} aprovadas, ${resumo.rascunho} rascunhos, ${resumo.descartada} descartadas; banco com ${banco.length}.`);
} catch (e) {
  console.error((e as Error).message);
  process.exit(1);
}
