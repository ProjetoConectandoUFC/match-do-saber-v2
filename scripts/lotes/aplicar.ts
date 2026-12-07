// Aprova notícias que já estão no banco e aplica correções de texto (docs/operacao.md, "Lotes de notícias").
// npm run lote:aplicar -- <plano.json> [--banco conteudo/noticias.csv]
// plano.json: { "revisor": "Nome", "aprovar": ["mds-0001"], "correcoes": [{ "id", "campo", "de", "para" }] }
import { BANCO_PADRAO, gravarBanco, lerBanco, lerJson, opcao } from './arquivos';
import { aplicarPlano, type Plano } from './lotes';

const args = process.argv.slice(2);
const [planoArq] = args;
const bancoArq = opcao(args, 'banco') ?? BANCO_PADRAO;
if (!planoArq) {
  console.error('Uso: npm run lote:aplicar -- <plano.json> [--banco arquivo.csv]');
  process.exit(1);
}
try {
  const plano = lerJson<Plano>(planoArq);
  const banco = aplicarPlano(lerBanco(bancoArq), plano);
  gravarBanco(bancoArq, banco);
  console.log(`${bancoArq}: ${plano.aprovar?.length ?? 0} aprovadas, ${plano.correcoes?.length ?? 0} correções; banco com ${banco.length}.`);
} catch (e) {
  console.error((e as Error).message);
  process.exit(1);
}
