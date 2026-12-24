import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { signUp, useSession } from "../../services/auth-client";
import { URL_CORREO_VERIFICADO } from "../../services/enlacesCuenta";
import BotonGoogle from "../../components/BotonGoogle/BotonGoogle";
import AvisoVerificarCorreo from "../../components/AvisoVerificarCorreo/AvisoVerificarCorreo";
import TarjetaCuenta from "../../components/TarjetaCuenta/TarjetaCuenta";

export default function Register() {
  const { t } = useTranslation();
  const { data: session } = useSession();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [direccion, setDireccion] = useState("");
  const [telefono, setTelefono] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [cargando, setCargando] = useState(false);
  const [registrado, setRegistrado] = useState(false);
  const [mostrarPassword, setMostrarPassword] = useState(false);

  // Igual que en el login: con la sesion abierta no tiene sentido registrarse
  if (session) return <Navigate to="/logout" replace />;

  if (registrado) {
    return (
      <TarjetaCuenta
        titulo={t("cuenta.revisaCorreo")}
        subtitulo={t("cuenta.registroEnviado", { email })}
      >
        <AvisoVerificarCorreo email={email} />
        <Link
          to="/login"
          className="mt-6 inline-block text-sm font-semibold text-accent hover:underline"
        >
          {t("cuenta.volverLogin")}
        </Link>
      </TarjetaCuenta>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setCargando(true);

    const { error } = await signUp.email({
      name,
      email,
      password,
      direccion,
      telefono,
      callbackURL: URL_CORREO_VERIFICADO,
    });
    setCargando(false);

    if (error) {
      // Si el codigo no tiene traduccion se muestra el mensaje general
      setErrorMsg(t([`register.${error.code}`, "register.DEFAULT"]));

      return;
    }

    // Para ingresar primero tiene que confirmar el correo
    setRegistrado(true);
  };

  return (
    <section className="relative flex min-h-screen items-center justify-center overflow-hidden bg-dark px-4 py-12 text-white">
      <div className="pointer-events-none absolute -top-32 -right-32 h-96 w-96 rounded-full bg-primary/40 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -left-24 h-96 w-96 rounded-full bg-secondary-dark/30 blur-3xl" />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.04)_1px,transparent_1px)] bg-[size:40px_40px]" />

      <div className="relative w-full max-w-md rounded-2xl border border-white/10 bg-white/5 p-8 shadow-2xl backdrop-blur-md">
        <div className="text-center">
          <h1 className="text-3xl font-extrabold tracking-tight text-white">
            {t("register.titulo")}
          </h1>
          <p className="mt-2 text-sm text-secondary/80">
            {t("register.subtitulo")}
          </p>
        </div>

        {errorMsg && (
          <div className="mt-5 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-2.5 text-center text-sm text-red-200">
            {errorMsg}
          </div>
        )}

        <div className="mt-6">
          <BotonGoogle
            separador="abajo"
            onError={() => setErrorMsg(t("login.googleError"))}
          />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="nombre" className="mb-1.5 block text-sm font-medium text-secondary">
              {t("register.nombre")}
            </label>
            <input
              id="nombre"
              type="text"
              autoComplete="name"
              placeholder={t("register.placeholderNombre")}
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full rounded-lg border border-white/15 bg-white/5 px-4 py-2.5 text-white placeholder-white/40 transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>

          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-secondary">
              {t("register.email")}
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              placeholder={t("register.placeholderEmail")}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full rounded-lg border border-white/15 bg-white/5 px-4 py-2.5 text-white placeholder-white/40 transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>

          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-secondary">
              {t("login.contrasena")}
            </label>
            <div className="relative">
              <input
                id="password"
                type={mostrarPassword ? "text" : "password"}
                autoComplete="new-password"
                minLength={8}
                placeholder={t("register.placeholderContrasena")}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full rounded-lg border border-white/15 bg-white/5 px-4 py-2.5 pr-10 text-white placeholder-white/40 transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
              <button
                type="button"
                onClick={() => setMostrarPassword((prev) => !prev)}
                aria-label={
                  mostrarPassword
                    ? t("login.ocultarContrasena", "Ocultar contraseña")
                    : t("login.mostrarContrasena", "Mostrar contraseña")
                }
                className="absolute inset-y-0 right-0 flex cursor-pointer items-center px-3 text-secondary/70 transition hover:text-white"
              >
                {mostrarPassword ? (
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={1.5}
                    stroke="currentColor"
                    className="h-5 w-5"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88"
                    />
                  </svg>
                ) : (
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={1.5}
                    stroke="currentColor"
                    className="h-5 w-5"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z"
                    />
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                    />
                  </svg>
                )}
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="direccion" className="mb-1.5 block text-sm font-medium text-secondary">
              {t("register.direccion")}
            </label>
            <input
              id="direccion"
              type="text"
              autoComplete="street-address"
              placeholder={t("register.placeholderDireccion")}
              value={direccion}
              onChange={(e) => setDireccion(e.target.value)}
              className="w-full rounded-lg border border-white/15 bg-white/5 px-4 py-2.5 text-white placeholder-white/40 transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>

          <div>
            <label htmlFor="telefono" className="mb-1.5 block text-sm font-medium text-secondary">
              {t("register.telefono")}
            </label>
            <input
              id="telefono"
              type="tel"
              autoComplete="tel"
              placeholder={t("register.placeholderTelefono")}
              value={telefono}
              onChange={(e) => setTelefono(e.target.value)}
              className="w-full rounded-lg border border-white/15 bg-white/5 px-4 py-2.5 text-white placeholder-white/40 transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>

          <button
            type="submit"
            disabled={cargando}
            className="w-full cursor-pointer rounded-lg bg-primary py-3 font-semibold text-white shadow-lg shadow-primary/30 transition hover:bg-primary-dark disabled:opacity-50"
          >
            {cargando ? t("register.registrando") : t("register.registrarme")}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-secondary/80">
          {t("register.yaCuenta")}{" "}
          <Link
            to="/login"
            className="font-semibold text-accent hover:underline"
          >
            {t("register.iniciaSesion")}
          </Link>
        </p>
      </div>
    </section>
  );
}
