-- Flowshield BC Uni : primaire Peran STC AU CHOIX — 04/12/2026.
--
-- La fiche récap (couche 2, « Primaire saupoudré ») donne trois primaires :
-- Flowprime LW, Protop 1000 ou Peran STC, à 0,30 kg/m², saupoudré de quartz
-- 0,7-1,3 à 0,3-0,6 kg/m². Le système ne chiffrait que Flowprime LW (le
-- libellé du composant les citait tous, l'article était Flowprime LW).
--
-- 1. La variante existante se nomme désormais « Couche d'usure quartzée,
--    primaire Flowprime LW » (libellé du composant : « Flowprime LW »).
-- 2. Nouvelle variante « Couche d'usure quartzée, primaire Peran STC » :
--    mêmes composants, primaire = Peran STC (PERANSTC, 12 kg) à 0,30 kg/m².
--
-- « primaire » est commun aux deux noms : seul « Peran » ou « Flowprime »
-- écrit dans la demande retient une variante (`parMotDeVariante`) ; sinon le
-- menu de variante laisse choisir.
--
-- Idempotente.
DO $$
DECLARE
  existant uuid := '9bb6e4ff-7f96-4f53-a38c-27de207baba2'; -- Flowshield BC Uni
  peran_stc uuid := 'e2bcd579-2b89-4f8b-949e-3e80286fa0f0'; -- Peran STC (12 kg)
  nouveau uuid;
BEGIN
  UPDATE systemes SET variante = 'Couche d''usure quartzée, primaire Flowprime LW'
  WHERE id = existant AND variante = 'Couche d''usure quartzée';

  UPDATE systeme_composants SET libelle = 'Flowprime LW',
    condition = COALESCE(condition, 'Flowprime LW, Protop 1000 ou Peran STC au choix — 0,30 kg/m²')
  WHERE systeme_id = existant AND role = 'primaire'
    AND libelle = 'Flowprime / Flowprime LW / Protop 1000 / Peran STC';

  IF EXISTS (SELECT 1 FROM systemes WHERE nom = 'Flowshield BC Uni' AND variante ILIKE '%primaire Peran STC%') THEN
    RETURN;
  END IF;

  INSERT INTO systemes (
    user_id, nom, famille, variante, usage, support, description, source_fiche, source_drive,
    actif, surface_kit_m2, kit_surface_max_m2, fiche_url, fiche_label, fiche_mention, recap_url, recap_label
  )
  SELECT
    user_id, nom, famille, 'Couche d''usure quartzée, primaire Peran STC', usage, support,
    'Système époxy : primaire Peran STC 0,30 kg/m² saupoudré de quartz 0,7-1,3, couche d''usure Peran STC + SNL/LDE Filler saupoudrée de quartz, finition Flowcoat SF41 ou SF41 LE.',
    source_fiche, source_drive,
    actif, surface_kit_m2, kit_surface_max_m2, fiche_url, fiche_label, fiche_mention, recap_url, recap_label
  FROM systemes WHERE id = existant
  RETURNING id INTO nouveau;

  INSERT INTO systeme_composants (
    systeme_id, ordre, produit_id, libelle, role, consommation, ratio_base, pourcentage,
    dosage_temperature, obligatoire, condition, phrase_source, au_kit, conditionnement_kg,
    unite, surface_min_m2, surface_max_m2
  )
  SELECT
    nouveau, ordre,
    CASE WHEN role = 'primaire' THEN peran_stc ELSE produit_id END,
    CASE WHEN role = 'primaire' THEN 'Peran STC' ELSE libelle END,
    role, consommation, ratio_base, pourcentage, dosage_temperature, obligatoire,
    CASE WHEN role = 'primaire' THEN 'Peran STC en primaire — 0,30 kg/m² (fiche récap, couche 2)' ELSE condition END,
    phrase_source, au_kit,
    CASE WHEN role = 'primaire' THEN NULL ELSE conditionnement_kg END,
    unite, surface_min_m2, surface_max_m2
  FROM systeme_composants WHERE systeme_id = existant;
END $$;
