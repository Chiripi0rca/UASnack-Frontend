import { useState } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import EstadoCarga from '@shared/componentes/EstadoCarga.jsx'
import EstadoError from '@shared/componentes/EstadoError.jsx'
import EstadoVacio from '@shared/componentes/EstadoVacio.jsx'
import { formatearPrecio } from '@shared/utilidades/formatearPrecio.js'
import { obtenerCorte } from '../api/corte.js'
import './CorteCaja.css'

// Vista "Corte de caja" (#125, HU-27, T-73). GET /tienda/corte (#124).
// Cuatro indicadores del día —vendido, entregados, no recogidos, reembolsado— y la bitácora de pagos.
// Los números los calcula el servidor: aquí solo se muestran (CA-02).
// Solo trae el corte de la tienda del encargado: el cliente nunca manda id_tienda (CA-03).
// Clave de caché: ['tienda', 'corte', fecha].
const ZONA = 'America/Mazatlan'

// Hoy en Mazatlán como AAAA-MM-DD (en-CA da justo ese formato)
const hoy = () => new Intl.DateTimeFormat('en-CA', { timeZone: ZONA }).format(new Date())

const HORA = new Intl.DateTimeFormat('es-MX', {
  timeZone: ZONA,
  hour: '2-digit',
  minute: '2-digit',
})
const hora = (iso) => (iso ? HORA.format(new Date(iso)) : '')

export default function CorteCaja() {
  const [fecha, setFecha] = useState(hoy)
  const consulta = useQuery({
    queryKey: ['tienda', 'corte', fecha],
    queryFn: () => obtenerCorte(fecha),
    // Al cambiar de día se queda lo anterior mientras llega el nuevo, sin parpadeo
    placeholderData: keepPreviousData,
    // El día en curso se va moviendo: se refresca cada minuto
    refetchInterval: fecha === hoy() ? 60_000 : false,
  })
  const corte = consulta.data?.datos

  return (
    <section className="corte">
      <div className="corte__encabezado">
        <h1>Corte de caja</h1>
        <label className="corte__fecha">
          <span>Día</span>
          <input
            type="date"
            value={fecha}
            max={hoy()}
            onChange={(e) => e.target.value && setFecha(e.target.value)}
          />
        </label>
      </div>

      {consulta.isPending && <EstadoCarga mensaje="Cargando el corte…" />}
      {consulta.isError && <EstadoError error={consulta.error} alReintentar={consulta.refetch} />}

      {corte && (
        <>
          <p className="corte__estado" role="status">
            {corte.cerrado
              ? `Corte cerrado a las ${hora(corte.cerrado_en)}.`
              : 'Día en curso: las cifras son al momento y el corte se cierra solo después de medianoche.'}
          </p>

          <div className="corte__indicadores">
            <Indicador titulo="Total vendido" valor={formatearPrecio(corte.total_vendido)} />
            <Indicador titulo="Entregados" valor={corte.pedidos_entregados} />
            <Indicador
              titulo="No recogidos"
              valor={corte.pedidos_no_recogidos}
              alerta={corte.pedidos_no_recogidos > 0}
            />
            <Indicador titulo="Reembolsado" valor={formatearPrecio(corte.monto_reembolsado)} />
          </div>

          <p className="corte__neto">
            Neto del día <span className="mono">{formatearPrecio(corte.total_neto)}</span>
            <small> (vendido menos reembolsado, antes de la comisión de Stripe)</small>
          </p>

          <h2>Pagos del día</h2>
          {corte.pagos.length === 0 ? (
            <EstadoVacio titulo="Sin pagos" mensaje="No hubo pagos este día." />
          ) : (
            <table className="corte__tabla">
              <thead>
                <tr>
                  <th>Hora</th>
                  <th>Folio</th>
                  <th>Estado</th>
                  <th className="corte__monto">Monto</th>
                </tr>
              </thead>
              <tbody>
                {corte.pagos.map((pago, i) => (
                  <tr key={`${pago.codigo_pedido}-${i}`}>
                    <td className="mono">{hora(pago.cobrado_en)}</td>
                    <td className="mono">{pago.codigo_pedido}</td>
                    <td>
                      {pago.estado === 'reembolsado' ? (
                        <span className="corte__devuelto">
                          Reembolsado {pago.reembolsado_en && `a las ${hora(pago.reembolsado_en)}`}
                        </span>
                      ) : (
                        'Cobrado'
                      )}
                    </td>
                    <td className="mono corte__monto">{formatearPrecio(pago.monto)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </section>
  )
}

function Indicador({ titulo, valor, alerta = false }) {
  return (
    <div className={alerta ? 'corte__indicador corte__indicador--alerta' : 'corte__indicador'}>
      <span className="corte__indicador-titulo">{titulo}</span>
      <span className="corte__indicador-valor mono">{valor}</span>
    </div>
  )
}
