import { test, expect } from '@playwright/test';

/**
 * PRUEBAS FUNCIONALES - PARTICIÓN DE EQUIVALENCIA (CAJA NEGRA)
 * Formulario: PerroForm.jsx
 */

test.describe('PerroForm - Particiones de Equivalencia', () => {
  test.beforeEach(async ({ page }) => {
    page.setDefaultTimeout(30000);

    await page.route(/(googletagmanager|google-analytics|hotjar|intercom)/, r => r.abort());

    await page.goto('/perros/nuevo', { waitUntil: 'domcontentloaded' });
    
    // Esperar a que la autenticación se cargue (mínimo 20 segundos)
    await page.waitForTimeout(20000);
    
    // Esperar a que el formulario esté disponible
    await page.waitForSelector('[data-testid="perro-form"]', { timeout: 10000 });
    
    // Tiempo adicional para asegurar que todo esté listo
    await page.waitForTimeout(1000);
  });

  const uploadTestImage = async (page) => {
    const testImageBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==';
    const buffer = Buffer.from(testImageBase64, 'base64');

    const fileInput = page.getByTestId('file-input');
    await fileInput.setInputFiles({
      name: 'test-image.png',
      mimeType: 'image/png',
      buffer: buffer,
    });

    await page.waitForTimeout(800);
  };

  const fillFormData = async (page, overrides = {}) => {
    const defaults = {
      nombre: 'TestDog',
      imagen: true,
      sexo: 'macho',
      tamano: 'mediano',
      nacimiento: '2020-06-15',
      condicion: 'sano',
      descripcionCondicion: 'Saludable y activo',
      historia: 'Historia de prueba completa',
      reactividad: '3',
      miedosidad: '2',
      actividad: '4',
      sociabilidad: '4',
      entrenabilidad: '3',
      sumision: '3',
      agresividad: '2',
      ninos: '4',
      adultos: '5',
      otrosPerros: '4',
      otrosAnimales: '3',
    };

    const data = { ...defaults, ...overrides };

    // Campos de texto simples
    if (data.nombre !== null) {
      await page.locator('input[name="nombre"]').fill(data.nombre);
    }
    
    if (data.imagen) {
      await uploadTestImage(page);
    }
    
    if (data.historia !== null) {
      await page.getByTestId('historia-textarea').fill(data.historia);
    }
    
    // Selects
    if (data.sexo) {
      await page.locator('select[name="sexo"]').selectOption(data.sexo);
    }
    
    if (data.tamano) {
      await page.locator('select[name="tamano"]').selectOption(data.tamano);
    }
    
    if (data.nacimiento) {
      await page.locator('input[name="nacimiento"]').fill(data.nacimiento);
    }
    
    if (data.condicion) {
      await page.locator('select[name="condicion"]').selectOption(data.condicion);
    }
    
    if (data.descripcionCondicion !== null) {
      await page.locator('input[name="descripcionCondicion"]').fill(data.descripcionCondicion);
    }

    // Ratings de personalidad - USANDO BOTONES, NO INPUTS
    const personalidadFields = ['reactividad', 'miedosidad', 'actividad', 'sociabilidad', 'entrenabilidad', 'sumision', 'agresividad'];
    
    for (const field of personalidadFields) {
      if (data[field]) {
        const container = page.getByTestId(`personalidad-${field}`);
        await container.waitFor({ state: 'visible' });
        
        // Buscar el botón con el texto del valor (1-5)
        const button = container.locator(`button[name="${field}"]`).filter({ hasText: data[field] });
        await button.scrollIntoViewIfNeeded();
        await button.click();
        await page.waitForTimeout(200);
      }
    }

    // Ratings de compatibilidad - USANDO BOTONES
    const compatibilidadFields = ['ninos', 'adultos', 'otrosPerros', 'otrosAnimales'];
    
    for (const field of compatibilidadFields) {
      if (data[field]) {
        const container = page.getByTestId(`compatibilidad-${field}`);
        await container.waitFor({ state: 'visible' });
        
        const button = container.locator(`button[name="${field}"]`).filter({ hasText: data[field] });
        await button.scrollIntoViewIfNeeded();
        await button.click();
        await page.waitForTimeout(200);
      }
    }
  };

  // ========================================
  // CASOS VÁLIDOS
  // ========================================

  test('✅ P1: Todos los campos con valores válidos', async ({ page }) => {
    await fillFormData(page);

    const submitButton = page.getByLabel('Guardar información del perro');
    await submitButton.scrollIntoViewIfNeeded();
    await submitButton.click();

    await expect(page.getByRole('status')).toBeVisible({ timeout: 15000 });
    await expect(page.getByRole('status')).toContainText('Datos guardados correctamente');
  });

  test('✅ P2: Historia en límite superior (1500 caracteres)', async ({ page }) => {
    const historia1500 = 'A'.repeat(1500);
    await fillFormData(page, { historia: historia1500 });

    await expect(page.getByTestId('historia-counter')).toContainText('1500/1500');

    const submitButton = page.getByLabel('Guardar información del perro');
    await submitButton.scrollIntoViewIfNeeded();
    await submitButton.click();

    await expect(page.getByRole('status')).toBeVisible({ timeout: 15000 });
  });

  test('✅ P3: Valores extremos de ratings (1 y 5)', async ({ page }) => {
    await fillFormData(page, {
      reactividad: '1',
      miedosidad: '5',
      actividad: '1',
      sociabilidad: '5',
      entrenabilidad: '1',
      sumision: '5',
      agresividad: '5',
      ninos: '1',
      adultos: '5',
      otrosPerros: '1',
      otrosAnimales: '5',
    });

    const submitButton = page.getByLabel('Guardar información del perro');
    await submitButton.scrollIntoViewIfNeeded();
    await submitButton.click();

    await expect(page.getByRole('status')).toBeVisible({ timeout: 15000 });
  });

  test('✅ P4: Todas las opciones de condición médica', async ({ page }) => {
    const condiciones = ['sano', 'en tratamiento', 'condición permanente'];

    for (let i = 0; i < condiciones.length; i++) {
      if (i > 0) {
        await page.reload();
        await page.waitForTimeout(20000); // Esperar autenticación después del reload
        await page.waitForSelector('[aria-label="Formulario de registro de perro"]');
        await page.waitForTimeout(1000);
      }

      await fillFormData(page, {
        nombre: `Perro_${condiciones[i].replace(/ /g, '_')}`,
        condicion: condiciones[i]
      });

      const submitButton = page.getByLabel('Guardar información del perro');
      await submitButton.scrollIntoViewIfNeeded();
      await submitButton.click();

      await expect(page.getByRole('status')).toBeVisible({ timeout: 15000 });
      await page.waitForTimeout(1500);
    }
  });

  // ========================================
  // CASOS INVÁLIDOS
  // ========================================

  test('❌ P5: Nombre vacío', async ({ page }) => {
    await fillFormData(page, { nombre: '' });

    const submitButton = page.getByLabel('Guardar información del perro');
    await submitButton.scrollIntoViewIfNeeded();
    await submitButton.click();

    await expect(page.getByText('El nombre es obligatorio')).toBeVisible();
  });

  test('❌ P6: Sexo no seleccionado', async ({ page }) => {
    await fillFormData(page, { sexo: null });

    const submitButton = page.getByLabel('Guardar información del perro');
    await submitButton.scrollIntoViewIfNeeded();
    await submitButton.click();

    await expect(page.getByText('El sexo es obligatorio')).toBeVisible();
  });

  test('❌ P7: Tamaño no seleccionado', async ({ page }) => {
    await fillFormData(page, { tamano: null });

    const submitButton = page.getByLabel('Guardar información del perro');
    await submitButton.scrollIntoViewIfNeeded();
    await submitButton.click();

    await expect(page.getByText('El tamaño es obligatorio')).toBeVisible();
  });

  test('❌ P8: Fecha de nacimiento vacía', async ({ page }) => {
    await fillFormData(page, { nacimiento: '' });

    const submitButton = page.getByLabel('Guardar información del perro');
    await submitButton.scrollIntoViewIfNeeded();
    await submitButton.click();

    await expect(page.getByText('La fecha de nacimiento es obligatoria')).toBeVisible();
  });

  test('❌ P9: Condición médica no seleccionada', async ({ page }) => {
    await fillFormData(page, { condicion: null });

    const submitButton = page.getByLabel('Guardar información del perro');
    await submitButton.scrollIntoViewIfNeeded();
    await submitButton.click();

    await expect(page.getByText('La condición médica es obligatoria')).toBeVisible();
  });

  test('❌ P10: Descripción de condición vacía', async ({ page }) => {
    await fillFormData(page, { descripcionCondicion: '' });

    const submitButton = page.getByLabel('Guardar información del perro');
    await submitButton.scrollIntoViewIfNeeded();
    await submitButton.click();

    await expect(page.getByText('La descripción de la condición es obligatoria')).toBeVisible();
  });

  test('❌ P11: Historia vacía', async ({ page }) => {
    await fillFormData(page, { historia: '' });

    const submitButton = page.getByLabel('Guardar información del perro');
    await submitButton.scrollIntoViewIfNeeded();
    await submitButton.click();

    await expect(page.getByTestId('error-historia')).toBeVisible();
    await expect(page.getByText('La historia es obligatoria')).toBeVisible();
  });

  test('❌ P12: Sin imagen cargada', async ({ page }) => {
    await fillFormData(page, { imagen: false });

    const submitButton = page.getByLabel('Guardar información del perro');
    await submitButton.scrollIntoViewIfNeeded();
    await submitButton.click();

    await expect(page.getByTestId('error-imagenes')).toBeVisible();
    await expect(page.getByText('Debes agregar al menos una foto')).toBeVisible();
  });

  test('❌ P13: Falta rating de personalidad - reactividad', async ({ page }) => {
    await fillFormData(page, { reactividad: null });

    const submitButton = page.getByLabel('Guardar información del perro');
    await submitButton.scrollIntoViewIfNeeded();
    await submitButton.click();

    await expect(page.getByTestId('error-personalidad-reactividad')).toBeVisible();
    await expect(page.getByTestId('error-personalidad-reactividad')).toContainText('Requerido');
  });

  test('❌ P14: Falta rating de personalidad - miedosidad', async ({ page }) => {
    await fillFormData(page, { miedosidad: null });

    const submitButton = page.getByLabel('Guardar información del perro');
    await submitButton.scrollIntoViewIfNeeded();
    await submitButton.click();

    await expect(page.getByTestId('error-personalidad-miedosidad')).toBeVisible();
  });

  test('❌ P15: Falta rating de compatibilidad - niños', async ({ page }) => {
    await fillFormData(page, { ninos: null });

    const submitButton = page.getByLabel('Guardar información del perro');
    await submitButton.scrollIntoViewIfNeeded();
    await submitButton.click();

    await expect(page.getByTestId('error-compatibilidad-ninos')).toBeVisible();
  });

  test('❌ P16: Falta rating de compatibilidad - otros perros', async ({ page }) => {
    await fillFormData(page, { otrosPerros: null });

    const submitButton = page.getByLabel('Guardar información del perro');
    await submitButton.scrollIntoViewIfNeeded();
    await submitButton.click();

    await expect(page.getByTestId('error-compatibilidad-otrosPerros')).toBeVisible();
  });

  test('❌ P17: Múltiples campos vacíos simultáneamente', async ({ page }) => {
    // Solo sube imagen, todo lo demás vacío
    await uploadTestImage(page);
    const submitButton = page.getByLabel('Guardar información del perro');
    await submitButton.scrollIntoViewIfNeeded();
    await submitButton.click();

    await expect(page.getByTestId('error-message')).toBeVisible();
    await expect(page.getByText('Por favor, completa todos los campos obligatorios')).toBeVisible();
  });

  // ========================================
  // CASOS DE LÍMITES
  // ========================================

  test('🔄 P18: Historia con exactamente 1 carácter', async ({ page }) => {
    await fillFormData(page, { historia: 'A' });

    const submitButton = page.getByLabel('Guardar información del perro');
    await submitButton.scrollIntoViewIfNeeded();
    await submitButton.click();

    await expect(page.getByRole('status')).toBeVisible({ timeout: 15000 });
  });

  test('🔄 P19: Intento de exceder límite de historia (>1500)', async ({ page }) => {
    const historiaLarga = 'A'.repeat(1600);

    await page.getByTestId('historia-textarea').fill(historiaLarga);

    const valorActual = await page.getByTestId('historia-textarea').inputValue();
    expect(valorActual.length).toBeLessThanOrEqual(1500);

    await expect(page.getByTestId('historia-counter')).toContainText('1500/1500');
  });

  test('🔄 P20: Todos los tamaños válidos', async ({ page }) => {
    const tamanos = ['mini', 'pequeño', 'mediano', 'grande', 'gigante'];

    for (let i = 0; i < tamanos.length; i++) {
      if (i > 0) {
        await page.reload();
        await page.waitForTimeout(20000); // Esperar autenticación después del reload
        await page.waitForSelector('[aria-label="Formulario de registro de perro"]');
        await page.waitForTimeout(1000);
      }

      await fillFormData(page, { nombre: `Perro_${tamanos[i]}`, tamano: tamanos[i] });

      const submitButton = page.getByLabel('Guardar información del perro');
      await submitButton.scrollIntoViewIfNeeded();
      await submitButton.click();

      await expect(page.getByRole('status')).toBeVisible({ timeout: 15000 });
      await page.waitForTimeout(1500);
    }
  });

  test('🔄 P21: Ambos sexos válidos', async ({ page }) => {
    const sexos = ['macho', 'hembra'];

    for (let i = 0; i < sexos.length; i++) {
      if (i > 0) {
        await page.reload();
        await page.waitForTimeout(20000); // Esperar autenticación después del reload
        await page.waitForSelector('[aria-label="Formulario de registro de perro"]');
        await page.waitForTimeout(1000);
      }

      await fillFormData(page, { nombre: `Perro_${sexos[i]}`, sexo: sexos[i] });

      const submitButton = page.getByLabel('Guardar información del perro');
      await submitButton.scrollIntoViewIfNeeded();
      await submitButton.click();

      await expect(page.getByRole('status')).toBeVisible({ timeout: 15000 });
      await page.waitForTimeout(1500);
    }
  });
});
