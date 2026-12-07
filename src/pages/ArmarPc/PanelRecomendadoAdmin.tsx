import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useToast } from "../../components/Toast/toastContext";
import { useSession } from "../../services/auth-client";
import type { ComponenteElegido, ValidacionArmado } from "../../services/armador";
import { TEXTOS_VACIOS, actualizarArmadoRecomendado, crearArmadoRecomendado } from "../../services/armadosRecomendados";
import FormArmadoRecomendado from "../Admin/FormArmadoRecomendado";
import { guardarEdicionRecomendado, leerEdicionRecomendado, type EdicionRecomendado } from "./armadoPestana";

// Solo para el admin: los componentes de los armados recomendados de la guía se eligen en el armador,
// así se usa la misma validación de compatibilidad. Desde /admin/armados se entra a "editar
// componentes" (o "nuevo armado") y acá se guarda.

const EVENTO = "armarPc:edicionRecomendado";

// Lo que se está editando (guardado en la pestaña), sincronizado entre el banner y el panel
function useEdicionRecomendado() {
  const [edicion, setEdicion] = useState<EdicionRecomendado | null>(leerEdicionRecomendado);
  useEffect(() => {
    const actualizar = () => setEdicion(leerEdicionRecomendado());
    window.addEventListener(EVENTO, actualizar);
    return () => window.removeEventListener(EVENTO, actualizar);
  }, []);
  const cambiar = useCallback((nueva: EdicionRecomendado | null) => {
    guardarEdicionRecomendado(nueva);
    window.dispatchEvent(new Event(EVENTO));
  }, []);
  return [edicion, cambiar] as const;
}

const useEsAdmin = () => useSession().data?.user.rol === "ADMIN";

// Arriba del armador: recuerda que se está editando un armado recomendado
export function EdicionRecomendadoBanner() {
  const { t } = useTranslation();
  const esAdmin = useEsAdmin();
  const [edicion] = useEdicionRecomendado();
  if (!esAdmin || !edicion) return null;

  return (
    <div role="status" className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-secondary-dark/30 bg-secondary px-4 py-3 text-sm text-secondary-dark">
      <p>
        <span className="font-semibold">{t("armarPc.recomendadoAdmin.modoAdmin")}</span>{" "}
        {edicion.id === null
          ? t("armarPc.recomendadoAdmin.bannerNuevo")
          : t("armarPc.recomendadoAdmin.bannerEditando", { nombre: edicion.nombre })}
      </p>
      <Link to="/admin/armados" className="font-semibold hover:underline">
        {t("armarPc.recomendadoAdmin.volver")}
      </Link>
    </div>
  );
}

interface Props {
  componentes: ComponenteElegido[];
  validacion: ValidacionArmado | null;
  verificando: boolean;
}

// En el resumen del armador: guardar lo elegido como armado recomendado (nuevo o el que se edita)
export default function PanelRecomendadoAdmin({ componentes, validacion, verificando }: Props) {
  const { t } = useTranslation();
  const esAdmin = useEsAdmin();
  const navigate = useNavigate();
  const { mostrarToast } = useToast();
  const [edicion, setEdicion] = useEdicionRecomendado();
  const [creando, setCreando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  if (!esAdmin) return null;

  // Un armado recomendado tiene que poder comprarse: compatible y completo (el BE también lo valida)
  const listo = !verificando && componentes.length > 0 && !!validacion?.valida && !!validacion.completa;

  const terminar = (mensaje: string) => {
    setEdicion(null);
    mostrarToast(mensaje, "exito");
    navigate("/admin/armados");
  };

  const guardarComponentes = async (id: number) => {
    setError("");
    setGuardando(true);
    try {
      const armado = await actualizarArmadoRecomendado(id, { componentes });
      terminar(t("armarPc.recomendadoAdmin.componentesGuardados", { nombre: armado.textos.nombre }));
    } catch (e) {
      setError(e instanceof Error ? e.message : t("admin.errorGenerico"));
      setGuardando(false);
    }
  };

  return (
    <section aria-labelledby="panel-recomendado" className="mt-4 rounded-lg border border-dashed border-secondary-dark/40 bg-secondary/40 p-3 text-sm">
      <h3 id="panel-recomendado" className="font-semibold text-secondary-dark">
        {t("armarPc.recomendadoAdmin.titulo")}
      </h3>
      <p className="mt-1 text-xs text-muted">
        {edicion?.id != null
          ? t("armarPc.recomendadoAdmin.editando", { nombre: edicion.nombre })
          : t("armarPc.recomendadoAdmin.ayuda")}
      </p>

      <div className="mt-3 flex flex-col gap-2">
        {edicion?.id != null ? (
          <>
            <button
              type="button"
              disabled={!listo || guardando}
              onClick={() => guardarComponentes(edicion.id!)}
              className="cursor-pointer rounded-lg bg-secondary-dark px-4 py-2 font-semibold text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {guardando ? t("armarPc.guardando") : t("armarPc.recomendadoAdmin.guardarComponentes")}
            </button>
            <button
              type="button"
              disabled={guardando}
              onClick={() => setEdicion(null)}
              className="cursor-pointer rounded-lg border border-line bg-surface px-4 py-2 font-semibold text-ink hover:border-primary hover:text-primary disabled:opacity-50"
            >
              {t("armarPc.recomendadoAdmin.cancelarEdicion")}
            </button>
          </>
        ) : (
          <button
            type="button"
            disabled={!listo}
            onClick={() => setCreando(true)}
            className="cursor-pointer rounded-lg bg-secondary-dark px-4 py-2 font-semibold text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {t("armarPc.recomendadoAdmin.guardarNuevo")}
          </button>
        )}
        {!listo && !verificando && <p className="text-xs text-muted">{t("armarPc.recomendadoAdmin.completar")}</p>}
        {error && (
          <p role="alert" className="text-xs text-red-700">
            {error}
          </p>
        )}
      </div>

      {creando && (
        <FormArmadoRecomendado
          titulo={t("admin.armados.form.nuevoTitulo")}
          inicial={TEXTOS_VACIOS}
          conVisible
          onCerrar={() => setCreando(false)}
          onGuardar={async (textos) => {
            const armado = await crearArmadoRecomendado({ ...textos, componentes });
            setCreando(false);
            terminar(t("armarPc.recomendadoAdmin.creado", { nombre: armado.textos.nombre }));
          }}
        />
      )}
    </section>
  );
}
