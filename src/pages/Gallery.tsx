import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  X,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
} from "lucide-react";
import { PageIntro } from "../components/ui";
import { useWorldMedia, type MediaItem } from "../media";

/** Primeras capturas del proyecto: se muestran al final, como archivo. */
const FIRST_SHOTS: MediaItem[] = [
  ["mountains.webp", "Un nuevo horizonte"],
  ["river.webp", "La vida entre bloques"],
  ["meadow.webp", "Detalles de la pradera"],
].map(([file, title]) => ({
  src: "/images/" + file,
  title,
  meta: "Primeras capturas · oct 2026",
  date: "",
}));

function Tile({
  item,
  onOpen,
}: {
  item: MediaItem;
  onOpen: () => void;
}) {
  return (
    <button onClick={onOpen} data-reveal="landscape">
      <img src={item.src} alt={item.title} loading="lazy" />
      <span>
        {item.title}
        <small>{item.meta}</small>
      </span>
    </button>
  );
}

export function Gallery() {
  const { items, loading } = useWorldMedia();
  const all = [...items, ...FIRST_SHOTS];
  const [active, setActive] = useState<number | null>(null);
  const current = active === null ? null : all[active];
  const move = (step: number) =>
    setActive((i) => (i === null ? i : (i + step + all.length) % all.length));
  useEffect(() => {
    if (active === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActive(null);
      else if (e.key === "ArrowRight") move(1);
      else if (e.key === "ArrowLeft") move(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, all.length]);
  return (
    <section className="page">
      <PageIntro
        label="VENTANAS A NUESTRO MUNDO"
        title="Así se ve Infinity Elemental."
      >
        Capturas reales del desarrollo, de la más reciente a la más antigua.
        Cada versión y publicación añade nuevas imágenes.
      </PageIntro>
      {loading ? (
        <p>
          <LoaderCircle className="spin" size={18} /> Cargando capturas…
        </p>
      ) : (
        items.length > 0 && (
          <div className="gallery-grid auto" data-motion-group>
            {items.map((item, i) => (
              <Tile key={item.src} item={item} onOpen={() => setActive(i)} />
            ))}
          </div>
        )
      )}
      <h2 className="gallery-group-title">Primeras capturas</h2>
      <div className="gallery-grid auto first-shots" data-motion-group>
        {FIRST_SHOTS.map((item, i) => (
          <Tile
            key={item.src}
            item={item}
            onOpen={() => setActive(items.length + i)}
          />
        ))}
      </div>
      {current && (
        <div
          className="lightbox"
          role="dialog"
          aria-modal="true"
          aria-label="Captura ampliada"
          onClick={() => setActive(null)}
        >
          <span className="lightbox-count">
            {active! + 1} / {all.length}
          </span>
          <button
            className="icon-button lightbox-close"
            aria-label="Cerrar imagen"
            onClick={() => setActive(null)}
          >
            <X />
          </button>
          {all.length > 1 && (
            <>
              <button
                className="icon-button lightbox-nav prev"
                aria-label="Imagen anterior"
                onClick={(e) => {
                  e.stopPropagation();
                  move(-1);
                }}
              >
                <ChevronLeft />
              </button>
              <button
                className="icon-button lightbox-nav next"
                aria-label="Imagen siguiente"
                onClick={(e) => {
                  e.stopPropagation();
                  move(1);
                }}
              >
                <ChevronRight />
              </button>
            </>
          )}
          <figure onClick={(e) => e.stopPropagation()}>
            <img src={current.src} alt={current.title} />
            <figcaption>
              <strong>{current.title}</strong>
              <span>{current.meta}</span>
              {current.href && (
                <Link className="text-link" to={current.href}>
                  Ver de dónde viene <ArrowUpRight size={16} />
                </Link>
              )}
            </figcaption>
          </figure>
        </div>
      )}
    </section>
  );
}
