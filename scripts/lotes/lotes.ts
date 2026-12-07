/**
 * Lotes de notícias (docs/operacao.md, "Lotes de notícias"): leva para o banco (FR-6 a FR-8) o que a revisão humana
 * decidiu. Funções puras; a leitura e a gravação do CSV ficam em `importar.ts` e `aplicar.ts`.
 *
 * - `importarLote`: acrescenta um lote do agente-noticias (`docs/noticias/lotes/*.json`) com as decisões da página de
 *   revisão. Aprovada entra como "aprovada", com quem revisou; descartada não entra; pendente entra como rascunho.
 * - `aplicarPlano`: aprova ids que já estão no banco e troca trechos exatos de texto (correções da conferência de
 *   fontes). Qualquer erro recusa o plano inteiro.
 * Nenhuma das duas muda as linhas que não foram pedidas, e o resultado passa pela mesma validação do jogo (AC-7.3).
 */
import { descreverProblemas, temProblemas, validarBanco, validarNoticia } from '../../src/core/banco';
import { COLUNAS_BANCO, type ColunaBanco, type NoticiaBanco } from '../../src/core/types';

/** Uma notícia como o agente-noticias escreve no JSON do lote (nomes em camelCase). */
export interface NoticiaLote {
  id: string;
  titulo: string;
  descricao: string;
  saibaMais: string;
  veredito: string;
  explicacao: string;
  tecnica: string;
  tema: string;
  dificuldade: string;
  fonteUrl: string;
  fontesExtras: string[];
  imagemBoatoUrl?: string;
  status?: string;
  revisadoPor?: string;
}

/** A decisão da página de revisão para uma notícia. `edicoes` usa os nomes do lote (ex.: `saibaMais`). */
export interface Revisao {
  decisao: 'aprovada' | 'descartada' | 'pendente' | string;
  edicoes?: Partial<Record<keyof NoticiaLote, string>>;
}

export interface Correcao { id: string; campo: string; de: string; para: string }
export interface Plano { revisor?: string; aprovar?: string[]; correcoes?: Correcao[] }

const DO_LOTE: [keyof NoticiaLote, ColunaBanco][] = [
  ['titulo', 'titulo'], ['descricao', 'descricao'], ['saibaMais', 'saiba_mais'], ['veredito', 'veredito'],
  ['explicacao', 'explicacao'], ['tecnica', 'tecnica'], ['tema', 'tema'], ['dificuldade', 'dificuldade'],
  ['fonteUrl', 'fonte_url'],
];

function paraLinha(n: NoticiaLote, edicoes: Revisao['edicoes'] = {}): NoticiaBanco {
  const fonte = { ...n, ...edicoes } as Record<string, unknown>;
  const linha = Object.fromEntries(COLUNAS_BANCO.map((c) => [c, ''])) as NoticiaBanco;
  linha.id = n.id;
  for (const [de, para] of DO_LOTE) linha[para] = String(fonte[de] ?? '').trim();
  linha.fontes_extras = (Array.isArray(n.fontesExtras) ? n.fontesExtras : []).join(' ');
  return linha;
}

/** Acrescenta ao fim do banco as notícias do lote que a revisão não descartou. */
export function importarLote(
  banco: readonly NoticiaBanco[],
  lote: readonly NoticiaLote[],
  revisoes: Readonly<Record<string, Revisao>>,
  revisor: string,
): { banco: NoticiaBanco[]; resumo: { aprovada: number; descartada: number; rascunho: number } } {
  const ids = banco.map((n) => n.id);
  const novas: NoticiaBanco[] = [];
  const resumo = { aprovada: 0, descartada: 0, rascunho: 0 };
  for (const n of lote) {
    const r = revisoes[n.id];
    const decisao = r?.decisao ?? 'pendente';
    if (decisao === 'descartada') { resumo.descartada++; continue; }
    if (ids.includes(n.id)) throw new Error(`${n.id} já existe no banco.`);
    const linha = paraLinha(n, r?.edicoes);
    if (decisao === 'aprovada') {
      if (!revisor.trim()) throw new Error(`${n.id}: aprovar precisa do nome de quem revisou (revisor).`);
      linha.status = 'aprovada';
      linha.revisado_por = revisor.trim();
      resumo.aprovada++;
    } else {
      linha.status = 'rascunho';
      resumo.rascunho++;
    }
    const p = validarNoticia(linha, ids);
    if (temProblemas(p)) throw new Error(`${n.id}: ${descreverProblemas(p)}`);
    ids.push(n.id);
    novas.push(linha);
  }
  return { banco: [...banco, ...novas], resumo };
}

/** Aprova ids e troca trechos exatos; devolve um banco novo ou recusa o plano inteiro com a lista de erros. */
export function aplicarPlano(banco: readonly NoticiaBanco[], plano: Plano): NoticiaBanco[] {
  const novo = banco.map((n) => ({ ...n }));
  const porId = new Map(novo.map((n) => [n.id, n]));
  const erros: string[] = [];

  for (const id of plano.aprovar ?? []) {
    const n = porId.get(id);
    if (!n) { erros.push(`${id}: não está no banco`); continue; }
    n.status = 'aprovada';
    n.revisado_por = (plano.revisor ?? '').trim();
  }
  for (const c of plano.correcoes ?? []) {
    const n = porId.get(c.id);
    if (!n) { erros.push(`${c.id}: não está no banco`); continue; }
    if (!(COLUNAS_BANCO as readonly string[]).includes(c.campo)) { erros.push(`${c.id}: coluna desconhecida "${c.campo}"`); continue; }
    const atual = n[c.campo as ColunaBanco] ?? '';
    const vezes = atual.split(c.de).length - 1;
    if (vezes !== 1) { erros.push(`${c.id}.${c.campo}: o trecho aparece ${vezes} vez(es): "${c.de.slice(0, 60)}"`); continue; }
    n[c.campo as ColunaBanco] = atual.replace(c.de, () => c.para);
  }
  for (const i of validarBanco(novo).invalidas) erros.push(`${i.noticia.id}: ${descreverProblemas(i.problemas)}`);
  if (erros.length) throw new Error(erros.join('\n'));
  return novo;
}
