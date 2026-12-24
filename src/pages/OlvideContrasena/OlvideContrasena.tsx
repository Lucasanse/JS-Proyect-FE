import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { requestPasswordReset } from "../../services/auth-client";
import { URL_RESTABLECER } from "../../services/enlacesCuenta";
import TarjetaCuenta from "../../components/TarjetaCuenta/TarjetaCuenta";

export default function OlvideContrasena() {
  const { t } = useTranslation();
  const [email, setEmail] = useState("");
  const [enviado, setEnviado] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [cargando, setCargando] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setCargando(true);
    const { error } = await requestPasswordReset({
      email,
      redirectTo: URL_RESTABLECER,
    });
    setCargando(false);

    if (error) setErrorMsg(t("cuenta.errorEnvio"));
    else setEnviado(true);
  };

  return (
    <TarjetaCuenta
      titulo={t(enviado ? "cuenta.revisaCorreo" : "cuenta.olvideTitulo")}
      // No se dice si el correo tiene cuenta, para no revelar quién es cliente
      subtitulo={
        enviado ? t("cuenta.olvideEnviado", { email }) : t("cuenta.olvideTexto")
      }
    >
      {errorMsg && (
        <div className="mb-5 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-200">
          {errorMsg}
        </div>
      )}

      {!enviado && (
        <form onSubmit={handleSubmit} className="space-y-5 text-left">
          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block text-sm font-medium text-secondary"
            >
              {t("login.email")}
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              placeholder={t("login.placeholderEmail")}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full rounded-lg border border-white/15 bg-white/5 px-4 py-2.5 text-white placeholder-white/40 transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>
          <button
            type="submit"
            disabled={cargando}
            className="w-full cursor-pointer rounded-lg bg-primary py-3 font-semibold text-white shadow-lg shadow-primary/30 transition hover:bg-primary-dark disabled:opacity-50"
          >
            {cargando ? t("cuenta.enviando") : t("cuenta.enviarEnlace")}
          </button>
        </form>
      )}

      <Link
        to="/login"
        className="mt-6 inline-block text-sm font-semibold text-accent hover:underline"
      >
        {t("cuenta.volverLogin")}
      </Link>
    </TarjetaCuenta>
  );
}
