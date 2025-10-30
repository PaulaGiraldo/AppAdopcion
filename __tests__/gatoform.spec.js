// tests/e2e/formularios/gatoform.spec.js
import { test, expect } from '@playwright/test';

/**
 * PRUEBA FUNCIONAL – PARTICIONES DE EQUIVALENCIA
 * Formulario: GatoForm.jsx (NO requiere login)
 * Ruta asumida: /gatos/nuevo
 */

const gotoGato = async (page) => {
  await page.goto('/gatos/nuevo');
  await expect(page).toHaveURL(/gatos\/nuevo/i);
};

test.describe('GatoForm - Particiones de Equivalencia', () => {
  test.beforeEach(async ({ page }) => {
    await gotoGato(page);
  });

  test('✅ Válido: todos los campos completos', async ({ page }) => {
    await page.getByLabel(/nombre/i).fill('Luna');
    await page.getByLabel(/describe.*condici.*m(é|e)dica/i).fill('En tratamiento leve');
    await page.getByLabel(/sexo/i).selectOption({ label: /hembra/i });
    await page.getByLabel(/tamañ|tamano/i).selectOption({ label: /peque/i });
    await page.getByLabel(/condici.*m(é|e)dica/i).selectOption({ label: /en trat|sano/i });
    await page.getByLabel(/fecha.*nac/i).fill('2020-06-01');
    await page.getByPlaceholder(/hola, soy/i).fill('Gatita cariñosa.');

    // Si tu GatoForm también tiene ratings, descomenta (o ajusta a su UI):
    // await page.locator('input[name="sociabilidad"]').first().check();

    await page.setInputFiles('input[type="file"]', 'tests/fixtures/gato_ok.jpg');

    await page.getByRole('button', { name: /guardar|crear|publicar/i }).click();
    const okToast = page.getByRole('alert').or(page.getByText(/guardad|cread|registrad/i));
    await expect(okToast).toBeVisible();
  });

  test('❌ Inválido: nombre vacío', async ({ page }) => {
    await page.getByLabel(/sexo/i).selectOption({ label: /macho|hembra/i });
    await page.getByLabel(/tamañ|tamano/i).selectOption({ label: /peque|mediano|grande/i });
    await page.getByLabel(/fecha.*nac/i).fill('2021-01-01');
    await page.getByLabel(/condici.*m(é|e)dica/i).selectOption({ label: /sano|trat|permanente/i });
    await page.getByLabel(/describe.*condici/i).fill('OK');
    await page.getByPlaceholder(/hola, soy/i).fill('Historia corta');

    await page.getByRole('button', { name: /guardar|crear|publicar/i }).click();
    await expect(page.getByText(/nombre.*obligatori|campo requerido/i)).toBeVisible();
  });

  test('❌ Inválido: imagen no seleccionada', async ({ page }) => {
    await page.getByLabel(/nombre/i).fill('Nina');
    await page.getByLabel(/edad|años/i).fill('2').catch(() => {}); // si no hay edad explícita, ignora
    await page.getByLabel(/tamañ|tamano/i).selectOption({ label: /mediano|peque|grande/i });
    await page.getByLabel(/condici.*m(é|e)dica/i).selectOption({ label: /sano|trat|permanente/i });
    await page.getByLabel(/fecha.*nac/i).fill('2022-02-02');

    await page.getByRole('button', { name: /guardar|crear|publicar/i }).click();
    await expect(page.getByText(/imagen.*obligatori|debe subir una imagen|requerid/i)).toBeVisible();
  });
});
