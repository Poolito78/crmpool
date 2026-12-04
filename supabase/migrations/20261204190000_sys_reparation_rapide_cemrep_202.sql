-- « SYS - Réparation mortier hydraulique rapide CEMREP 202 » (04/12/2026).
--
-- Vandex CEMREP 202 : mortier de réparation à PRISE RAPIDE, ciment fibré R4
-- (EN 1504-3), carrossable après 1 h, 5 à 100 mm par passe, sac de 25 kg
-- (fiche technique VXDS390F0514). Consommation retenue : 2,3 kg/m²/mm
-- (valeur donnée par l'utilisateur ; la fiche annonce 2,2).
-- Même gabarit que « SYS - Réparation CEMREP MG4 » : 100 m² sur 1,5 cm →
-- 34,5 kg/m² → 3 450 kg = 138 sacs.
--
-- ⚠️ L'article n'existe PAS au catalogue : ligne libre, sans produitId, prix
-- 0 et « À VÉRIFIER » (on n'invente pas un prix). À relier à l'article une
-- fois créé.
--
-- Idempotente (numéro unique).
DO $$
DECLARE
  modele uuid := '053b62ca-fdb0-4643-8271-91c8a38ef0cc'; -- SYS - Flowshield BC Uni (en-tête recopié)
BEGIN
  IF NOT EXISTS (SELECT 1 FROM devis WHERE numero = 'SYS - Réparation mortier hydraulique rapide CEMREP 202') THEN
    INSERT INTO devis (
      id, user_id, client_id, societe_id, numero, statut, systeme, conditions, mode_calcul,
      surface_globale_m2, frais_port_ht, frais_port_tva, frais_port_auto, probabilite_reussite,
      date_creation, date_validite, lignes
    )
    SELECT gen_random_uuid(), user_id, client_id, societe_id,
      'SYS - Réparation mortier hydraulique rapide CEMREP 202', 'système',
      'Réparation mortier hydraulique rapide CEMREP 202', conditions, 'standard',
      100, 0, 20, true, 0, now(), now() + interval '30 days',
      jsonb_build_array(
        jsonb_build_object('id', gen_random_uuid(), 'tva', 20, 'type', 'groupe', 'unite', '', 'remise', 0,
          'quantite', 0, 'description', 'RÉPARATION RAPIDE au mortier hydraulique (pour 100 m² sur 1,5 cm)', 'prixUnitaireHT', 0),
        jsonb_build_object('id', gen_random_uuid(), 'tva', 20, 'unite', 'U', 'remise', 0,
          'qteMode', 'chantier', 'quantite', 138, 'surfaceM2', 100,
          'description', 'Vandex CEMREP 202 Mortier de réparation à prise rapide R4 (25 kg)',
          'note', '@ 34,5 kg/m² pour 1,5 cm (2,3 kg/m²/mm). Prise rapide : carrossable après 1 h, 5 à 100 mm par passe. À VÉRIFIER : article absent du catalogue CRM (prix inconnu).',
          'consommation', 34.5, 'prixUnitaireHT', 0),
        jsonb_build_object('id', gen_random_uuid(), 'tva', 20, 'type', 'soustotal', 'unite', '', 'remise', 0,
          'quantite', 0, 'description', '', 'prixUnitaireHT', 0)
      )
    FROM devis WHERE id = modele;
  END IF;
END $$;
