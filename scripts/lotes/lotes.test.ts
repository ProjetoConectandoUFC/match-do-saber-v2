import { describe, expect, it } from 'vitest';
import type { NoticiaBanco } from '../../src/core/types';
import { aplicarPlano, importarLote, type NoticiaLote } from './lotes';

// Fluxo dos lotes de notícias (docs/operacao.md, "Lotes de notícias"): a revisão humana decide, e estas funções só
// levam a decisão para o banco (FR-6 a FR-8, AC-7.3), sem mexer nas linhas que já existem.

const noticiaLote = (id: string, over: Partial<NoticiaLote> = {}): NoticiaLote => ({
  id, titulo: `Título ${id}`, descricao: 'Descrição', saibaMais: 'Saiba mais', veredito: 'falsa',
  explicacao: 'Falsa. Explicação.', tecnica: 'fonte', tema: 'ciencia', dificuldade: 'medio',
  fonteUrl: 'https://exemplo.org/a', fontesExtras: ['https://exemplo.org/b', 'https://exemplo.org/c'],
  imagemBoatoUrl: '', status: 'rascunho', revisadoPor: '', ...over,
});

const linhaBanco = (id: string, over: Partial<NoticiaBanco> = {}): NoticiaBanco => ({
  id, titulo: `Título ${id}`, descricao: 'Descrição', saiba_mais: 'Saiba mais', veredito: 'verdadeira',
  explicacao: 'Verdadeira. Segundo o Jornal X, aconteceu.', tecnica: 'fonte', tema: 'historia',
  fonte_url: 'https://exemplo.org/x', fontes_extras: '', imagem: '', revisado_por: '', status: 'rascunho',
  dificuldade: 'facil', titulo_curto: '', fonte_nome: '', visivel: '', ...over,
});

describe('importarLote', () => {
  it('aprovada entra como "aprovada", com quem revisou, colunas do banco e fontes extras separadas por espaço', () => {
    const { banco, resumo } = importarLote([], [noticiaLote('mds-0100')], { 'mds-0100': { decisao: 'aprovada' } }, 'Revisor');
    expect(resumo).toEqual({ aprovada: 1, descartada: 0, rascunho: 0 });
    expect(banco).toEqual([
      expect.objectContaining({
        id: 'mds-0100', status: 'aprovada', revisado_por: 'Revisor', saiba_mais: 'Saiba mais',
        fonte_url: 'https://exemplo.org/a', fontes_extras: 'https://exemplo.org/b https://exemplo.org/c',
      }),
    ]);
  });

  it('descartada não entra; pendente ou sem decisão entra como rascunho, sem revisor', () => {
    const lote = [noticiaLote('mds-0100'), noticiaLote('mds-0101'), noticiaLote('mds-0102')];
    const { banco, resumo } = importarLote([], lote, { 'mds-0100': { decisao: 'descartada' }, 'mds-0101': { decisao: 'pendente' } }, 'Revisor');
    expect(resumo).toEqual({ aprovada: 0, descartada: 1, rascunho: 2 });
    expect(banco.map((n) => [n.id, n.status, n.revisado_por])).toEqual([['mds-0101', 'rascunho', ''], ['mds-0102', 'rascunho', '']]);
  });

  it('aplica as edições da revisão (nomes do lote, como saibaMais) antes de gravar', () => {
    const { banco } = importarLote([], [noticiaLote('mds-0100')], {
      'mds-0100': { decisao: 'aprovada', edicoes: { titulo: 'Título revisado', saibaMais: 'Texto revisado' } },
    }, 'Revisor');
    expect(banco[0]).toMatchObject({ titulo: 'Título revisado', saiba_mais: 'Texto revisado' });
  });

  it('acrescenta ao fim sem mudar as linhas que já existem', () => {
    const existente = linhaBanco('mds-0001', { status: 'aprovada', revisado_por: 'Alguém' });
    const { banco } = importarLote([existente], [noticiaLote('mds-0100')], { 'mds-0100': { decisao: 'aprovada' } }, 'Revisor');
    expect(banco[0]).toEqual(existente);
    expect(banco.map((n) => n.id)).toEqual(['mds-0001', 'mds-0100']);
  });

  it('recusa um id que já está no banco', () => {
    expect(() => importarLote([linhaBanco('mds-0100')], [noticiaLote('mds-0100')], {}, 'Revisor')).toThrow(/mds-0100.*já existe/);
  });

  it('recusa uma notícia que o banco não aceitaria (AC-7.3), dizendo qual e por quê', () => {
    expect(() => importarLote([], [noticiaLote('mds-0100', { fonteUrl: 'sem-link' })], { 'mds-0100': { decisao: 'aprovada' } }, 'Revisor'))
      .toThrow(/mds-0100/);
  });

  it('não aprova sem revisor', () => {
    expect(() => importarLote([], [noticiaLote('mds-0100')], { 'mds-0100': { decisao: 'aprovada' } }, '  ')).toThrow(/revisor/i);
  });
});

describe('aplicarPlano', () => {
  const banco = [
    linhaBanco('mds-0001'),
    linhaBanco('mds-0002', { explicacao: 'Falsa. O Jornal Y mostrou. O Jornal Y também.' }),
  ];

  it('aprova os ids pedidos, com quem revisou', () => {
    const novo = aplicarPlano(banco, { revisor: 'Revisor', aprovar: ['mds-0001'] });
    expect(novo[0]).toMatchObject({ status: 'aprovada', revisado_por: 'Revisor' });
    expect(novo[1]).toEqual(banco[1]);
  });

  it('troca um trecho exato de uma coluna e não altera o banco recebido', () => {
    const novo = aplicarPlano(banco, {
      correcoes: [{ id: 'mds-0001', campo: 'explicacao', de: 'Segundo o Jornal X', para: 'Segundo o Jornal Z' }],
    });
    expect(novo[0]?.explicacao).toBe('Verdadeira. Segundo o Jornal Z, aconteceu.');
    expect(banco[0]?.explicacao).toBe('Verdadeira. Segundo o Jornal X, aconteceu.');
  });

  it('recusa o plano inteiro se um trecho não aparece exatamente uma vez', () => {
    expect(() => aplicarPlano(banco, {
      correcoes: [
        { id: 'mds-0001', campo: 'explicacao', de: 'Segundo o Jornal X', para: 'Segundo o Jornal Z' },
        { id: 'mds-0002', campo: 'explicacao', de: 'O Jornal Y', para: 'O Jornal W' },
      ],
    })).toThrow(/mds-0002\.explicacao.*2 vez/);
  });

  it('recusa id que não está no banco e coluna que não existe', () => {
    expect(() => aplicarPlano(banco, { aprovar: ['mds-9999'] })).toThrow(/mds-9999/);
    expect(() => aplicarPlano(banco, { correcoes: [{ id: 'mds-0001', campo: 'manchete', de: 'a', para: 'b' }] })).toThrow(/manchete/);
  });

  it('recusa aprovar sem revisor (AC-7.3: aprovada precisa de quem revisou)', () => {
    expect(() => aplicarPlano(banco, { aprovar: ['mds-0001'] })).toThrow(/revisado_por|revisor/i);
  });
});
