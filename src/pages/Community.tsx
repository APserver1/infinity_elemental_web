import { Link } from "react-router-dom";
import { ArrowUpRight, ArrowRight, ExternalLink, UserRound, Globe, Bug } from "lucide-react";
import { PageIntro } from "../components/ui";
import { LatestPostCards } from "../media";
export function Community() {
  return (
    <section className="page">
      <PageIntro label="EL MUNDO LO HACEMOS JUNTOS" title="Encuentra tu lugar.">
        Sigue los avances del proyecto, comparte tus ideas y participa en las
        próximas betas.
      </PageIntro>
      <div className="info-grid" data-motion-group>
        <a
          className="panel"
          data-reveal="community"
          href="https://www.threads.com/@ap.multiverse"
          target="_blank"
          rel="noreferrer"
        >
          <Globe />
          <h2>El día a día en Threads</h2>
          <p>
            Encuentra las publicaciones originales del desarrollo en
            @ap.multiverse.
          </p>
          <span className="text-link">
            Seguir el proyecto <ExternalLink size={18} />
          </span>
        </a>
        <Link className="panel" data-reveal="community" to="/registro">
          <UserRound />
          <h2>Tu identidad en el mundo</h2>
          <p>
            Crea tu perfil y reserva tu nickname para la futura integración con
            el juego.
          </p>
          <span className="text-link">
            Crear cuenta <ArrowRight size={18} />
          </span>
        </Link>
        <Link className="panel" data-reveal="community" to="/soporte">
          <Bug />
          <h2>Ayúdanos a mejorar</h2>
          <p>Encontraste un error en una beta: cuéntanos cómo reproducirlo.</p>
          <span className="text-link">
            Reportar un bug <ArrowRight size={18} />
          </span>
        </Link>
      </div>
      <div className="community-posts">
        <div className="section-heading" data-motion-group>
          <div data-reveal="copy">
            <span className="eyebrow">DESDE EL EQUIPO</span>
            <h2>Últimas publicaciones.</h2>
          </div>
          <Link className="text-link" to="/publicaciones" data-reveal="right">
            Ver todas <ArrowUpRight size={17} />
          </Link>
        </div>
        <LatestPostCards />
      </div>
    </section>
  );
}
