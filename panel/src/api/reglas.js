import { peticion } from '@shared/api/cliente.js'

// Reglas de la facultad del administrador (#128, HU-32). Backend #127.
// El backend sabe la facultad por el token: el cliente nunca manda id_facultad.
//
// GET/PUT /admin/reglas → { datos: {
//   ventana_recogida_min, ventana_reducida_min,
//   faltas_ventana_reducida, faltas_bloqueo, dias_bloqueo, faltas_bloqueo_periodo, pedidos_para_caducar,
//   horario_apertura: 'HH:MM', horario_cierre: 'HH:MM', duracion_franja_min (5|10|15|20|30),
//   actualizado_en (null si nunca se ha guardado) } }
// PUT manda todos los campos (menos actualizado_en). 422 con error.campos si algo no cuadra
// (la escalera tiene que subir, la ventana reducida no puede ser mayor a la normal, cierre después de apertura).
export const CLAVE_REGLAS = ['admin', 'reglas']

export const obtenerReglas = () => peticion('/admin/reglas')

export const guardarReglas = (reglas) => peticion('/admin/reglas', { method: 'PUT', body: reglas })
