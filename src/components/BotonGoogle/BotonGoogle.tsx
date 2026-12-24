import { useState } from "react";
import { useTranslation } from "react-i18next";
import { signIn } from "../../services/auth-client";

type Props = {
  onError: () => void;
  // De que lado del boton va la linea con la "o", segun donde este el formulario
  separador?: "arriba" | "abajo";
};

// Sirve para ingresar y para registrarse: si el correo no tiene cuenta, se crea sola
export default function BotonGoogle({ onError, separador = "arriba" }: Props) {
  const { t } = useTranslation();
  const [cargando, setCargando] = useState(false);

  const ingresar = async () => {
    setCargando(true);
    // Si sale bien, el cliente redirige a Google. Las URLs van completas porque la vuelta pasa por el backend
    const { error } = await signIn.social({
      provider: "google",
      callbackURL: `${window.location.origin}/`,
      errorCallbackURL: `${window.location.origin}/login`,
    });
    if (error) {
      setCargando(false);
      onError();
    }
  };

  const linea = (
    <div className="my-5 flex items-center gap-3 text-sm text-secondary/70">
      <span className="h-px flex-1 bg-white/15" />
      {t("login.o")}
      <span className="h-px flex-1 bg-white/15" />
    </div>
  );

  return (
    <>
      {separador === "arriba" && linea}

      <button
        type="button"
        onClick={ingresar}
        disabled={cargando}
        className="flex w-full cursor-pointer items-center justify-center gap-3 rounded-lg border border-white/15 bg-white/5 py-3 font-semibold text-white transition hover:bg-white/10 disabled:opacity-50"
      >
        {/* Colores oficiales de la marca */}
        <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden="true">
          <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
          <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
          <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
          <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
        </svg>
        {t("login.google")}
      </button>

      {separador === "abajo" && linea}
    </>
  );
}
