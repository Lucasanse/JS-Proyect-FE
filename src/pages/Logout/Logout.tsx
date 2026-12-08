import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useSession, signOut } from "../../services/auth-client";

export default function Logout() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { data: session, isPending } = useSession();
  const [cerrando, setCerrando] = useState(false);

  if (isPending) {
    return (
      <section className="relative flex min-h-screen items-center justify-center overflow-hidden bg-dark px-4 text-white">
        <p className="text-sm text-secondary/80">{t("logout.verificando")}</p>
      </section>
    );
  }

  // Si no hay sesión activa y entra a /logout, lo mandamos a /login
  if (!session) {
    return <Navigate to="/login" replace />;
  }

  const handleLogout = async () => {
    setCerrando(true);
    await signOut();
    setCerrando(false);
    navigate("/login"); // Al borrar la cookie, lo llevamos al login
  };

  return (
    <section className="relative flex min-h-screen items-center justify-center overflow-hidden bg-dark px-4 py-12 text-white">
      <div className="pointer-events-none absolute -top-32 -right-32 h-96 w-96 rounded-full bg-primary/40 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -left-24 h-96 w-96 rounded-full bg-secondary-dark/30 blur-3xl" />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.04)_1px,transparent_1px)] bg-[size:40px_40px]" />

      <div className="relative w-full max-w-md rounded-2xl border border-white/10 bg-white/5 p-8 text-center shadow-2xl backdrop-blur-md">
        {/* Ícono de cierre de sesión */}
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full border border-red-400/25 bg-red-500/10 text-red-400">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.5}
            stroke="currentColor"
            className="h-7 w-7"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9"
            />
          </svg>
        </div>

        <h1 className="text-3xl font-extrabold tracking-tight text-white">
          {t("logout.titulo")}
        </h1>
        <p className="mt-2 text-sm text-secondary/80">
          {t("logout.sesionComo")}{" "}
          <strong className="font-semibold text-white">
            {session.user.name}
          </strong>
        </p>

        <div className="mt-5 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-secondary/90">
          {session.user.email}
        </div>

        <button
          onClick={handleLogout}
          disabled={cerrando}
          className="mt-6 w-full cursor-pointer rounded-lg bg-red-600 py-3 font-semibold text-white shadow-lg shadow-red-600/25 transition hover:bg-red-700 disabled:opacity-50"
        >
          {cerrando ? t("logout.cerrando") : t("logout.cerrarSesion")}
        </button>
      </div>
    </section>
  );
}
