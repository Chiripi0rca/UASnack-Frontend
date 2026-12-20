import { peticion } from '@shared/api/cliente.js'

// Rail de entrega (#122, HU-23). Llama a POST /tienda/entregas/validar (#121).
//
// Con el QR del alumno:     { qr: 'TA-XXXXXX.1733250000.firma' }   (no pide PIN)
// Con folio y PIN:          { codigo_pedido: 'TA-XXXXXX', pin: '0420' }
// Responde { datos: PedidoPanel } ya en ENTREGADO.
// Errores (error.codigo / error.mensaje, ver @shared/api/cliente.js):
//   422 PIN_INCORRECTO ("El PIN no coincide. Quedan 3 intentos."), QR_INVALIDO, QR_VENCIDO
//   423 PIN_BLOQUEADO · 409 PEDIDO_NO_LISTO, VENTANA_VENCIDA · 404 si el folio no es de la tienda
export const validarEntrega = (datos) =>
  peticion('/tienda/entregas/validar', { method: 'POST', body: datos })
