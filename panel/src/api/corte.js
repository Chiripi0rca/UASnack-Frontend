import { peticion } from '@shared/api/cliente.js'

// Corte de caja de la tienda (#125, HU-27). El backend sabe de qué tienda es por el token (#124).
//
// GET /tienda/corte?fecha=AAAA-MM-DD (sin fecha = hoy en Mazatlán) →
// { datos: { fecha, cerrado, cerrado_en, total_vendido, pedidos_entregados, pedidos_no_recogidos,
//            monto_reembolsado, total_neto,
//            pagos: [{ codigo_pedido, monto, estado: 'pagado'|'reembolsado', cobrado_en, reembolsado_en }] } }
// cerrado = false: el día todavía no lo consolida la tarea nocturna y las cifras son al momento.
// 422 si la fecha es futura.
export const obtenerCorte = (fecha) =>
  peticion(fecha ? `/tienda/corte?fecha=${encodeURIComponent(fecha)}` : '/tienda/corte')
