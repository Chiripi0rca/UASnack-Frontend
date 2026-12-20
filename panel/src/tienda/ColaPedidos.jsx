import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import EstadoCarga from '@shared/componentes/EstadoCarga.jsx'
import EstadoError from '@shared/componentes/EstadoError.jsx'
import { avanzarPedido, obtenerCola } from '../api/pedidos.js'
import { COLUMNAS, ESTADOS_RECHAZABLES } from './cola/estadosPedido.js'
import ModalRechazo from './cola/ModalRechazo.jsx'
import TarjetaPedido from './cola/TarjetaPedido.jsx'
import RailEntrega from './entrega/RailEntrega.jsx'
import { useColaEnVivo } from './cola/useColaEnVivo.js'
import './ColaPedidos.css'

// Vista "Cola de pedidos" (#113, HU-21). GET /tienda/pedidos + canal tienda.{id}.pedidos.
// - Cuatro columnas por estado; cada tarjeta avanza con un botón.
// - Se actualiza sola (CA-01): cada aviso del canal vuelve a pedir la cola, sin recargar la página.
// - Un pedido nuevo se anuncia arriba y su tarjeta se resalta unos segundos.
// - #115 (HU-22): los nuevos y los aceptados traen "Rechazar", con motivo de lista cerrada.
// - #122 (HU-23): rail de entrega a la derecha; "Entregar" en un LISTO elige su folio en el rail.
// Clave de caché: ['tienda', 'pedidos'].
const CLAVE = ['tienda', 'pedidos']

export default function ColaPedidos() {
  const consulta = useQuery({ queryKey: CLAVE, queryFn: obtenerCola })
  const pedidos = consulta.data?.datos ?? []
  const { nuevo, conectado } = useColaEnVivo(consulta.data?.meta?.id_tienda, CLAVE)
  const resaltado = nuevo
  // #115: el pedido que se está rechazando (abre el modal), o null
  const [rechazando, setRechazando] = useState(null)
  // #122: el folio elegido en el rail de entrega
  const [folioEntrega, setFolioEntrega] = useState('')
  const listos = pedidos.filter((p) => p.estado === 'LISTO')

  return (
    <div className="cola-con-rail">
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

        {rechazando && (
          <ModalRechazo
            pedido={rechazando}
            claveCola={CLAVE}
            alCerrar={() => setRechazando(null)}
          />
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
                      acciones={
                        <>
                          {columna.accion && <BotonAvanzar pedido={pedido} columna={columna} />}
                          {pedido.estado === 'LISTO' && (
                            <button
                              type="button"
                              className="tarjeta-pedido__avanzar"
                              onClick={() => setFolioEntrega(pedido.codigo_pedido)}
                            >
                              Entregar
                            </button>
                          )}
                          {ESTADOS_RECHAZABLES.includes(pedido.estado) && (
                            <button
                              type="button"
                              className="tarjeta-pedido__rechazar"
                              onClick={() => setRechazando(pedido)}
                            >
                              Rechazar
                            </button>
                          )}
                        </>
                      }
                    />
                  ))}
                </div>
              )
            })}
          </div>
        )}
      </section>

      <RailEntrega
        listos={listos}
        folio={folioEntrega}
        alCambiarFolio={setFolioEntrega}
        claveCola={CLAVE}
      />
    </div>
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
