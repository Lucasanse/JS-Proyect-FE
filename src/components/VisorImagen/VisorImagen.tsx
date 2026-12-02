import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { useTranslation } from "react-i18next";

interface Props {
  src: string;
  alt: string;
  onCerrar: () => void;
}

const MIN = 1;
const MAX = 5;
const PASO = 1.5; // botones y teclado
const DOBLE = 2.5; // doble clic / doble toque

interface Vista {
  escala: number;
  x: number; // desplazamiento en px desde el centro
  y: number;
}
const INICIAL: Vista = { escala: 1, x: 0, y: 0 };

// Visor de imagen a pantalla completa con zoom:
// rueda del mouse, pellizco, doble clic/toque y botones (+, -, 100%); con zoom se arrastra para moverla.
// Teclado: + / - / 0, flechas para mover y Escape para cerrar.
// Se abre al montarse, como Modal: {abierto && <VisorImagen ... />}
export default function VisorImagen({ src, alt, onCerrar }: Props) {
  const { t } = useTranslation();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const areaRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [vista, setVista] = useState<Vista>(INICIAL);
  const [arrastrando, setArrastrando] = useState(false);
  // Punteros apoyados (mouse o dedos) para arrastrar y pellizcar
  const punteros = useRef(new Map<number, { x: number; y: number }>());
  const pellizco = useRef<{ distancia: number; escala: number } | null>(null);
  const movio = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
      dialog?.close();
    };
  }, []);

  // Que la imagen no se vaya del area: con zoom, como mucho hasta su borde
  const limitar = useCallback((v: Vista): Vista => {
    const img = imgRef.current;
    if (v.escala <= MIN || !img) return INICIAL;
    const maxX = (img.offsetWidth * (v.escala - 1)) / 2;
    const maxY = (img.offsetHeight * (v.escala - 1)) / 2;
    return {
      escala: v.escala,
      x: Math.max(-maxX, Math.min(maxX, v.x)),
      y: Math.max(-maxY, Math.min(maxY, v.y)),
    };
  }, []);

  // Zoom manteniendo fijo el punto (px, py) de la pantalla (por defecto, el centro)
  const zoomEn = useCallback(
    (nuevaEscala: number, px?: number, py?: number) => {
      setVista((v) => {
        const escala = Math.max(MIN, Math.min(MAX, nuevaEscala));
        const area = areaRef.current?.getBoundingClientRect();
        if (!area) return limitar({ ...v, escala });
        const cx = (px ?? area.left + area.width / 2) - (area.left + area.width / 2);
        const cy = (py ?? area.top + area.height / 2) - (area.top + area.height / 2);
        const f = escala / v.escala;
        return limitar({ escala, x: cx - (cx - v.x) * f, y: cy - (cy - v.y) * f });
      });
    },
    [limitar],
  );

  // Rueda: tiene que ser un listener no pasivo para poder evitar el scroll
  useEffect(() => {
    const area = areaRef.current;
    if (!area) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const factor = Math.exp(-e.deltaY * 0.0015);
      setVista((v) => {
        const escala = Math.max(MIN, Math.min(MAX, v.escala * factor));
        const r = area.getBoundingClientRect();
        const cx = e.clientX - (r.left + r.width / 2);
        const cy = e.clientY - (r.top + r.height / 2);
        const f = escala / v.escala;
        return limitar({ escala, x: cx - (cx - v.x) * f, y: cy - (cy - v.y) * f });
      });
    };
    area.addEventListener("wheel", onWheel, { passive: false });
    return () => area.removeEventListener("wheel", onWheel);
  }, [limitar]);

  const onPointerDown = (e: ReactPointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    punteros.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    movio.current = false;
    if (punteros.current.size === 2) {
      const [a, b] = [...punteros.current.values()];
      pellizco.current = { distancia: Math.hypot(a.x - b.x, a.y - b.y), escala: vista.escala };
    }
    setArrastrando(true);
  };

  const onPointerMove = (e: ReactPointerEvent) => {
    const anterior = punteros.current.get(e.pointerId);
    if (!anterior) return;
    const actual = { x: e.clientX, y: e.clientY };
    punteros.current.set(e.pointerId, actual);
    if (Math.hypot(actual.x - anterior.x, actual.y - anterior.y) > 2) movio.current = true;

    if (punteros.current.size === 2 && pellizco.current) {
      const [a, b] = [...punteros.current.values()];
      const distancia = Math.hypot(a.x - b.x, a.y - b.y);
      zoomEn((pellizco.current.escala * distancia) / pellizco.current.distancia, (a.x + b.x) / 2, (a.y + b.y) / 2);
    } else if (punteros.current.size === 1) {
      const dx = actual.x - anterior.x;
      const dy = actual.y - anterior.y;
      setVista((v) => (v.escala > MIN ? limitar({ ...v, x: v.x + dx, y: v.y + dy }) : v));
    }
  };

  const onPointerUp = (e: ReactPointerEvent) => {
    punteros.current.delete(e.pointerId);
    if (punteros.current.size < 2) pellizco.current = null;
    if (punteros.current.size === 0) setArrastrando(false);
  };

  const onDoubleClick = (e: MouseEvent) => {
    if (vista.escala > MIN) setVista(INICIAL);
    else zoomEn(DOBLE, e.clientX, e.clientY);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const mover = (dx: number, dy: number) => setVista((v) => limitar({ ...v, x: v.x + dx, y: v.y + dy }));
    if (e.key === "+" || e.key === "=") zoomEn(vista.escala * PASO);
    else if (e.key === "-") zoomEn(vista.escala / PASO);
    else if (e.key === "0") setVista(INICIAL);
    else if (e.key === "ArrowLeft") mover(60, 0);
    else if (e.key === "ArrowRight") mover(-60, 0);
    else if (e.key === "ArrowUp") mover(0, 60);
    else if (e.key === "ArrowDown") mover(0, -60);
    else return;
    e.preventDefault();
  };

  const conZoom = vista.escala > MIN;

  return (
    <dialog
      ref={dialogRef}
      aria-label={alt || t("visor.titulo")}
      onCancel={(e) => {
        e.preventDefault();
        onCerrar();
      }}
      onKeyDown={onKeyDown}
      // El fondo oscuro va en el propio dialog (ocupa toda la pantalla), no solo en ::backdrop
      className="m-0 h-full max-h-none w-full max-w-none bg-black/90 p-0 backdrop:bg-black/60"
    >
      <div className="flex h-full w-full flex-col">
        <div className="flex items-center justify-between gap-2 p-3 text-white">
          <p className="min-w-0 truncate text-sm font-medium opacity-90">{alt}</p>
          <div className="flex shrink-0 items-center gap-1">
            <BotonVisor etiqueta={t("visor.alejar")} onClick={() => zoomEn(vista.escala / PASO)} deshabilitado={!conZoom}>
              <path d="M5 12h14" />
            </BotonVisor>
            <span className="w-12 text-center text-xs tabular-nums opacity-80">{Math.round(vista.escala * 100)}%</span>
            <BotonVisor etiqueta={t("visor.acercar")} onClick={() => zoomEn(vista.escala * PASO)} deshabilitado={vista.escala >= MAX}>
              <path d="M12 5v14M5 12h14" />
            </BotonVisor>
            <BotonVisor etiqueta={t("visor.restablecer")} onClick={() => setVista(INICIAL)} deshabilitado={!conZoom}>
              <path d="M4 9V4h5M20 15v5h-5M4 4l6 6M20 20l-6-6" />
            </BotonVisor>
            <BotonVisor etiqueta={t("visor.cerrar")} onClick={onCerrar} autoFocus>
              <path d="M6 6l12 12M18 6L6 18" />
            </BotonVisor>
          </div>
        </div>

        <div
          ref={areaRef}
          className={`relative flex min-h-0 flex-1 touch-none items-center justify-center overflow-hidden select-none ${
            conZoom ? (arrastrando ? "cursor-grabbing" : "cursor-grab") : "cursor-zoom-in"
          }`}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onDoubleClick={onDoubleClick}
          // Clic (sin arrastrar) fuera de la imagen y sin zoom: cierra
          onClick={(e) => {
            if (!movio.current && !conZoom && e.target === e.currentTarget) onCerrar();
          }}
        >
          <img
            ref={imgRef}
            src={src}
            alt={alt}
            draggable={false}
            className="max-h-full max-w-full rounded-lg bg-white object-contain p-4 shadow-2xl"
            style={{
              transform: `translate(${vista.x}px, ${vista.y}px) scale(${vista.escala})`,
              transition: arrastrando ? "none" : "transform 150ms ease-out",
            }}
          />
        </div>

        <p className="p-3 text-center text-xs text-white/70">{t("visor.ayuda")}</p>
      </div>
    </dialog>
  );
}

function BotonVisor({
  etiqueta,
  onClick,
  deshabilitado = false,
  autoFocus = false,
  children,
}: {
  etiqueta: string;
  onClick: () => void;
  deshabilitado?: boolean;
  autoFocus?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={etiqueta}
      title={etiqueta}
      onClick={onClick}
      disabled={deshabilitado}
      autoFocus={autoFocus}
      className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/25 disabled:cursor-default disabled:opacity-40"
    >
      <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        {children}
      </svg>
    </button>
  );
}
