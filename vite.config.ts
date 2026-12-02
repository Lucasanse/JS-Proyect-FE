import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

// Todo lo que es del BE: la API y las imagenes subidas (/uploads/imagenes/...)
const BE = "http://localhost:3000";
const proxy = {
  "/api": BE,
  "/uploads": BE,
};

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Reenvía /api al BE: así el celular (página /captura del QR) solo necesita
    // llegar al puerto de Vite y no hay problemas de CORS.
    // /uploads: imagenes de los productos (las guarda y las sirve el BE, sin depender de internet).
    proxy,
    //Esto es para el localtunel
    allowedHosts: true,
  },
  // Lo mismo con "vite preview" (el build servido localmente)
  preview: { proxy },
});
