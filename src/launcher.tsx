import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  ArrowUpRight,
  Download,
  HardDrive,
  LoaderCircle,
  RefreshCw,
  ShieldCheck,
  UserRound,
  Rocket,
} from "lucide-react";
import { FaLinux, FaWindows } from "react-icons/fa6";
import "./launcher.css";

/**
 * Launcher de escritorio: sus instaladores se publican como Releases en GitHub
 * (repositorio público APserver1/infinity-elemental-launcher). La web consulta
 * la última Release publicada y enlaza directamente a los archivos.
 */
const REPO = "APserver1/infinity-elemental-launcher";
const API = `https://api.github.com/repos/${REPO}/releases/latest`;
export const LAUNCHER_PAGE = `https://github.com/${REPO}/releases/latest`;
const CACHE_KEY = "ie-launcher-release";
const CACHE_MS = 10 * 60 * 1000;

export type LauncherOS = "windows" | "linux" | "other";
type Kind = "windows" | "appimage" | "deb";

export type LauncherFile = {
  kind: Kind;
  os: Exclude<LauncherOS, "other">;
  label: string;
  detail: string;
  name: string;
  url: string;
  size: number;
};

export type LauncherRelease = {
  version: string;
  files: LauncherFile[];
};

const KINDS: {
  kind: Kind;
  os: Exclude<LauncherOS, "other">;
  label: string;
  detail: string;
  match: (n: string) => boolean;
}[] = [
  {
    kind: "windows",
    os: "windows",
    label: "Windows",
    detail: "Instalador .exe · Windows 10/11 64 bits",
    match: (n) => n.endsWith("-setup.exe"),
  },
  {
    kind: "appimage",
    os: "linux",
    label: "Linux · AppImage",
    detail: "Cualquier distribución · se actualiza solo",
    match: (n) => n.endsWith(".appimage"),
  },
  {
    kind: "deb",
    os: "linux",
    label: "Linux · .deb",
    detail: "Ubuntu, Debian, Mint, Zorin…",
    match: (n) => n.endsWith(".deb"),
  },
];

export function detectOS(): LauncherOS {
  const nav = navigator as Navigator & {
    userAgentData?: { platform?: string; mobile?: boolean };
  };
  if (nav.userAgentData?.mobile) return "other";
  const p = (
    nav.userAgentData?.platform ||
    navigator.platform ||
    navigator.userAgent
  ).toLowerCase();
  const ua = navigator.userAgent.toLowerCase();
  if (ua.includes("android")) return "other";
  if (p.includes("win")) return "windows";
  if (p.includes("linux") || p.includes("x11")) return "linux";
  return "other";
}

let inflight: Promise<LauncherRelease | null> | null = null;

/** Una sola petición aunque varios componentes pidan el launcher a la vez. */
function getLauncher() {
  inflight ??= fetchLauncher().finally(() => {
    inflight = null;
  });
  return inflight;
}

async function fetchLauncher(): Promise<LauncherRelease | null> {
  try {
    const cached = JSON.parse(sessionStorage.getItem(CACHE_KEY) || "null");
    if (cached && Date.now() - cached.at < CACHE_MS) return cached.data;
  } catch {
    /* caché corrupta: se ignora */
  }
  const res = await fetch(API, {
    headers: { Accept: "application/vnd.github+json" },
  });
  // 404 = todavía no hay ninguna Release publicada.
  if (res.status === 404) return null;
  if (!res.ok) throw new Error("No se pudo consultar el launcher.");
  const json = (await res.json()) as {
    tag_name: string;
    assets: { name: string; browser_download_url: string; size: number }[];
  };
  const files: LauncherFile[] = [];
  for (const k of KINDS) {
    const a = json.assets.find((x) => k.match(x.name.toLowerCase()));
    if (a && a.browser_download_url.startsWith(`https://github.com/${REPO}/`)) {
      files.push({
        kind: k.kind,
        os: k.os,
        label: k.label,
        detail: k.detail,
        name: a.name,
        url: a.browser_download_url,
        size: a.size,
      });
    }
  }
  const data = { version: json.tag_name.replace(/^v/, ""), files };
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), data }));
  } catch {
    /* sin almacenamiento: no pasa nada */
  }
  return data;
}

export function useLauncher() {
  const [release, setRelease] = useState<LauncherRelease | null>(null);
  const [loading, setLoading] = useState(true);
  const [os] = useState<LauncherOS>(() => detectOS());
  useEffect(() => {
    let alive = true;
    getLauncher()
      .then((r) => alive && setRelease(r))
      .catch(() => alive && setRelease(null))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);
  /** Archivo recomendado para el sistema del visitante. */
  const recommended =
    release?.files.find((f) =>
      os === "linux" ? f.kind === "appimage" : f.kind === "windows",
    ) || null;
  return { release, loading, os, recommended };
}

function OsLogo({ os, size = 18 }: { os: string; size?: number }) {
  return os === "linux" ? (
    <FaLinux size={size} aria-hidden="true" />
  ) : (
    <FaWindows size={size} aria-hidden="true" />
  );
}

function mb(bytes: number) {
  return (bytes / 1024 / 1024).toFixed(1) + " MB";
}

/** Botón principal: descarga directa del launcher para el sistema detectado. */
export function LauncherButton({
  className = "button",
  launcher,
}: {
  className?: string;
  launcher: ReturnType<typeof useLauncher>;
}) {
  const { recommended, loading, os } = launcher;
  if (loading)
    return (
      <span className={className + " is-loading"}>
        <LoaderCircle className="spin" size={18} /> Preparando descarga…
      </span>
    );
  // Sin launcher publicado, o desde un móvil: llevar al apartado de descargas.
  if (!recommended || os === "other")
    return (
      <Link className={className} to="/descargas#launcher">
        <Download size={18} />{" "}
        {recommended ? "Descargar el launcher" : "Descargar el juego"}{" "}
        <ArrowUpRight size={17} />
      </Link>
    );
  const label = `Descargar para ${os === "linux" ? "Linux" : "Windows"}`;
  return (
    <a className={className} href={recommended.url} download>
      <OsLogo os={recommended.os} /> {label}
      <small>{mb(recommended.size)}</small>
    </a>
  );
}

/** Apartado completo del launcher (página de descargas). */
export function LauncherSection() {
  const launcher = useLauncher();
  const { release, loading, os, recommended } = launcher;
  const others = release?.files.filter((f) => f !== recommended) || [];
  const location = useLocation();
  useEffect(() => {
    // Layout sube al inicio al cambiar de página: respeta el enlace #launcher.
    if (location.hash === "#launcher") {
      const t = setTimeout(
        () => document.getElementById("launcher")?.scrollIntoView({ behavior: "smooth" }),
        80,
      );
      return () => clearTimeout(t);
    }
  }, [location.hash]);
  return (
    <section className="launcher-section" id="launcher" data-reveal="panel">
      <div className="launcher-copy">
        <span className="eyebrow">
          <Rocket size={14} /> RECOMENDADO · LAUNCHER
        </span>
        <h2>
          Instálalo una vez.
          <br />
          Juega siempre la última versión.
        </h2>
        <p>
          El launcher descarga Infinity Elemental, lo mantiene al día cada
          semana y lo abre por ti. Entra con tu cuenta de la web y pulsa{" "}
          <strong>Jugar</strong>: cuando salga una versión nueva, el botón
          cambiará a <strong>Actualizar</strong>.
        </p>
        <ul className="launcher-benefits">
          <li>
            <RefreshCw size={18} /> Sin volver a descargar ni descomprimir
            zips.
          </li>
          <li>
            <ShieldCheck size={18} /> Archivos verificados desde el servidor
            oficial.
          </li>
          <li>
            <UserRound size={18} /> La misma cuenta que usas en esta web.
          </li>
          <li>
            <HardDrive size={18} /> Ligero, y tus mundos guardados no se tocan.
          </li>
        </ul>

        <div className="launcher-actions">
          {loading ? (
            <p className="launcher-muted">
              <LoaderCircle className="spin" size={18} /> Buscando la última
              versión del launcher…
            </p>
          ) : release && release.files.length ? (
            <>
              {recommended && (
                <a
                  className="button launcher-main"
                  href={recommended.url}
                  download
                >
                  <OsLogo os={recommended.os} size={22} />
                  <span>
                    <strong>
                      {os === "other"
                        ? "Descargar para " + recommended.label
                        : "Descargar para tu " +
                          (recommended.os === "linux" ? "Linux" : "Windows")}
                    </strong>
                    <small>
                      {recommended.detail} · {mb(recommended.size)}
                    </small>
                  </span>
                  <Download size={20} />
                </a>
              )}
              <div className="launcher-others">
                {others.map((f) => (
                  <a key={f.kind} className="launcher-file" href={f.url} download>
                    <OsLogo os={f.os} />
                    <span>
                      <strong>{f.label}</strong>
                      <small>
                        {f.detail} · {mb(f.size)}
                      </small>
                    </span>
                    <Download size={18} />
                  </a>
                ))}
              </div>
              <small className="launcher-muted">
                Launcher v{release.version} ·{" "}
                <a href={LAUNCHER_PAGE} target="_blank" rel="noreferrer">
                  Ver todas las descargas <ArrowUpRight size={13} />
                </a>
              </small>
            </>
          ) : (
            <p className="launcher-muted">
              El launcher estará disponible muy pronto. Mientras tanto,
              descarga la versión manual de abajo.
            </p>
          )}
        </div>

        <details className="launcher-help">
          <summary>¿Problemas al instalarlo?</summary>
          <p>
            <strong>Windows:</strong> si aparece «Windows protegió su PC», pulsa{" "}
            <em>Más información → Ejecutar de todas formas</em>. Sale porque el
            launcher todavía no tiene un certificado de firma de pago.
          </p>
          <p>
            <strong>Linux (AppImage):</strong> dale permiso de ejecución con{" "}
            <code>chmod +x Infinity*.AppImage</code>, o en{" "}
            <em>Propiedades → Permisos → Permitir ejecutar</em>, y ábrelo con
            doble clic. El <code>.deb</code> se instala con{" "}
            <code>sudo apt install ./Infinity*.deb</code>.
          </p>
        </details>
      </div>

      <figure className="launcher-shot">
        <img
          src="/images/launcher.webp"
          alt="Launcher de Infinity Elemental con el botón Actualizar y las novedades de la versión"
          loading="lazy"
          width="1770"
          height="1080"
        />
      </figure>
    </section>
  );
}

/** Aviso corto para invitar a usar el launcher en lugar del zip. */
export function LauncherNudge() {
  const launcher = useLauncher();
  if (!launcher.loading && !launcher.recommended) return null;
  return (
    <div className="launcher-nudge" data-reveal="left">
      <RefreshCw size={20} />
      <p>
        <strong>¿Cansado de descargar cada semana?</strong> Con el launcher el
        juego se actualiza solo con un clic.
      </p>
      <Link className="text-link" to="/descargas#launcher">
        Conseguir el launcher <ArrowUpRight size={16} />
      </Link>
    </div>
  );
}
