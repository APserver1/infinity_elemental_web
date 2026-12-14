// Prueba del editor de skins en /perfil con un navegador real: inicia sesión
// con una cuenta temporal, pinta, guarda, recarga y comprueba que la skin quedó
// en la cuenta. Necesita la web en marcha (npm run dev) e INSFORGE_API_KEY para
// borrar la cuenta temporal al final.
// Uso: WEB_URL=http://localhost:5173 INSFORGE_API_KEY=... node scripts/test-player-skins-web.mjs [carpeta_capturas]
import fs from "node:fs";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { createClient } from "@insforge/sdk";

const url = "https://insforge.cineasta.org";
const web = process.env.WEB_URL || "http://localhost:5173";
const shots = process.argv[2] || "screenshots";
const anonKey = fs.readFileSync(".env.local", "utf8").match(/VITE_INSFORGE_ANON_KEY=(.*)/)[1].trim();
const email = `ie-test-skin-web-${Date.now()}@example.com`;
const password = "TestInfinity_92!";
const client = createClient({ baseUrl: url, anonKey });
const signUp = await client.auth.signUp({ email, password, name: "SkinTest" });
assert.equal(signUp.error, null, JSON.stringify(signUp.error));
const userId = signUp.data.user.id;
await client.database.from("ie_profiles").upsert({ id: userId, nickname: `skin_${Date.now() % 1e8}`, display_name: "Skin Test", bio: "" });

const browser = await chromium.launch();
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(`${web}/login`);
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', password);
  await page.click('form button.button');
  await page.waitForURL(/\/perfil/, { timeout: 30000 });
  await page.waitForSelector(".skin-panel .ss-2d");
  await page.waitForFunction(() => document.querySelector(".skin-status")?.textContent.includes("predeterminada"), null, { timeout: 30000 });
  await page.locator(".skin-panel").scrollIntoViewIfNeeded();
  const box = await page.locator(".ss-2d").boundingBox();
  await page.mouse.move(box.x + 22 * 6, box.y + 22 * 6);
  await page.mouse.down();
  await page.mouse.move(box.x + 30 * 6, box.y + 22 * 6, { steps: 8 });
  await page.mouse.up();
  const readPixel = () =>
    page.evaluate(() => {
      const c = document.querySelector(".ss-2d");
      const px = c.getContext("2d").getImageData(25 * 6 + 3, 22 * 6 + 3, 1, 1).data;
      return [px[0], px[1], px[2]];
    });
  const painted = await readPixel();
  await page.click(".skin-panel-actions button.button:not(.glass)");
  await page.waitForFunction(() => document.querySelector(".skin-status")?.textContent.includes("guardada"), null, { timeout: 30000 });
  await page.waitForTimeout(500);
  await page.locator(".skin-panel").screenshot({ path: `${shots}/web_skin_panel.png` });
  const saved = await client.database.from("ie_player_skins").select("png_base64").eq("user_id", userId).maybeSingle();
  assert.ok(saved.data?.png_base64?.startsWith("iVBORw0KGgo"), "la skin no quedó guardada");
  await page.reload();
  await page.waitForFunction(() => document.querySelector(".skin-status")?.textContent.includes("Skin de tu cuenta"), null, { timeout: 30000 });
  const roundTrip = await readPixel();
  assert.deepEqual(roundTrip, painted, `el píxel pintado no se conservó: ${roundTrip} != ${painted}`);
  assert.deepEqual(errors, []);
  console.log("SKINS_WEB: PASS");
} finally {
  await browser.close();
  const del = await fetch(`${url}/api/auth/users`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${process.env.INSFORGE_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ userIds: [userId] }),
  });
  console.log("cuenta temporal borrada:", del.status);
}
