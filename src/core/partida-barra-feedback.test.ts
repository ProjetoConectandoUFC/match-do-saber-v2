import { describe, expect, it } from 'vitest';
import { ESTADO_INICIAL, TEMPOS, duracaoResultadoMs, reduzir, tempoDoResultado, type Estado, type Partida } from './partida';
import type { Noticia, Veredito } from './types';

// v13.5.0 (AC-4.11, Fase 55.1): a barra de tempo do feedback mostra quanto falta para o resultado acabar.
const n = (id: string, veredito: Veredito): Noticia => ({
  id, veredito, tecnica: 'fonte', titulo: id, descricao: '', saibaMais: '', tema: 'ciencia', explicacao: '', fonteUrl: '',
});
const partida = (cards: number): Partida => ({
  cards: Array.from({ length: cards }, (_, i) => n(`n${i}`, i % 2 ? 'falsa' : 'verdadeira')),
  resultados: Array.from({ length: cards }, () => 'acerto' as const),
  entrada: 'alternativa',
});
const resultadoMs = duracaoResultadoMs({});
const feedback = (over: Partial<Extract<Estado, { tela: 'feedback' }>> = {}): Estado => ({
  tela: 'feedback', partida: partida(3), indice: 0, resposta: 'verdadeira', resultadoMs,
  restanteMs: resultadoMs + TEMPOS.saidaMs, sequencia: 1, ...over,
});

describe('AC-4.11: tempoDoResultado (pura)', () => {
  it('fora do feedback não há barra', () => {
    expect(tempoDoResultado(ESTADO_INICIAL)).toBeNull();
  });

  it('enquanto o card sai, a barra fica cheia', () => {
    expect(tempoDoResultado(feedback())).toEqual({ restanteMs: resultadoMs, totalMs: resultadoMs, proximo: 'card' });
    expect(tempoDoResultado(feedback({ restanteMs: resultadoMs + 1 }))).toMatchObject({ restanteMs: resultadoMs });
  });

  it('depois da saída, esvazia junto com o resultado (carimbada + tempo configurado)', () => {
    expect(tempoDoResultado(feedback({ restanteMs: resultadoMs }))).toMatchObject({ restanteMs: resultadoMs, totalMs: resultadoMs });
    expect(tempoDoResultado(feedback({ restanteMs: 1200 }))).toMatchObject({ restanteMs: 1200, totalMs: resultadoMs });
  });

  it('tempo esgotado (sem saída do card) começa cheio e usa o mesmo total', () => {
    expect(tempoDoResultado(feedback({ resposta: null, restanteMs: resultadoMs }))).toMatchObject({ restanteMs: resultadoMs, totalMs: resultadoMs });
  });

  it('no último card, o próximo passo é o placar', () => {
    expect(tempoDoResultado(feedback({ indice: 2 }))).toMatchObject({ proximo: 'placar' });
    expect(tempoDoResultado(feedback({ indice: 1 }))).toMatchObject({ proximo: 'card' });
  });

  it('no feedback do treino, o próximo passo é "treino" e a regra da saída é a mesma', () => {
    const treino: Estado = {
      tela: 'tutorialFeedback', passo: 0, treinos: 2, partida: partida(3), resposta: 'falsa', resultadoMs,
      restanteMs: resultadoMs + TEMPOS.saidaMs,
    };
    expect(tempoDoResultado(treino)).toEqual({ restanteMs: resultadoMs, totalMs: resultadoMs, proximo: 'treino' });
    expect(tempoDoResultado({ ...treino, restanteMs: 500 })).toMatchObject({ restanteMs: 500 });
  });

  it('com o tempo de feedback dos Ajustes, o total acompanha (AC-9.25) e o fim da barra é o fim do feedback', () => {
    const ctx = { noticias: [], rng: () => 0, cameraAtiva: false, tempoFeedbackMs: 5000 };
    const total = duracaoResultadoMs(ctx);
    const inicio = feedback({ resultadoMs: total, restanteMs: total + TEMPOS.saidaMs });
    expect(tempoDoResultado(inicio)).toMatchObject({ totalMs: total });
    const quaseFim = reduzir(inicio, { tipo: 'tick', dtMs: total + TEMPOS.saidaMs - 1, presenca: null }, ctx);
    expect(tempoDoResultado(quaseFim)).toMatchObject({ restanteMs: 1 });
    const fim = reduzir(quaseFim, { tipo: 'tick', dtMs: 1, presenca: null }, ctx);
    expect(fim.tela).not.toBe('feedback');
  });
});
