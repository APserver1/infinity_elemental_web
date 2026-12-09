// Comprueba que las versiones y descargas son públicas (sin sesión), que cada
// descarga pasa por ie_register_download (contador) y que la web nunca lee
// la columna url de ie_release_assets. Usa respuestas simuladas del backend.
import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";

const baseUrl = process.env.TEST_BASE_URL || "http://localhost:5173";
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.emulateMedia({ reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const assetSelects = [];
  let rpcCalls = 0;
  let downloaded = false;
  const release = {
    id: "release-test",
    title: "Versión de prueba",
    version: "0.1",
    summary: "Notas de la versión.",
    content: "## Cambios\n\nUn nuevo mundo.",
    cover_url: "/images/river.webp",
    status: "published",
    created_at: "2026-10-04T12:00:00Z",
    published_at: "2026-10-04T12:00:00Z",
    download_count: 0,
  };
  const asset = {
    id: "asset-test",
    release_id: release.id,
    platform: "Windows",
    name: "game.zip",
    size: 1024 * 1024,
  };
  await page.route("**/api/auth/**", (route) =>
    route.fulfill({
      status: 401,
      json: { error: "AUTH_INVALID_CREDENTIALS", message: "No token provided" },
    }),
  );
  await page.route("**/api/database/records/**", async (route) => {
    const url = new URL(route.request().url());
    let data = [];
    if (url.pathname.endsWith("/ie_releases"))
      data = url.searchParams.has("id") ? release : [release];
    else if (url.pathname.endsWith("/ie_release_assets")) {
      assetSelects.push(url.searchParams.get("select") || "*");
      data = [asset];
    }
    await route.fulfill({ json: data });
  });
  await page.route("**/api/database/rpc/ie_register_download", async (route) => {
    rpcCalls++;
    assert.deepEqual(route.request().postDataJSON(), { asset_id: asset.id });
    await route.fulfill({ json: baseUrl + "/__test-download/game.zip" });
  });
  await page.route("**/__test-download/**", async (route) => {
    downloaded = true;
    await route.fulfill({
      body: "PK",
      headers: {
        "content-type": "application/zip",
        "content-disposition": 'attachment; filename="game.zip"',
      },
    });
  });

  for (const path of ["/versiones", "/descargas"]) {
    await page.goto(baseUrl + path);
    await expect(page.locator(".release-card")).toHaveCount(1);
    await expect(page.getByText("Inicia sesión para")).toHaveCount(0);
  }
  await expect(page.locator(".requirements").first()).toBeVisible();

  await page.goto(baseUrl + "/versiones/release-test#archivos");
  await expect(
    page.getByRole("heading", { name: release.title, exact: true }),
  ).toBeVisible();
  const row = page.locator(".download-row");
  await expect(row).toHaveCount(1);
  const download = page.waitForEvent("download");
  await row.click();
  await download;
  assert.equal(rpcCalls, 1, "La descarga debe registrarse en el contador");
  assert.ok(downloaded, "El archivo debe descargarse");
  await expect(
    page.getByRole("heading", { name: release.title, exact: true }),
  ).toBeVisible();

  await page.goto(baseUrl + "/");
  await expect(page.locator(".latest-buttons button")).toHaveCount(1);

  for (const select of assetSelects)
    assert.ok(
      !/(^|,)\s*(url|\*)\s*(,|$)/.test(select),
      `La web no debe leer la URL de los archivos (select=${select})`,
    );
  assert.deepEqual(errors, []);
  console.log(
    "PASS: versiones y descargas públicas, descarga contada, sin leer URLs, portada con última versión",
  );
} finally {
  await browser.close();
}
