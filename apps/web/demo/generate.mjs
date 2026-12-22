/**
 * Gera o mapa e as imagens de rua da demonstração em `public/demo/`.
 * Uso, na pasta `apps/web`: `node demo/generate.mjs` (precisa do Playwright com Chromium).
 */
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { cameras } from './world.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.route('http://demo.test/**', async (route) => {
    const name = new URL(route.request().url()).pathname.slice(1);
    if (name === '') return route.fulfill({ contentType: 'text/html', body: '<!doctype html>' });
    return route.fulfill({
      contentType: 'text/javascript',
      body: await readFile(new URL(name, import.meta.url), 'utf8'),
    });
  });
  await page.goto('http://demo.test/');
  const save = (name, dataUrl) =>
    writeFile(
      new URL(`../public/demo/${name}`, import.meta.url),
      Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64'),
    );
  const run = (camera) =>
    page.evaluate(async (current) => {
      const [world, render] = await Promise.all([import('/world.mjs'), import('/render.js')]);
      return current === null
        ? render.drawMap(world, 5)
        : render.drawView(world, current, 1920, 1080);
    }, camera);
  await save('map.png', await run(null));
  for (const camera of cameras) await save(`photo-${camera.id}.jpg`, await run(camera));
} finally {
  await browser.close();
}
