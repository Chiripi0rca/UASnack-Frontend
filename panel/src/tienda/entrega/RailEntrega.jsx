import { Suspense, lazy, useCallback, useEffect, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { validarEntrega } from '../../api/entregas.js'
import './RailEntrega.css'

// La librería del QR pesa: solo se descarga cuando alguien abre la cámara
const LectorQr = lazy(() => import('./LectorQr.jsx'))

// Rail de entrega (#122, HU-23, T-65). Fijo a la derecha de la Cola de pedidos.
// Dos caminos:
//   - Escanear el QR del alumno: entrega directo, sin PIN.
//   - Elegir el folio (de los LISTO) y teclear el PIN de 4 dígitos.
// El botón "Validar" solo se habilita con un folio y 4 dígitos (CA-01).
// Al fallar se muestra el mensaje del backend, que ya trae los intentos que quedan;
// tras 5 fallos el backend responde 423 PIN_BLOQUEADO (CA-02).
//
// listos: pedidos LISTO de la cola · folio/alCambiarFolio: el elegido (la tarjeta "Entregar" lo pone)
// claveCola: para volver a pedir la cola después de entregar.
export default function RailEntrega({ listos, folio, alCambiarFolio, claveCola }) {
  const clienteQuery = useQueryClient()
  const [pin, setPin] = useState('')
  const [camara, setCamara] = useState(false)
  const [aviso, setAviso] = useState(null) // { tipo: 'exito' | 'error', texto }

  const mutacion = useMutation({
    mutationFn: validarEntrega,
    onSuccess: ({ datos }) => {
      setAviso({ tipo: 'exito', texto: `Entregado ${datos.codigo_pedido}` })
      setPin('')
      alCambiarFolio('')
    },
    onError: (error) => {
      setAviso({ tipo: 'error', texto: error.mensaje })
      setPin('')
    },
    onSettled: () => clienteQuery.invalidateQueries({ queryKey: claveCola }),
  })

  const puedeValidar = folio !== '' && pin.length === 4 && !mutacion.isPending

  function teclear(digito) {
    setAviso(null)
    setPin((actual) => (actual.length < 4 ? actual + digito : actual))
  }

  function validar() {
    if (puedeValidar) mutacion.mutate({ codigo_pedido: folio, pin })
  }

  // El QR ya trae el folio firmado: se manda tal cual y el backend no pide PIN
  const alLeerQr = useCallback(
    (texto) => {
      setCamara(false)
      setAviso(null)
      mutacion.mutate({ qr: texto })
    },
    // mutacion.mutate es estable entre renders
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )

  // También se puede teclear con el teclado físico de la computadora
  useEffect(() => {
    function alPresionar(evento) {
      if (evento.target.closest('input, select, textarea')) return
      if (/^\d$/.test(evento.key)) teclear(evento.key)
      else if (evento.key === 'Backspace') setPin((actual) => actual.slice(0, -1))
    }
    window.addEventListener('keydown', alPresionar)
    return () => window.removeEventListener('keydown', alPresionar)
  }, [])

  // Si el folio elegido deja de estar LISTO (se venció o lo entregó otra pestaña), se limpia
  useEffect(() => {
    if (folio && !listos.some((p) => p.codigo_pedido === folio)) alCambiarFolio('')
  }, [folio, listos, alCambiarFolio])

  return (
    <aside className="rail" aria-label="Entrega">
      <h2>Entregar pedido</h2>

      {camara ? (
        <Suspense fallback={<p className="rail__separador">Abriendo cámara…</p>}>
          <LectorQr alLeer={alLeerQr} alCerrar={() => setCamara(false)} />
        </Suspense>
      ) : (
        <button
          type="button"
          className="rail__boton-qr"
          onClick={() => setCamara(true)}
          disabled={mutacion.isPending}
        >
          Escanear QR
        </button>
      )}

      <p className="rail__separador">o con folio y PIN</p>

      <label className="rail__campo">
        <span>Folio</span>
        <select
          value={folio}
          onChange={(e) => {
            setAviso(null)
            alCambiarFolio(e.target.value)
          }}
        >
          <option value="">
            {listos.length ? 'Elige un pedido listo' : 'No hay pedidos listos'}
          </option>
          {listos.map((p) => (
            <option key={p.codigo_pedido} value={p.codigo_pedido}>
              {p.codigo_pedido} · {p.alumno}
            </option>
          ))}
        </select>
      </label>

      <div className="rail__pin" aria-label={`PIN, ${pin.length} de 4 dígitos`}>
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={`rail__digito ${pin[i] ? 'rail__digito--lleno' : ''}`}>
            {pin[i] ? '•' : ''}
          </span>
        ))}
      </div>

      <div className="rail__teclado">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
          <button key={d} type="button" onClick={() => teclear(d)}>
            {d}
          </button>
        ))}
        <button type="button" onClick={() => setPin('')} aria-label="Borrar todo">
          C
        </button>
        <button type="button" onClick={() => teclear('0')}>
          0
        </button>
        <button
          type="button"
          onClick={() => setPin((a) => a.slice(0, -1))}
          aria-label="Borrar un dígito"
        >
          ←
        </button>
      </div>

      <button type="button" className="rail__validar" disabled={!puedeValidar} onClick={validar}>
        {mutacion.isPending ? 'Validando…' : 'Validar y entregar'}
      </button>

      {aviso && (
        <p
          className={`rail__mensaje rail__mensaje--${aviso.tipo}`}
          role={aviso.tipo === 'error' ? 'alert' : 'status'}
        >
          {aviso.texto}
        </p>
      )}
    </aside>
  )
}
