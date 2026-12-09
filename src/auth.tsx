import React, { createContext, useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { backend, type Profile } from "./backend";
import { Loading, PageIntro } from "./components/ui";
export type User = { id: string; email?: string };

export type AuthState = {
  user: User | null;
  profile: Profile | null;
  admin: boolean;
  loading: boolean;
  refresh: () => Promise<void>;
};

export const Auth = createContext<AuthState>({
  user: null,
  profile: null,
  admin: false,
  loading: true,
  refresh: async () => {},
});

export const useAuth = () => useContext(Auth);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<Omit<AuthState, "refresh">>({
    user: null,
    profile: null,
    admin: false,
    loading: true,
  });
  async function refresh() {
    try {
      const r = await backend.auth.getCurrentUser();
      if (r.error) throw r.error;
      const user = r.data?.user as User | null;
      if (!user) {
        setState({ user: null, profile: null, admin: false, loading: false });
        return;
      }
      const [p, a] = await Promise.all([
        backend.database
          .from("ie_profiles")
          .select("*")
          .eq("id", user.id)
          .maybeSingle(),
        backend.database
          .from("ie_admins")
          .select("user_id")
          .eq("user_id", user.id),
      ]);
      setState({
        user,
        profile: p.data as Profile | null,
        admin: !a.error && !!a.data?.length,
        loading: false,
      });
    } catch {
      setState({ user: null, profile: null, admin: false, loading: false });
    }
  }
  useEffect(() => {
    void refresh();
  }, []);
  return (
    <Auth.Provider value={{ ...state, refresh }}>{children}</Auth.Provider>
  );
}

export function authDestination(state: unknown): string {
  const path = (state as { returnTo?: unknown } | null)?.returnTo;
  return typeof path === "string" &&
    /^\/(?:versiones|descargas)(?:[/?#]|$)/.test(path)
    ? path
    : "/perfil";
}

export function Protected({
  children,
  admin = false,
}: {
  children: React.ReactNode;
  admin?: boolean;
}) {
  const auth = useAuth();
  if (auth.loading) return <Loading />;
  if (!auth.user)
    return (
      <section className="page narrow">
        <PageIntro label="TU CUENTA" title="Inicia sesión para continuar." />
        <Link className="button" to="/login">
          Iniciar sesión <ArrowRight size={18} />
        </Link>
      </section>
    );
  if (admin && !auth.admin)
    return (
      <section className="page narrow">
        <PageIntro
          label="ACCESO RESTRINGIDO"
          title="Solo para administradores."
        />
        Tu cuenta no tiene permisos de administración.
      </section>
    );
  return <>{children}</>;
}
