// Pruebas en navegador. Las ejecuta `npm run test:e2e`; el servidor estático lo arranca Playwright.
import { defineConfig, devices } from '@playwright/test';

const PUERTO = 8799;
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  // Capturar el menú con WebGL por software tarda: las capturas tienen más margen
  expect: { timeout: 15_000, toHaveScreenshot: { maxDiffPixelRatio: 0.02, timeout: 50_000 } },
  fullyParallel: true,
  workers: 2, // WebGL por software gasta mucha CPU: más en paralelo lo hace lento e inestable
  forbidOnly: !!process.env.CI,
  retries: 0, // una prueba intermitente se arregla, no se reintenta
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PUERTO}`,
    viewport: { width: 1280, height: 720 },
    // WebGL por software, igual en cualquier máquina
    launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] },
  },
  projects: [
    { name: 'ordenador', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 720 } } },
    { name: 'movil', use: { ...devices['Pixel 7'] }, testMatch: /interfaz\.spec/ },
  ],
  webServer: { command: `node tests/servidor.mjs ${PUERTO}`, url: `http://localhost:${PUERTO}/juego.html`, reuseExistingServer: !process.env.CI },
});
