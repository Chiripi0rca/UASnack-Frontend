import { useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { obtenerEcho } from '@shared/tiempo-real/echo.js'

// Escucha el canal privado tienda.{id}.pedidos (#110) mientras la vista está abierta (#113).
// Con cada aviso invalida la cola (TanStack la vuelve a pedir) y, si es un pedido que acaba de
// entrar (PAGADO), regresa su folio en "nuevo" durante 8 segundos para que la vista lo anuncie.
// Al salir de la vista se desuscribe: un panel abierto horas no debe acumular suscripciones.
// Devuelve también si el WebSocket está conectado, para avisar cuando la cola no está en vivo.
export function useColaEnVivo(idTienda, claveCola) {
  const clienteQuery = useQueryClient()
  const [nuevo, setNuevo] = useState(null)
  const [conectado, setConectado] = useState(true)
  const temporizador = useRef(null)

  useEffect(() => {
    const echo = obtenerEcho()
    if (!idTienda || !echo) return undefined

    const canal = `tienda.${idTienda}.pedidos`
    echo.private(canal).listen('.EstadoCambiado', (aviso) => {
      clienteQuery.invalidateQueries({ queryKey: claveCola })
      if (aviso.estado === 'PAGADO') {
        setNuevo(aviso.codigo_pedido)
        clearTimeout(temporizador.current)
        temporizador.current = setTimeout(() => setNuevo(null), 8000)
      }
    })

    // Al reconectar se vuelve a pedir la cola: lo que pasó sin conexión no llegó por el canal.
    const pusher = echo.connector.pusher
    const alCambiar = ({ current }) => {
      setConectado(current === 'connected')
      if (current === 'connected') clienteQuery.invalidateQueries({ queryKey: claveCola })
    }
    pusher.connection.bind('state_change', alCambiar)

    return () => {
      clearTimeout(temporizador.current)
      pusher.connection.unbind('state_change', alCambiar)
      echo.leave(canal)
    }
  }, [idTienda, clienteQuery, claveCola])

  return { nuevo, conectado }
}
