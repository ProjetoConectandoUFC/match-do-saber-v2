// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BarraFeedback } from './Telas';

// v13.5.0 (AC-4.11, Fase 55.2): barra fina na base do feedback, com quanto falta para o resultado acabar.
describe('AC-4.11: BarraFeedback', () => {
  it('mostra "Próxima em N s", com os segundos arredondados para cima', () => {
    render(<BarraFeedback restanteMs={2100} totalMs={3300} proximo="card" />);
    expect(screen.getByRole('timer', { name: 'Tempo até a próxima tela' })).toHaveTextContent('Próxima em 3 s');
  });

  it('no último card diz "Placar"; no treino, "Próximo"', () => {
    const { rerender } = render(<BarraFeedback restanteMs={1000} totalMs={3300} proximo="placar" />);
    expect(screen.getByRole('timer')).toHaveTextContent('Placar em 1 s');
    rerender(<BarraFeedback restanteMs={400} totalMs={3300} proximo="treino" />);
    expect(screen.getByRole('timer')).toHaveTextContent('Próximo em 1 s');
  });

  // Só `transform` (regra do juice, AC-19.7) e sem transição: a barra muda a cada quadro e não deixa animação rodando.
  it('o preenchimento é a fração do tempo que falta (cheia no começo, vazia no fim), por scaleX e sem transição', () => {
    const { container, rerender } = render(<BarraFeedback restanteMs={3300} totalMs={3300} proximo="card" />);
    const preenchida = () => container.querySelector<HTMLElement>('[data-barra-feedback] > div')!;
    expect(preenchida().style.transform).toBe('scaleX(1)');
    expect(preenchida().style.width).toBe('');
    rerender(<BarraFeedback restanteMs={1650} totalMs={3300} proximo="card" />);
    expect(preenchida().style.transform).toBe('scaleX(0.5)');
    rerender(<BarraFeedback restanteMs={0} totalMs={3300} proximo="card" />);
    expect(preenchida().style.transform).toBe('scaleX(0)');
  });
});
