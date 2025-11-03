import { test, expect } from '@playwright/test';

/**
 * PRUEBAS FUNCIONALES - PARTICIÓN DE EQUIVALENCIA (CAJA NEGRA)
 * Formulario: PerroForm.jsx
 *
 * Ajustes:
 * - EP por clases (representante válido por select + inválida "sin seleccionar").
 * - Sin barrido completo de "condición": no hay lógica distinta entre opciones.
 * - La descripción de la condición es SIEMPRE obligatoria.
 * - Parametrización de requeridos (ratings).
 * - Casos de fecha: futuro y formato inválido.
 */

test.describe('PerroForm - Particiones de Equivalencia', () => {
  test.beforeEach(async ({ page }) => {
    page.setDefaultTimeout(30000);

    // Evitar trackers que entorpecen las pruebas
    await page.route(/(googletagmanager|google-analytics|hotjar|intercom)/, r => r.abort());

    await page.goto('/perros/nuevo');

    await page.waitForLoadState('domcontentloaded');
    await page.waitForSelector('[data-testid="perro-form"]', { state: 'visible', timeout: 25000 });

    // Señal de interacción lista
    await page.locator('input[name="nombre"]').waitFor({ state: 'visible', timeout: 10000 });

    // Opcional: inputs habilitados
    await page.waitForFunction(() => {
      const el = document.querySelector('input[name="nombre"]');
      return !!el && !el.disabled;
    }).catch(() => void 0);
  });

  const uploadTestImage = async (page) => {
    const testImageBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==';
    const buffer = Buffer.from(testImageBase64, 'base64');

    const fileInput = page.getByTestId('file-input');
    await fileInput.setInputFiles({
      name: 'test-image.png',
      mimeType: 'image/png',
      buffer,
    });

    // Verificar previsualización
    await page.waitForFunction(() => {
      const imgs = document.querySelectorAll('[data-testid="imagen-container"] img');
      return Array.from(imgs).some(img => {
        const src = img.getAttribute('src') || '';
        return src.startsWith('blob:') || (src !== '/dogframe.svg' && src !== '');
      });
    }, { timeout: 5000 });
  };

  const fillFormData = async (page, overrides = {}) => {
    const defaults = {
      nombre: 'TestDog',
      imagen: true,
      sexo: 'macho',        // representante válido (EP)
      tamano: 'mediano',    // representante válido (EP)
      nacimiento: '2020-06-15',
      condicion: 'sano',    // representante válido (EP)
      descripcionCondicion: 'Descripción requerida por regla general',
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

    // Nombre
    if (data.nombre !== null && data.nombre !== undefined) {
      const nombreInput = page.locator('input[name="nombre"]');
      await nombreInput.click();
      await nombreInput.fill(data.nombre);
    }

    // Imagen
    if (data.imagen) {
      await uploadTestImage(page);
    }

    // Historia
    if (data.historia !== null && data.historia !== undefined) {
      const historiaTextarea = page.getByTestId('historia-textarea');
      await historiaTextarea.click();
      await historiaTextarea.fill(data.historia);
    }

    // Selects y campos
    if (data.sexo !== undefined) {
      if (data.sexo !== null) {
        await page.locator('select[name="sexo"]').selectOption(data.sexo);
      }
    }

    if (data.tamano !== undefined) {
      if (data.tamano !== null) {
        await page.locator('select[name="tamano"]').selectOption(data.tamano);
      }
    }

    if (data.nacimiento !== undefined) {
      await page.locator('input[name="nacimiento"]').fill(data.nacimiento);
    }

    if (data.condicion !== undefined) {
      if (data.condicion !== null) {
        await page.locator('select[name="condicion"]').selectOption(data.condicion);
      }
    }

    if (data.descripcionCondicion !== null && data.descripcionCondicion !== undefined) {
      await page.locator('input[name="descripcionCondicion"]').fill(data.descripcionCondicion);
    }

    // Ratings de personalidad
    const personalidadFields = ['reactividad', 'miedosidad', 'actividad', 'sociabilidad', 'entrenabilidad', 'sumision', 'agresividad'];
    for (const field of personalidadFields) {
      if (data[field]) {
        const container = page.getByTestId(`personalidad-${field}`);
        const button = container.locator(`button[name="${field}"]`).filter({ hasText: data[field] });
        await expect(button).toBeVisible();
        await expect(button).toBeEnabled();
        await button.click();
      }
    }

    // Ratings de compatibilidad
    const compatibilidadFields = ['ninos', 'adultos', 'otrosPerros', 'otrosAnimales'];
    for (const field of compatibilidadFields) {
      if (data[field]) {
        const container = page.getByTestId(`compatibilidad-${field}`);
        const button = container.locator(`button[name="${field}"]`).filter({ hasText: data[field] });
        await expect(button).toBeVisible();
        await expect(button).toBeEnabled();
        await button.click();
      }
    }
  };

  const submit = async (page) => {
    const submitButton = page.getByLabel('Guardar información del perro');
    await submitButton.scrollIntoViewIfNeeded();
    await submitButton.click();
  };



  // ========================================
  // CASOS VÁLIDOS
  // ========================================

  test('P1: Representante válido de cada clase (selects) + obligatorios completos', async ({ page }) => {
    await fillFormData(page);
    await submit(page);

    const successMessage = page.locator('[data-testid="success-message"]');
    await expect(successMessage).toBeVisible({ timeout: 20000 });
    await expect(successMessage).toContainText('Datos guardados correctamente');
  });

  test('P2: Historia en límite superior (1500 caracteres)', async ({ page }) => {
    const historia1500 = 'A'.repeat(1500);
    await fillFormData(page, { historia: historia1500 });

    await expect(page.getByTestId('historia-counter')).toContainText('1500/1500');

    await submit(page);
    await expect(page.getByRole('status')).toBeVisible({ timeout: 15000 });
  });

  test('P3: Valores extremos de ratings (1 y 5)', async ({ page }) => {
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

    await submit(page);
    await expect(page.getByRole('status')).toBeVisible({ timeout: 15000 });
  });

  // ========================================
  // CASOS INVÁLIDOS (clase inválida "sin seleccionar" / requeridos)
  // ========================================

  test('P5: Nombre vacío', async ({ page }) => {
    await fillFormData(page, { nombre: '' });
    await submit(page);

    await expect(page.getByText('El nombre es obligatorio')).toBeVisible();
  });

  test('P6: Sexo no seleccionado', async ({ page }) => {
    await fillFormData(page, { sexo: null });
    await submit(page);

    await expect(page.getByText('El sexo es obligatorio')).toBeVisible();
  });

  test('P7: Tamaño no seleccionado', async ({ page }) => {
    await fillFormData(page, { tamano: null });
    await submit(page);

    await expect(page.getByText('El tamaño es obligatorio')).toBeVisible();
  });

  test('P8: Fecha de nacimiento vacía', async ({ page }) => {
    await fillFormData(page, { nacimiento: '' });
    await submit(page);

    await expect(page.getByText('La fecha de nacimiento es obligatoria')).toBeVisible();
  });

  test('P9: Condición médica no seleccionada', async ({ page }) => {
    await fillFormData(page, { condicion: null });
    await submit(page);

    await expect(page.getByText('La condición médica es obligatoria')).toBeVisible();
  });

  // REGLA: descripción SIEMPRE obligatoria
  test('P10: Descripción de condición vacía (siempre inválido)', async ({ page }) => {
    await fillFormData(page, { descripcionCondicion: '' });
    await submit(page);

    await expect(page.getByText('La descripción de la condición es obligatoria')).toBeVisible();
  });

  test('P11: Historia vacía', async ({ page }) => {
    await fillFormData(page, { historia: '' });
    await submit(page);

    await expect(page.getByTestId('error-historia')).toBeVisible();
    await expect(page.getByText('La historia es obligatoria')).toBeVisible();
  });

  test('P12: Sin imagen cargada', async ({ page }) => {
    await fillFormData(page, { imagen: false });
    await submit(page);

    await expect(page.getByTestId('error-imagenes')).toBeVisible();
    await expect(page.getByText('Debes agregar al menos una foto')).toBeVisible();
  });

  // Parametrización de ratings requeridos (personalidad + compatibilidad)
  test.describe('P13–P16: Ratings requeridos ausentes', () => {
    const requeridos = [
      { key: 'reactividad', errTestId: 'error-personalidad-reactividad' },
      { key: 'miedosidad', errTestId: 'error-personalidad-miedosidad' },
      { key: 'ninos', errTestId: 'error-compatibilidad-ninos' },
      { key: 'otrosPerros', errTestId: 'error-compatibilidad-otrosPerros' },
    ];

    for (const { key, errTestId } of requeridos) {
      test(`Falta ${key}`, async ({ page }) => {
        await fillFormData(page, { [key]: null });
        await submit(page);

        await expect(page.getByTestId(errTestId)).toBeVisible();
      });
    }
  });

  test('P17: Múltiples campos vacíos simultáneamente', async ({ page }) => {
    // Solo sube imagen; el resto queda sin completar
    await uploadTestImage(page);
    await submit(page);

    await expect(page.getByTestId('error-message')).toBeVisible();
    await expect(page.getByText('Por favor, completa todos los campos obligatorios')).toBeVisible();
  });

  // ========================================
  // CASOS DE LÍMITES
  // ========================================

  test('P18: Historia con exactamente 1 carácter', async ({ page }) => {
    await fillFormData(page, { historia: 'A' });
    await submit(page);

    await expect(page.getByRole('status')).toBeVisible({ timeout: 15000 });
  });

  test('P19: Intento de exceder límite de historia (>1500) se recorta a 1500', async ({ page }) => {
    const historiaLarga = 'A'.repeat(1600);
    await page.getByTestId('historia-textarea').fill(historiaLarga);

    const valorActual = await page.getByTestId('historia-textarea').inputValue();
    expect(valorActual.length).toBeLessThanOrEqual(1500);

    await expect(page.getByTestId('historia-counter')).toContainText('1500/1500');
  });


});
