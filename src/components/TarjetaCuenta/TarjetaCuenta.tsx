import type { ReactNode } from "react";

type Props = { titulo: string; subtitulo?: string; children: ReactNode };

// Mismo fondo y tarjeta que Login y Register, para las pantallas de correo y contraseña
export default function TarjetaCuenta({ titulo, subtitulo, children }: Props) {
  return (
    <section className="relative flex min-h-screen items-center justify-center overflow-hidden bg-dark px-4 py-12 text-white">
      <div className="pointer-events-none absolute -top-32 -right-32 h-96 w-96 rounded-full bg-primary/40 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -left-24 h-96 w-96 rounded-full bg-secondary-dark/30 blur-3xl" />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.04)_1px,transparent_1px)] bg-[size:40px_40px]" />

      <div className="relative w-full max-w-md rounded-2xl border border-white/10 bg-white/5 p-8 text-center shadow-2xl backdrop-blur-md">
        <h1 className="text-3xl font-extrabold tracking-tight text-white">
          {titulo}
        </h1>
        {subtitulo && (
          <p className="mt-2 text-sm text-secondary/80">{subtitulo}</p>
        )}
        <div className="mt-6">{children}</div>
      </div>
    </section>
  );
}
