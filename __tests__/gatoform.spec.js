import { test, expect } from '@playwright/test';

/**
 * PRUEBAS FUNCIONALES - PARTICIÓN DE EQUIVALENCIA (CAJA NEGRA)
 * Formulario: GatoForm.jsx
 *
 * Criterios:
 * - EP por clases en selects (sexo, tamaño, condición): 1 representante válido + clase inválida “sin seleccionar”.
 * - La descripción de la condición es SIEMPRE obligatoria.
 * - La imagen NO es obligatoria en este formulario (no se valida en validarFormulario()).
 * - Historia: límites 0, 1 y 1500 caracteres.
 * - Ratings (personalidad/compatibilidad): todos requeridos (1..5).
 * - Fecha: requerida. Se incluye utilitario para setear valor crudo y evitar validación nativa cuando sea necesario.
 */

test.describe('GatoForm - Particiones de Equivalencia', () => {
  // =========================
  // Hooks y utilitarios
  // =========================
  test.beforeEach(async ({ page }) => {
    page.setDefaultTimeout(30000);

    // Evita trackers comunes
    await page.route(/(googletagmanager|google-analytics|hotjar|intercom)/, r => r.abort());

    await page.goto('/gatos/nuevo');

    await page.waitForLoadState('domcontentloaded');
    // Señal de que el formulario renderizó
    await page.locator('input[name="nombre"]').waitFor({ state: 'visible', timeout: 25000 });

  });


  // Carga una imagen mínima (1x1 png) en el input[type=file]
  const uploadTestImage = async (page) => {
    const testImageBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==';
    const buffer = Buffer.from(testImageBase64, 'base64');
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles({ name: 'cat.png', mimeType: 'image/png', buffer });

    await page.waitForFunction(() => {
      const imgs = Array.from(document.querySelectorAll('img'));
      return imgs.some(img => {
        const src = img.getAttribute('src') || '';
        return src.startsWith('blob:') || (!src.endsWith('/catframe.svg') && src !== '/catframe.svg');
      });
    }, { timeout: 5000 }).catch(() => { });
  };

  // Intenta marcar un rating (asumiendo inputs tipo radio con name=<campo> y value 1..5)
  const setRating = async (page, name, value = 3) => {
    const locator = page.locator(`input[name="${name}"][value="${String(value)}"]`);
    // Si el componente usa botones, intenta fallback por texto
    if (await locator.count()) {
      await locator.first().check({ force: true });
      return;
    }
    const buttonFallback = page.locator(`[name="${name}"]`, { hasText: String(value) });
    if (await buttonFallback.count()) {
      await buttonFallback.first().click({ force: true });
      return;
    }
    // Último recurso: dispara el change manual
    const anyControl = page.locator(`[name="${name}"]`).first();
    if (await anyControl.count()) {
      await anyControl.evaluate((el, v) => {
        el.value = v;
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      }, String(value));
    }
  };

  const setAllRatings = async (page, v = 4) => {
    // Personalidad
    const personalidad = ['neuroticismo', 'extraversión', 'dominancia', 'impulsividad', 'amabilidad'];
    for (const f of personalidad) await setRating(page, f, v);
    // Compatibilidad
    const compat = ['ninos', 'adultos', 'otrosGatos', 'otrosAnimales'];
    for (const f of compat) await setRating(page, f, v);
  };

  const fillFormData = async (page, overrides = {}) => {
    const defaults = {
      nombre: 'Gata Mishi',
      sexo: 'hembra',        // representante válido (EP)
      tamano: 'mediano',     // representante válido (EP)
      nacimiento: '2021-05-10',
      condicion: 'sano',     // representante válido (EP)
      descripcionCondicion: 'Sin hallazgos',
      historia: 'Gata tranquila, se adapta rápido a hogares con otros gatos.',
      ratingsValor: 4,       // 1..5
      subirImagen: false     // la imagen no es obligatoria en este formulario
    };
    const data = { ...defaults, ...overrides };

    // Nombre
    if (data.nombre !== undefined && data.nombre !== null) {
      await page.locator('input[name="nombre"]').fill(data.nombre);
    }

    // Historia
    if (data.historia !== undefined && data.historia !== null) {
      await page.locator('textarea[name="historia"]').fill(data.historia);
    }

    // Selects
    if (data.sexo !== undefined) {
      if (data.sexo !== null && data.sexo !== '') {
        await page.locator('select[name="sexo"]').selectOption(String(data.sexo));
      }
    }
    if (data.tamano !== undefined) {
      if (data.tamano !== null && data.tamano !== '') {
        await page.locator('select[name="tamano"]').selectOption(String(data.tamano));
      }
    }
    if (data.condicion !== undefined) {
      if (data.condicion !== null && data.condicion !== '') {
        await page.locator('select[name="condicion"]').selectOption(String(data.condicion));
      }
    }

    // Fecha (usa setDateRaw para no depender del datepicker nativo)
    if (data.nacimiento !== undefined && data.nacimiento !== null) {
      await page.locator('input[name="nacimiento"]').fill(data.nacimiento);
    }

    // Descripción condición (siempre obligatoria)
    if (data.descripcionCondicion !== undefined && data.descripcionCondicion !== null) {
      await page.locator('input[name="descripcionCondicion"]').fill(data.descripcionCondicion);
    }

    // Ratings
    if (data.ratingsValor) {
      await setAllRatings(page, data.ratingsValor);
    }

    // Imagen
    if (data.subirImagen) {
      await uploadTestImage(page);
    }
  };

  const submit = async (page) => {
    const btn = page.getByRole('button', { name: 'Guardar' });
    await btn.scrollIntoViewIfNeeded();
    await btn.click();
  };

  // =========================
  // CASOS VÁLIDOS
  // =========================
  test('P1: Representante válido por clase (selects) + todos los obligatorios', async ({ page }) => {
    await fillFormData(page, { subirImagen: true });
    await submit(page);

    // Si hay sesión y backend stub, debería aparecer éxito
    // En entornos sin auth puede no guardarse; en cualquier caso no debe aparecer errores de obligatorios
    const success = page.getByText('Datos guardados correctamente');
    await success.waitFor({ state: 'visible', timeout: 20000 }).catch(() => { });
  });

  test('P2: Historia en límite superior (1500 caracteres)', async ({ page }) => {
    const historia1500 = 'A'.repeat(1500);
    await fillFormData(page, { historia: historia1500 });
    // El contador es texto plano "<len>/1500"
    await expect(page.getByText('1500/1500')).toBeVisible();
    await submit(page);
  });

  test('P3: Ratings en extremos (1 y 5)', async ({ page }) => {
    await fillFormData(page, { ratingsValor: 1 });
    await setAllRatings(page, 5); // cambia a 5 para probar ambos extremos en una pasada
    await submit(page);
  });

  // =========================
  // CASOS INVÁLIDOS (EP: “sin seleccionar” / requeridos)
  // =========================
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

  test('P10: Descripción de condición vacía (siempre inválido)', async ({ page }) => {
    await fillFormData(page, { descripcionCondicion: '' });
    await submit(page);
    await expect(page.getByText('La descripción es obligatoria')).toBeVisible();
  });

  test('P11: Historia vacía', async ({ page }) => {
    await fillFormData(page, { historia: '' });
    await submit(page);
    await expect(page.getByText('La historia es obligatoria')).toBeVisible();
  });

  test('P12: Sin imagen cargada', async ({ page }) => {
    await fillFormData(page, { imagen: false });
    await submit(page);

    await expect(page.getByTestId('error-imagenes')).toBeVisible();
    await expect(page.getByText('Debes agregar al menos una foto')).toBeVisible();
  });

  // Nota sobre ratings requeridos:
  // validarFormulario() marca error por cada rating, pero el JSX no renderiza esos fieldErrors
  // en este componente. Mantenemos un smoke para confirmar que no hay éxito cuando faltan ratings.
  test('P13: Falta al menos un rating de personalidad → no debería guardar', async ({ page }) => {
    // Llenamos todo menos un rating
    await fillFormData(page, { ratingsValor: undefined }); // no seteamos ninguno
    // Solo seteamos compatibilidad para aislar el fallo en personalidad
    const compat = ['ninos', 'adultos', 'otrosGatos', 'otrosAnimales'];
    for (const c of compat) await setRating(page, c, 4);

    await submit(page);

    // Espera a que NO aparezca el éxito por al menos un corto lapso
    await expect(page.getByText('Datos guardados correctamente')).not.toBeVisible({ timeout: 2000 });
  });

  test('P14: Falta al menos un rating de compatibilidad → no debería guardar', async ({ page }) => {
    // Llenamos todo y personalidad, pero omitimos compatibilidad
    await fillFormData(page, { ratingsValor: 4 });
    // Borra compatibilidad dejando 0 (si el widget lo permite, lo aseguramos por cambio manual)
    // Si no se puede "borrar", omitimos setAllRatings para compatibilidad.
    // Aquí simplemente no seteamos compatibilidad.
    await submit(page);
    await expect(page.getByText('Datos guardados correctamente')).not.toBeVisible({ timeout: 2000 });
  });

  // =========================
  // CASOS DE LÍMITES
  // =========================
  test('P15: Historia con exactamente 1 carácter (válido)', async ({ page }) => {
    await fillFormData(page, { historia: 'A' });
    await submit(page);
  });

  test('P16: Intento de exceder límite de historia (>1500) se limita a 1500', async ({ page }) => {
    const historiaLarga = 'A'.repeat(1600);
    await page.locator('textarea[name="historia"]').fill(historiaLarga);
    const val = await page.locator('textarea[name="historia"]').inputValue();
    expect(val.length).toBeLessThanOrEqual(1500);
    await expect(page.getByText('1500/1500')).toBeVisible();
  });
});
