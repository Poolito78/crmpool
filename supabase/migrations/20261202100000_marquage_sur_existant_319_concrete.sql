-- Marquage sur existant Flowfast 319 Concrete (marquage sur résine) — 02/12/2026.
--
-- Des bandes de délimitation tracées sur un sol DÉJÀ REVÊTU : le support est
-- la résine en place, il ne reçoit ni primaire ni saupoudrage de quartz
-- (règle du chargé d'affaires). Le chiffreur les mettait à zéro à la main sur
-- le système Flowfast 319 Concrete.
--
-- Copie du Flowfast 319 Concrete SANS ses composants de rôle « primaire » et
-- « saupoudrage » : couche teintée (319 Unpigmented, SNL Concrete, pigments,
-- pigment jaune facultatif) et finition 319 Clear facultative, mêmes dosages,
-- mêmes petits mélanges de 5 m². La fiche du fabricant suit ; la fiche récap
-- ISOFLOOR, qui montre le primaire, ne suit pas.
--
-- Idempotente : rien n'est fait si le système existe déjà.
DO $$
DECLARE
  source uuid := 'fa786360-071d-4828-bad4-9a39f6c2ce02';
  nouveau uuid;
BEGIN
  IF EXISTS (SELECT 1 FROM systemes WHERE nom = 'Marquage sur existant Flowfast 319 Concrete') THEN
    RETURN;
  END IF;

  INSERT INTO systemes (
    user_id, nom, famille, variante, usage, support, description, source_fiche,
    fiche_url, fiche_label, fiche_mention, surface_kit_m2, kit_surface_max_m2, actif
  )
  SELECT
    user_id, 'Marquage sur existant Flowfast 319 Concrete', famille, 'Marquage sur résine',
    'Marquage en bande sur revêtement existant',
    'Revêtement résine existant (marquage sur résine) : ni primaire ni saupoudrage.',
    'Couche teintée Flowfast 319 chargée SNL Concrete, sur un sol déjà revêtu ; finition Flowfast 319 Clear en option.',
    source_fiche, fiche_url, fiche_label, fiche_mention, surface_kit_m2, kit_surface_max_m2, true
  FROM systemes WHERE id = source
  RETURNING id INTO nouveau;

  INSERT INTO systeme_composants (
    systeme_id, ordre, produit_id, libelle, role, consommation, ratio_base, pourcentage,
    dosage_temperature, obligatoire, condition, phrase_source, au_kit, conditionnement_kg,
    unite, surface_min_m2, surface_max_m2
  )
  SELECT
    nouveau, row_number() OVER (ORDER BY ordre), produit_id, libelle, role, consommation, ratio_base, pourcentage,
    dosage_temperature, obligatoire, condition, phrase_source, au_kit, conditionnement_kg,
    unite, surface_min_m2, surface_max_m2
  FROM systeme_composants
  WHERE systeme_id = source AND role NOT IN ('primaire', 'saupoudrage');
END $$;
