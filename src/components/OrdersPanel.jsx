import { useMemo, useState } from 'react'
import { useOrders } from '../hooks/useOrders'
import { useSiteSettings } from '../hooks/useSiteSettings'
import { printBonDeCommande } from '../lib/printOrder'
import { libelleRemiseBon, motifBonCommande } from '../lib/offres'
import { emailAnnulation } from '../../supabase/functions/send-order-emails/gabarit.js'

const STATUTS = [
  { value: 'nouvelle', label: 'Nouvelle' },
  { value: 'preparee', label: 'Préparée' },
  { value: 'livree', label: 'Livrée / Récupérée' },
  { value: 'annulee', label: 'Annulée' },
]

const numero = (order) => String(order.id).slice(0, 8).toUpperCase()

// Fenêtre de confirmation de l'annulation (14/12/2026). L'email au client ne part QUE si la case est
// cochée (jamais d'office) ; aperçu exact de l'email sous la case. `emailSeul` : la commande est déjà
// annulée, on propose seulement d'envoyer l'email (s'il n'est pas déjà parti).
function FenetreAnnulation({ order, emailSeul, onFermer, updateStatus, envoyerAnnulation }) {
  const { settings } = useSiteSettings()
  const [envoyer, setEnvoyer] = useState(emailSeul)
  const [message, setMessage] = useState('')
  const [enCours, setEnCours] = useState(false)
  const [resultat, setResultat] = useState(null)

  const html = useMemo(
    () =>
      emailAnnulation(
        { ...order, commande_lignes: order.lignes },
        {
          logo: settings?.logo_url || 'https://bontin.fr/logo.png',
          telephone: settings?.contact_telephone || '02 56 31 11 97',
          adresse: settings?.adresse || 'ZI de Keriel Nord, 29800 Plouédern',
          site: 'https://bontin.fr',
        },
        message
      ),
    [order, settings, message]
  )

  const creneau = order.mode === 'retrait' ? order.creneau_retrait : order.creneau_livraison
  const confirmer = async () => {
    setEnCours(true)
    setResultat(null)
    try {
      if (!emailSeul) await updateStatus(order.id, 'annulee')
    } catch (e) {
      setResultat({ ok: false, texte: `La commande n'a pas pu être annulée : ${e.message || 'erreur'}. Rien n'a été envoyé.` })
      setEnCours(false)
      return
    }
    if (!envoyer) {
      setResultat({ ok: true, texte: "Commande annulée. Aucun email n'a été envoyé au client." })
      setEnCours(false)
      return
    }
    try {
      const r = await envoyerAnnulation(order.id, message)
      setResultat({
        ok: true,
        texte: r.dejaEnvoye
          ? "L'email d'annulation avait déjà été envoyé : il n'est pas reparti."
          : `${emailSeul ? '' : 'Commande annulée. '}Email d'annulation envoyé à ${r.destinataire}.`,
      })
    } catch (e) {
      setResultat({
        ok: false,
        texte: `${emailSeul ? '' : 'Commande annulée, mais '}l'email n'est pas parti : ${e.message}`,
      })
    }
    setEnCours(false)
  }

  return (
    <div className="fixed inset-0 z-50 bg-ink/60 flex items-start justify-center overflow-y-auto p-4" onClick={onFermer}>
      <div className="bg-paper w-full max-w-2xl my-8 border border-ink/20" onClick={(e) => e.stopPropagation()}>
        <div className="bg-rust text-paper px-5 py-3">
          <h3 className="font-display text-3xl leading-none">
            {emailSeul ? "Envoyer l'email d'annulation ?" : 'Annuler la commande ?'}
          </h3>
        </div>
        <div className="p-5 font-body text-sm space-y-4">
          <div className="bg-stone p-3">
            <p className="font-semibold">{order.nom_client}</p>
            <p className="text-muted">
              N° {numero(order)} · {order.mode === 'retrait' ? 'Drive' : 'Livraison'}
              {creneau ? ` · ${creneau}` : ''} · {Number(order.total).toFixed(2)} €
            </p>
          </div>

          {(order.code_promo || order.bon_id) && !emailSeul && (
            <p className="text-xs text-muted">
              Cette commande utilisait {order.code_promo ? `le code ${order.code_promo}` : ''}
              {order.code_promo && order.bon_id ? ' et ' : ''}
              {order.bon_id ? 'un bon d\u2019achat' : ''} : il reste compté comme utilisé.
            </p>
          )}

          {!resultat && (
            <>
              <label className="flex items-start gap-3 border-2 border-ink/20 p-3 cursor-pointer hover:border-forest">
                <input
                  type="checkbox"
                  checked={envoyer}
                  onChange={(e) => setEnvoyer(e.target.checked)}
                  className="mt-0.5 w-5 h-5 accent-forest shrink-0"
                />
                <span>
                  <strong>Envoyer l'email « Commande annulée » au client</strong>
                  {order.email ? <span className="text-muted"> ({order.email})</span> : null}
                  <span className="block text-xs text-muted mt-0.5">
                    Ne cochez que si l'annulation est bien sûre. Case décochée = aucun email.
                  </span>
                </span>
              </label>

              {envoyer && (
                <>
                  <label className="block">
                    <span className="font-tag text-[11px] uppercase font-semibold text-muted">
                      Petit mot ajouté dans l'email (facultatif)
                    </span>
                    <textarea
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      rows={2}
                      maxLength={1000}
                      placeholder="Ex. : Comme convenu par téléphone, à bientôt chez Bontin !"
                      className="mt-1 w-full border border-ink/20 p-2 bg-paper focus:border-forest focus:outline-none"
                    />
                  </label>
                  <div>
                    <p className="font-tag text-[11px] uppercase font-semibold text-muted mb-1">
                      Aperçu de l'email que recevra le client
                    </p>
                    <iframe title="Aperçu de l'email" srcDoc={html} className="w-full h-[420px] border border-ink/20 bg-stone" />
                  </div>
                </>
              )}
            </>
          )}

          {resultat && (
            <p className={`p-3 font-semibold ${resultat.ok ? 'bg-forest/10 text-forest' : 'bg-rust/10 text-rust'}`}>
              {resultat.texte}
            </p>
          )}

          <div className="flex flex-wrap gap-3 pt-1">
            {!resultat ? (
              <>
                <button
                  type="button"
                  onClick={confirmer}
                  disabled={enCours || (emailSeul && !envoyer)}
                  className="bg-rust text-paper font-tag text-xs font-semibold uppercase tracking-wide px-4 py-2.5 hover:bg-ink disabled:bg-muted"
                >
                  {enCours
                    ? 'Un instant…'
                    : emailSeul
                      ? "Envoyer l'email"
                      : envoyer
                        ? "Annuler la commande et envoyer l'email"
                        : 'Annuler la commande sans email'}
                </button>
                <button
                  type="button"
                  onClick={onFermer}
                  disabled={enCours}
                  className="font-tag text-xs uppercase font-semibold border border-ink/40 px-4 py-2.5 hover:bg-stone"
                >
                  Ne rien changer
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onFermer}
                className="bg-ink text-paper font-tag text-xs font-semibold uppercase tracking-wide px-4 py-2.5 hover:bg-forest"
              >
                Fermer
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function formatDate(iso) {
  const d = new Date(iso)
  return d.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function OrdersPanel() {
  const { orders, loading, error, updateStatus, envoyerAnnulation } = useOrders()
  const [expanded, setExpanded] = useState(null)
  const [annulation, setAnnulation] = useState(null) // { order, emailSeul }

  if (loading) {
    return <p className="font-body text-sm text-muted">Chargement des commandes…</p>
  }

  if (error) {
    return (
      <p className="font-body text-sm text-rust">
        Erreur : {error}. Vérifie que le script supabase-commandes.sql a bien été exécuté.
      </p>
    )
  }

  if (orders.length === 0) {
    return <p className="font-body text-sm text-muted">Aucune commande pour le moment.</p>
  }

  return (
    <div className="bg-paper border border-ink/15">
      {annulation && (
        <FenetreAnnulation
          order={orders.find((o) => o.id === annulation.order.id) || annulation.order}
          emailSeul={annulation.emailSeul}
          onFermer={() => setAnnulation(null)}
          updateStatus={updateStatus}
          envoyerAnnulation={envoyerAnnulation}
        />
      )}
      {orders.map((order) => (
        <div key={order.id} className="border-b border-ink/10 last:border-b-0">
          <button
            onClick={() => setExpanded(expanded === order.id ? null : order.id)}
            className="w-full flex flex-wrap items-center gap-4 p-4 text-left hover:bg-stone/50"
          >
            <span className="font-tag text-xs text-muted w-32 shrink-0">
              {formatDate(order.created_at)}
            </span>
            <span
              className={`font-body font-semibold text-sm flex-1 min-w-[140px] ${order.statut === 'annulee' ? 'line-through text-muted' : ''}`}
            >
              {order.nom_client}
            </span>
            <span className="font-tag text-[11px] uppercase text-muted">
              {order.mode === 'retrait' ? 'Drive' : 'Livraison'}
            </span>
            {(order.creneau_retrait || order.creneau_livraison) && (
              <span className="font-tag text-[11px] text-muted hidden sm:inline">
                {order.creneau_retrait || order.creneau_livraison}
              </span>
            )}
            <span className="font-display text-xl text-ink w-24 text-right shrink-0">
              {order.total.toFixed(2)} €
              {order.frais_livraison > 0 && (
                <span className="block font-tag text-[10px] text-muted normal-case">
                  dont {order.frais_livraison.toFixed(2)} € livr.
                </span>
              )}
              {order.livraison_offerte_code && (
                <span className="block font-tag text-[10px] text-forest normal-case">livraison offerte · code {order.code_promo}</span>
              )}
              {order.privilege && (
                <span className="block font-tag text-[10px] text-forest normal-case">livraison offerte · Privilège</span>
              )}
            </span>

            <select
              value={order.statut}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) =>
                e.target.value === 'annulee'
                  ? setAnnulation({ order, emailSeul: false })
                  : updateStatus(order.id, e.target.value)
              }
              className={`font-tag text-[11px] uppercase font-semibold px-2 py-1.5 border shrink-0 ${
                order.statut === 'annulee'
                  ? 'border-muted text-muted bg-stone'
                  : order.statut === 'livree'
                  ? 'border-forest text-forest'
                  : order.statut === 'preparee'
                    ? 'border-ink text-ink'
                    : 'border-rust text-rust'
              }`}
            >
              {STATUTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>

            <span className="font-tag text-xs text-muted shrink-0">
              {expanded === order.id ? '▲' : '▼'}
            </span>
          </button>

          {expanded === order.id && (
            <div className="px-4 pb-4">
              <div className="bg-stone p-3 mb-3 font-body text-sm">
                <p>
                  <strong>Téléphone :</strong> {order.telephone}
                </p>
                {order.email && (
                  <p>
                    <strong>Email :</strong> {order.email}
                  </p>
                )}
                {order.adresse_livraison && (
                  <p>
                    <strong>Adresse :</strong> {order.adresse_livraison}, {order.code_postal} {order.ville}
                  </p>
                )}
                {order.note && (
                  <p>
                    <strong>Note :</strong> {order.note}
                  </p>
                )}
              </div>

              <table className="w-full text-sm">
                <thead>
                  <tr className="font-tag text-[11px] uppercase text-muted border-b border-ink/10">
                    <th className="text-left py-1.5">Produit</th>
                    <th className="text-right py-1.5">Qté</th>
                    <th className="text-right py-1.5">Prix unit.</th>
                    <th className="text-right py-1.5">Sous-total</th>
                  </tr>
                </thead>
                <tbody>
                  {order.lignes.map((ligne) => (
                    <tr key={ligne.id} className="border-b border-ink/5 last:border-b-0">
                      <td className="py-1.5 font-body">{ligne.nom_produit}</td>
                      <td className="py-1.5 text-right font-tag">{ligne.quantite}</td>
                      <td className="py-1.5 text-right font-tag">
                        {ligne.prix_unitaire.toFixed(2)} €
                      </td>
                      <td className="py-1.5 text-right font-tag font-semibold">
                        {(ligne.prix_unitaire * ligne.quantite).toFixed(2)} €
                      </td>
                    </tr>
                  ))}
                  {order.remise_code > 0 && (
                    <tr className="text-forest">
                      <td className="py-1.5 font-body" colSpan={3}>
                        Code promo {order.code_promo}
                      </td>
                      <td className="py-1.5 text-right font-tag font-semibold">-{Number(order.remise_code).toFixed(2)} €</td>
                    </tr>
                  )}
                  {order.remise_bon > 0 && (
                    <tr className="text-forest">
                      <td className="py-1.5 font-body" colSpan={3}>
                        {libelleRemiseBon(motifBonCommande(order))}
                      </td>
                      <td className="py-1.5 text-right font-tag font-semibold">-{Number(order.remise_bon).toFixed(2)} €</td>
                    </tr>
                  )}
                </tbody>
              </table>

              {order.statut === 'annulee' && (
                <p className="mt-3 font-body text-sm text-muted">
                  {order.email_annulation_le ? (
                    <>
                      Email d'annulation envoyé au client le{' '}
                      {formatDate(order.email_annulation_le)}.
                    </>
                  ) : (
                    <>
                      Commande annulée, aucun email envoyé au client.{' '}
                      <button
                        type="button"
                        onClick={() => setAnnulation({ order, emailSeul: true })}
                        className="font-tag text-xs uppercase font-semibold text-rust underline"
                      >
                        Envoyer l'email d'annulation
                      </button>
                    </>
                  )}
                </p>
              )}

              <button
                onClick={() => printBonDeCommande(order, order.lignes)}
                className="mt-3 font-tag text-xs uppercase font-semibold border border-ink/40 px-3 py-2 hover:bg-stone"
              >
                Imprimer le bon
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
