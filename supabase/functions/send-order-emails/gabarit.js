// Mise en page des emails de commande (client et Bontin), aux couleurs du site.
// HTML « à l'ancienne » (tableaux, styles écrits sur chaque élément) : c'est ce que les logiciels de
// messagerie (Gmail, Outlook, Mail…) affichent le mieux.

const C = { ink: '#1b231a', forest: '#23422b', stone: '#e7e2d3', paper: '#fbfaf6', rust: '#a34428', muted: '#5f665d', ligne: '#ddd8c8' }
const TITRE = "'Bebas Neue','Arial Narrow',Impact,Arial,sans-serif"
const TEXTE = 'Arial,Helvetica,sans-serif'

// Les champs saisis par les clients sont insérés dans du HTML : on les échappe
// pour qu'un nom ou une note ne puisse pas injecter de code dans l'email.
export function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

const euros = (v) => `${Number(v ?? 0).toFixed(2).replace('.', ',')}&nbsp;€`
export const numeroCommande = (c) => String(c.id || '').slice(0, 8).toUpperCase()
const dateCommande = (c) =>
  new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Europe/Paris' }).format(
    new Date(c.created_at || Date.now())
  )

function cadre({ infos, apercu, titre, sousTitre, contenu, pied }) {
  return `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&display=swap" rel="stylesheet">
<title>${esc(titre)}</title></head>
<body style="margin:0;padding:0;background:${C.stone};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(apercu)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.stone};">
<tr><td align="center" style="padding:24px 12px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:${C.paper};">
    <tr><td style="background:${C.ink};color:${C.stone};font:bold 11px ${TEXTE};letter-spacing:2px;text-transform:uppercase;padding:9px 24px;">
      Surgelés en livraison ou en drive
    </td></tr>
    <tr><td style="padding:18px 24px;border-bottom:1px solid ${C.ligne};">
      <img src="${esc(infos.logo)}" alt="Bontin" height="48" style="display:block;height:48px;width:auto;border:0;">
    </td></tr>
    <tr><td style="background:${C.forest};padding:22px 24px;">
      <div style="font:400 38px/1 ${TITRE};color:${C.paper};letter-spacing:1px;text-transform:uppercase;">${esc(titre)}</div>
      <div style="font:14px/1.4 ${TEXTE};color:${C.stone};padding-top:6px;">${sousTitre}</div>
    </td></tr>
    <tr><td style="padding:24px;font:15px/1.55 ${TEXTE};color:${C.ink};">
      ${contenu}
    </td></tr>
    <tr><td style="background:${C.ink};padding:18px 24px;font:13px/1.6 ${TEXTE};color:${C.stone};">
      ${pied}
      <div style="padding-top:10px;color:#9aa096;font-size:12px;">Bontin · ${esc(infos.adresse)}</div>
    </td></tr>
  </table>
</td></tr>
</table>
</body></html>`
}

function blocCreneau(c, infos) {
  const retrait = c.mode === 'retrait'
  const creneau = retrait ? c.creneau_retrait : c.creneau_livraison
  const lieu = retrait
    ? `Au dépôt Bontin : ${esc(infos.adresse)}`
    : `${esc(c.adresse_livraison)}, ${esc(c.code_postal)} ${esc(c.ville)}`
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:2px solid ${C.forest};margin:0 0 20px;">
    <tr><td style="padding:12px 16px;">
      <div style="font:bold 11px ${TEXTE};letter-spacing:1.5px;text-transform:uppercase;color:${C.forest};">${retrait ? 'Drive au dépôt' : 'Livraison à domicile'}</div>
      ${creneau ? `<div style="font:400 24px/1.15 ${TITRE};color:${C.ink};padding-top:4px;">${esc(creneau)}</div>` : ''}
      <div style="font:14px/1.45 ${TEXTE};color:${C.muted};padding-top:4px;">${lieu}</div>
    </td></tr>
  </table>`
}

function tableauProduits(c) {
  const ligne = (gauche, droite, style = '') =>
    `<tr><td colspan="2" style="padding:5px 0;${style}">${gauche}</td><td align="right" style="padding:5px 0;white-space:nowrap;${style}">${droite}</td></tr>`
  const lignes = (c.commande_lignes || [])
    .map(
      (l) => `<tr>
        <td style="padding:9px 8px 9px 0;border-bottom:1px solid ${C.ligne};">${esc(l.nom_produit)}</td>
        <td align="center" style="padding:9px 8px;border-bottom:1px solid ${C.ligne};white-space:nowrap;color:${C.muted};">× ${Number(l.quantite)}</td>
        <td align="right" style="padding:9px 0;border-bottom:1px solid ${C.ligne};white-space:nowrap;">${euros(Number(l.prix_unitaire) * Number(l.quantite))}</td>
      </tr>`
    )
    .join('')
  const sousTotal = c.sous_total ?? (c.commande_lignes || []).reduce((s, l) => s + Number(l.prix_unitaire) * Number(l.quantite), 0)
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font:14px/1.4 ${TEXTE};color:${C.ink};">
    <tr>
      <td style="padding:0 8px 6px 0;border-bottom:2px solid ${C.ink};font:bold 11px ${TEXTE};letter-spacing:1px;text-transform:uppercase;color:${C.muted};">Produit</td>
      <td align="center" style="padding:0 8px 6px;border-bottom:2px solid ${C.ink};font:bold 11px ${TEXTE};letter-spacing:1px;text-transform:uppercase;color:${C.muted};">Qté</td>
      <td align="right" style="padding:0 0 6px;border-bottom:2px solid ${C.ink};font:bold 11px ${TEXTE};letter-spacing:1px;text-transform:uppercase;color:${C.muted};">Prix</td>
    </tr>
    ${lignes}
    <tr><td colspan="3" style="height:8px;"></td></tr>
    ${ligne('Sous-total', euros(sousTotal))}
    ${Number(c.remise_code) > 0 ? ligne(`Code promo ${esc(c.code_promo)}`, `−${euros(c.remise_code)}`, `color:${C.forest};`) : ''}
    ${Number(c.remise_bon) > 0 ? ligne(String((Array.isArray(c.bons_achat) ? c.bons_achat[0]?.motif : c.motif_bon) || '').startsWith('parrainage') ? 'Parrainage' : "Bon d'achat", `−${euros(c.remise_bon)}`, `color:${C.forest};`) : ''}
    ${Number(c.frais_livraison) > 0 ? ligne('Frais de livraison', euros(c.frais_livraison)) : ''}
    ${c.privilege ? ligne('Livraison offerte (client Privilège)', euros(0), `color:${C.forest};`) : ''}
    ${c.livraison_offerte_code ? ligne(`Livraison offerte (code ${esc(c.code_promo)})`, euros(0), `color:${C.forest};`) : ''}
    <tr><td colspan="2" style="padding:12px 0 0;border-top:2px solid ${C.ink};font:bold 12px ${TEXTE};letter-spacing:1px;text-transform:uppercase;">Total</td>
      <td align="right" style="padding:10px 0 0;border-top:2px solid ${C.ink};font:400 30px/1 ${TITRE};white-space:nowrap;">${euros(c.total)}</td></tr>
  </table>`
}

const bouton = (lien, texte) =>
  `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0 4px;"><tr>
    <td style="background:${C.rust};"><a href="${esc(lien)}" style="display:inline-block;padding:13px 22px;font:bold 13px ${TEXTE};letter-spacing:1.5px;text-transform:uppercase;color:${C.paper};text-decoration:none;">${texte}</a></td>
  </tr></table>`

// Confirmation envoyée au client.
export function emailClient(c, infos) {
  const retrait = c.mode === 'retrait'
  const creneau = retrait ? c.creneau_retrait : c.creneau_livraison
  const contenu = `
    <p style="margin:0 0 12px;">Bonjour ${esc(c.nom_client)},</p>
    <p style="margin:0 0 20px;">Merci pour votre commande, elle est bien enregistrée. Nous la préparons avec soin
      ${retrait ? 'et elle vous attend au dépôt au créneau choisi.' : 'et nous vous la livrons au créneau choisi.'}</p>
    ${blocCreneau(c, infos)}
    ${tableauProduits(c)}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.stone};margin-top:22px;">
      <tr><td style="padding:12px 16px;font:14px/1.45 ${TEXTE};">
        <strong>Paiement ${retrait ? 'au drive' : 'à la livraison'}</strong> : carte bancaire, chèque ou espèces.
        Rien n'a été débité en ligne.
      </td></tr>
    </table>
    ${bouton(`${infos.site}/mon-compte`, 'Voir mes commandes')}`
  return cadre({
    infos,
    apercu: `Commande n° ${numeroCommande(c)} — ${retrait ? 'drive' : 'livraison'}${creneau ? ` ${creneau}` : ''}`,
    titre: 'Merci pour votre commande',
    sousTitre: `Commande n° ${numeroCommande(c)} · ${esc(dateCommande(c))}`,
    contenu,
    pied: `Une question, un changement ? Répondez simplement à cet email ou appelez-nous au
      <a href="tel:${esc(infos.telephone.replace(/\s/g, ''))}" style="color:${C.paper};font-weight:bold;white-space:nowrap;">${esc(infos.telephone).replace(/ /g, '&nbsp;')}</a>.`,
  })
}

// Avis de nouvelle commande envoyé à Bontin.
export function emailAdmin(c, infos) {
  const retrait = c.mode === 'retrait'
  const ligneInfo = (label, valeur) =>
    valeur
      ? `<tr><td style="padding:4px 12px 4px 0;font:bold 11px ${TEXTE};letter-spacing:1px;text-transform:uppercase;color:${C.muted};white-space:nowrap;vertical-align:top;">${label}</td><td style="padding:4px 0;font:15px/1.4 ${TEXTE};">${valeur}</td></tr>`
      : ''
  const tel = esc(c.telephone)
  const contenu = `
    <table role="presentation" cellpadding="0" cellspacing="0" style="margin-bottom:18px;">
      ${ligneInfo('Client', `<strong>${esc(c.nom_client)}</strong>`)}
      ${ligneInfo('Téléphone', `<a href="tel:${tel.replace(/\s/g, '')}" style="color:${C.ink};">${tel}</a>`)}
      ${ligneInfo('Email', c.email ? `<a href="mailto:${esc(c.email)}" style="color:${C.ink};">${esc(c.email)}</a>` : '')}
      ${ligneInfo('Saisie', c.saisie_par_admin ? "par l'administration (téléphone)" : '')}
      ${ligneInfo('Carte', c.privilege ? '<strong>Client Privilège</strong> : livraison offerte' : '')}
    </table>
    ${blocCreneau(c, infos)}
    ${c.note ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6e3dc;border-left:4px solid ${C.rust};margin:0 0 20px;"><tr><td style="padding:10px 14px;font:14px/1.45 ${TEXTE};"><strong>Note du client :</strong> ${esc(c.note)}</td></tr></table>` : ''}
    ${tableauProduits(c)}
    ${bouton(`${infos.site}/admin`, "Ouvrir l'administration")}`
  return cadre({
    infos,
    apercu: `${c.nom_client} — ${retrait ? 'drive' : 'livraison'} — ${Number(c.total).toFixed(2)} €`,
    titre: retrait ? 'Nouvelle commande · drive' : 'Nouvelle commande · livraison',
    sousTitre: `N° ${numeroCommande(c)} · ${esc(dateCommande(c))}`,
    contenu,
    pied: `Répondre à cet email écrit directement au client${c.email ? ` (${esc(c.email)})` : ''}.`,
  })
}

// Email au parrain : son filleul a reçu sa 1re commande, un bon d'achat l'attend (fonction avis-bon-parrain).
export function emailBonParrain(bon, parrain, prenomFilleul, infos) {
  const fin = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeZone: 'Europe/Paris' }).format(
    new Date(bon.valable_jusqu_au)
  )
  const minimum = Number(bon.minimum_commande) > 0 ? ` dès ${euros(bon.minimum_commande)} de produits` : ''
  const contenu = `
    <p style="margin:0 0 12px;">Bonjour ${esc(parrain.prenom)},</p>
    <p style="margin:0 0 20px;">Bonne nouvelle : ${prenomFilleul ? `<strong>${esc(prenomFilleul)}</strong>, que vous avez parrainé(e),` : 'votre filleul'}
      vient de recevoir sa première commande Bontin. Pour vous remercier, un bon d'achat vous attend.</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:2px solid ${C.forest};margin:0 0 20px;">
      <tr><td style="padding:16px;">
        <div style="font:bold 11px ${TEXTE};letter-spacing:1.5px;text-transform:uppercase;color:${C.forest};">Votre bon d'achat</div>
        <div style="font:400 44px/1.05 ${TITRE};color:${C.ink};padding-top:4px;">${euros(bon.montant)} offerts</div>
        <div style="font:14px/1.45 ${TEXTE};color:${C.muted};padding-top:4px;">Sur votre prochaine commande${minimum}, jusqu'au ${esc(fin)}.</div>
      </td></tr>
    </table>
    <p style="margin:0;">Il est déjà dans votre compte : il sera déduit automatiquement de votre panier quand vous commanderez, connecté à votre compte Bontin.
      Vous pouvez parrainer autant de proches que vous le souhaitez.</p>
    ${bouton(`${infos.site}/catalogue`, 'Utiliser mon bon')}`
  return cadre({
    infos,
    apercu: `${Number(bon.montant)} € offerts sur votre prochaine commande grâce à votre parrainage`,
    titre: 'Merci pour votre parrainage',
    sousTitre: `Un bon d'achat de ${euros(bon.montant)} vous attend`,
    contenu,
    pied: `Une question ? Répondez simplement à cet email ou appelez-nous au
      <a href="tel:${esc(infos.telephone.replace(/\s/g, ''))}" style="color:${C.paper};font-weight:bold;white-space:nowrap;">${esc(infos.telephone).replace(/ /g, '&nbsp;')}</a>.`,
  })
}

// Email « mot de passe oublié » (fonction mot-de-passe-oublie) : lien pour choisir un nouveau mot de passe.
export function emailMotDePasse(prenom, lien, infos) {
  const contenu = `
    <p style="margin:0 0 12px;">Bonjour${prenom ? ` ${esc(prenom)}` : ''},</p>
    <p style="margin:0 0 4px;">Vous avez demandé à changer le mot de passe de votre compte Bontin.
      Cliquez sur le bouton ci-dessous pour en choisir un nouveau.</p>
    ${bouton(lien, 'Choisir un nouveau mot de passe')}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.stone};margin-top:22px;">
      <tr><td style="padding:12px 16px;font:14px/1.5 ${TEXTE};">
        <strong>Ce lien est valable 1 heure</strong> et ne sert qu'une seule fois.<br>
        Vous n'êtes pas à l'origine de cette demande ? Ignorez simplement cet email :
        votre mot de passe actuel reste valable et personne ne peut le changer sans ce lien.
      </td></tr>
    </table>
    <p style="margin:18px 0 0;font:12px/1.5 ${TEXTE};color:${C.muted};">Le bouton ne fonctionne pas ? Copiez cette adresse dans votre navigateur :<br>
      <a href="${esc(lien)}" style="color:${C.muted};word-break:break-all;">${esc(lien)}</a></p>`
  return cadre({
    infos,
    apercu: 'Choisissez un nouveau mot de passe pour votre compte Bontin (lien valable 1 heure).',
    titre: 'Nouveau mot de passe',
    sousTitre: 'Demande de réinitialisation de votre compte',
    contenu,
    pied: `Une question ? Répondez simplement à cet email ou appelez-nous au
      <a href="tel:${esc(infos.telephone.replace(/\s/g, ''))}" style="color:${C.paper};font-weight:bold;white-space:nowrap;">${esc(infos.telephone).replace(/ /g, '&nbsp;')}</a>.`,
  })
}

const piedContact = (infos) => `Une question ? Répondez simplement à cet email ou appelez-nous au
      <a href="tel:${esc(infos.telephone.replace(/\s/g, ''))}" style="color:${C.paper};font-weight:bold;white-space:nowrap;">${esc(infos.telephone).replace(/ /g, '&nbsp;')}</a>.`

// Email de bienvenue au client, juste après la création de son compte (fonction creer-compte, 26/11/2026).
export function emailBienvenue(client, infos, { bon, codeParrain } = {}) {
  const fin = bon
    ? new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeZone: 'Europe/Paris' }).format(new Date(bon.valable_jusqu_au))
    : ''
  const contenu = `
    <p style="margin:0 0 12px;">Bonjour ${esc(client.prenom)},</p>
    <p style="margin:0 0 16px;">Votre compte Bontin est bien créé. Pour vous connecter, utilisez votre adresse
      <strong>${esc(client.email)}</strong> et le mot de passe que vous avez choisi.</p>
    <p style="margin:0 0 6px;">Avec votre compte, vous pouvez :</p>
    <ul style="margin:0 0 18px;padding-left:20px;">
      <li style="margin-bottom:4px;">commander en livraison ou en drive au dépôt de Plouédern, sans ressaisir vos coordonnées ;</li>
      <li style="margin-bottom:4px;">retrouver vos commandes et modifier vos informations dans « Mon compte » ;</li>
      <li>parrainer vos proches et recevoir un bon d'achat.</li>
    </ul>
    ${
      bon
        ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:2px solid ${C.forest};margin:0 0 18px;">
      <tr><td style="padding:16px;">
        <div style="font:bold 11px ${TEXTE};letter-spacing:1.5px;text-transform:uppercase;color:${C.forest};">Cadeau de bienvenue (parrainage)</div>
        <div style="font:400 40px/1.05 ${TITRE};color:${C.ink};padding-top:4px;">${euros(bon.montant)} offerts</div>
        <div style="font:14px/1.45 ${TEXTE};color:${C.muted};padding-top:4px;">Sur votre commande${Number(bon.minimum_commande) > 0 ? ` dès ${euros(bon.minimum_commande)} de produits` : ''}, jusqu'au ${esc(fin)}. Déduit automatiquement de votre panier.</div>
      </td></tr>
    </table>`
        : ''
    }
    ${
      codeParrain
        ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.stone};margin:0 0 6px;">
      <tr><td style="padding:12px 16px;font:14px/1.5 ${TEXTE};">Votre code parrain : <strong style="font-size:16px;letter-spacing:1px;">${esc(codeParrain)}</strong><br>
        À donner à vos proches lors de la création de leur compte.</td></tr>
    </table>`
        : ''
    }
    ${bouton(`${infos.site}/catalogue`, 'Découvrir le catalogue')}`
  return cadre({
    infos,
    apercu: 'Votre compte Bontin est créé : vous pouvez commander en livraison ou en drive.',
    titre: 'Bienvenue chez Bontin',
    sousTitre: 'Votre compte est bien créé',
    contenu,
    pied: `Vous n'êtes pas à l'origine de cette inscription ? Répondez à cet email, nous supprimerons le compte.<br>${piedContact(infos)}`,
  })
}

// Avis à Bontin : un nouveau compte client vient d'être créé (fonction creer-compte, 26/11/2026).
export function emailNouveauCompte(client, infos, { parrain, rang } = {}) {
  const ligne = (label, valeur) =>
    valeur
      ? `<tr><td style="padding:4px 12px 4px 0;font:bold 11px ${TEXTE};letter-spacing:1px;text-transform:uppercase;color:${C.muted};white-space:nowrap;vertical-align:top;">${label}</td><td style="padding:4px 0;font:15px/1.4 ${TEXTE};">${valeur}</td></tr>`
      : ''
  const oui = (v) => (v ? '<strong>oui</strong>' : 'non')
  const tel = esc(client.telephone)
  const contenu = `
    <table role="presentation" cellpadding="0" cellspacing="0" style="margin-bottom:8px;">
      ${ligne('Client', `<strong>${esc(client.prenom)} ${esc(client.nom)}</strong>`)}
      ${ligne('Commune', `${esc(client.code_postal)} ${esc(client.ville)}`)}
      ${ligne('Téléphone', `<a href="tel:${tel.replace(/\s/g, '')}" style="color:${C.ink};">${tel}</a>`)}
      ${ligne('Email', `<a href="mailto:${esc(client.email)}" style="color:${C.ink};">${esc(client.email)}</a>`)}
      ${ligne('Connu par', esc(client.source || ''))}
      ${ligne('Parrainé par', parrain ? esc(`${parrain.prenom} ${parrain.nom}`) : '')}
      ${ligne('Offres email', oui(client.accepte_offres))}
      ${ligne('Offres SMS', oui(client.accepte_sms))}
    </table>
    ${bouton(`${infos.site}/admin`, "Ouvrir l'onglet Clients")}`
  return cadre({
    infos,
    apercu: `${client.prenom} ${client.nom} — ${client.ville}${rang ? ` — ${rang}e compte` : ''}`,
    titre: 'Nouveau compte client',
    sousTitre: rang ? `C'est le ${rang}<sup>e</sup> compte client du site` : 'Inscription sur bontin.fr',
    contenu,
    pied: `Répondre à cet email écrit directement au client (${esc(client.email)}).`,
  })
}

// Email au client : sa commande est annulée (admin → Commandes → statut « Annulée », case cochée ; fonction
// avis-annulation, 14/12/2026). `message` = mot facultatif écrit par l'admin dans la fenêtre d'annulation.
export function emailAnnulation(c, infos, message = '') {
  const retrait = c.mode === 'retrait'
  const creneau = retrait ? c.creneau_retrait : c.creneau_livraison
  const mot = String(message || '').trim()
  const contenu = `
    <p style="margin:0 0 12px;">Bonjour ${esc(c.nom_client)},</p>
    <p style="margin:0 0 18px;">Votre commande n° <strong>${numeroCommande(c)}</strong> est bien <strong>annulée</strong>.
      Vous n'avez rien à payer : aucun paiement n'avait été fait en ligne.</p>
    ${
      mot
        ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.stone};border-left:4px solid ${C.forest};margin:0 0 18px;">
      <tr><td style="padding:12px 16px;font:15px/1.5 ${TEXTE};">${esc(mot).replace(/\n/g, '<br>')}</td></tr>
    </table>`
        : ''
    }
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:2px solid ${C.rust};margin:0 0 20px;">
      <tr><td style="padding:12px 16px;">
        <div style="font:bold 11px ${TEXTE};letter-spacing:1.5px;text-transform:uppercase;color:${C.rust};">${retrait ? 'Drive au dépôt' : 'Livraison à domicile'} · annulé</div>
        ${creneau ? `<div style="font:400 24px/1.15 ${TITRE};color:${C.muted};padding-top:4px;text-decoration:line-through;">${esc(creneau)}</div>` : ''}
        <div style="font:14px/1.45 ${TEXTE};color:${C.muted};padding-top:4px;">Ce créneau ne vous est plus réservé.</div>
      </td></tr>
    </table>
    <p style="margin:0 0 10px;font:bold 11px ${TEXTE};letter-spacing:1.5px;text-transform:uppercase;color:${C.muted};">Pour rappel, la commande annulée</p>
    ${tableauProduits(c)}
    <p style="margin:22px 0 0;">Une envie plus tard ? Le catalogue vous attend, en livraison ou en drive.</p>
    ${bouton(`${infos.site}/catalogue`, 'Voir le catalogue')}`
  return cadre({
    infos,
    apercu: `Votre commande n° ${numeroCommande(c)} est annulée.`,
    titre: 'Commande annulée',
    sousTitre: `Commande n° ${numeroCommande(c)} · passée le ${esc(dateCommande(c))}`,
    contenu,
    pied: `Vous n'avez pas demandé cette annulation ? Répondez vite à cet email ou appelez-nous au
      <a href="tel:${esc(infos.telephone.replace(/\s/g, ''))}" style="color:${C.paper};font-weight:bold;white-space:nowrap;">${esc(infos.telephone).replace(/ /g, '&nbsp;')}</a>.`,
  })
}
