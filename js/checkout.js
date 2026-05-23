// ─────────────────────────────────────────────
//  checkout.js — Mr. Braz Steampunk Barbershop
//  Gestión de pagos con Stripe via Supabase
// ─────────────────────────────────────────────

import { supabase } from './supabase-config.js'

// IDs de servicios — deben coincidir con los de la Edge Function
export const SERVICIOS = {
  corte_clasico:    { nombre: 'Corte Clásico',            precio: '15€' },
  corte_barba:      { nombre: 'Corte + Arreglo de Barba', precio: '20€' },
  afeitado_clasico: { nombre: 'Afeitado Clásico',         precio: '18€' },
  corte_nino:       { nombre: 'Corte Niño',               precio: '12€' },
  pack_completo:    { nombre: 'Pack Completo Steampunk',  precio: '35€' },
}

/**
 * Inicia el proceso de pago para un servicio.
 * Redirige al usuario a la página de pago de Stripe.
 *
 * @param {string} servicioId - ID del servicio (ej: 'corte_clasico')
 */
export async function iniciarPago(servicioId) {
  try {
    // Obtener usuario actual (puede ser null si no hay login)
    const { data: { user } } = await supabase.auth.getUser()

    const { data, error } = await supabase.functions.invoke('create-checkout', {
      body: {
        servicioId,
        userId: user?.id ?? null,
      },
    })

    if (error) throw error

    // Redirigir a Stripe Checkout
    window.location.href = data.url

  } catch (err) {
    console.error('Error al iniciar el pago:', err)
    alert('No se pudo iniciar el pago. Inténtalo de nuevo.')
  }
}

/**
 * Comprueba si el usuario llegó desde un pago exitoso
 * y muestra un mensaje de confirmación.
 */
export function comprobarResultadoPago() {
  const params = new URLSearchParams(window.location.search)
  const pago   = params.get('pago')

  if (pago === 'ok') {
    mostrarMensaje('✅ ¡Pago completado! Tu reserva está confirmada.', 'exito')
    // Limpiar la URL sin recargar la página
    window.history.replaceState({}, '', window.location.pathname)
  }

  if (pago === 'cancelado') {
    mostrarMensaje('❌ Pago cancelado. Puedes intentarlo de nuevo.', 'error')
    window.history.replaceState({}, '', window.location.pathname)
  }
}

function mostrarMensaje(texto, tipo) {
  const div = document.createElement('div')
  div.className = `pago-mensaje pago-mensaje--${tipo}`
  div.textContent = texto

  // Estilos inline para que funcione sin CSS extra
  Object.assign(div.style, {
    position:     'fixed',
    top:          '20px',
    right:        '20px',
    padding:      '16px 24px',
    borderRadius: '8px',
    background:   tipo === 'exito' ? '#1a472a' : '#7f1d1d',
    color:        '#fff',
    fontSize:     '15px',
    zIndex:       '9999',
    boxShadow:    '0 4px 12px rgba(0,0,0,0.3)',
  })

  document.body.appendChild(div)
  setTimeout(() => div.remove(), 5000)
}