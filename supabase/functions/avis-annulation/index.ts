// Email « Commande annulée » au client (14/12/2026).
// Admin → Commandes → statut « Annulée » : une fenêtre demande confirmation, avec une case « Envoyer l'email
// d'annulation au client » (jamais cochée d'office). Si la case est cochée, l'admin appelle cette fonction
// APRÈS avoir enregistré le statut. Garde-fous : réservée aux admins ; la commande doit être réellement
// « annulee » dans la base ; un seul envoi par commande (commandes.email_annulation_le).
// Destinataire : l'adresse du compte du client, ou celle notée sur la commande si elle a été saisie par un admin.
import { createClient } from 'npm:@supabase/supabase-js@2.45.4'
import { emailAnnulation, numeroCommande } from '../send-order-emails/gabarit.js'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}
const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY')
const FROM_CONTACT = Deno.env.get('FROM_CONTACT') ?? 'contact@bontin.fr'
const REPLY_TO = Deno.env.get('REPLY_TO') ?? 'contact@bontin.fr'
const SITE_URL = Deno.env.get('SITE_URL') ?? 'https://bontin.fr'

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ ok: false, erreur: 'Méthode non autorisée.' }, 405)

  try {
    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
      auth: { persistSession: false, autoRefreshToken: false },
    })

    const jeton = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '')
    const { data: auth } = await admin.auth.getUser(jeton)
    const user = auth?.user
    if (!user) return json({ ok: false, erreur: 'Connexion requise.' }, 401)
    const { data: ligneAdmin } = await admin.from('admins').select('user_id').eq('user_id', user.id).maybeSingle()
    if (!ligneAdmin) return json({ ok: false, erreur: 'Accès refusé.' }, 403)

    const corps = await req.json().catch(() => null)
    const commandeId = typeof corps?.commandeId === 'string' ? corps.commandeId : ''
    if (!/^[0-9a-f-]{36}$/i.test(commandeId)) return json({ ok: false, erreur: 'Commande inconnue.' }, 400)
    const message = typeof corps?.message === 'string' ? corps.message.slice(0, 1000) : ''

    const { data: commande } = await admin
      .from('commandes')
      .select('*, commande_lignes(*), bons_achat(motif)')
      .eq('id', commandeId)
      .maybeSingle()
    if (!commande) return json({ ok: false, erreur: 'Commande inconnue.' }, 404)
    if (commande.statut !== 'annulee') return json({ ok: false, erreur: "La commande n'est pas annulée : aucun email envoyé." }, 409)

    let destinataire = commande.email || ''
    if (commande.client_id && !commande.saisie_par_admin) {
      const { data: compte } = await admin.auth.admin.getUserById(commande.client_id)
      destinataire = compte?.user?.email || destinataire
    }
    if (!destinataire) return json({ ok: false, erreur: "Pas d'adresse email pour ce client." }, 422)

    // Un seul envoi par commande : on le « réserve » avant d'envoyer.
    const { data: reserve } = await admin
      .from('commandes')
      .update({ email_annulation_le: new Date().toISOString() })
      .eq('id', commandeId)
      .eq('statut', 'annulee')
      .is('email_annulation_le', null)
      .select('id')
    if (!reserve?.length) return json({ ok: true, dejaEnvoye: true })

    const { data: reglages } = await admin
      .from('parametres_site')
      .select('logo_url, contact_telephone, adresse')
      .eq('id', 1)
      .maybeSingle()
    const infos = {
      logo: reglages?.logo_url || `${SITE_URL}/logo.png`,
      telephone: reglages?.contact_telephone || '02 56 31 11 97',
      adresse: reglages?.adresse || 'ZI de Keriel Nord, 29800 Plouédern',
      site: SITE_URL,
    }
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: `Bontin <${FROM_CONTACT}>`,
        to: destinataire,
        reply_to: REPLY_TO,
        subject: `Votre commande Bontin n° ${numeroCommande(commande)} est annulée`,
        html: emailAnnulation(commande, infos, message),
      }),
    })
    const resultat = { status: res.status, body: await res.text() }
    if (res.status >= 300) {
      // Échec chez Resend : on libère pour pouvoir réessayer.
      await admin.from('commandes').update({ email_annulation_le: null }).eq('id', commandeId)
    }
    console.log('Email annulation :', JSON.stringify(resultat))
    return json({ ok: res.status < 300, destinataire, resultat })
  } catch (err) {
    console.error('Erreur fonction avis-annulation :', err)
    return json({ ok: false, erreur: 'Envoi impossible.' }, 500)
  }
})
