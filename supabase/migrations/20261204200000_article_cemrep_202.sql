-- Article VANDEX CEMREP 202 (04/12/2026) + rattachement au système modèle.
--
-- Prix d'achat 29,90 €/sac de 25 kg : offre Tremco CPG France n° 20157622
-- du 08/06/2026 (réf. fournisseur VX609390025), donné par l'utilisateur. La
-- même offre ajoute une « surcharge matières » de 10,05 € sur 7 sacs et
-- 60,29 € de port : non intégrés au prix d'achat (noté sur la fiche).
--
-- Prix de vente au coefficient de la famille VANDEX (tous les articles
-- Vandex du catalogue ISOFLOOR sauf MG4) : revendeur = achat × 1,53 =
-- 45,75 €, public = revendeur / 0,7 = 65,36 €.
--
-- Dosage à l'épaisseur 2,3 kg/m²/mm (règle utilisateur ; fiche : 2,2).
--
-- Forme recopiée de « Vanplu15 » (même famille, origine CRM). Idempotente.
DO $$
DECLARE
  art uuid := '7c3e2a10-2020-4d5e-9c41-0a5d1e202202';
  desc_art text := 'Vandex CEMREP 202 Mortier de réparation à prise rapide R4 (25 kg)';
BEGIN
  IF NOT EXISTS (SELECT 1 FROM produits WHERE id = art) THEN
    INSERT INTO produits
    SELECT (jsonb_populate_record(null::produits, to_jsonb(p) || jsonb_build_object(
      'id', art,
      'reference', 'VANCEM202',
      'code_tarif', null, 'prix_tarif', null, 'source_tarif', null,
      'description', desc_art,
      'description_variante', null,
      'prix_achat', 29.90,
      'coefficient', 1.53, 'coeff_revendeur', 1.53, 'remise_revendeur', 30,
      'prix_revendeur', 45.75, 'prix_ht', 65.36,
      'poids', 25, 'unite', 'U',
      'dosage_epaisseur', jsonb_build_object('paliers', '[]'::jsonb, 'kgM2ParMm', 2.3),
      'notes', 'Tremco CPG France, réf. VX609390025 — offre 20157622 du 08/06/2026 : 29,90 €/sac + surcharge matières (10,05 € pour 7 sacs) + port. Prise rapide : carrossable 1 h, 5 à 100 mm par passe.',
      'stock', 0, 'stock_min', 0, 'stock_odoo', 0, 'stock_odoo_prevu', 0, 'stock_odoo_maj', null,
      'achats_historique', null, 'paliers_prix', null, 'fiche_url', null, 'fiche_link_label', null,
      'date_creation', now(), 'created_at', now(), 'updated_at', now(),
      'prix_achat_maj', now(), 'prix_vente_maj', now()
    ))).*
    FROM produits p WHERE p.reference = 'Vanplu15';
  END IF;

  UPDATE devis d
  SET lignes = (
    SELECT jsonb_agg(
      CASE WHEN e.l->>'description' = desc_art AND e.l->>'produitId' IS NULL
        THEN e.l || jsonb_build_object(
          'produitId', art, 'prixUnitaireHT', 45.75,
          'note', '@ 34,5 kg/m² pour 1,5 cm (2,3 kg/m²/mm). Prise rapide : carrossable après 1 h, 5 à 100 mm par passe.')
        ELSE e.l
      END ORDER BY e.ord)
    FROM jsonb_array_elements(d.lignes) WITH ORDINALITY AS e(l, ord)
  )
  WHERE d.numero = 'SYS - Réparation mortier hydraulique rapide CEMREP 202';
END $$;
