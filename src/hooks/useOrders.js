import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'

export function useOrders() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchOrders = useCallback(async () => {
    setLoading(true)

    const { data: commandes, error: commandesError } = await supabase
      .from('commandes')
      .select('*, bons_achat(motif)')
      .order('created_at', { ascending: false })

    if (commandesError) {
      setError(commandesError.message)
      setLoading(false)
      return
    }

    const { data: lignes, error: lignesError } = await supabase
      .from('commande_lignes')
      .select('*')

    if (lignesError) {
      setError(lignesError.message)
      setLoading(false)
      return
    }

    const withLines = commandes.map((commande) => ({
      ...commande,
      lignes: lignes.filter((l) => l.commande_id === commande.id),
    }))

    setOrders(withLines)
    setError(null)
    setLoading(false)
  }, [])

  useEffect(() => {
    fetchOrders()
  }, [fetchOrders])

  const updateStatus = useCallback(async (id, statut) => {
    const { error } = await supabase.from('commandes').update({ statut }).eq('id', id)
    if (error) throw error
    setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, statut } : o)))
    // 1re commande d'un filleul livrée : la base vient peut-être de créer le bon du parrain →
    // email au parrain (la fonction ne fait rien s'il n'y a pas de bon, et n'envoie qu'une fois).
    if (statut === 'livree') {
      supabase.functions.invoke('avis-bon-parrain', { body: { commandeId: id } }).catch(() => {})
    }
  }, [])

  // Email « Commande annulée » au client (fonction avis-annulation) : seulement si l'admin a coché la case,
  // après l'enregistrement du statut « annulee ». Renvoie { ok, destinataire } ou lève une erreur lisible.
  const envoyerAnnulation = useCallback(async (id, message) => {
    const { data, error } = await supabase.functions.invoke('avis-annulation', { body: { commandeId: id, message } })
    if (error) {
      const detail = await error.context?.json?.().catch(() => null)
      throw new Error(detail?.erreur || "L'email n'a pas pu partir.")
    }
    if (!data?.ok) throw new Error(data?.erreur || "L'email n'a pas pu partir.")
    if (!data.dejaEnvoye) {
      setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, email_annulation_le: new Date().toISOString() } : o)))
    }
    return data
  }, [])

  return { orders, loading, error, refetch: fetchOrders, updateStatus, envoyerAnnulation }
}
