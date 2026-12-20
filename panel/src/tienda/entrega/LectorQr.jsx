import { useEffect, useRef, useState } from 'react'
import { BrowserQRCodeReader } from '@zxing/browser'

// Cámara para leer el QR del alumno (#122). Al leer uno se apaga sola y entrega el texto.
// Usa @zxing/browser porque BarcodeDetector no existe en Chrome de Windows ni en Firefox.
// La cámara solo se pide con la página en https o en localhost (regla del navegador).
export default function LectorQr({ alLeer, alCerrar }) {
  const video = useRef(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    const lector = new BrowserQRCodeReader()
    let controles = null
    let activo = true

    lector
      .decodeFromVideoDevice(undefined, video.current, (resultado, _error, ctrl) => {
        if (resultado && activo) {
          activo = false
          ctrl.stop()
          alLeer(resultado.getText())
        }
      })
      .then((ctrl) => {
        controles = ctrl
        // si el componente ya se desmontó mientras pedía la cámara
        if (!activo) ctrl.stop()
      })
      .catch(() => setError('No se pudo abrir la cámara. Revisa el permiso del navegador.'))

    return () => {
      activo = false
      controles?.stop()
    }
  }, [alLeer])

  return (
    <div className="lector-qr">
      {error ? (
        <p className="rail__mensaje rail__mensaje--error" role="alert">
          {error}
        </p>
      ) : (
        <video
          ref={video}
          className="lector-qr__video"
          muted
          playsInline
          aria-label="Cámara para el QR"
        />
      )}
      <button type="button" className="boton-texto" onClick={alCerrar}>
        Cerrar cámara
      </button>
    </div>
  )
}
