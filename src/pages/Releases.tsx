import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowUpRight, Download, Box, Shield, LoaderCircle, Bug, ChevronDown } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { backend, check, message, type Release, type Asset } from "../backend";
import { Notice, Loading, PageIntro } from "../components/ui";
import {
  useReleases,
  useDownload,
  loadAssets,
  formatSize,
  PlatformLogo,
  Requirements,
  LatestRelease,
} from "../releases";
import { LauncherSection, LauncherNudge } from "../launcher";
export function Releases({ downloads = false }: { downloads?: boolean }) {
  const { items, loading, error, load } = useReleases();
  return (
    <section className="page">
      <PageIntro
        label={downloads ? "TU PRÓXIMO MUNDO" : "DIARIO DE DESARROLLO"}
        title={
          downloads
            ? "Descargas y betas."
            : "Cada versión, una nueva posibilidad."
        }
      >
        {downloads
          ? "Descarga el launcher y juega siempre la última versión, o elige los archivos de una versión concreta."
          : "Conoce las novedades, las mejoras y los cambios del proyecto."}
      </PageIntro>
      {downloads && <LauncherSection />}
      <div className="beta-notice" data-reveal="left">
        <Shield size={20} />
        <p>
          Infinity Elemental está en desarrollo. Las betas pueden contener
          errores; guarda una copia de tus mundos antes de actualizar.
        </p>
      </div>
      {downloads && (
        <div className="dev-panel" data-reveal="panel">
          <span className="eyebrow">DESCARGA MANUAL · ÚLTIMA VERSIÓN</span>
          <p className="manual-note">
            ¿Prefieres no usar el launcher? Descarga el archivo comprimido,
            descomprímelo y abre el ejecutable. Tendrás que repetirlo con cada
            versión nueva.
          </p>
          <LatestRelease />
          <Requirements />
        </div>
      )}
      <Notice error={error} />
      {error && (
        <button className="button glass" onClick={load}>
          Reintentar
        </button>
      )}
      {loading ? (
        <Loading />
      ) : items.length ? (
        <div className="release-grid" data-motion-group>
          {items.map((r, i) => (
            <Link
              to={"/versiones/" + r.id}
              className="release-card"
              key={r.id}
              data-reveal="release"
            >
              <img src={r.cover_url || "/images/river.webp"} alt={r.title} />
              <div>
                <span className={"tag" + (i === 0 ? " tag-latest" : "")}>
                  {i === 0 ? "ÚLTIMA PUBLICACIÓN" : "VERSIÓN"} · {r.version}
                </span>
                <h2>{r.title}</h2>
                <p>{r.summary}</p>
                <span className="text-link">
                  {downloads
                    ? "Ver archivos y descargar"
                    : "Leer las novedades"}{" "}
                  <ArrowUpRight size={17} />
                </span>
                <small>
                  {new Date(r.published_at || r.created_at).toLocaleDateString(
                    "es",
                  )}
                </small>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        !error && (
          <div className="empty" data-reveal="panel">
            <Box size={44} />
            <h2>Los próximos pasos se publican aquí.</h2>
            <p>
              Todavía no hay versiones publicadas. Vuelve pronto o sigue los
              avances en Threads.
            </p>
            <a
              className="button glass"
              href="https://www.threads.com/@ap.multiverse"
              target="_blank"
              rel="noreferrer"
            >
              Seguir el desarrollo <ArrowUpRight size={18} />
            </a>
          </div>
        )
      )}
    </section>
  );
}

export function ReleaseDetail() {
  const { id } = useParams();
  const [release, setRelease] = useState<Release | null>(null);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const download = useDownload();
  useEffect(() => {
    (async () => {
      try {
        setRelease(
          check(
            await backend.database
              .from("ie_releases")
              .select("*")
              .eq("id", id!)
              .single(),
          ) as Release,
        );
        setAssets(await loadAssets(id!));
      } catch (e) {
        setError(message(e));
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);
  return (
    <section className="page article-page">
      <Link className="text-link" to="/versiones">
        ← Todas las versiones
      </Link>
      {loading ? (
        <Loading />
      ) : release ? (
        <>
          <PageIntro label={"VERSIÓN " + release.version} title={release.title}>
            {release.summary}
          </PageIntro>
          <a className="button release-files-shortcut" href="#archivos">
            <Download size={18} /> Ir a los archivos <ChevronDown size={18} />
          </a>
          <img
            className="article-cover"
            data-reveal="landscape"
            src={release.cover_url || "/images/river.webp"}
            alt={release.title}
          />
          <div className="markdown" data-reveal="copy">
            <ReactMarkdown>{release.content}</ReactMarkdown>
          </div>
          <LauncherNudge />
          <div
            className="panel"
            data-reveal="rise"
            id="archivos"
            tabIndex={-1}
            aria-labelledby="archivos-titulo"
          >
            <h2 id="archivos-titulo">Archivos de esta versión</h2>
            {assets.length ? (
              assets.map((a) => (
                <button
                  type="button"
                  className="download-row as-button release-file"
                  key={a.id}
                  onClick={() => void download.start(a)}
                  disabled={download.downloading !== null}
                  aria-busy={download.downloading === a.id}
                >
                  <PlatformLogo platform={a.platform} />
                  <span className="release-file-info">
                    <strong>{a.platform}</strong>
                    <small>
                      {a.name} · {formatSize(a.size)}
                    </small>
                  </span>
                  {download.downloading === a.id ? (
                    <LoaderCircle className="spin" size={22} />
                  ) : (
                    <Download size={22} />
                  )}
                </button>
              ))
            ) : (
              <p>Esta publicación todavía no tiene archivos de descarga.</p>
            )}
            <Notice error={error || download.error} />
          </div>
          <Requirements />
          <Link className="text-link" to="/soporte">
            Reportar un problema con esta versión <Bug size={17} />
          </Link>
        </>
      ) : (
        <Notice error={error || "Publicación no encontrada."} />
      )}
    </section>
  );
}
