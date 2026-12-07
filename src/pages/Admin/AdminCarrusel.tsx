import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import Modal from "../../components/Modal/Modal";
import { useToast } from "../../components/Toast/toastContext";
import { notificarCambioCatalogo } from "../../services/catalogoEventos";
import { ApiError, MAX_MB_IMAGEN } from "../../services/adminProductos";

// Foto original máxima (se achica a 1600 px antes de subirla, así queda debajo de MAX_MB_IMAGEN)
const MAX_MB_ORIGINAL = MAX_MB_IMAGEN * 4;
import { reducirFoto, svgAJpg } from "../../services/reducirFoto";
import {
  actualizarSlide,
  crearSlide,
  eliminarSlide,
  listarSlidesAdmin,
  ordenarSlides,
  subirImagenCarrusel,
  type Slide,
  type SlideInput,
} from "../../services/carrusel";
import Campo from "./Campo";
import { claseInput } from "./estilosForm";

type ModalAbierto = { tipo: "form"; slide: Slide | null } | { tipo: "eliminar"; slide: Slide } | null;

// Imágenes del carrusel del inicio: alta, edición, orden, ocultar y eliminar.
export default function AdminCarrusel() {
  const { t } = useTranslation();
  const { mostrarToast } = useToast();
  const [slides, setSlides] = useState<Slide[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [modal, setModal] = useState<ModalAbierto>(null);

  useEffect(() => {
    const controller = new AbortController();
    listarSlidesAdmin(controller.signal)
      .then(setSlides)
      .catch((e: unknown) => !controller.signal.aborted && setError(e instanceof Error ? e.message : t("admin.errorCarga")));
    return () => controller.abort();
  }, [t]);

  // Ejecuta una acción, avisa al inicio (otras pestañas) y muestra el error si falla
  const ejecutar = async (accion: () => Promise<void>) => {
    setOcupado(true);
    try {
      await accion();
      notificarCambioCatalogo();
    } catch (e) {
      mostrarToast(e instanceof Error ? e.message : t("admin.errorGenerico"), "error");
    } finally {
      setOcupado(false);
    }
  };

  const mover = (i: number, delta: number) =>
    ejecutar(async () => {
      const ids = slides!.map((s) => s.id);
      [ids[i], ids[i + delta]] = [ids[i + delta], ids[i]];
      setSlides(await ordenarSlides(ids));
    });

  const toggleActivo = (s: Slide) =>
    ejecutar(async () => {
      const actualizado = await actualizarSlide(s.id, { activo: !s.activo });
      setSlides((prev) => prev!.map((x) => (x.id === s.id ? actualizado : x)));
    });

  const alGuardar = (slide: Slide, esNuevo: boolean) => {
    setModal(null);
    notificarCambioCatalogo();
    setSlides((prev) => (esNuevo ? [...(prev ?? []), slide] : prev!.map((x) => (x.id === slide.id ? slide : x))));
    mostrarToast(esNuevo ? t("admin.carrusel.toast.creada") : t("admin.carrusel.toast.guardada"), "exito");
  };

  const eliminar = (s: Slide) =>
    ejecutar(async () => {
      await eliminarSlide(s.id);
      setModal(null);
      setSlides((prev) => prev!.filter((x) => x.id !== s.id));
      mostrarToast(t("admin.carrusel.toast.eliminada"), "exito");
    });

  const boton =
    "cursor-pointer rounded-lg px-2.5 py-1.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <section className="w-full">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="m-0 text-3xl font-bold text-primary">{t("admin.carrusel.titulo")}</h1>
          <p className="mt-1 text-muted">{t("admin.carrusel.subtitulo")}</p>
        </div>
        <button
          type="button"
          onClick={() => setModal({ tipo: "form", slide: null })}
          className="flex cursor-pointer items-center gap-2 rounded-lg bg-primary px-4 py-2.5 font-semibold text-white shadow-sm transition-colors hover:bg-primary-dark"
        >
          <span aria-hidden className="text-lg leading-none">
            +
          </span>
          {t("admin.carrusel.nueva")}
        </button>
      </header>

      {error && (
        <p role="alert" className="mt-6 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-red-700">
          {error}
        </p>
      )}

      {slides === null && !error && <p className="mt-6 text-muted">{t("productos.cargando")}</p>}

      {slides?.length === 0 && (
        <div className="mt-6 rounded-xl border border-dashed border-line px-4 py-12 text-center text-muted">
          {t("admin.carrusel.vacio")}
        </div>
      )}

      {slides && slides.length > 0 && (
        <ol className={`mt-6 space-y-3 ${ocupado ? "pointer-events-none opacity-60" : ""}`} aria-busy={ocupado}>
          {slides.map((s, i) => (
            <li
              key={s.id}
              className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-3 shadow-sm sm:flex-row sm:items-center"
            >
              <div className="flex items-center gap-3 sm:contents">
                <span className="w-6 shrink-0 text-center font-bold text-muted">{i + 1}</span>
                <img
                  src={s.imagenUrl}
                  alt=""
                  className={`aspect-[16/5] w-40 shrink-0 rounded-lg border border-line object-cover sm:w-56 ${s.activo ? "" : "opacity-40 grayscale"}`}
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-ink">{s.titulo || <span className="text-muted italic">{t("admin.carrusel.sinTitulo")}</span>}</p>
                {s.subtitulo && <p className="truncate text-sm text-muted">{s.subtitulo}</p>}
                {s.enlace && <p className="truncate text-xs text-secondary-dark">→ {s.enlace}</p>}
                {!s.activo && (
                  <span className="mt-1 inline-block rounded-full bg-surface-alt px-2 py-0.5 text-xs font-semibold text-muted">
                    {t("admin.carrusel.oculta")}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center justify-end gap-1">
                <button
                  type="button"
                  onClick={() => mover(i, -1)}
                  disabled={i === 0}
                  aria-label={t("admin.carrusel.subir")}
                  title={t("admin.carrusel.subir")}
                  className={`${boton} text-ink hover:bg-surface-alt`}
                >
                  ↑
                </button>
                <button
                  type="button"
                  onClick={() => mover(i, 1)}
                  disabled={i === slides.length - 1}
                  aria-label={t("admin.carrusel.bajar")}
                  title={t("admin.carrusel.bajar")}
                  className={`${boton} text-ink hover:bg-surface-alt`}
                >
                  ↓
                </button>
                <button type="button" onClick={() => toggleActivo(s)} className={`${boton} text-ink hover:bg-surface-alt`}>
                  {s.activo ? t("admin.carrusel.ocultar") : t("admin.carrusel.mostrar")}
                </button>
                <button
                  type="button"
                  onClick={() => setModal({ tipo: "form", slide: s })}
                  className={`${boton} text-secondary-dark hover:bg-secondary`}
                >
                  {t("admin.editar")}
                </button>
                <button
                  type="button"
                  onClick={() => setModal({ tipo: "eliminar", slide: s })}
                  className={`${boton} text-red-600 hover:bg-red-50`}
                >
                  {t("admin.eliminarBoton")}
                </button>
              </div>
            </li>
          ))}
        </ol>
      )}

      {modal?.tipo === "form" && <SlideFormModal slide={modal.slide} onCerrar={() => setModal(null)} onGuardado={alGuardar} />}

      {modal?.tipo === "eliminar" && (
        <Modal titulo={t("admin.carrusel.eliminarTitulo")} onCerrar={() => setModal(null)} bloqueado={ocupado}>
          <div className="space-y-4 px-5 py-4">
            <img src={modal.slide.imagenUrl} alt="" className="aspect-[16/5] w-full rounded-lg border border-line object-cover" />
            <p className="text-sm text-muted">{t("admin.carrusel.eliminarTexto")}</p>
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
                onClick={() => eliminar(modal.slide)}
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

function SlideFormModal({
  slide,
  onCerrar,
  onGuardado,
}: {
  slide: Slide | null;
  onCerrar: () => void;
  onGuardado: (slide: Slide, esNuevo: boolean) => void;
}) {
  const { t } = useTranslation();
  const [datos, setDatos] = useState<SlideInput>({
    imagenUrl: slide?.imagenUrl ?? "",
    titulo: slide?.titulo ?? "",
    subtitulo: slide?.subtitulo ?? "",
    enlace: slide?.enlace ?? "",
    activo: slide?.activo ?? true,
  });
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [subiendo, setSubiendo] = useState(false);
  const [guardando, setGuardando] = useState(false);

  const cambiar = <K extends keyof SlideInput>(campo: K, valor: SlideInput[K]) => setDatos((d) => ({ ...d, [campo]: valor }));

  const elegirArchivo = async (archivo: File | undefined) => {
    if (!archivo) return;
    setError("");
    setErrores((e) => ({ ...e, imagenUrl: "" }));
    // Se achica antes de subir; si aun así supera el límite del BE, el BE responde con el error
    if (archivo.size > MAX_MB_ORIGINAL * 1024 * 1024) {
      setErrores((e) => ({ ...e, imagenUrl: t("admin.carrusel.muyGrande", { mb: MAX_MB_ORIGINAL }) }));
      return;
    }
    setSubiendo(true);
    try {
      // SVG: se sube tal cual (se ve nítido en cualquier pantalla), salvo que supere el límite del BE:
      // ahí se pasa a JPG. El resto se achica a 1600 px de lado: alcanza para el carrusel y pesa mucho menos.
      const esSvg = archivo.type === "image/svg+xml";
      const listo = esSvg
        ? archivo.size > MAX_MB_IMAGEN * 1024 * 1024
          ? await svgAJpg(archivo)
          : archivo
        : await reducirFoto(archivo);
      cambiar("imagenUrl", await subirImagenCarrusel(listo));
    } catch (e) {
      setErrores((er) => ({ ...er, imagenUrl: e instanceof Error ? e.message : t("admin.errorGenerico") }));
    } finally {
      setSubiendo(false);
    }
  };

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!datos.imagenUrl) {
      setErrores({ imagenUrl: t("admin.carrusel.faltaImagen") });
      return;
    }
    setError("");
    setErrores({});
    setGuardando(true);
    try {
      const guardado = slide ? await actualizarSlide(slide.id, datos) : await crearSlide(datos);
      onGuardado(guardado, !slide);
    } catch (e) {
      if (e instanceof ApiError && e.detalles.length > 0) {
        setErrores(Object.fromEntries(e.detalles.map((d) => [String(d.path[0]), d.message])));
      } else {
        setError(e instanceof Error ? e.message : t("admin.errorGenerico"));
      }
    } finally {
      setGuardando(false);
    }
  };

  const ocupado = subiendo || guardando;

  return (
    <Modal
      titulo={slide ? t("admin.carrusel.editarTitulo") : t("admin.carrusel.nuevaTitulo")}
      onCerrar={onCerrar}
      bloqueado={ocupado}
      ancho="lg"
      cerrarAlClicFuera={false}
    >
      <form onSubmit={guardar} className="flex flex-col gap-4 overflow-y-auto px-5 py-4">
        <Campo id="slide-imagen" label={t("admin.carrusel.imagen")} error={errores.imagenUrl} ayuda={t("admin.carrusel.ayudaImagen")} requerido>
          {/* Vista previa con la misma proporción que en el inicio (en desktop) */}
          <label
            htmlFor="slide-imagen"
            className={`relative flex aspect-[16/5] w-full cursor-pointer items-center justify-center overflow-hidden rounded-lg border-2 border-dashed bg-surface-alt text-sm text-muted transition-colors hover:border-primary ${
              errores.imagenUrl ? "border-red-500" : "border-line"
            }`}
          >
            {datos.imagenUrl ? (
              <>
                <img src={datos.imagenUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
                {(datos.titulo || datos.subtitulo) && (
                  <div className="absolute inset-0 flex flex-col justify-center bg-gradient-to-r from-black/60 via-black/25 to-transparent px-5 text-left">
                    <span className="text-lg font-extrabold text-white">{datos.titulo}</span>
                    <span className="text-xs text-white/90">{datos.subtitulo}</span>
                  </div>
                )}
              </>
            ) : (
              <span>{subiendo ? t("admin.carrusel.subiendo") : t("admin.carrusel.elegirImagen")}</span>
            )}
            {subiendo && datos.imagenUrl && (
              <span className="absolute inset-0 flex items-center justify-center bg-black/40 text-white">{t("admin.carrusel.subiendo")}</span>
            )}
          </label>
          <input
            id="slide-imagen"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,image/avif,image/svg+xml"
            className="sr-only"
            disabled={ocupado}
            onChange={(e) => {
              elegirArchivo(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </Campo>

        <Campo id="slide-titulo" label={t("admin.carrusel.tituloCampo")} error={errores.titulo}>
          <input
            id="slide-titulo"
            data-autofocus
            maxLength={120}
            value={datos.titulo ?? ""}
            onChange={(e) => cambiar("titulo", e.target.value)}
            className={claseInput(errores.titulo)}
          />
        </Campo>
        <Campo id="slide-subtitulo" label={t("admin.carrusel.subtituloCampo")} error={errores.subtitulo}>
          <input
            id="slide-subtitulo"
            maxLength={250}
            value={datos.subtitulo ?? ""}
            onChange={(e) => cambiar("subtitulo", e.target.value)}
            className={claseInput(errores.subtitulo)}
          />
        </Campo>
        <Campo id="slide-enlace" label={t("admin.carrusel.enlace")} error={errores.enlace} ayuda={t("admin.carrusel.ayudaEnlace")}>
          <input
            id="slide-enlace"
            maxLength={500}
            placeholder="/productos?oferta=true"
            value={datos.enlace ?? ""}
            onChange={(e) => cambiar("enlace", e.target.value)}
            className={claseInput(errores.enlace)}
          />
        </Campo>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-ink">
          <input type="checkbox" checked={datos.activo} onChange={(e) => cambiar("activo", e.target.checked)} className="h-4 w-4 accent-primary" />
          {t("admin.carrusel.visible")}
        </label>

        {error && (
          <p role="alert" className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <button
            type="button"
            onClick={onCerrar}
            disabled={ocupado}
            className="cursor-pointer rounded-lg border border-line bg-surface px-4 py-2 font-semibold text-ink hover:bg-line disabled:opacity-50"
          >
            {t("admin.cancelar")}
          </button>
          <button
            type="submit"
            disabled={ocupado}
            className="cursor-pointer rounded-lg bg-primary px-4 py-2 font-semibold text-white hover:bg-primary-dark disabled:opacity-60"
          >
            {guardando ? t("admin.oferta.guardando") : t("admin.oferta.guardar")}
          </button>
        </div>
      </form>
    </Modal>
  );
}
