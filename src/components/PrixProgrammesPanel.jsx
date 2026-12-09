import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { correspond } from '../lib/texte'
import { aujourdhuiParis } from '../../supabase/functions/_shared/calculCommande.js'

// Onglet « Prix à venir » (09/12/2026, supabase-prix-programmes.sql) : on prépare à l'avance un nouveau prix
// (prix de la fiche produit et/ou d'un conditionnement) avec sa date d'effet. La base l'applique toute seule
// juste après minuit le jour venu (tâche planifiée, toutes les heures à h05) ; le bouton « Appliquer maintenant »
// fait la même chose tout de suite pour les dates déjà arrivées.

const champ = 'border border-ink/20 p-1.5 font-body text-sm bg-paper focus:border-forest focus:outline-none'
const etiquette = 'block font-tag text-[10px] uppercase text-muted mb-1'
const bouton =
  'bg-ink text-paper font-tag text-xs font-semibold uppercase tracking-wide px-3 py-2 hover:bg-forest disabled:bg-muted'
const euros = (n) => (n == null ? '—' : `${Number(n).toFixed(2).replace('.', ',')} €`)
const dateFr = (d) => new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
const nombre = (texte) => parseFloat(String(texte).replace(',', '.').replace(/[^\d.]/g, ''))

// Par défaut : le 1er du mois prochain.
function premierDuMoisProchain() {
  const [a, m] = aujourdhuiParis().split('-').map(Number)
  const suivant = m === 12 ? [a + 1, 1] : [a, m + 1]
  return `${suivant[0]}-${String(suivant[1]).padStart(2, '0')}-01`
}

function Cadre({ titre, children }) {
  return (
    <section className="bg-paper border border-ink/15 p-4 mb-5">
      <h2 className="font-display text-2xl text-ink mb-3">{titre}</h2>
      {children}
    </section>
  )
}

export default function PrixProgrammesPanel({ products, refetch }) {
  const [lignes, setLignes] = useState(null)
  const [erreurChargement, setErreurChargement] = useState('')
  const [date, setDate] = useState(premierDuMoisProchain())
  const [recherche, setRecherche] = useState('')
  const [choisi, setChoisi] = useState(null) // produit sélectionné
  const [saisie, setSaisie] = useState({}) // { 'fiche' | varianteId : '12,50' }
  const [liste, setListe] = useState('')
  const [apercuListe, setApercuListe] = useState(null)
  const [message, setMessage] = useState('')
  const [occupe, setOccupe] = useState(false)

  const charger = useCallback(async () => {
    const { data, error } = await supabase.from('prix_programmes').select('*').order('date_effet').order('created_at')
    if (error) setErreurChargement(error.message)
    else setLignes(data || [])
  }, [])

  useEffect(() => {
    charger()
  }, [charger])

  const parId = useMemo(() => Object.fromEntries(products.map((p) => [p.id, p])), [products])

  const resultats = useMemo(() => {
    const q = recherche.trim()
    if (q.length < 2) return []
    return products
      .filter((p) => correspond(p.nom, q) || (p.code_article && correspond(String(p.code_article), q)))
      .slice(0, 10)
  }, [products, recherche])

  // Ligne de prix lisible : « Fiche produit (1 kg) » ou « Conditionnement 500 g (drive seulement) ».
  const libelle = (p, varianteId) => {
    if (!varianteId) return `Prix de la fiche${p?.poids ? ` (${p.poids})` : ''}`
    const v = p?.variantes?.find((x) => x.id === varianteId)
    if (!v) return 'Conditionnement supprimé'
    const seul = v.dispo_livraison === false ? ' · drive seulement' : v.dispo_retrait === false ? ' · livraison seulement' : ''
    return `Conditionnement ${v.poids}${seul}`
  }
  const prixActuel = (p, varianteId) =>
    varianteId ? p?.variantes?.find((x) => x.id === varianteId)?.prix_livraison : p?.prix_livraison

  const choisir = (p) => {
    setChoisi(p)
    setSaisie({})
    setRecherche('')
    setMessage('')
  }

  const enregistrer = async (rangs) => {
    if (!date) return setMessage('Choisissez une date.')
    if (!rangs.length) return setMessage('Aucun nouveau prix à enregistrer.')
    setOccupe(true)
    const { error } = await supabase.from('prix_programmes').insert(rangs.map((r) => ({ ...r, date_effet: date })))
    setOccupe(false)
    if (error) {
      // Index unique : un seul changement en attente par ligne de prix et par date.
      setMessage(error.code === '23505' ? 'Un changement de prix est déjà prévu à cette date pour cette ligne : supprimez-le d’abord.' : `Erreur : ${error.message}`)
      return false
    }
    charger()
    return true
  }

  const programmerProduit = async () => {
    const rangs = []
    for (const [cle, texte] of Object.entries(saisie)) {
      const v = nombre(texte)
      if (!v || v <= 0) continue
      rangs.push({ produit_id: choisi.id, variante_id: cle === 'fiche' ? null : cle, nouveau_prix: v })
    }
    if (await enregistrer(rangs)) {
      setMessage(`✓ ${rangs.length} prix programmé${rangs.length > 1 ? 's' : ''} pour ${choisi.nom.trim()}.`)
      setChoisi(null)
      setSaisie({})
    }
  }

  // Liste collée : une ligne par prix, « #produit/conditionnement ; nouveau prix ; commentaire » (références données
  // par le fichier de prix), ou « code article ; nouveau prix » pour un produit sans conditionnement.
  const lireListe = () => {
    const resultat = liste
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l) => {
        const morceaux = l.split(/[;\t]/).map((x) => x.trim())
        const ref = morceaux[0]
        const prix = nombre(morceaux[1])
        let produit = null
        let variante = null
        let souci = ''
        if (ref.startsWith('#')) {
          const [pid, vid] = ref.slice(1).split('/')
          produit = products.find((x) => x.id.startsWith(pid))
          if (produit && vid) {
            variante = produit.variantes?.find((v) => v.id.startsWith(vid)) || null
            if (!variante) souci = 'conditionnement introuvable'
          }
        } else {
          produit = products.find((x) => x.code_article && String(x.code_article).trim().toLowerCase() === ref.toLowerCase())
          if (produit?.variantes?.length) souci = 'a des conditionnements : utilisez les références #… du fichier de prix'
        }
        if (morceaux.length < 2 || !prix || prix <= 0) souci = 'prix illisible'
        else if (!produit) souci = souci || 'produit inconnu'
        const ancien = produit ? (variante ? variante.prix_livraison : produit.prix_livraison) : null
        return { ligne: l, ref, prix, produit, variante, ancien, souci }
      })
    setApercuListe(resultat)
  }

  const programmerListe = async () => {
    const bons = apercuListe.filter((x) => !x.souci)
    if (
      await enregistrer(
        bons.map((x) => ({ produit_id: x.produit.id, variante_id: x.variante ? x.variante.id : null, nouveau_prix: x.prix })),
      )
    ) {
      setMessage(`✓ ${bons.length} prix programmé${bons.length > 1 ? 's' : ''} depuis la liste.`)
      setListe('')
      setApercuListe(null)
    }
  }

  const supprimer = async (id) => {
    const { error } = await supabase.from('prix_programmes').delete().eq('id', id)
    if (error) alert(`Erreur : ${error.message}`)
    charger()
  }

  const appliquerMaintenant = async () => {
    if (!confirm('Appliquer tout de suite les changements dont la date est arrivée ?')) return
    const { data, error } = await supabase.rpc('appliquer_prix_programmes')
    if (error) return alert(`Erreur : ${error.message}`)
    setMessage(`✓ ${data} prix appliqué${data > 1 ? 's' : ''}.`)
    charger()
    refetch?.()
  }

  if (erreurChargement) {
    return (
      <div className="bg-paper border border-rust/40 p-4 font-body text-sm text-ink">
        L'onglet n'est pas encore installé dans la base : exécutez le fichier <code>supabase-prix-programmes.sql</code>{' '}
        dans Supabase (SQL Editor). Détail : {erreurChargement}
      </div>
    )
  }

  const aujourdhui = aujourdhuiParis()
  const enAttente = (lignes || []).filter((l) => !l.applique_le)
  const appliques = (lignes || []).filter((l) => l.applique_le).sort((a, b) => b.applique_le.localeCompare(a.applique_le)).slice(0, 30)
  const parDate = enAttente.reduce((acc, l) => ((acc[l.date_effet] ||= []).push(l), acc), {})
  const enRetard = enAttente.some((l) => l.date_effet <= aujourdhui)

  return (
    <div>
      <p className="font-body text-sm text-muted mb-4 max-w-3xl">
        Préparez à l'avance les changements de prix (hausses du 1er janvier, par exemple). Le jour venu, juste après
        minuit, les nouveaux prix remplacent les anciens tout seuls, sur le site et pour les commandes. Les promos saisies
        en « prix promo » se recalculent sur le nouveau prix.
      </p>

      <Cadre titre="Programmer un changement de prix">
        <div className="flex flex-wrap items-end gap-4 mb-4">
          <label>
            <span className={etiquette}>À partir du</span>
            <input type="date" className={champ} value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
          <label className="flex-1 min-w-[240px] relative">
            <span className={etiquette}>Produit (nom ou code article)</span>
            <input
              type="text"
              className={`${champ} w-full`}
              value={recherche}
              onChange={(e) => setRecherche(e.target.value)}
              placeholder="ex. merlu, ou 12345"
            />
            {resultats.length > 0 && (
              <ul className="absolute z-10 left-0 right-0 bg-paper border border-ink/20 shadow-sm max-h-72 overflow-auto">
                {resultats.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => choisir(p)}
                      className="w-full text-left px-3 py-2 font-body text-sm hover:bg-stone flex justify-between gap-3"
                    >
                      <span>
                        {p.nom.trim()} <span className="text-muted">{p.poids}</span>
                      </span>
                      <span className="font-tag text-xs text-muted">{p.code_article || ''}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </label>
        </div>

        {choisi && (
          <div className="border border-ink/15 bg-white p-3 mb-2">
            <div className="flex justify-between items-baseline gap-3 mb-2">
              <strong className="font-tag text-sm uppercase">{choisi.nom.trim()}</strong>
              <button type="button" onClick={() => setChoisi(null)} className="font-tag text-[10px] uppercase text-muted hover:text-ink">
                Annuler
              </button>
            </div>
            <table className="w-full font-body text-sm">
              <thead>
                <tr className="text-left font-tag text-[10px] uppercase text-muted">
                  <th className="py-1">Ligne de prix</th>
                  <th className="py-1">Prix actuel</th>
                  <th className="py-1">Nouveau prix</th>
                </tr>
              </thead>
              <tbody>
                {[null, ...(choisi.variantes || []).sort((a, b) => (a.ordre ?? 0) - (b.ordre ?? 0)).map((v) => v.id)].map((vid) => {
                  const cle = vid || 'fiche'
                  return (
                    <tr key={cle} className="border-t border-ink/10">
                      <td className="py-1.5 pr-3">{libelle(choisi, vid)}</td>
                      <td className="py-1.5 pr-3">{euros(prixActuel(choisi, vid))}</td>
                      <td className="py-1.5">
                        <input
                          type="text"
                          inputMode="decimal"
                          className={`${champ} w-24`}
                          value={saisie[cle] || ''}
                          onChange={(e) => setSaisie({ ...saisie, [cle]: e.target.value })}
                          placeholder="—"
                        />{' '}
                        €
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            {choisi.variantes?.length > 0 && (
              <p className="font-body text-xs text-muted mt-2">
                Le prix de la fiche sert de référence aux promos en « prix promo » : s'il correspond à un conditionnement,
                changez les deux. Laissez vide ce qui ne change pas.
              </p>
            )}
            <button type="button" className={`${bouton} mt-3`} disabled={occupe} onClick={programmerProduit}>
              Programmer au {date ? new Date(date + 'T12:00:00').toLocaleDateString('fr-FR') : '…'}
            </button>
          </div>
        )}

        <details className="mt-4">
          <summary className="font-tag text-xs uppercase cursor-pointer text-forest">
            Ou coller une liste (code article ; nouveau prix)
          </summary>
          <p className="font-body text-xs text-muted my-2">
            Une ligne par prix, par exemple <code>#c4b1d987/667d6bf0 ; 15,69 ; commentaire</code> (références du fichier de
            prix, conditionnements livraison et drive compris) ou <code>12345 ; 15,69</code> avec un code article. La
            date choisie ci-dessus s'applique à toutes les lignes.
          </p>
          <textarea className={`${champ} w-full h-32 font-mono`} value={liste} onChange={(e) => setListe(e.target.value)} />
          <button type="button" className={`${bouton} mt-2`} onClick={lireListe} disabled={!liste.trim()}>
            Vérifier la liste
          </button>
          {apercuListe && (
            <div className="mt-3">
              <table className="w-full font-body text-sm bg-white border border-ink/10">
                <tbody>
                  {apercuListe.map((x, i) => (
                    <tr key={i} className="border-t border-ink/10">
                      <td className="p-1.5">{x.produit ? x.produit.nom.replace(/\s+/g, ' ').trim() : x.ref}</td>
                      <td className="p-1.5 text-xs text-muted">{x.produit ? (x.variante ? x.variante.poids : 'fiche') : ''}</td>
                      <td className="p-1.5 whitespace-nowrap">{x.ancien != null ? `${euros(x.ancien)} → ` : ''}{x.prix ? euros(x.prix) : ''}</td>
                      <td className={`p-1.5 text-xs ${x.souci ? 'text-rust' : 'text-forest'}`}>{x.souci || 'OK'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <button
                type="button"
                className={`${bouton} mt-2`}
                disabled={occupe || !apercuListe.some((x) => !x.souci)}
                onClick={programmerListe}
              >
                Programmer les {apercuListe.filter((x) => !x.souci).length} lignes OK
              </button>
            </div>
          )}
        </details>

        {message && <p className="font-body text-sm mt-3 text-forest">{message}</p>}
      </Cadre>

      <Cadre titre="Changements prévus">
        {lignes === null ? (
          <p className="font-body text-sm text-muted">Chargement…</p>
        ) : enAttente.length === 0 ? (
          <p className="font-body text-sm text-muted">Aucun changement de prix prévu.</p>
        ) : (
          Object.entries(parDate).map(([d, rangs]) => (
            <div key={d} className="mb-4">
              <h3 className="font-tag text-sm uppercase mb-1">
                {dateFr(d)} <span className="text-muted">· {rangs.length} prix</span>
                {d <= aujourdhui && <span className="text-rust"> · date passée, sera appliqué dans l'heure</span>}
              </h3>
              <table className="w-full font-body text-sm">
                <tbody>
                  {rangs.map((l) => {
                    const p = parId[l.produit_id]
                    const actuel = prixActuel(p, l.variante_id)
                    const ecart = actuel ? ((l.nouveau_prix - actuel) / actuel) * 100 : null
                    return (
                      <tr key={l.id} className="border-t border-ink/10">
                        <td className="py-1.5 pr-3">{p ? p.nom.trim() : 'Produit supprimé'}</td>
                        <td className="py-1.5 pr-3 text-muted text-xs">{libelle(p, l.variante_id)}</td>
                        <td className="py-1.5 pr-3 whitespace-nowrap">
                          {euros(actuel)} → <strong>{euros(l.nouveau_prix)}</strong>
                          {ecart != null && (
                            <span className={`ml-2 text-xs ${ecart > 0 ? 'text-rust' : 'text-forest'}`}>
                              {ecart > 0 ? '+' : ''}
                              {ecart.toFixed(1).replace('.', ',')} %
                            </span>
                          )}
                        </td>
                        <td className="py-1.5 text-right">
                          <button
                            type="button"
                            onClick={() => supprimer(l.id)}
                            className="font-tag text-[10px] uppercase text-muted hover:text-rust"
                          >
                            Supprimer
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          ))
        )}
        {enRetard && (
          <button type="button" className={bouton} onClick={appliquerMaintenant}>
            Appliquer maintenant les changements arrivés à date
          </button>
        )}
      </Cadre>

      {appliques.length > 0 && (
        <Cadre titre="Derniers changements appliqués">
          <table className="w-full font-body text-sm">
            <tbody>
              {appliques.map((l) => {
                const p = parId[l.produit_id]
                return (
                  <tr key={l.id} className="border-t border-ink/10">
                    <td className="py-1.5 pr-3">{new Date(l.applique_le).toLocaleDateString('fr-FR')}</td>
                    <td className="py-1.5 pr-3">{p ? p.nom.trim() : 'Produit supprimé'}</td>
                    <td className="py-1.5 pr-3 text-muted text-xs">{libelle(p, l.variante_id)}</td>
                    <td className="py-1.5 whitespace-nowrap">
                      {euros(l.ancien_prix)} → {euros(l.nouveau_prix)}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </Cadre>
      )}
    </div>
  )
}
