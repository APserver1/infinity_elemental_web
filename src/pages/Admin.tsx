import React, { useEffect, useState } from "react";
import { X, Download, ChevronRight, Plus, ImagePlus, Trash2, Check, LoaderCircle, Bug } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { backend, uploadBuild, check, message, type Release, type Asset } from "../backend";
import { useAuth } from "../auth";
import { Notice, Loading, PageIntro } from "../components/ui";
import { useReleases, loadAssets } from "../releases";
const BUILD_PLATFORMS = [
  "Windows",
  "Linux",
  "macOS",
  "Android",
  "iOS",
  "Multiplataforma",
];
let nextBuildGroup = 0;
const newBuildGroup = (platform = "Windows") => ({
  id: nextBuildGroup++,
  platform,
});

export function Admin() {
  const { items, loading, error: loadError, load } = useReleases(true);
  const [editing, setEditing] = useState<Release | null>(null);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);
  const [content, setContent] = useState("");
  const [preview, setPreview] = useState(false);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [buildGroups, setBuildGroups] = useState(() => [newBuildGroup()]);
  const [reports, setReports] = useState<any[]>([]);
  const [tab, setTab] = useState("releases");
  const auth = useAuth();
  async function open(r: Release | null) {
    setError("");
    setSuccess("");
    setEditing(r);
    setCreating(true);
    setContent(r?.content || "");
    setBuildGroups([newBuildGroup()]);
    setAssets(
      r
        ? (await loadAssets(r.id))
        : [],
    );
  }
  useEffect(() => {
    if (tab === "bugs")
      backend.database
        .from("ie_bug_reports")
        .select("*")
        .order("created_at", { ascending: false })
        .then((r) => {
          if (r.error) setError(message(r.error));
          else setReports(r.data || []);
        });
  }, [tab]);
  async function upload(bucket: string, file: File) {
    const key = `${auth.user!.id}/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    if (bucket === "ie-builds") return (await uploadBuild(key, file)).url;
    return check(await backend.storage.from(bucket).upload(key, file))!.url;
  }
  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const f = new FormData(form);
      let cover_url = editing?.cover_url || "";
      const cover = f.get("cover") as File;
      if (cover?.size) {
        if (cover.size > 10 * 1024 * 1024)
          throw Error("La portada no puede superar 10 MB.");
        cover_url = await upload("ie-media", cover);
      }
      const status = String(f.get("status"));
      const record = {
        title: String(f.get("title")),
        version: String(f.get("version")),
        summary: String(f.get("summary")),
        content,
        cover_url,
        status: "draft",
        published_at: null,
        author_id: auth.user!.id,
      };
      const saved = check(
        await (
          editing
            ? backend.database
                .from("ie_releases")
                .update(record)
                .eq("id", editing.id)
            : backend.database.from("ie_releases").insert(record)
        )
          .select()
          .single(),
      ) as Release;
      setEditing(saved);
      const builds = buildGroups.flatMap((g) =>
        (f.getAll(`builds-${g.id}`) as File[])
          .filter((file) => file.size)
          .map((file) => ({ file, platform: g.platform })),
      );
      if (builds.some(({ file }) => file.size > 500 * 1024 * 1024))
        throw Error("Cada archivo debe ser menor de 500 MB.");
      for (const { file, platform } of builds) {
        const url = await upload("ie-builds", file);
        check(
          await backend.database.from("ie_release_assets").insert({
            release_id: saved.id,
            name: file.name,
            platform,
            url,
            size: file.size,
          }),
        );
      }
      if (status === "published") {
        check(
          await backend.database
            .from("ie_releases")
            .update({
              status: "published",
              published_at: editing?.published_at || new Date().toISOString(),
            })
            .eq("id", saved.id),
        );
        setEditing({
          ...saved,
          status: "published",
          published_at: editing?.published_at || new Date().toISOString(),
        });
      }
      setAssets(
        await loadAssets(saved.id),
      );
      await load();
      for (const input of form.querySelectorAll<HTMLInputElement>(
        'input[type="file"]',
      ))
        input.value = "";
      setBuildGroups([newBuildGroup()]);
      setSuccess(
        status === "published" ? "Versión publicada." : "Borrador guardado.",
      );
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="page">
      <PageIntro
        label="PANEL DEL EQUIPO"
        title="Construye la próxima actualización."
      >
        Gestiona versiones, archivos de descarga y reportes de la comunidad.
      </PageIntro>
      <div className="tabs">
        <button
          className={tab === "releases" ? "active" : ""}
          onClick={() => setTab("releases")}
        >
          Versiones
        </button>
        <button
          className={tab === "bugs" ? "active" : ""}
          onClick={() => setTab("bugs")}
        >
          Reportes de bugs
        </button>
      </div>
      <Notice error={error || loadError} text={success} />
      {tab === "releases" ? (
        <>
          {!creating && (
            <button className="button" onClick={() => void open(null)}>
              <Plus size={18} /> Nueva versión
            </button>
          )}
          {creating ? (
            <form
              className="panel editor"
              onSubmit={save}
              key={editing?.id || "new"}
            >
              <div className="section-heading" data-motion-group>
                <h2>{editing ? "Editar versión" : "Nueva versión"}</h2>
                <button
                  type="button"
                  className="icon-button"
                  aria-label="Cerrar editor"
                  onClick={() => {
                    setCreating(false);
                    setEditing(null);
                  }}
                >
                  <X />
                </button>
              </div>
              <div className="form-row">
                <label>
                  Título
                  <input
                    name="title"
                    required
                    maxLength={150}
                    defaultValue={editing?.title}
                  />
                </label>
                <label>
                  Versión
                  <input
                    name="version"
                    required
                    maxLength={40}
                    defaultValue={editing?.version}
                    placeholder="Ej. 0.1.0-beta"
                  />
                </label>
              </div>
              <label>
                Descripción breve
                <textarea
                  name="summary"
                  required
                  maxLength={500}
                  defaultValue={editing?.summary}
                  rows={2}
                />
              </label>
              <label>
                Imagen de portada
                <input
                  name="cover"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                />
              </label>
              <div className="editor-tools">
                <span>Contenido de la publicación · Markdown</span>
                <button
                  type="button"
                  className="text-link"
                  onClick={() => setPreview(!preview)}
                >
                  {preview ? "Editar texto" : "Vista previa"}
                </button>
                <label className="upload-inline">
                  <ImagePlus size={17} /> Insertar imagen
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    disabled={busy}
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setBusy(true);
                      try {
                        if (file.size > 10 * 1024 * 1024)
                          throw Error("La imagen no puede superar 10 MB.");
                        const url = await upload("ie-media", file);
                        setContent(
                          (c) => c + `\n\n![Captura del juego](${url})\n`,
                        );
                      } catch (e) {
                        setError(message(e));
                      } finally {
                        setBusy(false);
                      }
                    }}
                  />
                </label>
              </div>
              {preview ? (
                <div className="markdown preview">
                  <ReactMarkdown>{content}</ReactMarkdown>
                </div>
              ) : (
                <textarea
                  aria-label="Contenido de la versión"
                  className="content-editor"
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  rows={16}
                  required
                  placeholder={
                    "## Novedades\n\nDescribe las implementaciones.\n\n### Cambios\n- Una mejora…\n\nPuedes insertar imágenes con el botón de arriba."
                  }
                />
              )}
              <fieldset className="build-groups">
                <legend>
                  Archivos de la versión (hasta 500 MB por archivo)
                </legend>
                {buildGroups.map((g, i) => (
                  <div className="form-row build-group" key={g.id}>
                    <label>
                      Archivos
                      <input name={`builds-${g.id}`} type="file" multiple />
                    </label>
                    <label>
                      Plataforma
                      <select
                        value={g.platform}
                        onChange={(e) =>
                          setBuildGroups((v) =>
                            v.map((x) =>
                              x.id === g.id
                                ? { ...x, platform: e.target.value }
                                : x,
                            ),
                          )
                        }
                      >
                        {BUILD_PLATFORMS.map((p) => (
                          <option key={p}>{p}</option>
                        ))}
                      </select>
                    </label>
                    {buildGroups.length > 1 && (
                      <button
                        type="button"
                        className="icon-button"
                        aria-label={`Quitar grupo de archivos ${i + 1}`}
                        disabled={busy}
                        onClick={() =>
                          setBuildGroups((v) => v.filter((x) => x.id !== g.id))
                        }
                      >
                        <Trash2 size={17} />
                      </button>
                    )}
                  </div>
                ))}
                <button
                  type="button"
                  className="button glass small build-group-add"
                  disabled={busy}
                  onClick={() => {
                    const used = new Set(buildGroups.map((g) => g.platform));
                    setBuildGroups((v) => [
                      ...v,
                      newBuildGroup(
                        BUILD_PLATFORMS.find((p) => !used.has(p)) ||
                          "Multiplataforma",
                      ),
                    ]);
                  }}
                >
                  <Plus size={18} /> Añadir archivos de otra plataforma
                </button>
                <small>
                  Para archivos de más de 90 MB, mantén Tailscale conectado en
                  este equipo.
                </small>
              </fieldset>
              {assets.map((a) => (
                <div className="download-row" key={a.id}>
                  <span>
                    {a.name} · {a.platform}
                  </span>
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={"Quitar " + a.name}
                    onClick={async () => {
                      try {
                        check(
                          await backend.database
                            .from("ie_release_assets")
                            .delete()
                            .eq("id", a.id),
                        );
                        setAssets((v) => v.filter((x) => x.id !== a.id));
                      } catch (e) {
                        setError(message(e));
                      }
                    }}
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              ))}
              <label>
                Visibilidad
                <select name="status" defaultValue={editing?.status || "draft"}>
                  <option value="draft">Borrador · solo administradores</option>
                  <option value="published">
                    Publicada · visible para todos
                  </option>
                </select>
              </label>
              <Notice error={error} text={success} />
              <button className="button" disabled={busy}>
                {busy ? (
                  <LoaderCircle className="spin" size={18} />
                ) : (
                  <Check size={18} />
                )}{" "}
                Guardar versión
              </button>
            </form>
          ) : loading ? (
            <Loading />
          ) : (
            <div className="admin-list">
              {items.map((r) => (
                <button
                  className="panel admin-release"
                  key={r.id}
                  onClick={() => void open(r)}
                >
                  <div>
                    <span className="tag">
                      {r.status === "published" ? "PUBLICADA" : "BORRADOR"} ·{" "}
                      {r.version}
                    </span>
                    <h3>{r.title}</h3>
                    <p>{r.summary}</p>
                    <span className="text-link">
                      <Download size={16} />{" "}
                      {(r.download_count ?? 0).toLocaleString("es")} descargas
                    </span>
                  </div>
                  <ChevronRight />
                </button>
              ))}
              {!items.length && (
                <div className="empty" data-reveal="panel">
                  <h2>Tu primera versión empieza aquí.</h2>
                  <p>
                    Crea un borrador, escribe sus notas y adjunta los archivos.
                  </p>
                </div>
              )}
            </div>
          )}
        </>
      ) : (
        <div className="admin-list">
          {reports.map((r) => (
            <article className="panel" key={r.id}>
              <span className="tag">
                {r.platform} · {new Date(r.created_at).toLocaleDateString("es")}
              </span>
              <h2>{r.title}</h2>
              <p className="pre-wrap">{r.description}</p>
              <h3>Pasos para reproducir</h3>
              <p className="pre-wrap">{r.steps}</p>
              {r.attachment_url && (
                <button
                  type="button"
                  className="text-link"
                  onClick={async () => {
                    try {
                      const u = new URL(r.attachment_url);
                      const key = decodeURIComponent(
                        u.pathname.split("/objects/")[1],
                      );
                      const blob = check(
                        await backend.storage
                          .from("ie-bug-attachments")
                          .download(key),
                      );
                      const url = URL.createObjectURL(blob!);
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = "captura-bug";
                      a.click();
                      setTimeout(() => URL.revokeObjectURL(url), 10000);
                    } catch (e) {
                      setError(message(e));
                    }
                  }}
                >
                  Descargar captura <Download size={17} />
                </button>
              )}
              <label>
                Estado
                <select
                  value={r.status}
                  onChange={async (e) => {
                    const status = e.target.value;
                    try {
                      check(
                        await backend.database
                          .from("ie_bug_reports")
                          .update({ status })
                          .eq("id", r.id),
                      );
                      setReports((v) =>
                        v.map((x) => (x.id === r.id ? { ...x, status } : x)),
                      );
                    } catch (e) {
                      setError(message(e));
                    }
                  }}
                >
                  <option value="open">Abierto</option>
                  <option value="in_progress">En revisión</option>
                  <option value="resolved">Resuelto</option>
                  <option value="closed">Cerrado</option>
                </select>
              </label>
            </article>
          ))}
          {!reports.length && (
            <div className="empty" data-reveal="panel">
              <Bug size={40} />
              <h2>No hay reportes pendientes.</h2>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
