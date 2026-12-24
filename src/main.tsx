import { createRoot } from "react-dom/client";
import "./index.css";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import MainLayout from "./layouts/MainLayout.tsx";
import Home from "./pages/Home/Home.tsx";
import Productos from "./pages/Productos/Productos.tsx";
import Carrito from "./pages/Carrito/Carrito.tsx";
import Login from "./pages/Login/Login.tsx";
import ArmarPc from "./pages/ArmarPc/ArmarPc.tsx";
import GuiaArmado from "./pages/ArmarPc/Guia.tsx";
import ArmadosRecomendados from "./pages/ArmarPc/ArmadosRecomendados.tsx";
import ServicioTecnico from "./pages/ServicioTecnico/ServicioTecnico.tsx";
import DetalleSolicitud from "./pages/ServicioTecnico/DetalleSolicitud.tsx";
import Register from "./pages/Register/Register.tsx";
import CorreoVerificado from "./pages/CorreoVerificado/CorreoVerificado.tsx";
import OlvideContrasena from "./pages/OlvideContrasena/OlvideContrasena.tsx";
import RestablecerContrasena from "./pages/RestablecerContrasena/RestablecerContrasena.tsx";
import Logout from "./pages/Logout/Logout.tsx";
import DetalleProducto from "./pages/DetalleProducto/DetalleProducto.tsx";
import AdminInicio from "./pages/Admin/AdminInicio.tsx";
import AdminProductos from "./pages/Admin/AdminProductos.tsx";
import AdminProveedor from "./pages/Admin/AdminProveedor.tsx";
import AdminCarrusel from "./pages/Admin/AdminCarrusel.tsx";
import AdminArmadosRecomendados from "./pages/Admin/AdminArmadosRecomendados.tsx";
import AdminLayout from "./layouts/AdminLayout.tsx";
import AdminServicioTecnico from "./pages/Admin/AdminServicioTecnico.tsx";
import AdminSolicitudDetalle from "./pages/Admin/AdminSolicitudDetalle.tsx";
import AdminServicios from "./pages/Admin/AdminServicios.tsx";
import AdminUsuarios from "./pages/Admin/AdminUsuarios.tsx";
import AdminUsuarioDetalle from "./pages/Admin/AdminUsuarioDetalle.tsx";
import Captura from "./pages/Captura/Captura.tsx";
import { PantallaEstadoPago } from "./pages/EstadoPago/EstadoPago.tsx";
import { MisCompras } from "./pages/MisCompras/MisCompras.tsx";
import MisPresupuestos from "./pages/MisPresupuestos/MisPresupuestos.tsx";
import QuienesSomos from "./pages/QuienesSomos/QuienesSomos.tsx";
import Presets from "./pages/Presets/Presets.tsx";
import { VentasAdmin } from "./pages/Admin/AdminPedidos.tsx";
import { VentaDetalleAdmin } from "./pages/Admin/VentaDetalleAdmin.tsx";
import { ComparadorPage } from "./pages/Comparador/Comparador.tsx";
import MisFavoritos from "./pages/Favoritos/MisFavoritos.tsx";
import Notificaciones from "./pages/Notificaciones/Notificaciones.tsx";

// Todas las rutas hijas se muestran dentro de MainLayout (Navbar + Footer)
const router = createBrowserRouter([
  // Página que abre el celular con el QR del formulario de productos (sin Navbar ni Footer)
  { path: "/captura/:token", element: <Captura /> },
  {
    path: "/",

    element: <MainLayout />,
    children: [
      { index: true, element: <Home /> },
      { path: "productos", element: <Productos /> },
      { path: "carrito", element: <Carrito /> },
      { path: "login", element: <Login /> },
      { path: "logout", element: <Logout /> },
      { path: "register", element: <Register /> },
      { path: "correo-verificado", element: <CorreoVerificado /> },
      { path: "olvide-contrasena", element: <OlvideContrasena /> },
      { path: "restablecer-contrasena", element: <RestablecerContrasena /> },
      { path: "armar-pc", element: <ArmarPc /> },
      // "¿No sabés por dónde empezar?": armados recomendados y, aparte, la guía de qué hace cada pieza
      { path: "armar-pc/recomendados", element: <ArmadosRecomendados /> },
      { path: "armar-pc/guia", element: <GuiaArmado /> },
      { path: "servicio-tecnico", element: <ServicioTecnico /> },
      { path: "servicio-tecnico/:id", element: <DetalleSolicitud /> },
      { path: "detalleProducto/:id", element: <DetalleProducto /> },
      { path: "checkout/:estado", element: <PantallaEstadoPago /> },
      { path: "misCompras", element: <MisCompras /> },
      { path: "mis-presupuestos", element: <MisPresupuestos /> },
      { path: "favoritos", element: <MisFavoritos /> },
      { path: "notificaciones", element: <Notificaciones /> },
      { path: "quienes-somos", element: <QuienesSomos /> },
      { path: "presets", element: <Presets /> },
      { path: "comparador", element: <ComparadorPage /> },
      // Panel de administración (solo rol ADMIN, lo controla AdminLayout).
      // Cada sección nueva va como ruta hija y en el menú de AdminLayout.
      {
        path: "admin",
        element: <AdminLayout />,
        children: [
          { index: true, element: <AdminInicio /> },
          { path: "productos", element: <AdminProductos /> },
          { path: "proveedor", element: <AdminProveedor /> },
          { path: "carrusel", element: <AdminCarrusel /> },
          { path: "armados", element: <AdminArmadosRecomendados /> },
          { path: "servicio-tecnico", element: <AdminServicioTecnico /> },
          { path: "servicio-tecnico/:id", element: <AdminSolicitudDetalle /> },
          { path: "servicios", element: <AdminServicios /> },
          { path: "ventas", element: <VentasAdmin /> },
          { path: "ventas/:id", element: <VentaDetalleAdmin /> },
          { path: "usuarios", element: <AdminUsuarios /> },
          { path: "usuarios/:id", element: <AdminUsuarioDetalle /> },
        ],
      },
    ],
  },
]);

createRoot(document.getElementById("root")!).render(
  <RouterProvider router={router} />,
);
