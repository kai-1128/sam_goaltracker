// Draws the app icon and iPhone launch screens. Run with: node scripts/make-icons.mjs
import { mkdir, readFile } from "node:fs/promises";
import { chromium } from "@playwright/test";

const source = await readFile("src/app/startup-images.ts", "utf8");
const screens = [...source.matchAll(/width: (\d+), height: (\d+), ratio: (\d)/g)].map((m) => m.slice(1).map(Number));

const css = await (
  await fetch("https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,opsz@0,11..96;1,11..96&display=block", {
    headers: { "User-Agent": "Mozilla/5.0 Chrome/140.0" },
  })
).text();
// Fonts are inlined so the page needs no network of its own.
let inlined = css.split("/* latin */").slice(1).join("/* latin */");
for (const [, url] of css.matchAll(/url\((https:[^)]+)\)/g)) {
  if (!inlined.includes(url)) continue;
  const bytes = Buffer.from(await (await fetch(url)).arrayBuffer());
  inlined = inlined.replaceAll(url, `data:font/woff2;base64,${bytes.toString("base64")}`);
}

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
async function draw(path, width, height, body, ratio = 1) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: ratio });
  await page.setContent(`<style>${inlined}*{margin:0}body{background:#090909;color:#eae5dc;font-family:"Bodoni Moda";height:100vh;overflow:hidden;display:grid;place-items:center}</style>${body}`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path });
  await page.close();
}

// A lowercase s under a bar of light. `scale` leaves room for round masks.
const icon = (size, scale = 1) => {
  const u = (size * scale) / 100;
  return `<div style="position:relative;width:${100 * u}px;height:${100 * u}px">
    <div style="position:absolute;left:${27 * u}px;right:${27 * u}px;top:${21 * u}px;height:${Math.max(1, 1.6 * u)}px;background:#a58d6d"></div>
    <div style="position:absolute;inset:0;text-align:center;font-style:italic;font-size:${88 * u}px;line-height:${100 * u}px;transform:translate(${-1 * u}px,${-4 * u}px)">s</div>
  </div>`;
};

await mkdir("public/icons", { recursive: true });
await mkdir("public/startup", { recursive: true });
await draw("public/icons/icon-192.png", 192, 192, icon(192));
await draw("public/icons/icon-512.png", 512, 512, icon(512));
await draw("public/icons/maskable-512.png", 512, 512, icon(512, 0.8));
await draw("src/app/apple-icon.png", 180, 180, icon(180));
await draw("src/app/icon.png", 48, 48, icon(48, 1.25));
for (const [w, h, ratio] of screens) {
  await draw(`public/startup/${w * ratio}x${h * ratio}.png`, w, h, `<p style="font-size:20px;letter-spacing:-.012em">sam's goal tracker</p>`, ratio);
}
await browser.close();
