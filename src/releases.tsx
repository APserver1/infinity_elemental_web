import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  Cpu,
  Download,
  Globe,
  LoaderCircle,
  Package,
} from "lucide-react";
import { FaAndroid, FaApple, FaLinux, FaWindows } from "react-icons/fa6";
import {
  backend,
  check,
  message,
  type Asset,
  type Release,
} from "./backend";
import { Notice } from "./components/ui";
import "./releases.css";

/** Columnas públicas de ie_release_assets: la URL solo se obtiene al descargar. */
const ASSET_COLUMNS = "id,release_id,name,platform,size";

export function useReleases(all = false) {
  const [items, setItems] = useState<Release[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  async function load() {
    setLoading(true);
    setError("");
    try {
      let q = backend.database
        .from("ie_releases")
        .select("*")
        .order("created_at", { ascending: false });
      if (!all) q = q.eq("status", "published");
      setItems(check(await q) as Release[]);
    } catch (e) {
      setError(message(e));
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void load();
  }, [all]);
  return { items, loading, error, load };
}

export async function loadAssets(releaseId: string) {
  return check(
    await backend.database
      .from("ie_release_assets")
      .select(ASSET_COLUMNS)
      .eq("release_id", releaseId),
  ) as Asset[];
}

/**
 * Registra la descarga (sin necesidad de sesión) y la inicia. El servidor sirve
 * los builds como application/zip, así que el navegador descarga sin salir de la página.
 */
export function useDownload() {
  const [downloading, setDownloading] = useState<string | null>(null);
  const [error, setError] = useState("");
  const pending = useRef(false);
  async function start(asset: Asset) {
    if (pending.current) return;
    pending.current = true;
    setDownloading(asset.id);
    setError("");
    try {
      const url = check(
        await backend.database.rpc("ie_register_download", {
          asset_id: asset.id,
        }),
      ) as string;
      window.location.assign(url);
    } catch (e) {
      setError(message(e));
    } finally {
      pending.current = false;
      setDownloading(null);
    }
  }
  return { start, downloading, error };
}

/** Logo de la plataforma de un archivo (Windows, Linux, Apple, Android…). */
export function PlatformLogo({
  platform,
  size = 22,
  bare = false,
}: {
  platform: string;
  size?: number;
  bare?: boolean;
}) {
  const name = platform.toLowerCase();
  const Logo = name.includes("windows")
    ? FaWindows
    : name.includes("linux")
      ? FaLinux
      : name.includes("android")
        ? FaAndroid
        : name.includes("mac") || name.includes("ios")
          ? FaApple
          : name.includes("multi")
            ? Globe
            : Package;
  if (bare) return <Logo size={size} aria-hidden="true" />;
  return (
    <span className="platform-logo" aria-hidden="true">
      <Logo size={size} />
    </span>
  );
}

export function formatSize(bytes: number) {
  return (bytes / 1024 / 1024).toFixed(1) + " MB";
}

/** Botón de descarga de un archivo; registra la descarga en el contador. */
export function DownloadButton({
  asset,
  download,
  className = "button",
}: {
  asset: Asset;
  download: ReturnType<typeof useDownload>;
  className?: string;
}) {
  return (
    <button
      type="button"
      className={className}
      onClick={() => void download.start(asset)}
      disabled={download.downloading !== null}
      aria-busy={download.downloading === asset.id}
    >
      {download.downloading === asset.id ? (
        <LoaderCircle className="spin" size={18} />
      ) : (
        <PlatformLogo platform={asset.platform} size={18} bare />
      )}{" "}
      {asset.platform}
      <small>{formatSize(asset.size)}</small>
    </button>
  );
}

export function Requirements() {
  return (
    <div className="requirements">
      <h3>
        <Cpu size={18} aria-hidden="true" /> Requisitos mínimos
      </h3>
      <dl>
        <div>
          <dt>Procesador</dt>
          <dd>Intel Core i3 de 10.ª generación o equivalente</dd>
        </div>
        <div>
          <dt>Memoria</dt>
          <dd>8 GB de RAM</dd>
        </div>
        <div>
          <dt>Sistema</dt>
          <dd>Windows o Linux de 64 bits</dd>
        </div>
      </dl>
      <small>Configuración mínima con la que se ha probado el juego.</small>
    </div>
  );
}

/** Última versión publicada con sus archivos, para descargar en un clic. */
export function LatestRelease() {
  const [release, setRelease] = useState<Release | null>(null);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const download = useDownload();
  useEffect(() => {
    (async () => {
      try {
        const latest = check(
          await backend.database
            .from("ie_releases")
            .select("*")
            .eq("status", "published")
            .order("published_at", { ascending: false })
            .limit(1),
        ) as Release[];
        if (latest[0]) {
          setRelease(latest[0]);
          setAssets(await loadAssets(latest[0].id));
        }
      } catch {
        // Si falla, el panel sigue ofreciendo el enlace al centro de descargas.
      } finally {
        setLoading(false);
      }
    })();
  }, []);
  return (
    <div className="latest-release">
      {loading ? (
        <p>
          <LoaderCircle className="spin" size={18} /> Buscando la última
          versión…
        </p>
      ) : release ? (
        <>
          <h3>
            {release.title}
            <span className="tag">{release.version}</span>
          </h3>
          <div className="latest-buttons">
            {assets.map((a) => (
              <DownloadButton key={a.id} asset={a} download={download} />
            ))}
          </div>
          <Notice error={download.error} />
          <Link className="text-link" to={"/versiones/" + release.id}>
            Leer las novedades de esta versión <ArrowUpRight size={17} />
          </Link>
        </>
      ) : (
        <p>Las betas y sus notas aparecerán aquí cuando se publiquen.</p>
      )}
    </div>
  );
}
