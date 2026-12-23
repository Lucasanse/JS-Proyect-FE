import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useSession } from "../../services/auth-client";
import { useCarrito } from "../../components/CarritoProvider/carritoContext";
import BadgeOferta from "../../components/Precio/BadgeOferta";
import type { ItemCarrito } from "../../services/carrito";
import Precio from "../../components/Precio/Precio";
import { useCotizacion } from "../../services/cotizacion";
import { formatearArs, formatearUsd, useMoneda } from "../../services/moneda";
import { ContenedorCompraCarrito } from "../../components/Comprar/ComprarUnidad";
import BotonPresupuesto from "../../components/Documentos/BotonPresupuesto";
import { ImagenProducto } from "../../components/ImagenProducto/ImagenProducto";

// Los precios se ven en la moneda elegida en el navbar, pero el cobro es siempre en pesos
const MONEDA = "ARS";

export default function Carrito() {
  const { t } = useTranslation();
  const { data: session, isPending } = useSession();
  const { carrito, cargando } = useCarrito();

  if (isPending || cargando) {
    return (
      <Contenedor>
        <p className="text-muted">{t("carrito.cargando")}</p>
      </Contenedor>
    );
  }

  if (!session) {
    return (
      <Contenedor>
        <Aviso>
          {t("carrito.sesionAntes")}{" "}
          <Link
            to="/login"
            className="font-semibold text-primary hover:underline"
          >
            {t("carrito.sesionLink")}
          </Link>{" "}
          {t("carrito.sesionDespues")}
        </Aviso>
      </Contenedor>
    );
  }

  if (!carrito || carrito.items.length === 0) {
    return (
      <Contenedor>
        <Aviso>
          {t("carrito.vacio")}{" "}
          <Link
            to="/productos"
            className="font-semibold text-primary hover:underline"
          >
            {t("carrito.verProductos")}
          </Link>
        </Aviso>
      </Contenedor>
    );
  }

  return (
    <Contenedor>
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <ul className="flex-1 divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface shadow-sm">
          {carrito.items.map((item) =>
            item.tipo === "SERVICIO" ? (
              <FilaServicio key={`s${item.servicio.id}`} item={item} />
            ) : (
              <FilaCarrito key={item.producto.id} item={item} />
            ),
          )}
        </ul>

        <Resumen />
      </div>
    </Contenedor>
  );
}

function Contenedor({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();
  return (
    <section className="w-full flex-1 bg-surface-alt">
      <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <h1 className="mb-6 text-3xl font-bold text-ink">
          {t("carrito.titulo")}
        </h1>
        {children}
      </div>
    </section>
  );
}

function Aviso({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-xl border border-line bg-surface p-6 text-muted shadow-sm">
      {children}
    </p>
  );
}

// Servicio del armador (armado de PC, instalación de Windows...): va una sola vez y no tiene stock,
// así que solo se puede quitar
function FilaServicio({ item }: { item: Extract<ItemCarrito, { tipo: "SERVICIO" }> }) {
  const { t } = useTranslation();
  const { quitarServicio } = useCarrito();
  const { servicio, subtotal } = item;
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");

  const quitar = async () => {
    setError("");
    setOcupado(true);
    try {
      await quitarServicio(servicio.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : t("carrito.errorGenerico"));
      setOcupado(false);
    }
  };

  return (
    <li className="flex flex-col gap-2 p-4">
      <div className="flex items-center gap-4">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line bg-surface">
          <HerramientaIcon />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="line-clamp-2 text-[15px] font-medium text-ink">{servicio.nombre}</p>
          <p className="text-sm text-muted">{t("carrito.servicio")}</p>
        </div>
        <button
          type="button"
          onClick={quitar}
          disabled={ocupado}
          className="flex cursor-pointer items-center gap-1 text-xs font-semibold text-ink hover:text-primary disabled:opacity-40"
        >
          <TrashIcon />
          {t("carrito.eliminar")}
        </button>
        <div className="hidden w-36 flex-col items-end sm:flex">
          <Precio precio={subtotal} precioFinal={item.subtotalFinal} className="text-lg font-bold text-ink" />
        </div>
      </div>
      <div className="text-right sm:hidden">
        <Precio precio={subtotal} precioFinal={item.subtotalFinal} className="text-sm font-bold text-ink" />
      </div>
      {error && <p className="text-xs text-primary">{error}</p>}
    </li>
  );
}

function FilaCarrito({ item }: { item: Extract<ItemCarrito, { tipo: "PRODUCTO" }> }) {
  const { t } = useTranslation();
  const { cambiarCantidad, quitar } = useCarrito();
  const { producto, cantidad, subtotal } = item;
  const sinStock = producto.stock <= 0;
  const superaStock = cantidad > producto.stock;
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");

  // Envuelve cada acción para bloquear la fila y mostrar el error del BE
  const ejecutar = async (accion: () => Promise<void>) => {
    setError("");
    setOcupado(true);
    try {
      await accion();
    } catch (e) {
      setError(e instanceof Error ? e.message : t("carrito.errorGenerico"));
    } finally {
      setOcupado(false);
    }
  };

  // Valor que se está escribiendo en el campo. Si el BE cambia la cantidad,
  // el campo se actualiza con el valor nuevo.
  const [valor, setValor] = useState(String(cantidad));
  const [cantidadPrevia, setCantidadPrevia] = useState(cantidad);
  if (cantidad !== cantidadPrevia) {
    setCantidadPrevia(cantidad);
    setValor(String(cantidad));
  }
  // Mientras el valor escrito sea distinto al guardado, se muestra "Confirmar" en vez de "Eliminar"
  const modificado = valor !== String(cantidad);

  // Se guarda con el botón Confirmar o con Enter. La cantidad queda entre 1 y el stock.
  const confirmarCantidad = () => {
    const numero = Number(valor);
    const nueva = Math.min(
      Math.max(Number.isNaN(numero) ? cantidad : numero, 1),
      Math.max(producto.stock, 1),
    );
    if (nueva === cantidad) setValor(String(cantidad));
    else ejecutar(() => cambiarCantidad(producto.id, nueva));
  };

  return (
    <li className="flex flex-col gap-2 p-4">
      <div className="flex items-center gap-4">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line bg-surface">
          <ImagenProducto
            src={producto.imagenUrl}
            alt={producto.nombre}
            className="h-full w-full object-contain p-1"
          />
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="line-clamp-2 text-[15px] font-medium text-ink">
            {producto.nombre}
          </p>
          <p
            className={`flex items-center gap-1.5 text-sm ${sinStock || superaStock ? "text-primary" : "text-secondary-dark"}`}
          >
            <span className="h-2 w-2 rounded-full bg-current" />
            {sinStock
              ? t("carrito.sinStock")
              : superaStock
                ? t("carrito.soloQuedan", { count: producto.stock })
                : t("carrito.stockDisponible")}
          </p>
        </div>

        <div className="flex flex-col items-start gap-1">
          <input
            type="number"
            aria-label={t("carrito.cantidad")}
            min={1}
            max={producto.stock}
            value={valor}
            disabled={ocupado || sinStock}
            onChange={(e) => setValor(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") confirmarCantidad();
              if (e.key === "Escape") setValor(String(cantidad)); // descarta el cambio
            }}
            className={`h-9 w-20 rounded-lg border bg-surface px-3 text-sm text-ink outline-none focus:ring-2 focus:ring-primary-light disabled:opacity-50 ${modificado ? "border-ink" : "border-line focus:border-primary"}`}
          />
          {modificado ? (
            <button
              type="button"
              onClick={confirmarCantidad}
              disabled={ocupado}
              className="flex cursor-pointer items-center gap-1 text-xs font-semibold text-ink hover:text-primary disabled:opacity-40"
            >
              <CheckIcon />
              {t("carrito.confirmar")}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => ejecutar(() => quitar(producto.id))}
              disabled={ocupado}
              className="flex cursor-pointer items-center gap-1 text-xs font-semibold text-ink hover:text-primary disabled:opacity-40"
            >
              <TrashIcon />
              {t("carrito.eliminar")}
            </button>
          )}
        </div>

        <div className="hidden w-36 flex-col items-end sm:flex">
          {producto.oferta && <BadgeOferta porcentaje={producto.oferta.porcentaje} className="mb-0.5" />}
          <Precio
            precio={producto.precio}
            precioFinal={producto.precioFinal}
            alicuota={producto.alicuotaIva}
            oferta={producto.oferta}
            className="text-right text-sm text-muted"
          />
          <Precio
            precio={subtotal}
            precioFinal={item.subtotalFinal}
            alicuota={producto.alicuotaIva}
            etiquetaIva
            className="text-right text-lg font-bold text-ink"
          />
        </div>
      </div>

      {/* En mobile el precio va debajo */}
      <div className="text-right sm:hidden">
        <Precio precio={subtotal} precioFinal={item.subtotalFinal} alicuota={producto.alicuotaIva} etiquetaIva className="text-sm font-bold text-ink" />
      </div>
      {error && <p className="text-xs text-primary">{error}</p>}
    </li>
  );
}

function Resumen() {
  const { t } = useTranslation();
  const { carrito, vaciar } = useCarrito();
  const [error, setError] = useState("");
  const { data: session } = useSession();
  const moneda = useMoneda();
  const cotizacion = useCotizacion();
  const enUsd = moneda === "USD" && !!cotizacion;
  if (!carrito) return null;

  // No se puede confirmar si algún producto quedó sin stock suficiente
  const hayProblemasDeStock = carrito.items.some(
    (i) => i.producto !== null && i.cantidad > i.producto.stock,
  );

  const eliminarPedido = async () => {
    if (!window.confirm(t("carrito.confirmarEliminar"))) return;
    setError("");
    try {
      await vaciar();
    } catch (e) {
      setError(e instanceof Error ? e.message : t("carrito.errorEliminar"));
    }
  };

  return (
    <aside className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-5 shadow-sm lg:w-96">
      <h2 className="text-xl font-bold text-ink">{t("carrito.resumen")}</h2>

      <dl className="divide-y divide-line text-[15px]">
        {/* Subtotal sin IVA + IVA = total a pagar (siempre con IVA, se vea como se vea el catálogo) */}
        <div className="flex justify-between py-3">
          <dt className="text-ink">{t("carrito.subtotal")}</dt>
          <dd className="font-semibold text-ink">
            <Precio precio={carrito.subtotal} />
          </dd>
        </div>
        <div className="flex justify-between py-3">
          <dt className="text-ink">{t("carrito.iva")}</dt>
          <dd className="font-semibold text-ink">
            <Precio precio={carrito.iva} />
          </dd>
        </div>
        <div className="flex justify-between py-3">
          <dt className="font-bold text-ink">
            {enUsd ? t("carrito.total") : t("carrito.totalPagar", { moneda: MONEDA })}
          </dt>
          <dd className="font-bold text-ink">
            <Precio precio={carrito.total} className="font-bold text-ink" />
          </dd>
        </div>
      </dl>

      {enUsd && cotizacion && (
        <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          {t("carrito.avisoDebitoPesos", {
            total: formatearArs(carrito.total),
            cotizacion: formatearUsd(cotizacion.valor),
          })}
        </p>
      )}

      {hayProblemasDeStock && (
        <p className="text-sm text-primary">{t("carrito.ajustarCantidades")}</p>
      )}
      {error && <p className="text-sm text-primary">{error}</p>}

      <div className="flex flex-col gap-2">
        <ContenedorCompraCarrito
          idUsuario={session?.user.id}
          disabled={hayProblemasDeStock}
          totalVisto={carrito.total}
        ></ContenedorCompraCarrito>

        {/* Presupuesto en PDF con lo que hay en el carrito, sin comprar */}
        <BotonPresupuesto origen={() => ({ origen: "carrito" })} />

        <button
          type="button"
          onClick={eliminarPedido}
          className="h-11 cursor-pointer rounded-lg bg-surface-alt font-semibold text-muted transition-colors hover:bg-line hover:text-ink"
        >
          {t("carrito.eliminarPedido")}
        </button>
      </div>
    </aside>
  );
}

function CheckIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 12l5 5L20 7" />
    </svg>
  );
}

// Imagen de los servicios, que no tienen foto
function HerramientaIcon() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className="h-9 w-9 text-muted"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4 2.5-2.5z" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
      <path d="M9 3h6l1 2h4v2H4V5h4l1-2zm-3 6h12l-1 12H7L6 9z" />
    </svg>
  );
}
