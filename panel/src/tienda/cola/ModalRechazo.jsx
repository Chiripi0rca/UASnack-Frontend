import { useEffect, useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import BotonPrincipal from '@shared/componentes/BotonPrincipal.jsx'
import ChipOpcion from '@shared/componentes/ChipOpcion.jsx'
import { rechazarPedido } from '../../api/pedidos.js'

// Motivos de rechazo, lista cerrada (§6.4). La clave es la que guarda el backend.
const MOTIVOS_RECHAZO = [
  { clave: 'sin_insumos', texto: 'Sin insumos' },
  { clave: 'cierre_anticipado', texto: 'Cierre anticipado' },
  { clave: 'no_alcanza_hora', texto: 'No alcanzo la hora' },
]

// Modal "Rechazar pedido" (#115, HU-22). Sin elegir motivo no se puede confirmar (CA-01).
// Al rechazar, el backend devuelve el dinero al alumno (CA-02); el panel solo avisa que así será.
// claveCola: la consulta que se vuelve a pedir al terminar.
export default function ModalRechazo({ pedido, claveCola, alCerrar }) {
  const dialogo = useRef(null)
  const [motivo, setMotivo] = useState(null)
  const clienteQuery = useQueryClient()
  const mutacion = useMutation({
    mutationFn: () => rechazarPedido(pedido.codigo_pedido, motivo),
    onSuccess: alCerrar,
    onSettled: () => clienteQuery.invalidateQueries({ queryKey: claveCola }),
  })

  // <dialog> nativo: atrapa el foco, cierra con Esc y oscurece el fondo
  useEffect(() => {
    dialogo.current?.showModal()
  }, [])

  return (
    <dialog
      ref={dialogo}
      className="modal-rechazo"
      aria-labelledby="titulo-rechazo"
      onClose={alCerrar}
    >
      <h2 id="titulo-rechazo">
        Rechazar pedido <span className="mono">{pedido.codigo_pedido}</span>
      </h2>
      <p>Elige el motivo. Al alumno se le devuelve el importe completo a su tarjeta.</p>

      <div className="modal-rechazo__motivos" role="group" aria-label="Motivo del rechazo">
        {MOTIVOS_RECHAZO.map(({ clave, texto }) => (
          <ChipOpcion
            key={clave}
            texto={texto}
            activo={motivo === clave}
            onClick={() => setMotivo(clave)}
          />
        ))}
      </div>

      {mutacion.isError && (
        <p className="modal-rechazo__error" role="alert">
          {mutacion.error.mensaje}
        </p>
      )}

      <div className="modal-rechazo__botones">
        <button
          type="button"
          className="boton-texto"
          onClick={alCerrar}
          disabled={mutacion.isPending}
        >
          Cancelar
        </button>
        <BotonPrincipal
          texto="Rechazar pedido"
          disabled={!motivo}
          cargando={mutacion.isPending}
          onClick={() => mutacion.mutate()}
        />
      </div>
    </dialog>
  )
}
