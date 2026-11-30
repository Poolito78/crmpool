-- Lignes produits lues sur un document de la mini-GED fournisseurs (devis,
-- commande, facture, BL) : référence, désignation, quantité, prix unitaire HT.
-- Elles permettent de RECHERCHER un produit dans les documents du fournisseur
-- et d'en voir les prix à date. NULL = jamais lues ; [] = lues, aucune ligne.
alter table public.documents_fournisseur add column if not exists lignes jsonb;
