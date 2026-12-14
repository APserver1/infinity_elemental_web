import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { ArrowRight, Box, LogOut, Shield, Check, LoaderCircle } from "lucide-react";
import { backend, check, message } from "../backend";
import { useAuth, authDestination } from "../auth";
import { Notice, PageIntro } from "../components/ui";
import { SkinPanel } from "../skin/SkinPanel";
export function AuthPage({ register = false }: { register?: boolean }) {
  const auth = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const destination = authDestination(location.state);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(
    new URLSearchParams(window.location.search).get("insforge_status") ===
      "success"
      ? "Correo verificado. Ya puedes iniciar sesión."
      : "",
  );
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const email = String(f.get("email"));
      const password = String(f.get("password"));
      if (register) {
        const nickname = String(f.get("nickname"));
        const r = check(
          await backend.auth.signUp({
            email,
            password,
            name: nickname,
            redirectTo: window.location.origin + "/login",
          }),
        );
        if (r?.user && r.accessToken) {
          check(
            await backend.database.from("ie_profiles").upsert({
              id: r.user.id,
              nickname,
              display_name: nickname,
              bio: "",
            }),
          );
          await auth.refresh();
          navigate(destination);
        } else {
          sessionStorage.setItem("ie_pending_email", email);
          navigate("/verificar", { state: { returnTo: destination } });
        }
      } else {
        check(await backend.auth.signInWithPassword({ email, password }));
        await auth.refresh();
        navigate(destination);
      }
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="auth-page">
      <div className="auth-art" data-reveal="landscape">
        <img src="/images/river.webp" alt="Río de Infinity Elemental" />
        <div>
          <Box size={42} />
          <h2>
            Tu lugar en un
            <br />
            mundo infinito.
          </h2>
          <p>La aventura empieza contigo.</p>
        </div>
      </div>
      <div className="auth-form" data-reveal="right">
        <PageIntro
          label="INFINITY ELEMENTAL"
          title={register ? "Empieza tu aventura." : "Bienvenido de nuevo."}
        >
          {register
            ? "Crea tu cuenta y forma parte del proyecto."
            : "Tu mundo te está esperando."}
        </PageIntro>
        <form onSubmit={submit}>
          {register && (
            <label>
              Nickname en el juego
              <input
                name="nickname"
                autoComplete="nickname"
                required
                minLength={3}
                maxLength={24}
                pattern="[a-zA-Z0-9_]{3,24}"
                placeholder="Tu nombre entre bloques"
              />
              <small>3–24 letras, números o guiones bajos.</small>
            </label>
          )}
          <label>
            Correo electrónico
            <input
              name="email"
              type="email"
              autoComplete="email"
              required
              placeholder="tu@correo.com"
            />
          </label>
          <label>
            Contraseña
            <input
              name="password"
              type="password"
              autoComplete={register ? "new-password" : "current-password"}
              required
              minLength={8}
              maxLength={128}
              placeholder="Al menos 8 caracteres"
            />
          </label>
          {register && (
            <label className="checkbox">
              <input type="checkbox" required />
              He leído la <Link to="/privacidad">política de privacidad</Link>.
            </label>
          )}
          <Notice error={error} text={success} />
          <button className="button" disabled={busy}>
            {busy ? (
              <LoaderCircle className="spin" size={18} />
            ) : (
              <ArrowRight size={18} />
            )}{" "}
            {register ? "Crear mi cuenta" : "Iniciar sesión"}
          </button>
        </form>
        {!register && (
          <Link className="text-link" to="/recuperar">
            Olvidé mi contraseña
          </Link>
        )}
        <p className="auth-switch">
          {register ? "¿Ya tienes cuenta?" : "¿Aún no tienes cuenta?"}{" "}
          <Link
            to={register ? "/login" : "/registro"}
            state={{ returnTo: destination }}
          >
            {register ? "Inicia sesión" : "Regístrate"}
          </Link>
        </p>
      </div>
    </section>
  );
}

export function Verification() {
  const auth = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState(
    sessionStorage.getItem("ie_pending_email") || "",
  );
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const f = new FormData(e.currentTarget);
      check(
        await backend.auth.verifyEmail({ email, otp: String(f.get("otp")) }),
      );
      sessionStorage.removeItem("ie_pending_email");
      await auth.refresh();
      navigate(authDestination(location.state));
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="page narrow">
      <PageIntro label="TU CUENTA" title="Verifica tu correo.">
        Introduce el código recibido por correo. Si recibiste un enlace, ábrelo
        para verificar la cuenta y después inicia sesión.
      </PageIntro>
      <form data-reveal="rise" className="panel" onSubmit={submit}>
        <label>
          Correo electrónico
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label>
          Código de verificación
          <input
            name="otp"
            required
            inputMode="numeric"
            pattern="[0-9]{6}"
            maxLength={6}
          />
        </label>
        <Notice error={error} text={success} />
        <button className="button" disabled={busy}>
          Verificar cuenta
        </button>
        <button
          type="button"
          className="text-link"
          style={{ marginLeft: 20 }}
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              check(
                await backend.auth.resendVerificationEmail({
                  email,
                  redirectTo: window.location.origin + "/login",
                }),
              );
              setSuccess("Correo de verificación solicitado.");
            } catch (e) {
              setError(message(e));
            } finally {
              setBusy(false);
            }
          }}
        >
          Reenviar correo
        </button>
      </form>
    </section>
  );
}

export function Recovery() {
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);
  const params = new URLSearchParams(window.location.search);
  const [token, setToken] = useState(
    params.get("insforge_status") === "ready" ? params.get("token") : null,
  );
  const [sent, setSent] = useState(false);
  const [email, setEmail] = useState("");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const f = new FormData(e.currentTarget);
      if (token) {
        check(
          await backend.auth.resetPassword({
            newPassword: String(f.get("password")),
            otp: token,
          }),
        );
        setSuccess("Contraseña actualizada. Ya puedes iniciar sesión.");
      } else if (sent) {
        const r = check(
          await backend.auth.exchangeResetPasswordToken({
            email,
            code: String(f.get("code")),
          }),
        );
        setToken(r!.token);
        setSuccess("Código verificado. Elige una nueva contraseña.");
      } else {
        check(
          await backend.auth.sendResetPasswordEmail({
            email,
            redirectTo: window.location.origin + "/recuperar",
          }),
        );
        setSent(true);
        setSuccess(
          "Si existe una cuenta con ese correo, recibirás un código o un enlace para recuperar el acceso.",
        );
      }
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="page narrow">
      <PageIntro
        label="TU CUENTA"
        title={token ? "Nueva contraseña." : "Recupera tu acceso."}
      />
      <form data-reveal="rise" className="panel" onSubmit={submit}>
        {token ? (
          <label>
            Nueva contraseña
            <input
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
            />
          </label>
        ) : (
          <>
            <label>
              Correo electrónico
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                readOnly={sent}
              />
            </label>
            {sent && (
              <label>
                Código recibido por correo
                <input
                  name="code"
                  required
                  pattern="[0-9]{6}"
                  inputMode="numeric"
                  maxLength={6}
                />
              </label>
            )}
          </>
        )}
        <Notice
          error={error || params.get("insforge_error") || ""}
          text={success}
        />
        <button className="button" disabled={busy}>
          Continuar <ArrowRight size={18} />
        </button>
        <Link to="/login" className="text-link" style={{ marginLeft: 20 }}>
          Volver a iniciar sesión
        </Link>
      </form>
    </section>
  );
}

export function ProfilePage() {
  const auth = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const f = new FormData(e.currentTarget);
      check(
        await backend.database.from("ie_profiles").upsert({
          id: auth.user!.id,
          nickname: String(f.get("nickname")),
          display_name: String(f.get("display_name")),
          bio: String(f.get("bio")),
        }),
      );
      await auth.refresh();
      setSuccess("Tu perfil se ha guardado.");
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="page narrow">
      <PageIntro label="TU IDENTIDAD" title="Tu perfil de explorador." />
      <div className="profile-card" data-reveal="panel">
        <div className="avatar">
          {(auth.profile?.nickname || auth.user?.email || "E")[0].toUpperCase()}
        </div>
        <div>
          <h2>{auth.profile?.nickname || "Nuevo explorador"}</h2>
          <p>{auth.user?.email}</p>
          {auth.admin && (
            <Link className="text-link" to="/admin">
              <Shield size={16} /> Administración
            </Link>
          )}
        </div>
      </div>
      <form
        data-reveal="rise"
        className="panel"
        onSubmit={submit}
        key={auth.profile?.id}
      >
        <label>
          Nickname en el juego
          <input
            name="nickname"
            required
            minLength={3}
            maxLength={24}
            pattern="[a-zA-Z0-9_]{3,24}"
            defaultValue={auth.profile?.nickname || ""}
          />
          <small>
            Único, de 3 a 24 caracteres. Preparado para la futura integración
            con el juego.
          </small>
        </label>
        <label>
          Nombre visible
          <input
            name="display_name"
            required
            maxLength={60}
            defaultValue={auth.profile?.display_name || ""}
          />
        </label>
        <label>
          Sobre ti
          <textarea
            name="bio"
            maxLength={500}
            rows={4}
            defaultValue={auth.profile?.bio || ""}
          />
        </label>
        <Notice error={error} text={success} />
        <button className="button" disabled={busy}>
          <Check size={18} /> Guardar perfil
        </button>
      </form>
      {auth.user && (
        <SkinPanel userId={auth.user.id} nickname={auth.profile?.nickname} />
      )}
      <button
        className="text-link logout"
        onClick={async () => {
          await backend.auth.signOut();
          await auth.refresh();
          navigate("/");
        }}
      >
        <LogOut size={17} /> Cerrar sesión
      </button>
    </section>
  );
}
