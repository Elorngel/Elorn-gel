import { urlParrainage } from './adresses'

// Libellés des bons d'achat (parrainage, anniversaire…), utilisés dans le panier, « Mon compte » et l'admin.
// Libellé de la remise d'un bon sur une commande (04/12/2026) : « Parrainage » pour les bons de parrainage.
export const libelleRemiseBon = (motif) =>
  String(motif || '').startsWith('parrainage') ? 'Parrainage' : motif === 'anniversaire' ? 'Bon anniversaire' : "Bon d'achat"
// Motif du bon utilisé sur une commande (chargée avec « bons_achat(motif) »).
export const motifBonCommande = (c) => (Array.isArray(c?.bons_achat) ? c.bons_achat[0]?.motif : c?.bons_achat?.motif) || c?.motif_bon

export const MOTIFS_BON = {
  parrainage_filleul: 'Bon de bienvenue (parrainage)',
  parrainage_parrain: 'Bon parrain',
  anniversaire: 'Bon anniversaire',
  geste: 'Bon d’achat',
}

export const euros = (n) => `${Number(n || 0).toFixed(2)} €`

// Montant dans une phrase : « 25 € », « 12,50 € ».
export const eurosTexte = (n) => {
  const v = Number(n || 0)
  return Number.isInteger(v) ? `${v} €` : `${v.toFixed(2).replace('.', ',')} €`
}

// Lien de parrainage à partager : ouvre la page parrainage avec le code déjà retenu.
export const lienParrainage = (code) => `${window.location.origin}${urlParrainage(code)}`

// Code parrain retenu quand un visiteur arrive par un lien de parrainage (repris à la création du compte).
const CLE_CODE = 'bontin-code-parrain'
export function retenirCodeParrain(code) {
  try {
    localStorage.setItem(CLE_CODE, code)
  } catch {
    // stockage indisponible : le visiteur saisira le code à la main
  }
}
export function codeParrainRetenu() {
  try {
    return localStorage.getItem(CLE_CODE) || ''
  } catch {
    return ''
  }
}
