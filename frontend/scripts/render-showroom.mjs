// Regenerate transparent stills of the built-in designs for WebGL-free devices.
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { mkdir, writeFile } from 'node:fs/promises';
import { DEFAULT_HERO_3D } from '../../backend/src/constants/hero3dDefaults.js';
const server = await createServer({
  root: fileURLToPath(new URL('../', import.meta.url)),
  server: { host: '127.0.0.1', port: 5187 },
});
await server.listen();
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage();
  await page.route('**/*', (route) => {
    if (route.request().resourceType() === 'document')
      return route.fulfill({ contentType: 'text/html', body: '<html></html>' });
    return route.continue();
  });
  await page.goto(server.resolvedUrls.local[0]);
  const output = new URL('../public/showroom/', import.meta.url);
  await mkdir(output, { recursive: true });
  const pngs = await page.evaluate(async (items) => {
    const path = '/src/components/customer/hero3d/';
    const { leatherModel } = await import(path + 'atelier.js');
    const { frameModel, grainTexture, lightStudio, restPose } = await import(path + 'studio.js');
    const { WebGLRenderer, Scene, OrthographicCamera } = await import(path + 'studio.js');
    const renderer = new WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
    });
    renderer.setSize(768, 768);
    const camera = new OrthographicCamera(-0.61, 0.61, 0.61, -0.61, 0.1, 20);
    camera.position.z = 4;
    const scene = new Scene(),
      grain = grainTexture();
    lightStudio(renderer, scene);
    const thumbnail = document.createElement('canvas');
    thumbnail.width = thumbnail.height = 160;
    const ctx = thumbnail.getContext('2d');
    return items.map((item) => {
      const model = frameModel(leatherModel(item.shapePreset, item.leatherColor, grain));
      model.rotation.set(...restPose(item.shapePreset));
      scene.add(model);
      renderer.render(scene, camera);
      scene.remove(model);
      ctx.clearRect(0, 0, 160, 160);
      ctx.drawImage(renderer.domElement, 0, 0, 160, 160);
      return [renderer.domElement, thumbnail].map((canvas) => canvas.toDataURL().split(',')[1]);
    });
  }, DEFAULT_HERO_3D.items);
  for (const [i, pair] of pngs.entries())
    for (const [suffix, png] of [
      ['', pair[0]],
      ['-small', pair[1]],
    ])
      await writeFile(
        new URL(DEFAULT_HERO_3D.items[i].shapePreset + suffix + '.png', output),
        Buffer.from(png, 'base64')
      );
} finally {
  await browser.close();
  await server.close();
}
