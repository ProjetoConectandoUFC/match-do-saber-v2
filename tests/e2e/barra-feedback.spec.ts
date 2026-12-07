import { expect, test } from '@playwright/test';
import { esperarCartaPousada } from './carta';

// v13.5.0 (AC-4.11, Fase 55.3): no feedback, uma barra fina na base diz quanto falta para a próxima tela.
test('AC-4.11: o feedback mostra "Próxima em N s" e, no último card, "Placar em N s", sem cobrir a técnica', async ({ page }) => {
  test.setTimeout(90_000);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia: () => Promise.reject(new Error('x')) } });
    localStorage.setItem('match-do-saber:noticiasPorPartida', '5');
  });
  await page.goto('/');
  await expect(page.getByText('Câmera desativada — jogue pelas setas (Enter para começar)')).toBeVisible();
  await page.keyboard.press('Enter');

  const barra = page.getByRole('timer', { name: 'Tempo até a próxima tela' });
  const tecnica = page.getByText(/^(Checar a fonte|Conferir a data|Verificar a imagem|Analisar o contexto)$/);
  for (let i = 0; i < 5; i++) {
    await esperarCartaPousada(page);
    await expect(barra).toHaveCount(0); // no card, só a barra do cronômetro (AC-4.6)
    await page.keyboard.press(i % 2 ? 'ArrowLeft' : 'ArrowRight');
    await expect(page.locator('main[data-resultado]')).toBeVisible();
    await expect(barra).toHaveText(i < 4 ? /^Próxima em [1-4] s$/ : /^Placar em [1-4] s$/);

    const caixaBarra = await barra.boundingBox();
    const caixaTecnica = await tecnica.boundingBox();
    expect(caixaBarra && caixaTecnica && caixaTecnica.y + caixaTecnica.height <= caixaBarra.y + 1).toBe(true);
  }
  await expect(page.getByText(/^\d de 5$/)).toBeVisible({ timeout: 10_000 });
  await expect(barra).toHaveCount(0);
});
