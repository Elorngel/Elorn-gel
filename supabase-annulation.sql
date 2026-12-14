-- Annulation d'une commande avec email au client (14/12/2026).
-- Le statut « annulee » ne demande rien de plus (colonne statut en texte libre).
-- Cette colonne retient la date d'envoi de l'email d'annulation : un seul envoi par commande
-- (fonction avis-annulation). Visible dans l'admin.
alter table public.commandes add column if not exists email_annulation_le timestamptz;
