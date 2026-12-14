// Prueba de ie_player_skins (backend/010_player_skins.sql) contra InsForge:
// permisos RLS, validación del PNG en el servidor, el upsert de la web (SDK) y
// las llamadas REST que hace el launcher (GET / POST / PATCH / DELETE).
// Crea dos cuentas temporales ie-test-skin-*@example.com y las borra al final.
// Uso: INSFORGE_API_KEY=... node scripts/test-player-skins.mjs
import fs from "node:fs";
import zlib from "node:zlib";
import assert from "node:assert/strict";
import { createClient } from "@insforge/sdk";

const url = "https://insforge.cineasta.org";
const anonKey = fs.readFileSync(".env.local", "utf8").match(/VITE_INSFORGE_ANON_KEY=(.*)/)[1].trim();
const adminKey = process.env.INSFORGE_API_KEY;
assert.ok(adminKey, "Falta INSFORGE_API_KEY para borrar las cuentas temporales");

// PNG RGBA sin dependencias.
function crc32(buf) {
  let c, crc = 0xffffffff;
  for (const b of buf) {
    c = (crc ^ b) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(size, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6;
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) Buffer.from(rgba).copy(raw, y * (size * 4 + 1) + 1 + x * 4);
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]).toString("base64");
}
const red = png(64, [255, 0, 0, 255]);
const blue = png(64, [0, 0, 255, 255]);
const small = png(32, [0, 255, 0, 255]);

async function account(tag) {
  const client = createClient({ baseUrl: url, anonKey });
  const r = await client.auth.signUp({ email: `ie-test-skin-${tag}-${Date.now()}@example.com`, password: "TestInfinity_92!", name: "Test" });
  assert.equal(r.error, null, JSON.stringify(r.error));
  return { client, id: r.data.user.id, token: r.data.accessToken };
}

// Llamadas como las hace el launcher (src-tauri/src/skins.rs).
async function rest(method, path, token, body) {
  const res = await fetch(url + path, {
    method,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null };
}

let passed = 0;
const ok = (label) => { passed++; console.log("ok -", label); };
const users = [];
try {
  const a = await account("a"); users.push(a.id);
  const b = await account("b"); users.push(b.id);
  const table = (c) => c.database.from("ie_player_skins");

  // Web: upsert del SDK (crear y reemplazar).
  let r = await table(a.client).upsert({ user_id: a.id, png_base64: red, model: "player_male" });
  assert.equal(r.error, null, JSON.stringify(r.error)); ok("la web crea la skin con upsert");
  r = await table(a.client).upsert({ user_id: a.id, png_base64: blue, model: "player_male" });
  assert.equal(r.error, null, JSON.stringify(r.error));
  r = await table(a.client).select("png_base64,updated_at").eq("user_id", a.id).maybeSingle();
  assert.equal(r.data.png_base64, blue); assert.ok(r.data.updated_at); ok("la web reemplaza la skin con upsert");

  // Validación en el servidor.
  r = await table(a.client).upsert({ user_id: a.id, png_base64: small, model: "player_male" });
  assert.notEqual(r.error, null); ok("rechaza un PNG que no mide 64x64");
  r = await table(a.client).upsert({ user_id: a.id, png_base64: Buffer.from("no soy un png").toString("base64"), model: "player_male" });
  assert.notEqual(r.error, null); ok("rechaza datos que no son PNG");

  // Permisos entre cuentas.
  r = await table(b.client).insert([{ user_id: a.id, png_base64: red, model: "player_male" }]);
  assert.notEqual(r.error, null); ok("una cuenta no puede crear la skin de otra");
  await table(b.client).update({ png_base64: red }).eq("user_id", a.id);
  await table(b.client).delete().eq("user_id", a.id);
  r = await table(a.client).select("png_base64").eq("user_id", a.id).maybeSingle();
  assert.equal(r.data.png_base64, blue); ok("una cuenta no puede cambiar ni borrar la skin de otra");
  r = await table(b.client).select("png_base64").eq("user_id", a.id).maybeSingle();
  assert.equal(r.data?.png_base64, blue); ok("las cuentas con sesión pueden ver skins ajenas (para el multijugador)");
  const anon = createClient({ baseUrl: url, anonKey });
  r = await anon.database.from("ie_player_skins").select("user_id");
  assert.ok(r.error || (r.data ?? []).length === 0); ok("sin sesión no se leen skins");

  // Launcher: GET vacío, POST, GET, PATCH, DELETE con el token de la cuenta B.
  const q = `/api/database/records/ie_player_skins?user_id=eq.${b.id}`;
  let x = await rest("GET", `${q}&select=png_base64,updated_at&limit=1`, b.token);
  assert.equal(x.status, 200); assert.deepEqual(x.body, []); ok("launcher: GET sin skin devuelve []");
  x = await rest("POST", "/api/database/records/ie_player_skins", b.token, [{ user_id: b.id, png_base64: red, model: "player_male" }]);
  assert.ok(x.status < 300, JSON.stringify(x)); ok("launcher: POST crea la skin");
  x = await rest("PATCH", q, b.token, { png_base64: blue, model: "player_male" });
  assert.ok(x.status < 300, JSON.stringify(x));
  x = await rest("GET", `${q}&select=png_base64,updated_at&limit=1`, b.token);
  assert.equal(x.body[0].png_base64, blue); ok("launcher: PATCH reemplaza la skin");
  x = await rest("DELETE", q, b.token);
  assert.ok(x.status < 300, JSON.stringify(x));
  x = await rest("GET", `${q}&select=png_base64&limit=1`, b.token);
  assert.deepEqual(x.body, []); ok("launcher: DELETE vuelve a la predeterminada");
  console.log(`SKINS: PASS ${passed} comprobaciones`);
} finally {
  if (users.length) {
    const del = await fetch(`${url}/api/auth/users`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${adminKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ userIds: users }),
    });
    console.log("cuentas temporales borradas:", del.status);
  }
}
