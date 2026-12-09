import { formatearPrecio } from '@shared/utilidades/formatearPrecio.js'
import { horaDelPedido } from './estadosPedido.js'

// Un pedido de la cola (#113). Muestra qué lleva y para qué hora (CA-02) y el botón para pasarlo
// al siguiente estado (CA-03). Si el alumno ya llegó al mostrador (HU-15) va con borde ámbar.
// acciones: lo que va al pie de la tarjeta (el botón de avanzar y, en #115, "Rechazar").
export default function TarjetaPedido({ pedido, acciones, resaltado = false }) {
  const clases = ['tarjeta-pedido', `tarjeta-pedido--${pedido.estado.toLowerCase()}`]
  if (pedido.llego) clases.push('tarjeta-pedido--llego')
  if (resaltado) clases.push('tarjeta-pedido--nuevo')

  return (
    <article className={clases.join(' ')} aria-label={`Pedido ${pedido.codigo_pedido}`}>
      <header className="tarjeta-pedido__encabezado">
        <span className="mono tarjeta-pedido__folio">{pedido.codigo_pedido}</span>
        <span className="mono tarjeta-pedido__hora">{horaDelPedido(pedido)}</span>
      </header>

      <p className="tarjeta-pedido__alumno">
        {pedido.alumno}
        {pedido.llego && <span className="tarjeta-pedido__llego">Ya llegó</span>}
      </p>

      <ul className="tarjeta-pedido__lineas">
        {pedido.lineas.map((linea, i) => (
          <li key={i}>
            <span className="mono">{linea.cantidad}×</span> {linea.producto}
            {linea.extras.length > 0 && <small> + {linea.extras.join(', ')}</small>}
            {linea.quitables.length > 0 && <small> · sin {linea.quitables.join(', ')}</small>}
          </li>
        ))}
      </ul>

      <footer className="tarjeta-pedido__pie">
        <span className="mono">{formatearPrecio(pedido.total)}</span>
        <div className="tarjeta-pedido__acciones">{acciones}</div>
      </footer>
    </article>
  )
}
