import { peticion } from '@shared/api/cliente.js'

// Cola de pedidos de la tienda (#113). El backend sabe de qué tienda es por el token.
//
// GET → { datos: [PedidoPanel], meta: { id_tienda } }
// PedidoPanel = { codigo_pedido, estado, total, modo_retiro, fecha, franja_inicio, franja_fin,
//                 tiempo_estimado_min, alumno, llego, creado_en, aceptado_en, listo_en,
//                 motivo_rechazo, lineas: [{ producto, cantidad, extras: [], quitables: [] }] }
// Sin ?estado regresa los activos: PAGADO, ACEPTADO, EN_PREPARACION y LISTO.
export const obtenerCola = () => peticion('/tienda/pedidos')

// accion: 'aceptar' | 'preparar' | 'listo'. Responde { datos: PedidoPanel } ya movido.
// 409 ESTADO_NO_PERMITIDO si otro lo movió antes (otra pestaña, o el alumno canceló).
export const avanzarPedido = (codigo, accion) =>
  peticion(`/tienda/pedidos/${encodeURIComponent(codigo)}/${accion}`, { method: 'POST' })
