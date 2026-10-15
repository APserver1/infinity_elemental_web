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
const user = createClient({ baseUrl, anonKey });
const guest = createClient({ baseUrl, anonKey });
const email = `ie-test-download-${Date.now()}@example.com`;
const password = "TestInfinity_92!";
const ok = (r) => {
  assert.equal(r.error, null, JSON.stringify(r.error));
  return r.data;
};
let userId, releaseId, draftId, browser;
try {
  const signup = ok(
    await user.auth.signUp({ email, password, name: "DownloadTest" }),
  );
  userId = signup.user.id;
  assert.ok(signup.accessToken, "Test requires an authenticated session");
  const release = ok(
    await admin.database
      .from("ie_releases")
      .insert({
        title: "Temporary download counter test",
        version: "test-downloads",
        summary: "Temporary integration fixture",
        content: "Test",
        status: "published",
        published_at: new Date().toISOString(),
      })
      .select()
      .single(),
  );
  releaseId = release.id;
  assert.equal(Number(release.download_count), 0);
  const url = "https://example.com/ie-download-counter-test.bin";
  const asset = ok(
    await admin.database
      .from("ie_release_assets")
      .insert({
        release_id: releaseId,
        name: "test.bin",
        platform: "Windows",
        url,
        size: 4,
      })
      .select()
      .single(),
  );
  const results = await Promise.all(
    Array.from({ length: 20 }, () =>
      user.database.rpc("ie_register_download", { asset_id: asset.id }),
    ),
  );
  for (const r of results) assert.equal(ok(r), url);
  const count = async (id = releaseId) =>
    Number(
      ok(
        await admin.database
          .from("ie_releases")
          .select("download_count")
          .eq("id", id)
          .single(),
      ).download_count,
    );
  assert.equal(
    await count(),
    20,
    "Concurrent requests must not lose increments",
  );
  assert.ok(
    (await guest.database.rpc("ie_register_download", { asset_id: asset.id }))
      .error,
    "Guests cannot bypass sign-in",
  );
  await user.database
    .from("ie_releases")
    .update({ download_count: 999 })
    .eq("id", releaseId);
  assert.equal(await count(), 20, "Users cannot overwrite the counter");
  const draft = ok(
    await admin.database
      .from("ie_releases")
      .insert({
        title: "Temporary draft counter test",
        version: "test-downloads",
        summary: "Temporary integration fixture",
        content: "Test",
        status: "draft",
      })
      .select()
      .single(),
  );
  draftId = draft.id;
  const draftAsset = ok(
    await admin.database
      .from("ie_release_assets")
      .insert({
        release_id: draftId,
        name: "test.bin",
        platform: "Windows",
        url,
        size: 4,
      })
      .select()
      .single(),
  );
  assert.ok(
    (
      await user.database.rpc("ie_register_download", {
        asset_id: draftAsset.id,
      })
    ).error,
  );
  assert.equal(await count(draftId), 0);
  assert.ok(
    (
      await user.database.rpc("ie_register_download", {
        asset_id: crypto.randomUUID(),
      })
    ).error,
  );
  assert.equal(await count(), 20);
  browser = await chromium.launch();
  const page = await browser.newPage();
  await page
    .context()
    .route(url, (route) =>
      route.fulfill({
        status: 200,
        contentType: "text/plain",
        body: "test download",
      }),
    );
  await page.goto("http://localhost:5173/login");
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(password);
  await page
    .getByRole("button", { name: "Iniciar sesión", exact: true })
    .click();
  await expect(page).toHaveURL(/perfil/);
  await page.goto(`http://localhost:5173/versiones/${releaseId}`);
  await expect(page.locator(".download-row")).toHaveCount(1);
  const popupPromise = page.waitForEvent("popup");
  await page.locator(".download-row").click();
  const popup = await popupPromise;
  await expect(popup).toHaveURL(url);
  assert.equal(await count(), 21, "Browser click must register the download");
  ok(await admin.database.from("ie_admins").insert({ user_id: userId }));
  await page.goto("http://localhost:5173/admin");
  const row = page
    .locator(".admin-release")
    .filter({ hasText: "Temporary download counter test" });
  await expect(row).toContainText("21 descargas");
  console.log(
    "PASS: counter starts at zero, 20 concurrent increments, user write protection, guest/draft/invalid-file denial, browser download and administrator count display.",
  );
} finally {
  await browser?.close();
  for (const id of [releaseId, draftId].filter(Boolean))
    ok(await admin.database.from("ie_releases").delete().eq("id", id));
  if (userId) {
    const r = await fetch(`${baseUrl}/api/auth/users`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${process.env.INSFORGE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ userIds: [userId] }),
    });
    assert.ok(r.ok, "Remove temporary user");
  }
  console.log("Temporary test data removed.");
}
