import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { resetPassword } from "../../services/auth-client";
import TarjetaCuenta from "../../components/TarjetaCuenta/TarjetaCuenta";

// Acá llega el enlace del mail, con ?token=... o con ?error=... si venció o ya se usó
export default function RestablecerContrasena() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const [password, setPassword] = useState("");
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [estado, setEstado] = useState<"formulario" | "cambiada" | "vencido">(
    token ? "formulario" : "vencido",
  );
  const [errorMsg, setErrorMsg] = useState("");
  const [cargando, setCargando] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setErrorMsg("");
    setCargando(true);
    const { error } = await resetPassword({ newPassword: password, token });
    setCargando(false);

    if (!error) setEstado("cambiada");
    else if (error.code === "INVALID_TOKEN") setEstado("vencido");
    else setErrorMsg(t([`register.${error.code}`, "register.DEFAULT"]));
  };

  if (estado !== "formulario") {
    const cambiada = estado === "cambiada";
    return (
      <TarjetaCuenta
        titulo={t(cambiada ? "cuenta.cambiadaTitulo" : "cuenta.enlaceInvalido")}
        subtitulo={t(
          cambiada ? "cuenta.cambiadaTexto" : "cuenta.restablecerVencido",
        )}
      >
        <Link
          to={cambiada ? "/login" : "/olvide-contrasena"}
          className="block w-full rounded-lg bg-primary py-3 font-semibold text-white shadow-lg shadow-primary/30 transition hover:bg-primary-dark"
        >
          {t(cambiada ? "cuenta.irALogin" : "cuenta.pedirOtro")}
        </Link>
      </TarjetaCuenta>
    );
  }

  return (
    <TarjetaCuenta
      titulo={t("cuenta.nuevaTitulo")}
      subtitulo={t("cuenta.nuevaTexto")}
    >
      {errorMsg && (
        <div className="mb-5 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-200">
          {errorMsg}
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-5 text-left">
        <div>
          <label
            htmlFor="password"
            className="mb-1.5 block text-sm font-medium text-secondary"
          >
            {t("cuenta.nuevaContrasena")}
          </label>
          <input
            id="password"
            type={mostrarPassword ? "text" : "password"}
            autoComplete="new-password"
            minLength={8}
            placeholder={t("register.placeholderContrasena")}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="w-full rounded-lg border border-white/15 bg-white/5 px-4 py-2.5 text-white placeholder-white/40 transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
          <button
            type="button"
            onClick={() => setMostrarPassword((prev) => !prev)}
            className="mt-2 cursor-pointer text-sm text-secondary/80 hover:text-white"
          >
            {t(
              mostrarPassword
                ? "login.ocultarContrasena"
                : "login.mostrarContrasena",
            )}
          </button>
        </div>
        <button
          type="submit"
          disabled={cargando}
          className="w-full cursor-pointer rounded-lg bg-primary py-3 font-semibold text-white shadow-lg shadow-primary/30 transition hover:bg-primary-dark disabled:opacity-50"
        >
          {cargando ? t("cuenta.guardando") : t("cuenta.guardar")}
        </button>
      </form>
    </TarjetaCuenta>
  );
}
