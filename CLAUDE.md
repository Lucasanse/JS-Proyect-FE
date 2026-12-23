# JS Proyect (frontend): guía para Claude

SPA de React del ecommerce de computación JS. La **guía completa** (Docker, API, variables, reglas y problemas conocidos)
está en `../JS-Proyect-BE/CLAUDE.md`: leela antes de tocar pagos, autenticación, Docker o algo que use la API.

## Stack
React 19, TypeScript, Vite 8, Tailwind 4, React Router 7, i18next y el cliente de Better Auth.

## Comandos
```sh
npm run dev      # desarrollo en http://localhost:5173 (necesita el backend en el puerto 3000)
npm run build    # chequeo de tipos y build
npm run lint     # ESLint: hoy falla con errores previos, no agregar nuevos
```
- No hay tests ni formateador: no reformatear archivos enteros.
- Con Docker, el front se levanta desde el repo del backend. El código no está montado: después de un cambio,
  correr `docker compose up -d --build` ahí.

## Estructura (`src/`)
- `main.tsx`: todas las rutas. Las de admin van como hijas de `/admin` y en el menú de `layouts/AdminLayout.tsx`.
- `pages/`: una carpeta por pantalla. `components/`: reutilizables. `hooks/`: hooks compartidos.
- `services/`: llamadas a la API y sus tipos. URLs en `services/api.ts`; sesión en `services/auth-client.ts`.
- `locales/{es,en}/translation.json`: textos. `index.css`: paleta de colores (`@theme`).

## Convenciones
- Nombres, comentarios y mensajes en español. Componentes en PascalCase, servicios en camelCase.
- Los pedidos con sesión llevan `credentials: "include"`.
- Todo texto visible va con `t("clave")`, cargado en **es y en**.
- Usar los colores de la paleta (`bg-primary`, `text-ink`...), no hex sueltos.
- Los tipos de la API están copiados a mano: si cambia una respuesta del backend, actualizarlos acá.
- Precios, stock y permisos los decide el backend: acá solo se muestran.

## Cuidados
- Consultar antes de tocar pagos (`components/Comprar/`), autenticación o dependencias.
- `.env` (`VITE_API_URL`): no commitearlo ni mostrar valores. Todo lo que empieza con `VITE_` queda público en el build:
  nunca poner claves ahí.
- El cliente no debe ver el origen Elit ni los costos: solo van en el panel de admin.
- La rama `mama-test` es la que ve el cliente: no subir ahí cosas a medio terminar.
