import type { ReactNode } from "react";
import type { IconoArmado as Icono } from "../../services/armador";

// Íconos de los armados recomendados (el código lo guarda el BE, ver ICONOS_ARMADO).
// Miden 1em: el tamaño lo da el font-size del contenedor.
const TRAZOS: Record<Icono, ReactNode> = {
  maletin: (
    <>
      <rect x="3" y="7" width="18" height="13" rx="2" />
      <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18" />
    </>
  ),
  libro: (
    <>
      <path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z" />
      <path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z" />
    </>
  ),
  joystick: (
    <>
      <rect x="2" y="7" width="20" height="11" rx="5" />
      <path d="M7 10.5v3.5M5.25 12.25h3.5" />
      <circle cx="15.5" cy="11.5" r="0.75" fill="currentColor" />
      <circle cx="17.75" cy="13.75" r="0.75" fill="currentColor" />
    </>
  ),
  rayo: <path d="M13 2 4 14h7l-1 8 9-12h-7z" />,
  cohete: (
    <>
      <path d="M4.5 16.5c-1.5 1.3-2 5-2 5s3.7-.5 5-2c.7-.8.7-2.1-.1-2.9a2.2 2.2 0 0 0-2.9-.1z" />
      <path d="m12 15-3-3a22 22 0 0 1 2-3.9A12.9 12.9 0 0 1 22 2c0 2.7-.8 7.5-6 11a22.4 22.4 0 0 1-4 2z" />
      <path d="M9 12H4s.6-3 2-4c1.6-1.1 5 0 5 0M12 15v5s3-.6 4-2c1.1-1.6 0-5 0-5" />
    </>
  ),
  paleta: (
    <>
      <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.9 0 1.7-.8 1.7-1.7 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1a1.6 1.6 0 0 1 1.6-1.7h2c3 0 5.5-2.5 5.5-5.5C22 6 17.5 2 12 2z" />
      <circle cx="13.5" cy="6.5" r="1" fill="currentColor" />
      <circle cx="17.5" cy="10.5" r="1" fill="currentColor" />
      <circle cx="8.5" cy="7.5" r="1" fill="currentColor" />
      <circle cx="6.5" cy="12.5" r="1" fill="currentColor" />
    </>
  ),
  televisor: (
    <>
      <rect x="2" y="5" width="20" height="13" rx="2" />
      <path d="m8 2 4 3 4-3M8 21h8" />
    </>
  ),
};

export default function IconoArmado({ icono, className = "" }: { icono: string; className?: string }) {
  const trazos = TRAZOS[icono as Icono] ?? TRAZOS.rayo;
  return (
    <svg
      aria-hidden
      width="1em"
      height="1em"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
    >
      {trazos}
    </svg>
  );
}
