import { PageIntro } from "../components/ui";
export function Privacy() {
  return (
    <section className="page narrow">
      <PageIntro label="PRIVACIDAD" title="Tus datos, con claridad." />
      <div className="panel markdown" data-reveal="copy">
        <h2>Qué guardamos</h2>
        <p>
          El correo y las credenciales de acceso se gestionan mediante InsForge.
          Tu perfil contiene un nickname, un nombre visible y una biografía
          opcional. Los reportes incluyen su contenido y los archivos que
          decidas adjuntar.
        </p>
        <h2>Para qué los usamos</h2>
        <p>
          Para darte acceso a tu cuenta, mantener tu identidad en el proyecto y
          atender errores. El nickname se prepara para una futura integración
          con Infinity Elemental, que aún no está disponible.
        </p>
        <h2>Quién puede acceder</h2>
        <p>
          Puedes consultar y editar tu perfil. El equipo administrador puede
          atender tus reportes. Los archivos de las versiones publicadas y sus
          notas están disponibles al público.
        </p>
        <h2>Solicitudes sobre tus datos</h2>
        <p>
          Contacta con el equipo en{" "}
          <a
            href="https://www.threads.com/@ap.multiverse"
            target="_blank"
            rel="noreferrer"
          >
            @ap.multiverse
          </a>{" "}
          para solicitar ayuda con tu cuenta o la eliminación de datos. No
          publiques contraseñas ni información privada.
        </p>
      </div>
    </section>
  );
}
