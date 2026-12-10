import React from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, ArrowRight, Download, Box, Compass, Leaf, Layers, ChevronDown } from "lucide-react";
import { LatestRelease } from "../releases";
import { LatestReleaseCards, LatestPostCards } from "../media";
import { LauncherButton, LauncherNudge, useLauncher } from "../launcher";
export function Home() {
  const launcher = useLauncher();
  return (
    <>
      <section className="hero">
        <img
          className="hero-image"
          src="/images/mountains.webp"
          alt="Cordillera cubierta de vegetación en Infinity Elemental"
        />
        <div className="hero-shade" />
        <div className="world-light" aria-hidden="true" />
        <div className="world-reveal" aria-hidden="true">
          {Array.from({ length: 32 }, (_, i) => (
            <span
              key={i}
              style={
                {
                  "--reveal-delay": `${(i % 8) * 0.055 + Math.floor(i / 8) * 0.085}s`,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
        <div className="world-sparks" aria-hidden="true">
          {Array.from({ length: 9 }, (_, i) => (
            <span
              key={i}
              style={
                {
                  left: `${8 + i * 10}%`,
                  top: `${26 + ((i * 17) % 53)}%`,
                  "--spark-delay": `${0.5 + i * 0.12}s`,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
        <div className="hero-content">
          <h1 className="hero-title">
            <span className="sr-only">Infinity Elemental</span>
            <picture style={{ display: "contents" }}>
              <source srcSet="/images/logo.avif" type="image/avif" />
              <img
              className="hero-logo"
              src="/images/logo.webp"
              alt=""
              fetchPriority="high"
              width="2048"
              height="512"
            />
            </picture>
            <span className="logo-fragments" aria-hidden="true">
              {Array.from({ length: 12 }, (_, i) => {
                const col = i % 6;
                const row = Math.floor(i / 6);
                return (
                  <picture key={i} style={{ display: "contents" }}>
                  <source srcSet="/images/logo.avif" type="image/avif" />
                  <img
                    src="/images/logo.webp"
                    alt=""
                    width="2048"
                    height="512"
                    style={
                      {
                        clipPath: `inset(${row * 50}% ${100 - ((col + 1) * 100) / 6}% ${50 - row * 50}% ${(col * 100) / 6}%)`,
                        "--fragment-x": `${(col - 2.5) * 28}px`,
                        "--fragment-y": `${row === 0 ? -65 : 65}px`,
                        "--fragment-delay": `${0.35 + col * 0.065 + row * 0.09}s`,
                      } as React.CSSProperties
                    }
                  />
                  </picture>
                );
              })}
            </span>
          </h1>
          <div className="hero-tagline">
            Un mundo infinito. Tu propia aventura.
          </div>
          <p>
            Explora, crea y deja tu huella en Infinity Elemental.
            <br className="desktop-break" /> Un sandbox cúbico donde cada bloque
            es un nuevo comienzo.
          </p>
          <div className="hero-actions">
            <LauncherButton launcher={launcher} />
            <Link className="button glass" to="/el-juego">
              Descubre el juego <ArrowRight size={18} />
            </Link>
          </div>
          <div className="hero-platforms">
            <Download size={14} /> Launcher para Windows y Linux, con
            actualizaciones automáticas ·{" "}
            <Link to="/descargas#launcher">Más opciones</Link>
          </div>
          <div className="hero-meta">
            <span>
              <Box size={15} /> Sandbox cúbico
            </span>
            <i />
            <span>Desarrollado en Godot</span>
            <i />
            <span className="green">
              <span className="status-dot" /> En desarrollo
            </span>
          </div>
        </div>
        <div className="hero-bottom">
          <span>
            CAPTURA REAL DEL JUEGO <span className="tiny-square" />
          </span>
          <a href="#descubre">
            SCROLL PARA EXPLORAR <ChevronDown size={16} />
          </a>
        </div>
        <span className="hero-coordinate">IE / WORLD_001</span>
      </section>
      <div className="world-strip" data-motion-group>
        <span data-reveal="rise">LA AVENTURA APENAS COMIENZA</span>
        <div data-reveal="rise">
          <span className="status-dot" /> Desarrollo activo
        </div>
        <p data-reveal="rise">
          Crece con el mundo. Forma parte de lo que viene.
        </p>
        <Link to="/versiones" data-reveal="rise">
          Sigue el desarrollo <ArrowRight size={17} />
        </Link>
      </div>
      <section id="descubre" className="section">
        <div className="section-heading" data-motion-group>
          <div data-reveal="copy">
            <span className="eyebrow">HECHO PARA DESCUBRIR</span>
            <h2>
              Más que bloques.
              <br />
              Un mundo de posibilidades.
            </h2>
          </div>
          <p data-reveal="right">
            Un proyecto independiente que encuentra su identidad
            <br className="desktop-break" /> en la exploración, la naturaleza y
            la libertad de crear.
          </p>
        </div>
        <div className="feature-grid" data-motion-group>
          <Link
            to="/el-juego#exploracion"
            className="feature-card"
            data-reveal="card"
          >
            <img
              src="/images/mountains.webp"
              alt="Montañas y valles"
              loading="lazy"
            />
            <div className="feature-content">
              <span className="feature-icon">
                <Compass size={20} />
              </span>
              <span className="card-index">01 / EXPLORACIÓN</span>
              <h3>Siempre hay un nuevo horizonte.</h3>
              <p>
                Montañas, valles y caminos que invitan a ir un poco más lejos.
              </p>
              <span className="round-arrow">
                <ArrowUpRight size={20} />
              </span>
            </div>
          </Link>
          <Link
            to="/el-juego#naturaleza"
            className="feature-card"
            data-reveal="card"
          >
            <img
              src="/images/river.webp"
              alt="Río entre árboles y flores"
              loading="lazy"
            />
            <div className="feature-content">
              <span className="feature-icon">
                <Leaf size={20} />
              </span>
              <span className="card-index">02 / NATURALEZA</span>
              <h3>Un mundo lleno de detalles.</h3>
              <p>Vegetación, agua y paisajes que dan carácter a cada rincón.</p>
              <span className="round-arrow">
                <ArrowUpRight size={20} />
              </span>
            </div>
          </Link>
          <Link
            to="/el-juego#creacion"
            className="feature-card"
            data-reveal="card"
          >
            <img
              src="/images/meadow.webp"
              alt="Pradera cúbica con flores"
              loading="lazy"
            />
            <div className="feature-content">
              <span className="feature-icon">
                <Layers size={20} />
              </span>
              <span className="card-index">03 / LIBERTAD</span>
              <h3>El siguiente bloque es tuyo.</h3>
              <p>
                Un sandbox en desarrollo, pensado para explorar y crear a tu
                manera.
              </p>
              <span className="round-arrow">
                <ArrowUpRight size={20} />
              </span>
            </div>
          </Link>
        </div>
      </section>
      <section className="mini-section">
        <div className="section-heading" data-motion-group>
          <div data-reveal="copy">
            <span className="eyebrow">LO ÚLTIMO DEL MUNDO</span>
            <h2>
              Cada semana,
              <br />
              algo nuevo que descubrir.
            </h2>
          </div>
          <p data-reveal="right">
            Biomas, criaturas y mejoras recién salidas del desarrollo.
          </p>
        </div>
        <LatestReleaseCards />
        <div className="mini-footer">
          <Link className="text-link" to="/versiones">
            Ver todas las versiones <ArrowUpRight size={17} />
          </Link>
          <Link className="text-link" to="/galeria">
            Explorar la galería <ArrowUpRight size={17} />
          </Link>
        </div>
      </section>
      <section className="development section" data-motion-group>
        <div data-reveal="copy">
          <span className="eyebrow">BLOQUE A BLOQUE</span>
          <h2>
            El mundo evoluciona.
            <br />
            Tú puedes ser parte.
          </h2>
          <p>
            Sigue los avances, conoce los cambios de cada versión y comparte lo
            que encuentres en el camino.
          </p>
          <Link className="text-link" to="/versiones">
            Ver el diario de desarrollo <ArrowUpRight size={18} />
          </Link>
        </div>
        <div className="dev-panel" data-reveal="panel">
          <span className="eyebrow">
            <span className="status-dot" /> ÚLTIMA BETA
          </span>
          <LatestRelease />
          <LauncherNudge />
          <Link className="button glass" to="/descargas">
            Todas las versiones y requisitos <Download size={17} />
          </Link>
          <Box className="panel-cube" size={140} strokeWidth={0.7} />
        </div>
      </section>
      <section className="community-banner" data-reveal="banner">
        <div data-reveal="copy">
          <span className="eyebrow">CONSTRUYAMOS LO QUE VIENE</span>
          <h2>
            Tu próxima aventura
            <br />
            empieza con la comunidad.
          </h2>
          <p>Comparte ideas, sigue el proyecto y ayúdanos a mejorar.</p>
        </div>
        <Link className="button" to="/registro">
          Únete al mundo <ArrowUpRight size={18} />
        </Link>
      </section>
    </>
  );
}
