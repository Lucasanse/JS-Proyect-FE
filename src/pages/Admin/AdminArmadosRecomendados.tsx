import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Modal from "../../components/Modal/Modal";
import Precio from "../../components/Precio/Precio";
import IconoArmado from "../../components/IconoArmado/IconoArmado";
import { useToast } from "../../components/Toast/toastContext";
import { ICONOS_ARMADO, type IconoArmado as Icono } from "../../services/armador";
import {
  actualizarArmadoRecomendado,
  eliminarArmadoRecomendado,
  listarArmadosAdmin,
  ordenarArmadosRecomendados,
  type ArmadoRecomendadoAdmin,
} from "../../services/armadosRecomendados";
import { cargarEnArmador, guardarEdicionRecomendado } from "../ArmarPc/armadoPestana";
import { useTextosArmador } from "../ArmarPc/textosArmador";
import FormArmadoRecomendado from "./FormArmadoRecomendado";

type ModalAbierto = { tipo: "textos"; armado: ArmadoRecomendadoAdmin } | { tipo: "eliminar"; armado: ArmadoRecomendadoAdmin } | null;

const iconoValido = (icono: string): Icono => ((ICONOS_ARMADO as readonly string[]).includes(icono) ? (icono as Icono) : "rayo");

// Armados recomendados de la guía del armador (/armar-pc/guia): orden, ocultar, textos,
// componentes (se eligen en el armador, que chequea la compatibilidad) y eliminar.
export default function AdminArmadosRecomendados() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { mostrarToast } = useToast();
  const [armados, setArmados] = useState<ArmadoRecomendadoAdmin[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [modal, setModal] = useState<ModalAbierto>(null);

  useEffect(() => {
    const controller = new AbortController();
    listarArmadosAdmin(controller.signal)
      .then(setArmados)
      .catch((e: unknown) => !controller.signal.aborted && setError(e instanceof Error ? e.message : t("admin.errorCarga")));
    return () => controller.abort();
  }, [t, i18n.resolvedLanguage]);

  const ejecutar = async (accion: () => Promise<void>) => {
    setOcupado(true);
    try {
      await accion();
    } catch (e) {
      mostrarToast(e instanceof Error ? e.message : t("admin.errorGenerico"), "error");
    } finally {
      setOcupado(false);
    }
  };

  const reemplazar = (armado: ArmadoRecomendadoAdmin) =>
    setArmados((prev) => prev!.map((a) => (a.id === armado.id ? armado : a)));

  const mover = (i: number, delta: number) =>
    ejecutar(async () => {
      const ids = armados!.map((a) => a.id);
      [ids[i], ids[i + delta]] = [ids[i + delta], ids[i]];
      setArmados(await ordenarArmadosRecomendados(ids));
    });

  const toggleActivo = (a: ArmadoRecomendadoAdmin) =>
    ejecutar(async () => reemplazar(await actualizarArmadoRecomendado(a.id, { activo: !a.activo })));

  // Los componentes se eligen en el armador: se carga el armado ahí y se guarda desde el resumen
  const editarComponentes = (a: ArmadoRecomendadoAdmin) => {
    cargarEnArmador(a.componentes.map((c) => ({ producto: c.producto, cantidad: c.cantidad })));
    guardarEdicionRecomendado({ id: a.id, nombre: a.textos.nombre });
    navigate("/armar-pc");
  };

  const nuevo = () => {
    cargarEnArmador([]);
    guardarEdicionRecomendado({ id: null, nombre: "" });
    navigate("/armar-pc");
  };

  const eliminar = (a: ArmadoRecomendadoAdmin) =>
    ejecutar(async () => {
      await eliminarArmadoRecomendado(a.id);
      setModal(null);
      setArmados((prev) => prev!.filter((x) => x.id !== a.id));
      mostrarToast(t("admin.armados.toast.eliminado"), "exito");
    });

  const boton =
    "cursor-pointer rounded-lg px-2.5 py-1.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <section className="w-full">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="m-0 text-3xl font-bold text-primary">{t("admin.armados.titulo")}</h1>
          <p className="mt-1 text-muted">
            {t("admin.armados.subtitulo")}{" "}
            <Link to="/armar-pc/recomendados" className="font-semibold text-primary hover:underline">
              {t("admin.armados.verGuia")}
            </Link>
          </p>
        </div>
        <button
          type="button"
          onClick={nuevo}
          className="flex cursor-pointer items-center gap-2 rounded-lg bg-primary px-4 py-2.5 font-semibold text-white shadow-sm transition-colors hover:bg-primary-dark"
        >
          <span aria-hidden className="text-lg leading-none">
            +
          </span>
          {t("admin.armados.nuevo")}
        </button>
      </header>

      {error && (
        <p role="alert" className="mt-6 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-red-700">
          {error}
        </p>
      )}

      {armados === null && !error && <p className="mt-6 text-muted">{t("productos.cargando")}</p>}

      {armados?.length === 0 && (
        <div className="mt-6 rounded-xl border border-dashed border-line px-4 py-12 text-center text-muted">{t("admin.armados.vacio")}</div>
      )}

      {armados && armados.length > 0 && (
        <ol className={`mt-6 space-y-3 ${ocupado ? "pointer-events-none opacity-60" : ""}`} aria-busy={ocupado}>
          {armados.map((a, i) => (
            <li key={a.id} className="rounded-xl border border-line bg-surface p-4 shadow-sm">
              <div className="flex flex-col gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="w-6 shrink-0 pt-2 text-center font-bold text-muted">{i + 1}</span>
                  <span
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-2xl ${
                      a.activo ? "bg-primary-light text-primary" : "bg-surface-alt text-muted"
                    }`}
                  >
                    <IconoArmado icono={a.icono} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-ink">
                      {a.textos.nombre}
                      {a.textos.nombreEN && <span className="font-normal text-muted"> · {a.textos.nombreEN}</span>}
                    </p>
                    <p className="text-sm text-muted">{a.textos.descripcion}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                      {!a.activo && (
                        <span className="rounded-full bg-surface-alt px-2 py-0.5 font-semibold text-muted">{t("admin.armados.oculto")}</span>
                      )}
                      {!a.textos.nombreEN && (
                        <span className="rounded-full bg-amber-50 px-2 py-0.5 font-semibold text-amber-800">{t("admin.armados.sinIngles")}</span>
                      )}
                      <span className="rounded-full bg-surface-alt px-2 py-0.5 text-ink">
                        {t("admin.armados.resumen", { count: a.componentes.length, watts: a.potencia.consumo })}
                      </span>
                      <span className="rounded-full bg-surface-alt px-2 py-0.5 font-semibold text-ink">
                        <Precio precio={a.total} precioFinal={a.totalFinal} />
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1 sm:pl-9">
                  <button
                    type="button"
                    onClick={() => mover(i, -1)}
                    disabled={i === 0}
                    aria-label={t("admin.armados.subir")}
                    title={t("admin.armados.subir")}
                    className={`${boton} text-ink hover:bg-surface-alt`}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    onClick={() => mover(i, 1)}
                    disabled={i === armados.length - 1}
                    aria-label={t("admin.armados.bajar")}
                    title={t("admin.armados.bajar")}
                    className={`${boton} text-ink hover:bg-surface-alt`}
                  >
                    ↓
                  </button>
                  <button type="button" onClick={() => toggleActivo(a)} className={`${boton} text-ink hover:bg-surface-alt`}>
                    {a.activo ? t("admin.armados.ocultar") : t("admin.armados.mostrar")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setModal({ tipo: "textos", armado: a })}
                    className={`${boton} text-secondary-dark hover:bg-secondary`}
                  >
                    {t("admin.armados.editarTextos")}
                  </button>
                  <button type="button" onClick={() => editarComponentes(a)} className={`${boton} text-secondary-dark hover:bg-secondary`}>
                    {t("admin.armados.editarComponentes")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setModal({ tipo: "eliminar", armado: a })}
                    className={`${boton} text-red-600 hover:bg-red-50`}
                  >
                    {t("admin.eliminarBoton")}
                  </button>
                </div>
              </div>

              <ListaComponentes armado={a} />
            </li>
          ))}
        </ol>
      )}

      {modal?.tipo === "textos" && (
        <FormArmadoRecomendado
          titulo={t("admin.armados.form.editarTitulo")}
          inicial={{
            nombre: modal.armado.textos.nombre,
            nombreEN: modal.armado.textos.nombreEN ?? "",
            descripcion: modal.armado.textos.descripcion,
            descripcionEN: modal.armado.textos.descripcionEN ?? "",
            icono: iconoValido(modal.armado.icono),
            activo: modal.armado.activo,
          }}
          conVisible
          onCerrar={() => setModal(null)}
          onGuardar={async (textos) => {
            reemplazar(await actualizarArmadoRecomendado(modal.armado.id, textos));
            setModal(null);
            mostrarToast(t("admin.armados.toast.guardado"), "exito");
          }}
        />
      )}

      {modal?.tipo === "eliminar" && (
        <Modal titulo={t("admin.armados.eliminarTitulo")} onCerrar={() => setModal(null)} bloqueado={ocupado}>
          <div className="space-y-4 px-5 py-4">
            <p className="text-sm text-muted">{t("admin.armados.eliminarTexto", { nombre: modal.armado.textos.nombre })}</p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModal(null)}
                disabled={ocupado}
                className="cursor-pointer rounded-lg border border-line bg-surface px-4 py-2 font-semibold text-ink hover:bg-line disabled:opacity-50"
              >
                {t("admin.cancelar")}
              </button>
              <button
                type="button"
                onClick={() => eliminar(modal.armado)}
                disabled={ocupado}
                className="cursor-pointer rounded-lg bg-red-600 px-4 py-2 font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {t("admin.eliminarBoton")}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </section>
  );
}

// Componentes del armado, con lo que hay que revisar (sin stock, desactivados o incompatibles)
function ListaComponentes({ armado }: { armado: ArmadoRecomendadoAdmin }) {
  const { t } = useTranslation();
  const textos = useTextosArmador();
  const problemas = armado.componentes.filter((c) => c.estado !== "OK");

  return (
    <div className="mt-3 border-t border-line pt-3 sm:pl-9">
      {(problemas.length > 0 || !armado.valida || !armado.completa) && (
        <p role="alert" className="mb-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          {!armado.valida || !armado.completa
            ? t("admin.armados.avisoInvalido")
            : t("admin.armados.avisoStock", { count: problemas.length })}
        </p>
      )}
      <ul className="grid gap-x-4 gap-y-1 text-sm sm:grid-cols-2">
        {armado.componentes.map((c) => (
          <li key={c.producto.id} className="flex min-w-0 items-baseline gap-2">
            <span className="w-24 shrink-0 truncate text-xs font-semibold text-muted uppercase">{textos.tipo(c.producto.paso)}</span>
            <span className={`truncate ${c.estado === "OK" ? "text-ink" : "text-muted line-through"}`} title={c.producto.nombre}>
              {c.cantidad > 1 && `${c.cantidad} × `}
              {c.producto.nombre}
            </span>
            {c.estado !== "OK" && (
              <span className="shrink-0 text-xs font-semibold text-primary">{t(`guia.armados.estado.${c.estado}`)}</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
