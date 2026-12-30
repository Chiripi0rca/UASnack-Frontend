import { Navigate, Route, Routes } from 'react-router-dom'
import RutaPorRol from '@shared/auth/RutaPorRol.jsx'
import LayoutAdmin from './admin/LayoutAdmin.jsx'
import Reglas from './admin/Reglas.jsx'
import Tiendas from './admin/Tiendas.jsx'
import CatalogoStock from './tienda/CatalogoStock.jsx'
import ColaPedidos from './tienda/ColaPedidos.jsx'
import ConfiguraPagos from './tienda/ConfiguraPagos.jsx'
import CorteCaja from './tienda/CorteCaja.jsx'
import FranjasCapacidad from './tienda/FranjasCapacidad.jsx'
import LayoutTienda from './tienda/LayoutTienda.jsx'
import Login from './Login.jsx'

// ESQUELETO (Sprint 02). Rutas del panel; el prefijo /panel lo pone el basename de main.jsx.
// Cada vista nueva agrega UNA línea dentro de su rama y vive en su propio archivo.

export default function App() {
  return (
    <Routes>
      {/* Login propio del panel: /panel/login. Solo encargados y administradores; el alumno usa Android. */}
      <Route path="login" element={<Login />} />

      {/* Panel de administración: /panel/admin/... */}
      <Route path="admin" element={<RutaPorRol rol="administrador" />}>
        <Route element={<LayoutAdmin />}>
          <Route index element={<Navigate to="tiendas" replace />} />
          <Route path="tiendas" element={<Tiendas />} />
          {/* #128 (José Ángel): Reglas de la facultad (HU-32) */}
          <Route path="reglas" element={<Reglas />} />
        </Route>
      </Route>

      {/* Panel de la tienda: /panel/... */}
      <Route element={<RutaPorRol rol="encargado_tienda" />}>
        <Route element={<LayoutTienda />}>
          <Route index element={<Navigate to="pedidos" replace />} />
          {/* #113 (César): Cola de pedidos en vivo */}
          <Route path="pedidos" element={<ColaPedidos />} />
          <Route path="catalogo" element={<CatalogoStock />} />
          {/* #107 (José Ángel) llena FranjasCapacidad.jsx */}
          <Route path="capacidad" element={<FranjasCapacidad />} />
          <Route path="pagos" element={<ConfiguraPagos />} />
          {/* #125 (José Ángel): Corte de caja (HU-27) */}
          <Route path="corte" element={<CorteCaja />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
