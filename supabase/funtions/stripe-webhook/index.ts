// @ts-nocheck
import Stripe from 'https://esm.sh/stripe@14'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY')!)
const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
)

Deno.serve(async (req) => {
  const body = await req.text()
  const sig  = req.headers.get('stripe-signature')

  if (!sig) {
    return new Response('Sin firma de Stripe', { status: 400 })
  }

  let event: Stripe.Event

  try {
    event = stripe.webhooks.constructEvent(
      body,
      sig,
      Deno.env.get('STRIPE_WEBHOOK_SECRET')!
    )
  } catch (err) {
    return new Response(`Webhook error: ${err.message}`, { status: 400 })
  }

  // Solo procesamos pagos completados
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session

    const { error } = await supabase.from('payments').insert({
      user_id:    session.metadata?.userId ?? null,
      session_id: session.id,
      amount:     session.amount_total,
      currency:   session.currency,
      status:     'paid',
      servicio:   session.metadata?.servicio ?? null,
    })

    if (error) {
      console.error('Error guardando pago:', error)
      return new Response('Error en base de datos', { status: 500 })
    }

    console.log(`✅ Pago registrado: ${session.metadata?.servicio} — ${session.amount_total! / 100}€`)
  }

  return new Response(JSON.stringify({ received: true }), {
    headers: { 'Content-Type': 'application/json' },
  })
})