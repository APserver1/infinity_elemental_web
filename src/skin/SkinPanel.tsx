import { useEffect, useRef, useState } from "react";
import { Check, LoaderCircle, RotateCcw } from "lucide-react";
import { backend, check, message } from "../backend";
// Mismo editor que el launcher (launcher/src/skin/): visor WebGL y lienzo 2D.
// skin-model.js es la malla del jugador exportada desde el juego.
import "./skin-model.js";
import "./skin-studio.js";
import plantillaUrl from "./plantilla.png";

type SkinStudioInstance = {
  ready: Promise<void>;
  loadBase64(base64: string): Promise<void>;
  resetToTemplate(record?: boolean): void;
  toBase64(): string;
  markSaved(): void;
  isDirty(): boolean;
  destroy(): void;
};
type SkinStudioClass = new (
  root: HTMLElement,
  options: {
    templateUrl: string;
    downloadName?: string;
    onChange?: (dirty: boolean) => void;
  },
) => SkinStudioInstance;

type SkinRow = { png_base64: string; updated_at: string };

function formatDate(iso: string) {
  try {
    return new Intl.DateTimeFormat("es", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

/** Skin de la cuenta (tabla ie_player_skins, ver backend/010_player_skins.sql). */
export function SkinPanel({
  userId,
  nickname,
}: {
  userId: string;
  nickname?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const studio = useRef<SkinStudioInstance | null>(null);
  const [dirty, setDirty] = useState(false);
  const [hasSkin, setHasSkin] = useState(false);
  const [busy, setBusy] = useState(true);
  const [status, setStatus] = useState("Cargando tu skin…");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!host.current) return;
    const Studio = (window as unknown as { SkinStudio: SkinStudioClass })
      .SkinStudio;
    const instance = new Studio(host.current, {
      templateUrl: plantillaUrl,
      downloadName: `skin_${nickname || "jugador"}.png`,
      onChange: setDirty,
    });
    studio.current = instance;
    let cancelled = false;
    (async () => {
      try {
        await instance.ready;
        const { data, error: e } = await backend.database
          .from("ie_player_skins")
          .select("png_base64,updated_at")
          .eq("user_id", userId)
          .maybeSingle();
        if (e) throw e;
        if (cancelled) return;
        const row = data as SkinRow | null;
        if (row) {
          await instance.loadBase64(row.png_base64);
          setHasSkin(true);
          setStatus(`Skin de tu cuenta · guardada el ${formatDate(row.updated_at)}.`);
        } else {
          setStatus("Usas la skin predeterminada. Edítala o carga un PNG de 64×64.");
        }
      } catch (e) {
        if (!cancelled) setError(message(e));
      } finally {
        if (!cancelled) setBusy(false);
      }
    })();
    return () => {
      cancelled = true;
      instance.destroy();
      studio.current = null;
    };
  }, [userId, nickname]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  async function save() {
    if (!studio.current) return;
    setBusy(true);
    setError("");
    try {
      const png_base64 = studio.current.toBase64();
      check(
        await backend.database
          .from("ie_player_skins")
          .upsert({ user_id: userId, png_base64, model: "player_male" }),
      );
      studio.current.markSaved();
      setHasSkin(true);
      setStatus("Skin guardada. El launcher la usará la próxima vez que inicies el juego.");
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }

  async function useDefault() {
    if (!studio.current) return;
    if (!window.confirm("Se borrará la skin de tu cuenta y volverás a la predeterminada. ¿Continuar?"))
      return;
    setBusy(true);
    setError("");
    try {
      check(
        await backend.database
          .from("ie_player_skins")
          .delete()
          .eq("user_id", userId),
      );
      studio.current.resetToTemplate(false);
      studio.current.markSaved();
      setHasSkin(false);
      setStatus("Volviste a la skin predeterminada.");
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="panel skin-panel" data-reveal="rise">
      <div className="skin-panel-head">
        <div>
          <h2>Tu skin</h2>
          <p>
            Es la apariencia de tu personaje: se usa en el modelo del jugador y
            en las manos en primera persona. La misma skin aparece en el
            launcher.
          </p>
        </div>
        <div className="skin-panel-actions">
          <button
            type="button"
            className="button glass small"
            onClick={useDefault}
            disabled={busy || !hasSkin}
          >
            <RotateCcw size={16} /> Usar la predeterminada
          </button>
          <button
            type="button"
            className="button small"
            onClick={save}
            disabled={busy || !dirty}
          >
            {busy ? <LoaderCircle className="spin" size={16} /> : <Check size={16} />}{" "}
            Guardar skin
          </button>
        </div>
      </div>
      <p className={error ? "skin-status error" : "skin-status"} role="status">
        {error || status}
      </p>
      <div ref={host} className="skin-studio-host" />
    </div>
  );
}
