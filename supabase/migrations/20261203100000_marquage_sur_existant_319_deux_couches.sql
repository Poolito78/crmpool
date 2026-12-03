-- Marquage sur existant Flowfast 319 en DEUX COUCHES — 03/12/2026.
--
-- Règle du chargé d'affaires : sur un système Flowfast, le marquage sur
-- existant se chiffre par défaut en 319 Concrete (couche chargée SNL
-- Concrete) ; au choix, le même marquage en deux couches de Flowfast 319
-- Unpigmented pigmenté, SANS charge, à 0,7 kg/m² de résine pour les deux
-- couches (0,35 kg/m² par couche).
--
-- Pigment à 10 % de la résine (règle du 01/12/2026) : 0,07 kg/m², soit
-- 0,35 kg par petit mélange de 5 m² → un sachet PIGMENT04 (0,4 kg) par kit.
-- Mêmes petits mélanges de 5 m² que le 319 Concrete, finition 319 Clear en
-- option. Ni primaire ni saupoudrage : le support est déjà revêtu.
--
-- Idempotente : rien n'est fait si le système existe déjà.
DO $$
DECLARE
  source uuid := '0f494f68-cdf3-4932-8811-ec8bd838f448'; -- Marquage sur existant Flowfast 319 Concrete
  nouveau uuid;
BEGIN
  IF EXISTS (SELECT 1 FROM systemes WHERE nom = 'Marquage sur existant Flowfast 319 Unpigmented') THEN
    RETURN;
  END IF;

  INSERT INTO systemes (
    user_id, nom, famille, variante, usage, support, description, source_fiche,
    fiche_url, fiche_label, fiche_mention, surface_kit_m2, kit_surface_max_m2, actif
  )
  SELECT
    user_id, 'Marquage sur existant Flowfast 319 Unpigmented', famille, 'Deux couches pigmentées (0,7 kg/m²)',
    usage, support,
    'Deux couches de Flowfast 319 Unpigmented pigmenté, sans charge, sur un sol déjà revêtu : 0,7 kg/m² de résine pour les deux couches ; finition Flowfast 319 Clear en option.',
    source_fiche, fiche_url, fiche_label, fiche_mention, surface_kit_m2, kit_surface_max_m2, true
  FROM systemes WHERE id = source
  RETURNING id INTO nouveau;

  INSERT INTO systeme_composants (
    systeme_id, ordre, produit_id, libelle, role, consommation, obligatoire, condition,
    phrase_source, au_kit, conditionnement_kg
  ) VALUES
  (nouveau, 1, 'ddaadefd-87d4-4de1-a640-615aa97985fe', 'Flowfast 319 Unpigmented (2 couches)',
   'couches teintées - liant', 0.7, true,
   'deux couches de 0,35 kg/m² — kit de 5 m² : 3,5 kg',
   'Marquage en deux couches de 319 Unpigmented pigmenté à 0,7 kg/m² (règle du 03/12/2026)',
   true, 20),
  (nouveau, 2, '01fa0e4d-3797-4ca3-8a87-14d01345857b', 'Pigment (0,4 kg)',
   'couches teintées - pigment', 0.07, true,
   'un sachet de 0,4 kg (PIGMENT04) par kit de 5 m² — 10 % de la résine, règle du 01/12/2026',
   'Pigment 10 % de la résine : 0,07 kg/m² — 0,35 kg pour 5 m²',
   true, 0.4);

  INSERT INTO systeme_composants (
    systeme_id, ordre, produit_id, libelle, role, consommation, ratio_base, pourcentage,
    dosage_temperature, obligatoire, condition, phrase_source, au_kit, conditionnement_kg,
    unite, surface_min_m2, surface_max_m2
  )
  SELECT
    nouveau, 3, produit_id, libelle, role, consommation, ratio_base, pourcentage,
    dosage_temperature, obligatoire, condition, phrase_source, au_kit, conditionnement_kg,
    unite, surface_min_m2, surface_max_m2
  FROM systeme_composants
  WHERE systeme_id = source AND role = 'finition';
END $$;
