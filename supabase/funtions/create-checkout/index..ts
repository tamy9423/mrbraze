// @ts-nocheck
import Stripe from 'https://esm.sh/stripe@14'

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY')!)

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Catálogo de servicios del barbershop con sus precios en céntimos
const SERVICIOS: Record<string, { nombre: string; precio: number }> = {
  corte_clasico:     { nombre: 'Corte Clásico',            precio: 1500 }, // 15€
  corte_barba:       { nombre: 'Corte + Arreglo de Barba', precio: 2000 }, // 20€
  afeitado_clasico:  { nombre: 'Afeitado Clásico',         precio: 1800 }, // 18€
  corte_nino:        { nombre: 'Corte Niño',               precio: 1200 }, // 12€
  pack_completo:     { nombre: 'Pack Completo Steampunk',  precio: 3500 }, // 35€
}

Deno.serve(async (req) => {
  // Gestionar preflight CORS
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { servicioId, userId } = await req.json()

    const servicio = SERVICIOS[servicioId]
    if (!servicio) {
      return new Response(
        JSON.stringify({ error: 'Servicio no encontrado' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [{
        price_data: {
          currency: 'eur',
          product_data: {
            name: servicio.nombre,
            description: 'Mr. Braz Steampunk Barbershop — El Born, Barcelona',
          },
          unit_amount: servicio.precio,
        },
        quantity: 1,
      }],
      mode: 'payment',
      success_url: `${req.headers.get('origin')}/reservas.html?pago=ok&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url:  `${req.headers.get('origin')}/reservas.html?pago=cancelado`,
      metadata: {
        userId:    userId ?? 'anonimo',
        servicio:  servicio.nombre,
        servicioId,
      },
    })

    return new Response(
      JSON.stringify({ url: session.url }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})