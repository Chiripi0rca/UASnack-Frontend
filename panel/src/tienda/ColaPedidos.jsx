import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import EstadoCarga from '@shared/componentes/EstadoCarga.jsx'
import EstadoError from '@shared/componentes/EstadoError.jsx'
import { avanzarPedido, obtenerCola } from '../api/pedidos.js'
import { COLUMNAS } from './cola/estadosPedido.js'
import TarjetaPedido from './cola/TarjetaPedido.jsx'
import { useColaEnVivo } from './cola/useColaEnVivo.js'
import './ColaPedidos.css'

// Vista "Cola de pedidos" (#113, HU-21). GET /tienda/pedidos + canal tienda.{id}.pedidos.
// - Cuatro columnas por estado; cada tarjeta avanza con un botón.
// - Se actualiza sola (CA-01): cada aviso del canal vuelve a pedir la cola, sin recargar la página.
// - Un pedido nuevo se anuncia arriba y su tarjeta se resalta unos segundos.
// Clave de caché: ['tienda', 'pedidos'].
const CLAVE = ['tienda', 'pedidos']

export default function ColaPedidos() {
  const consulta = useQuery({ queryKey: CLAVE, queryFn: obtenerCola })
  const pedidos = consulta.data?.datos ?? []
  const { nuevo, conectado } = useColaEnVivo(consulta.data?.meta?.id_tienda, CLAVE)
  const resaltado = nuevo

  return (
    <section className="cola">
      <div className="cola__encabezado">
        <h1>Cola de pedidos</h1>
        {!conectado && (
          <p className="cola__sin-conexion" role="status">
            Sin conexión en vivo. Reintentando…
          </p>
        )}
      </div>

      {resaltado && (
        <p className="cola__aviso" role="status">
          Pedido nuevo: <span className="mono">{resaltado}</span>
        </p>
      )}

      {consulta.isPending && <EstadoCarga mensaje="Cargando pedidos…" />}
      {consulta.isError && <EstadoError error={consulta.error} alReintentar={consulta.refetch} />}

      {consulta.isSuccess && (
        <div className="cola__columnas">
          {COLUMNAS.map((columna) => {
            const deLaColumna = pedidos.filter((p) => p.estado === columna.estado)
            return (
              <div key={columna.estado} className="cola__columna">
                <h2>
                  {columna.titulo} <span className="mono">{deLaColumna.length}</span>
                </h2>
                {deLaColumna.length === 0 && <p className="cola__vacia">Sin pedidos</p>}
                {deLaColumna.map((pedido) => (
                  <TarjetaPedido
                    key={pedido.codigo_pedido}
                    pedido={pedido}
                    resaltado={pedido.codigo_pedido === resaltado}
                    acciones={columna.accion && <BotonAvanzar pedido={pedido} columna={columna} />}
                  />
                ))}
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}

// El botón de avanzar. Reacciona al toque (deshabilitado y "…") para que nadie lo pulse dos veces.
function BotonAvanzar({ pedido, columna }) {
  const clienteQuery = useQueryClient()
  const mutacion = useMutation({
    mutationFn: () => avanzarPedido(pedido.codigo_pedido, columna.accion),
    // Con éxito o con 409 (otro lo movió antes), la cola se vuelve a pedir para mostrar lo real.
    onSettled: () => clienteQuery.invalidateQueries({ queryKey: CLAVE }),
  })

  return (
    <>
      <button
        type="button"
        className="tarjeta-pedido__avanzar"
        disabled={mutacion.isPending}
        aria-busy={mutacion.isPending}
        onClick={() => mutacion.mutate()}
      >
        {mutacion.isPending ? `${columna.boton}…` : columna.boton}
      </button>
      {mutacion.isError && (
        <span className="tarjeta-pedido__error" role="alert">
          {mutacion.error.mensaje}
        </span>
      )}
    </>
  )
}
