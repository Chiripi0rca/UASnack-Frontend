// Estados de la cola (#113): columna, texto del botón para avanzar y la acción del backend.
// Los colores salen de colas.css (Anexo B.3, idénticos a Android).
export const COLUMNAS = [
  { estado: 'PAGADO', titulo: 'Nuevos', boton: 'Aceptar', accion: 'aceptar' },
  { estado: 'ACEPTADO', titulo: 'Aceptados', boton: 'Empezar a preparar', accion: 'preparar' },
  { estado: 'EN_PREPARACION', titulo: 'En preparación', boton: 'Marcar listo', accion: 'listo' },
  // La entrega con PIN o QR llega en el Sprint 06 (HU-23): aquí todavía no hay botón.
  { estado: 'LISTO', titulo: 'Listos para entregar' },
]

// "11:00–11:10", o "Voy saliendo" si el pedido no tiene franja
export function horaDelPedido(pedido) {
  if (!pedido.franja_inicio) return 'Voy saliendo'
  return `${pedido.franja_inicio}–${pedido.franja_fin}`
}

// #115: la tienda puede rechazar mientras no empiece a prepararlo (HU-22, CA-03)
export const ESTADOS_RECHAZABLES = ['PAGADO', 'ACEPTADO']
