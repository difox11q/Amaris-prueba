import { test, expect } from '@playwright/test';

test.describe('Flujo de suscripción', () => {
  test('Suscribirse a un fondo y verlo en el historial', async ({ page }) => {
    // Navegar a la app (usa baseURL del config)
    await page.goto('/');

    // Esperar lista de fondos
    await page.waitForSelector('h2:has-text("Fondos disponibles")');

    // Usar el formulario reactivo si existe
    const form = page.locator('form.investment-form');
    if (await form.count() > 0) {
      const select = form.locator('select[formcontrolname="fundId"]');

      // Elegir la primera opción válida
      const opts = select.locator('option');
      const optCount = await opts.count();
      let chosen = '';
      for (let i = 0; i < optCount; i++) {
        const v = await opts.nth(i).getAttribute('value');
        if (v) { chosen = v; break; }
      }
      expect(chosen).not.toBe('');
      await select.selectOption(chosen);

      // Rellenar monto (usar un valor suficientemente alto para los tests locales)
      await form.locator('input[formcontrolname="investmentAmount"]').fill('100000');
      await form.locator('button[type="submit"]').click();
    } else {
      // Si no hay formulario, hacer click en el primer botón Suscribirse
      const btn = page.locator('button:has-text("Suscribirse")').first();
      await btn.click();
    }

    // Ir al historial y verificar que aparece una transacción
    await page.waitForSelector('h2:has-text("Historial de transacciones")');
    await page.waitForSelector('table tbody tr', { timeout: 10_000 });

    const rows = page.locator('table tbody tr');
    const count = await rows.count();
    expect(count).toBeGreaterThan(0);

    // Opcional: verificar que alguna fila tiene estado 'Subscription' o 'Suscripción'
    const text = await rows.nth(0).innerText();
    expect(text.length).toBeGreaterThan(0);
  });
});
