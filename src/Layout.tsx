import React, { useEffect, useState, lazy, Suspense } from "react";
import { Routes, Route, Link, NavLink, useLocation } from "react-router-dom";
import { Menu, X, ArrowUpRight, Download, UserRound } from "lucide-react";
import { BrandCube } from "./BrandCube";
import { useScrollMotion } from "./motion";
import { useAuth, Protected } from "./auth";
import { Loading } from "./components/ui";
import { AuthPage, Verification, Recovery, ProfilePage } from "./pages/Account";
import { Community } from "./pages/Community";
import { Gallery } from "./pages/Gallery";
import { Game } from "./pages/Game";
import { Home } from "./pages/Home";
import { Privacy } from "./pages/Privacy";
import { Releases, ReleaseDetail } from "./pages/Releases";
import { Support } from "./pages/Support";
const Publications = lazy(() =>
  import("./Publications").then((m) => ({ default: m.Publications })),
);

const PublicationPage = lazy(() =>
  import("./Publications").then((m) => ({ default: m.PublicationPage })),
);

const Admin = lazy(() =>
  import("./pages/Admin").then((m) => ({ default: m.Admin })),
);
const PublicationEditor = lazy(() =>
  import("./Publications").then((m) => ({ default: m.PublicationEditor })),
);

export function Layout() {
  const location = useLocation();
  const motionRoot = useScrollMotion(location.pathname);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);
  const [menu, setMenu] = useState(false);
  const auth = useAuth();
  return (
    <>
      <header className="navbar">
        <div className="nav-left">
          <button
            className="icon-button menu-button"
            aria-label="Abrir menú"
            aria-expanded={menu}
            onClick={() => setMenu(true)}
          >
            <Menu size={21} />
          </button>
          <Link to="/" className="brand">
            <span className="brand-mark">
              <BrandCube />
            </span>
            <span>
              INFINITY <strong>ELEMENTAL</strong>
            </span>
          </Link>
        </div>
        <nav className="desktop-nav">
          <NavLink to="/" end>
            Inicio
          </NavLink>
          <NavLink to="/el-juego">El juego</NavLink>
          <NavLink to="/versiones">Desarrollo</NavLink>
          <NavLink to="/publicaciones">Publicaciones</NavLink>
          <NavLink to="/comunidad">Comunidad</NavLink>
        </nav>
        <div className="nav-right">
          <Link className="account-link" to={auth.user ? "/perfil" : "/login"}>
            <UserRound size={17} />
            <span>{auth.user ? "Mi perfil" : "Iniciar sesión"}</span>
          </Link>
          <Link className="button small" to="/descargas">
            <Download size={16} /> Descargas
          </Link>
        </div>
      </header>
      {menu && (
        <div className="drawer-overlay" onClick={() => setMenu(false)}>
          <aside className="drawer" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-title">
              Explora Infinity{" "}
              <button
                className="icon-button"
                aria-label="Cerrar menú"
                onClick={() => setMenu(false)}
              >
                <X />
              </button>
            </div>
            {[
              ["/", "Inicio"],
              ["/el-juego", "El juego"],
              ["/descargas", "Descargas"],
              ["/versiones", "Diario de desarrollo"],
              ["/publicaciones", "Publicaciones"],
              ["/galeria", "Galería"],
              ["/comunidad", "Comunidad"],
              ["/soporte", "Soporte y bugs"],
              [
                auth.user ? "/perfil" : "/registro",
                auth.user ? "Mi perfil" : "Crear cuenta",
              ],
              ...(auth.admin ? [["/admin", "Administración"]] : []),
            ].map(([to, label]) => (
              <Link key={to} to={to} onClick={() => setMenu(false)}>
                {label}
                <ArrowUpRight size={18} />
              </Link>
            ))}
            <p>
              Un mundo por descubrir.
              <br />
              Una historia que construimos juntos.
            </p>
          </aside>
        </div>
      )}
      <main ref={motionRoot}>
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route
              path="/publicaciones"
              element={<Publications admin={auth.admin} />}
            />
            <Route
              path="/publicaciones/nueva"
              element={
                <Protected admin>
                  <PublicationEditor
                    userId={auth.user?.id || ""}
                    authorName={
                      auth.profile?.nickname ||
                      auth.profile?.display_name ||
                      "Equipo Infinity Elemental"
                    }
                  />
                </Protected>
              }
            />
            <Route
              path="/publicaciones/:id/editar"
              element={
                <Protected admin>
                  <PublicationEditor
                    userId={auth.user?.id || ""}
                    authorName={
                      auth.profile?.nickname ||
                      auth.profile?.display_name ||
                      "Equipo Infinity Elemental"
                    }
                  />
                </Protected>
              }
            />
            <Route
              path="/publicaciones/:id"
              element={<PublicationPage canEdit={auth.admin} />}
            />
            <Route path="/" element={<Home />} />
            <Route path="/el-juego" element={<Game />} />
            <Route path="/galeria" element={<Gallery />} />
            <Route path="/comunidad" element={<Community />} />
            <Route path="/descargas" element={<Releases downloads />} />
            <Route path="/versiones" element={<Releases />} />
            <Route path="/versiones/:id" element={<ReleaseDetail />} />
            <Route path="/login" element={<AuthPage />} />
            <Route path="/registro" element={<AuthPage register />} />
            <Route path="/recuperar" element={<Recovery />} />
            <Route path="/verificar" element={<Verification />} />
            <Route
              path="/perfil"
              element={
                <Protected>
                  <ProfilePage />
                </Protected>
              }
            />
            <Route path="/soporte" element={<Support />} />
            <Route
              path="/admin"
              element={
                <Protected admin>
                  <Admin />
                </Protected>
              }
            />
            <Route path="/privacidad" element={<Privacy />} />
            <Route
              path="*"
              element={
                <section className="page narrow">
                  <h1>Este camino aún no existe.</h1>
                  <Link className="button" to="/">
                    Volver al inicio
                  </Link>
                </section>
              }
            />
          </Routes>
        </Suspense>
      </main>
      <footer data-motion-group>
        <div data-reveal="rise">
          <Link to="/" className="brand">
            <BrandCube />
            <span>
              INFINITY <strong>ELEMENTAL</strong>
            </span>
          </Link>
          <p>Un mundo de posibilidades, bloque a bloque.</p>
        </div>
        <div className="footer-links" data-reveal="rise">
          <Link to="/soporte">Soporte</Link>
          <Link to="/privacidad">Privacidad</Link>
          <a
            href="https://www.threads.com/@ap.multiverse"
            target="_blank"
            rel="noreferrer"
          >
            Threads <ArrowUpRight size={14} />
          </a>
        </div>
        <span className="copyright" data-reveal="rise">
          © {new Date().getFullYear()} AP Multiverse · Hecho con Godot
        </span>
      </footer>
    </>
  );
}
