import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import BotonPrincipal from '@shared/componentes/BotonPrincipal.jsx'
import Campo from '@shared/componentes/CampoTexto.jsx'
import EstadoCarga from '@shared/componentes/EstadoCarga.jsx'
import EstadoError from '@shared/componentes/EstadoError.jsx'
import { CLAVE_REGLAS, guardarReglas, obtenerReglas } from '../api/reglas.js'
import './Reglas.css'

// Vista "Reglas de la facultad" (#128, HU-32, T-79). GET/PUT /admin/reglas (#127).
// Horario de operación, duración de franja, ventana para recoger y escalera de faltas (§8).
// CA-02: los cambios valen hacia adelante; las faltas ya registradas conservan su consecuencia.
// Las validaciones de verdad las hace el servidor: aquí solo se muestran sus mensajes por campo.

const DURACIONES = [5, 10, 15, 20, 30]

const NUMERICOS = [
  'ventana_recogida_min',
  'ventana_reducida_min',
  'faltas_ventana_reducida',
  'faltas_bloqueo',
  'dias_bloqueo',
  'faltas_bloqueo_periodo',
  'pedidos_para_caducar',
  'duracion_franja_min',
]

// Los inputs manejan texto: { faltas_bloqueo: '3', ... }
const comoTexto = (reglas) =>
  Object.fromEntries(Object.entries(reglas).map(([k, v]) => [k, v == null ? '' : String(v)]))

const FECHA = new Intl.DateTimeFormat('es-MX', { dateStyle: 'long', timeStyle: 'short' })

export default function Reglas() {
  const consulta = useQuery({ queryKey: CLAVE_REGLAS, queryFn: obtenerReglas })

  if (consulta.isPending) return <EstadoCarga mensaje="Cargando reglas…" />
  if (consulta.isError)
    return <EstadoError error={consulta.error} alReintentar={consulta.refetch} />

  return <FormularioReglas guardadas={consulta.data.datos} />
}

function FormularioReglas({ guardadas }) {
  const clienteQuery = useQueryClient()
  // Los inputs manejan texto; se convierte a número al enviar
  const [valores, setValores] = useState(() => comoTexto(guardadas))
  const [guardado, setGuardado] = useState(false)

  const guardar = useMutation({
    mutationFn: () => {
      const datos = { ...valores }
      delete datos.actualizado_en
      for (const campo of NUMERICOS) datos[campo] = Number(datos[campo])
      return guardarReglas(datos)
    },
    // El formulario se queda con lo que confirmó el servidor, no con lo que se escribió
    onSuccess: (respuesta) => {
      clienteQuery.setQueryData(CLAVE_REGLAS, respuesta)
      setValores(comoTexto(respuesta.datos))
      setGuardado(true)
    },
  })

  const errores = guardar.error?.campos ?? {}
  const error = (campo) => errores[campo]?.[0]

  function cambiar(campo) {
    return (e) => {
      setGuardado(false)
      setValores((v) => ({ ...v, [campo]: e.target.value }))
    }
  }

  // Cuántas franjas caben en el día con el horario y la duración escritos (solo informativo)
  const franjasAlDia = (() => {
    const [ha, ma] = valores.horario_apertura.split(':').map(Number)
    const [hc, mc] = valores.horario_cierre.split(':').map(Number)
    const minutos = hc * 60 + mc - (ha * 60 + ma)
    const duracion = Number(valores.duracion_franja_min)
    return minutos > 0 && duracion > 0 ? Math.floor(minutos / duracion) : 0
  })()

  const numero = (campo, etiqueta, ayuda) => (
    <Campo etiqueta={etiqueta} error={error(campo)}>
      <input
        type="number"
        min="1"
        inputMode="numeric"
        value={valores[campo]}
        onChange={cambiar(campo)}
      />
      {ayuda && <small className="reglas__ayuda">{ayuda}</small>}
    </Campo>
  )

  return (
    <form
      className="reglas"
      onSubmit={(e) => {
        e.preventDefault()
        guardar.mutate()
      }}
    >
      <h1>Reglas de la facultad</h1>
      <p className="reglas__intro">
        Aplican a todas las tiendas y alumnos de tu facultad. Los cambios valen desde que los
        guardas: las faltas que ya se registraron conservan su consecuencia.
      </p>

      <fieldset className="reglas__grupo">
        <legend>Horario de operación</legend>
        <Campo etiqueta="Abre" error={error('horario_apertura')}>
          <input
            type="time"
            value={valores.horario_apertura}
            onChange={cambiar('horario_apertura')}
          />
        </Campo>
        <Campo etiqueta="Cierra" error={error('horario_cierre')}>
          <input type="time" value={valores.horario_cierre} onChange={cambiar('horario_cierre')} />
        </Campo>
        <Campo etiqueta="Duración de la franja" error={error('duracion_franja_min')}>
          <select value={valores.duracion_franja_min} onChange={cambiar('duracion_franja_min')}>
            {DURACIONES.map((d) => (
              <option key={d} value={d}>
                {d} minutos
              </option>
            ))}
          </select>
        </Campo>
        <p className="reglas__nota">
          {franjasAlDia} franjas al día. Se usa como valor inicial de las tiendas nuevas.
        </p>
      </fieldset>

      <fieldset className="reglas__grupo">
        <legend>Ventana para recoger</legend>
        {numero('ventana_recogida_min', 'Minutos para recoger un pedido listo')}
        {numero('ventana_reducida_min', 'Minutos con ventana reducida', 'Para alumnos con faltas.')}
      </fieldset>

      <fieldset className="reglas__grupo">
        <legend>Escalera de faltas</legend>
        <p className="reglas__nota">
          La primera falta es solo una advertencia. Cada escalón debe ser mayor al anterior.
        </p>
        {numero('faltas_ventana_reducida', 'Faltas para reducir la ventana')}
        {numero('faltas_bloqueo', 'Faltas para bloquear temporalmente')}
        {numero('dias_bloqueo', 'Días del bloqueo temporal')}
        {numero('faltas_bloqueo_periodo', 'Faltas para bloquear el resto del semestre')}
        {numero('pedidos_para_caducar', 'Pedidos recogidos para quitar una falta')}
      </fieldset>

      <div className="reglas__pie">
        <BotonPrincipal type="submit" texto="Guardar reglas" cargando={guardar.isPending} />
        {guardado && (
          <p className="reglas__exito" role="status">
            Reglas guardadas.
          </p>
        )}
        {guardar.isError && !Object.keys(errores).length && (
          <p className="reglas__error" role="alert">
            {guardar.error.mensaje}
          </p>
        )}
        <p className="reglas__nota">
          {guardadas.actualizado_en
            ? `Última modificación: ${FECHA.format(new Date(guardadas.actualizado_en))}`
            : 'Todavía se usan los valores de siempre (nunca se han cambiado).'}
        </p>
      </div>
    </form>
  )
}
