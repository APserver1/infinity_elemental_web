import React, { useEffect, useState } from "react";
import { LoaderCircle, Bug } from "lucide-react";
import { backend, check, message } from "../backend";
import { useAuth, Protected } from "../auth";
import { Notice, PageIntro } from "../components/ui";
import { useReleases } from "../releases";
export function Support() {
  const auth = useAuth();
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);
  const { items } = useReleases();
  const [reports, setReports] = useState<Record<string, string>[]>([]);
  async function loadReports() {
    if (auth.user) {
      const r = await backend.database
        .from("ie_bug_reports")
        .select("id,title,status,created_at")
        .eq("user_id", auth.user.id)
        .order("created_at", { ascending: false });
      if (!r.error) setReports(r.data as Record<string, string>[]);
    }
  }
  useEffect(() => {
    void loadReports();
  }, [auth.user?.id]);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const f = new FormData(form);
      let attachment_url: null | string = null;
      const file = f.get("attachment") as File;
      if (file?.size) {
        if (file.size > 10 * 1024 * 1024)
          throw Error("La captura no puede superar 10 MB.");
        const uploaded = check(
          await backend.storage
            .from("ie-bug-attachments")
            .upload(
              `${auth.user!.id}/${crypto.randomUUID()}.${file.name.split(".").pop()}`,
              file,
            ),
        );
        attachment_url = uploaded!.url;
      }
      check(
        await backend.database.from("ie_bug_reports").insert({
          user_id: auth.user!.id,
          title: String(f.get("title")),
          description: String(f.get("description")),
          steps: String(f.get("steps")),
          platform: String(f.get("platform")),
          release_id: String(f.get("release_id")) || null,
          attachment_url,
        }),
      );
      setSuccess("Reporte enviado. Gracias por ayudar a mejorar el mundo.");
      form.reset();
      await loadReports();
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="page">
      <PageIntro label="SOPORTE" title="Un mundo mejor empieza con tu reporte.">
        Describe lo que ocurrió, qué esperabas y cómo podemos reproducir el
        problema.
      </PageIntro>
      <div className="support-layout">
        <Protected>
          <form data-reveal="rise" className="panel" onSubmit={submit}>
            <label>
              Título del problema
              <input
                name="title"
                required
                maxLength={140}
                placeholder="Ej. El juego se cierra al cargar un mundo"
              />
            </label>
            <div className="form-row">
              <label>
                Versión
                <select name="release_id">
                  <option value="">Otra / no estoy seguro</option>
                  {items.map((r) => (
                    <option value={r.id} key={r.id}>
                      {r.version} — {r.title}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Plataforma
                <select name="platform" required>
                  <option>Windows</option>
                  <option>Linux</option>
                  <option>macOS</option>
                  <option>Otra</option>
                </select>
              </label>
            </div>
            <label>
              ¿Qué ocurrió?
              <textarea
                name="description"
                required
                minLength={15}
                maxLength={5000}
                rows={4}
                placeholder="Describe el problema y el resultado esperado."
              />
            </label>
            <label>
              Pasos para reproducirlo
              <textarea
                name="steps"
                required
                minLength={10}
                maxLength={5000}
                rows={4}
                placeholder={
                  "1. Abro el juego…\n2. Cargo el mundo…\n3. Ocurre…"
                }
              />
            </label>
            <label>
              Captura opcional (máximo 10 MB)
              <input
                name="attachment"
                type="file"
                accept="image/png,image/jpeg,image/webp"
              />
            </label>
            <Notice error={error} text={success} />
            <button className="button" disabled={busy}>
              {busy ? (
                <LoaderCircle className="spin" size={18} />
              ) : (
                <Bug size={18} />
              )}{" "}
              Enviar reporte
            </button>
          </form>
        </Protected>
        <aside>
          <div className="panel" data-reveal="rise">
            <Bug className="accent" />
            <h2>Los detalles ayudan.</h2>
            <p>
              Incluye el sistema operativo, la versión del juego y los pasos
              exactos. Evita compartir contraseñas o datos personales en el
              reporte.
            </p>
          </div>
          {auth.user && (
            <div className="panel" data-reveal="rise">
              <h3>Mis reportes</h3>
              {reports.length ? (
                reports.map((r) => (
                  <div className="report-row" key={r.id}>
                    <strong>{r.title}</strong>
                    <span className="tag">
                      {
                        (
                          {
                            open: "Abierto",
                            in_progress: "En revisión",
                            resolved: "Resuelto",
                            closed: "Cerrado",
                          } as Record<string, string>
                        )[r.status]
                      }
                    </span>
                  </div>
                ))
              ) : (
                <p>Tus reportes aparecerán aquí.</p>
              )}
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
