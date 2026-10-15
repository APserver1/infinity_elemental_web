import fs from "node:fs";
import assert from "node:assert/strict";
import { createClient, createAdminClient } from "@insforge/sdk";
import { chromium, expect } from "@playwright/test";
const baseUrl = "https://insforge.cineasta.org";
const anonKey = fs
  .readFileSync(".env.local", "utf8")
  .match(/VITE_INSFORGE_ANON_KEY=(.*)/)[1]
  .trim();
const admin = createAdminClient({
  baseUrl,
  apiKey: process.env.INSFORGE_API_KEY,
});
const normal = createClient({ baseUrl, anonKey });
const guest = createClient({ baseUrl, anonKey });
const ok = (r) => {
  assert.equal(r.error, null, JSON.stringify(r.error));
  return r.data;
};
const email = `ie-test-publications-${Date.now()}@example.com`;
const password = "TestInfinity_92!";
const nickname = "editor_" + Date.now();
const title = "Prueba editorial temporal";
let userId, postId, browser, page;
const uploaded = new Set();
try {
  const session = ok(
    await normal.auth.signUp({ email, password, name: nickname }),
  );
  userId = session.user.id;
  assert.ok(session.accessToken);
  ok(
    await normal.database
      .from("ie_profiles")
      .upsert({ id: userId, nickname, display_name: nickname, bio: "" }),
  );
  assert.ok(
    (
      await normal.database
        .from("ie_posts")
        .insert({ title: "Forbidden", author_id: userId })
    ).error,
    "Normal users cannot write posts",
  );
  ok(await admin.database.from("ie_admins").insert({ user_id: userId }));
  assert.equal(
    ok(
      await normal.database.from("ie_admins").select("*").eq("user_id", userId),
    ).length,
    1,
  );
  browser = await chromium.launch();
  page = await browser.newPage({ viewport: { width: 1512, height: 1000 } });
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.log("Page runtime error:", e.message);
  });
  page.on("response", async (response) => {
    if (
      response.request().method() === "PUT" &&
      response.url().includes("/api/storage/buckets/ie-media/objects/")
    ) {
      try {
        const data = await response.json();
        if (data.url) uploaded.add(data.url);
      } catch {}
    }
  });
  await page.goto("http://localhost:5173/login");
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(password);
  await page
    .getByRole("button", { name: "Iniciar sesión", exact: true })
    .click();
  await expect(page).toHaveURL(/perfil/);
  await page
    .locator(".desktop-nav")
    .getByRole("link", { name: "Publicaciones", exact: true })
    .click();
  await page
    .getByRole("link", { name: "Nueva publicación", exact: true })
    .click();
  await page.locator('input[name="post-title"]').fill(title);
  await page
    .locator('input[name="post-subtitle"]')
    .fill("Una historia con su propia identidad");
  await page
    .locator('textarea[name="post-description"]')
    .fill(
      "Prueba de una publicación completa con tipografía, imágenes y secciones laterales.",
    );
  await page
    .locator(".post-banner-upload input")
    .setInputFiles("public/images/mountains.png");
  await expect(page.locator(".post-banner-editor>img")).toHaveAttribute(
    "src",
    /https:/,
    { timeout: 30000 },
  );
  const first = page.locator('[contenteditable="true"]').first();
  await first.fill("Palabra destacada y texto normal");
  await first.press("Home");
  await page.keyboard.down("Shift");
  for (let i = 0; i < 7; i++) await page.keyboard.press("ArrowRight");
  await page.keyboard.up("Shift");
  const toolbar = page.getByRole("toolbar").first();
  await toolbar.getByRole("button", { name: "Negrita", exact: true }).click();
  await toolbar.getByLabel("Fuente", { exact: true }).selectOption("Georgia");
  await toolbar.getByLabel("Tamaño del texto").selectOption("24px");
  await toolbar.getByLabel("Color del texto", { exact: true }).fill("#eab308");
  await expect(first.locator("strong")).toHaveText("Palabra");
  assert.ok((await first.innerHTML()).includes("Georgia"));
  assert.ok((await first.innerHTML()).includes("24px"));
  await toolbar
    .getByRole("button", { name: "Seleccionar párrafo", exact: true })
    .click();
  await toolbar
    .getByRole("button", { name: "Centrar texto", exact: true })
    .click();
  await expect(first.locator("p")).toHaveCSS("text-align", "center");
  await first.press("Control+End");
  await first.press("Enter");
  await page.keyboard.type("Segundo parrafo independiente.");
  await toolbar.getByLabel("Tipo de párrafo").selectOption("h2");
  await expect(first.locator("h2")).toHaveText(
    "Segundo parrafo independiente.",
  );
  await toolbar
    .getByRole("button", { name: "Insertar tabla", exact: true })
    .click();
  await expect(first.locator("table tr")).toHaveCount(3);
  await page.getByRole("button", { name: "+ Fila", exact: true }).click();
  await expect(first.locator("table tr")).toHaveCount(4);
  await page.getByRole("button", { name: "Quitar tabla", exact: true }).click();
  await expect(first.locator("table")).toHaveCount(0);
  await page
    .locator('.rich-editor input[type="file"]')
    .first()
    .setInputFiles("public/images/meadow.png");
  await expect(first.locator("img")).toHaveCount(1, { timeout: 30000 });
  await first.locator("img").click();
  await page
    .getByLabel("Ancho de la imagen insertada", { exact: true })
    .selectOption("50%");
  await page
    .getByLabel("Alineación de la imagen insertada", { exact: true })
    .selectOption("right");
  await expect(first.locator("img")).toHaveAttribute("data-width", "50%");
  await page.locator(".post-add-trigger").click();
  await page
    .locator(".post-layout-picker button")
    .filter({ hasText: "Imagen a la izquierda" })
    .click();
  await page
    .getByLabel("Subir imagen de sección 2", { exact: true })
    .setInputFiles("public/images/river.png");
  await expect(page.locator(".post-section-image-preview img")).toHaveCount(1, {
    timeout: 30000,
  });
  await page
    .getByLabel("Formato de imagen 2", { exact: true })
    .selectOption("3 / 4");
  await page
    .getByRole("textbox", { name: "Texto de sección 2", exact: true })
    .fill(
      "Un río entre bloques. Esta sección combina una imagen con su historia.",
    );
  await page
    .getByRole("button", { name: "Duplicar sección 2", exact: true })
    .click();
  await page
    .getByLabel("Composición de sección 3", { exact: true })
    .selectOption("image-right");
  await page
    .getByRole("textbox", { name: "Texto de sección 3", exact: true })
    .fill("Otra perspectiva. La imagen ahora aparece a la derecha.");
  await page
    .getByRole("button", { name: "Subir sección 3", exact: true })
    .click();
  await expect(
    page.getByLabel("Composición de sección 2", { exact: true }),
  ).toHaveValue("image-right");
  await page.getByRole("button", { name: "Vista previa", exact: true }).click();
  await expect(
    page.locator(".article-preview .post-layout-image-left"),
  ).toHaveCount(1);
  await expect(
    page.locator(".article-preview .post-layout-image-right"),
  ).toHaveCount(1);
  await expect(
    page.locator(".article-preview strong").filter({ hasText: "Palabra" }),
  ).toHaveCount(1);
  await fs.promises.mkdir(".backend/screenshots", { recursive: true });
  await page.screenshot({
    path: ".backend/screenshots/publication-preview-desktop.png",
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "Seguir editando", exact: true })
    .click();
  await page
    .locator(".post-editor-actions")
    .getByRole("button", { name: "Guardar borrador", exact: true })
    .click();
  await expect(page).toHaveURL(/\/publicaciones\/[^/]+\/editar$/, {
    timeout: 30000,
  });
  postId = page.url().split("/").at(-2);
  const read = async () =>
    ok(
      await admin.database
        .from("ie_posts")
        .select("*")
        .eq("id", postId)
        .single(),
    );
  let saved = await read();
  assert.equal(saved.author_name, nickname);
  assert.equal(saved.sections.length, 3);
  assert.equal(saved.status, "draft");
  assert.equal(
    ok(await guest.database.from("ie_posts").select("*").eq("id", postId))
      .length,
    0,
  );
  await page.locator('input[name="post-title"]').fill("Copia local recuperada");
  await page
    .locator(".desktop-nav")
    .getByRole("link", { name: "Publicaciones", exact: true })
    .click();
  await page.goto(`http://localhost:5173/publicaciones/${postId}/editar`);
  await page
    .getByRole("button", { name: "Recuperar cambios", exact: true })
    .click();
  await expect(page.locator('input[name="post-title"]')).toHaveValue(
    "Copia local recuperada",
  );
  await page.locator('input[name="post-title"]').fill(title);
  await page
    .locator(".post-editor-actions")
    .getByRole("button", { name: "Guardar borrador", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText("Borrador guardado", {
    timeout: 30000,
  });
  await page.reload();
  await expect(
    page.locator('[contenteditable="true"]').first().locator("strong"),
  ).toHaveText("Palabra");
  await page.getByRole("button", { name: "Publicar", exact: true }).click();
  await expect(page.getByRole("status")).toContainText(
    "visible para los lectores",
    { timeout: 30000 },
  );
  saved = await read();
  assert.equal(saved.status, "published");
  const revision = saved.revision;
  const stale = await admin.database
    .from("ie_posts")
    .update({ title: "Stale update" })
    .eq("id", postId)
    .eq("revision", revision - 1)
    .select();
  assert.equal(ok(stale).length, 0);
  const reader = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
  });
  await reader.goto("http://localhost:5173/publicaciones");
  await reader
    .getByRole("link")
    .filter({ has: reader.getByRole("heading", { name: title, exact: true }) })
    .click();
  await expect(
    reader.getByRole("heading", { name: title, exact: true }),
  ).toBeVisible();
  await expect(reader.locator(".post-article-meta")).toContainText(nickname);
  await expect(reader.locator(".post-rich-content strong")).toHaveText(
    "Palabra",
  );
  await expect(reader.locator(".post-layout-image-left")).toHaveCount(1);
  await expect(reader.locator(".post-layout-image-right")).toHaveCount(1);
  await expect(
    reader.getByRole("link", { name: "Editar publicación", exact: true }),
  ).toHaveCount(0);
  await reader.setViewportSize({ width: 390, height: 844 });
  await reader.screenshot({
    path: ".backend/screenshots/publication-mobile.png",
    fullPage: true,
  });
  assert.equal(
    await reader.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    ),
    false,
    "Article fits a mobile screen",
  );
  await page
    .getByRole("button", { name: "Retirar publicación", exact: true })
    .first()
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Retirar publicación", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText("Borrador guardado", {
    timeout: 30000,
  });
  assert.equal(
    ok(await guest.database.from("ie_posts").select("*").eq("id", postId))
      .length,
    0,
  );
  await page
    .getByRole("button", { name: "Eliminar publicación", exact: true })
    .first()
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Eliminar", exact: true })
    .click();
  await expect(page).toHaveURL("http://localhost:5173/publicaciones");
  assert.equal(
    ok(await admin.database.from("ie_posts").select("id").eq("id", postId))
      .length,
    0,
  );
  assert.deepEqual(errors, []);
  console.log(
    "PASS: admin-only editing, banner uploads, word-level bold/font/size/color, paragraph alignment, sections/images/reorder/duplicate, preview, persisted drafts, author identity, publication cards and page, concurrency protection, mobile layout, unpublish and delete.",
  );
} catch (error) {
  if (page) {
    console.log("Failure URL:", page.url());
    console.log(
      "Page:",
      (await page.locator("body").innerText()).slice(0, 4000),
    );
    await page.screenshot({
      path: ".backend/publication-test-failure.png",
      fullPage: true,
    });
  }
  throw error;
} finally {
  if (userId) {
    const rows = ok(
      await admin.database.from("ie_posts").select("*").eq("author_id", userId),
    );
    for (const row of rows) {
      for (const match of JSON.stringify(row).matchAll(
        /https:[^"\s]+\/api\/storage\/buckets\/ie-media\/objects\/[^"\s]+/g,
      ))
        uploaded.add(match[0]);
      ok(await admin.database.from("ie_posts").delete().eq("id", row.id));
    }
  }
  await browser?.close();
  for (const url of uploaded) {
    try {
      const path = new URL(url).pathname.split("/objects/")[1];
      if (path)
        await admin.storage.from("ie-media").remove(decodeURIComponent(path));
    } catch {}
  }
  if (userId) {
    const r = await fetch(`${baseUrl}/api/auth/users`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${process.env.INSFORGE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ userIds: [userId] }),
    });
    assert.ok(r.ok);
  }
  console.log("Temporary publication test data removed.");
}
