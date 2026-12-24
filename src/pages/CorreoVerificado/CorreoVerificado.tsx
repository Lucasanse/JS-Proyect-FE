import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useSession } from "../../services/auth-client";
import TarjetaCuenta from "../../components/TarjetaCuenta/TarjetaCuenta";

// Acá llega el enlace del mail de confirmación. Si salió bien, la sesión ya queda iniciada
export default function CorreoVerificado() {
  const { t } = useTranslation();
  const { data: session } = useSession();
  const [searchParams] = useSearchParams();
  const fallo = searchParams.has("error");

  return (
    <TarjetaCuenta
      titulo={t(fallo ? "cuenta.enlaceInvalido" : "cuenta.verificadoTitulo")}
      subtitulo={t(
        fallo ? "cuenta.verificarVencido" : "cuenta.verificadoTexto",
      )}
    >
      <Link
        to={session ? "/" : "/login"}
        className="block w-full rounded-lg bg-primary py-3 font-semibold text-white shadow-lg shadow-primary/30 transition hover:bg-primary-dark"
      >
        {t(session ? "cuenta.irATienda" : "cuenta.irALogin")}
      </Link>
    </TarjetaCuenta>
  );
}
