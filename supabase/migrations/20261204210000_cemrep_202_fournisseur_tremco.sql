-- VANCEM202 rattaché à son fournisseur (04/12/2026) : TREMCO CPG, fiche
-- « Catherine LEBEAU » (le nom de la fiche est celui du contact, la société
-- est dans `societe` — d'où une première recherche par `nom` restée vide).
-- Prix catalogue fournisseur 29,90 €/sac, réf. VX609390025 (offre 20157622).
-- Délai 4 j comme les autres articles Tremco. Idempotente.
DO $$
DECLARE
  art uuid := '7c3e2a10-2020-4d5e-9c41-0a5d1e202202';
  four uuid := '4bf1b3ae-f1f4-43e1-8cb4-bf32832b07dd';
BEGIN
  UPDATE produits SET fournisseur_id = four, updated_at = now() WHERE id = art;

  IF NOT EXISTS (SELECT 1 FROM produit_fournisseurs WHERE produit_id = art AND fournisseur_id = four) THEN
    INSERT INTO produit_fournisseurs (user_id, produit_id, fournisseur_id, prix_achat, reference_fournisseur,
      delai_livraison, conditionnement_min, est_prioritaire)
    SELECT user_id, art, four, 29.90, 'VX609390025', 4, 1, true FROM produits WHERE id = art;
  END IF;
END $$;
