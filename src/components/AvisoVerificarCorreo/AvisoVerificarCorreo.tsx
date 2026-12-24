import { useState } from "react";
import { useTranslation } from "react-i18next";
import { sendVerificationEmail } from "../../services/auth-client";
import { URL_CORREO_VERIFICADO } from "../../services/enlacesCuenta";

type Estado = "listo" | "enviando" | "enviado" | "error";

// Botón para pedir de nuevo el mail de confirmación (después de registrarse o al intentar ingresar)
export default function AvisoVerificarCorreo({ email }: { email: string }) {
  const { t } = useTranslation();
  const [estado, setEstado] = useState<Estado>("listo");

  const reenviar = async () => {
    setEstado("enviando");
    const { error } = await sendVerificationEmail({
      email,
      callbackURL: URL_CORREO_VERIFICADO,
    });
    setEstado(error ? "error" : "enviado");
  };

  return (
    <div className="text-sm">
      <button
        type="button"
        onClick={reenviar}
        disabled={estado === "enviando"}
        className="cursor-pointer font-semibold text-accent hover:underline disabled:opacity-50"
      >
        {estado === "enviando" ? t("cuenta.enviando") : t("cuenta.reenviar")}
      </button>
      <p role="status" className="mt-1 text-secondary/80">
        {estado === "enviado" && t("cuenta.reenviado")}
        {estado === "error" && t("cuenta.errorEnvio")}
      </p>
    </div>
  );
}
