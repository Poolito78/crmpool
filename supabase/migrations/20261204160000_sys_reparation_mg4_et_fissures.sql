-- Deux devis MODÈLES de réparation (statut « système », client SYSTEME) —
-- 04/12/2026, repris des groupes de DEV-2026-221 :
--
-- 1. « SYS - Réparation CEMREP MG4 » : réparation ponctuelle, 100 m² sur
--    1,5 cm — VANMG4 (Vandex Cemline MG4, mortier hydraulique structurel
--    R4, sac de 25 kg) à 30 kg/m² (2 kg/m²/mm × 15 mm).
-- 2. « SYS - Réparation mortier fissure » : traitement des fissures, 100 ml
--    en 15 × 10 mm — Peran STC 0,475 kg/ml + SNL Filler 2,375 kg/ml (ratio
--    1:5), quartz 0,3-0,8 saupoudré à refus 3 kg/m² sur 10 m².
--
-- Prix = ceux de DEV-2026-221, qui sont les prix revendeur (public × 0,7),
-- règle des modèles « système ». Le Peran STC porte sa dose en kg/ml ET en
-- `consommation` (comme la ligne SNL du devis) : `systemeDepuisDevis` ne lit
-- que `consommation`.
--
-- Idempotente (numéro unique).
DO $$
DECLARE
  modele uuid := '053b62ca-fdb0-4643-8271-91c8a38ef0cc'; -- SYS - Flowshield BC Uni (en-tête recopié)
BEGIN
  IF NOT EXISTS (SELECT 1 FROM devis WHERE numero = 'SYS - Réparation CEMREP MG4') THEN
    INSERT INTO devis (
      id, user_id, client_id, societe_id, numero, statut, systeme, conditions, mode_calcul,
      surface_globale_m2, frais_port_ht, frais_port_tva, frais_port_auto, probabilite_reussite,
      date_creation, date_validite, lignes
    )
    SELECT gen_random_uuid(), user_id, client_id, societe_id,
      'SYS - Réparation CEMREP MG4', 'système', 'Réparation CEMREP MG4', conditions, 'standard',
      100, 0, 20, true, 0, now(), now() + interval '30 days',
      jsonb_build_array(
        jsonb_build_object('id', gen_random_uuid(), 'tva', 20, 'type', 'groupe', 'unite', '', 'remise', 0,
          'quantite', 0, 'description', 'RÉPARATION PONCTUELLE (pour 100 m² sur 1,5 cm)', 'prixUnitaireHT', 0),
        jsonb_build_object('id', gen_random_uuid(), 'tva', 20, 'unite', 'U', 'remise', 0,
          'qteMode', 'chantier', 'quantite', 120, 'produitId', 'd0c299d7-0443-4422-9721-d85e9646f654',
          'surfaceM2', 100, 'description', 'Vandex cemline MG4 Mortier hydraulique structurel R4 (25 kg)',
          'note', '@ 30 kg/m² pour 1,5 cm (2 kg/m²/mm)',
          'consommation', 30, 'prixUnitaireHT', 24.98),
        jsonb_build_object('id', gen_random_uuid(), 'tva', 20, 'type', 'soustotal', 'unite', '', 'remise', 0,
          'quantite', 0, 'description', '', 'prixUnitaireHT', 0)
      )
    FROM devis WHERE id = modele;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM devis WHERE numero = 'SYS - Réparation mortier fissure') THEN
    INSERT INTO devis (
      id, user_id, client_id, societe_id, numero, statut, systeme, conditions, mode_calcul,
      surface_globale_m2, frais_port_ht, frais_port_tva, frais_port_auto, probabilite_reussite,
      date_creation, date_validite, lignes
    )
    SELECT gen_random_uuid(), user_id, client_id, societe_id,
      'SYS - Réparation mortier fissure', 'système', 'Réparation mortier fissure', conditions, 'standard',
      100, 0, 20, true, 0, now(), now() + interval '30 days',
      jsonb_build_array(
        jsonb_build_object('id', gen_random_uuid(), 'tva', 20, 'type', 'groupe', 'unite', '', 'remise', 0,
          'quantite', 0, 'description', 'TRAITEMENT DES FISSURES (pour 100 ml 15 × 10 mm)', 'prixUnitaireHT', 0),
        jsonb_build_object('id', gen_random_uuid(), 'tva', 20, 'unite', 'U', 'remise', 0,
          'quantite', 4, 'produitId', 'e2bcd579-2b89-4f8b-949e-3e80286fa0f0',
          'surfaceM2', 100, 'uniteSurface', 'ml', 'description', 'Peran STC (12 kg)',
          'note', 'Peran STC : SNL Filler ratio 1:5 @ 0,475 kg/ml',
          'consommation', 0.475, 'consommationMl', 0.475, 'prixUnitaireHT', 213.23),
        jsonb_build_object('id', gen_random_uuid(), 'tva', 20, 'unite', 'U', 'remise', 0,
          'quantite', 10, 'produitId', '07caa4c0-c3dd-4374-814d-45aca90f7219',
          'surfaceM2', 100, 'uniteSurface', 'ml', 'description', 'Charge autolissante SNL Filler (25 kg)',
          'consommation', 2.375, 'consommationMl', 2.375, 'prixUnitaireHT', 21.46),
        jsonb_build_object('id', gen_random_uuid(), 'tva', 20, 'unite', 'U', 'remise', 0,
          'quantite', 2, 'produitId', 'c6b6f9b3-0f76-47fc-8a6a-f7f56baeff6d',
          'surfaceM2', 10, 'description', 'Quartz 0,3- 0,8 (25 kg)',
          'note', 'Joints saupoudrés à refus pour application du primaire ultérieure, sinon primaire en frais sur frais',
          'consommation', 3, 'prixUnitaireHT', 19.75),
        jsonb_build_object('id', gen_random_uuid(), 'tva', 20, 'type', 'soustotal', 'unite', '', 'remise', 0,
          'quantite', 0, 'description', '', 'prixUnitaireHT', 0)
      )
    FROM devis WHERE id = modele;
  END IF;
END $$;
