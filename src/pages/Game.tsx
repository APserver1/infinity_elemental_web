import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { PageIntro } from "../components/ui";
export function Game() {
  return (
    <section className="page">
      <PageIntro
        label="EL UNIVERSO INFINITY ELEMENTAL"
        title="Tu imaginación, un bloque más allá."
      >
        Un sandbox cúbico independiente desarrollado en Godot. Estas imágenes
        muestran el estado del proyecto; sus sistemas continúan evolucionando.
      </PageIntro>
      {[
        [
          "exploracion",
          "01 / EXPLORACIÓN",
          "Persigue el horizonte.",
          "Recorre montañas y valles de geometría cúbica. El terreno y sus paisajes son parte de un mundo que seguimos construyendo.",
          "mountains.webp",
        ],
        [
          "naturaleza",
          "02 / NATURALEZA",
          "Los pequeños detalles cambian el mundo.",
          "Ríos, árboles, flores y vegetación dan vida a los escenarios. Explora las capturas para descubrir el trabajo visual del proyecto.",
          "river.webp",
        ],
        [
          "creacion",
          "03 / LIBERTAD",
          "Un espacio para tus ideas.",
          "Infinity Elemental nace como un sandbox: queremos dar espacio a la exploración y la creatividad. Las capacidades disponibles de cada beta se documentarán en sus notas de versión.",
          "meadow.webp",
        ],
      ].map(([id, label, title, body, img]) => (
        <article className="game-section" id={id} key={id} data-motion-group>
          <div className="landscape-frame" data-reveal="landscape">
            <img src={"/images/" + img} alt={title} loading="lazy" />
          </div>
          <div data-reveal="copy">
            <span className="eyebrow">{label}</span>
            <h2>{title}</h2>
            <p>{body}</p>
          </div>
        </article>
      ))}
      <Link className="button" to="/galeria" data-reveal="rise">
        Explorar la galería <ArrowUpRight size={18} />
      </Link>
    </section>
  );
}
