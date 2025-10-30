import { test as setup, expect } from '@playwright/test';

const authFile = 'playwright/.auth/user.json';

setup('authenticate', async ({ page }) => {
  // Ir a la página de login
  await page.goto('/login');
  
  // Llenar el formulario con credenciales de prueba
  await page.locator('input[name="correo"]').fill('test@exxample.com'); // Cambia por tu email de prueba
  await page.locator('input[name="password"]').fill('password123*');    // Cambia por tu password de prueba
  
  // Marcar "Mantener la sesión iniciada"
  await page.locator('input#rememberMe').check();
  
  // Hacer click en el botón "Ingresar"
  await page.getByRole('button', { name: /ingresar/i }).click();
  
  // Esperar a que la navegación complete
  // Puede ir a /home/adoptar o /editar-perfil
  await page.waitForURL(/home\/adoptar|editar-perfil/i, { timeout: 10000 });
  
  // Verificar que estamos autenticados
  expect(page.url()).toMatch(/home|editar-perfil/i);
  
  // Guardar el estado de autenticación
  await page.context().storageState({ path: authFile });
});