-- Flowcoat SF41 : les QUATRE systèmes en variantes d'un même système — 03/12/2026.
--
-- La synthèse « Quatre systèmes, du plus fin au plus épais » range sous
-- Flowcoat SF41 : Filmogène 0,35-0,43 mm, Revêtement 0,5-1 mm, Antidérapant
-- quartzé ≈ 1-1,5 mm et Composite 2-3 mm. L'analyse ne proposait que les deux
-- premiers : le Composite vivait sous un autre nom (« Flowcoat SF41
-- Composite ») et l'antidérapant n'existait pas.
--
-- 1. Le Composite devient la variante « Composite 2-3 mm » de Flowcoat SF41
--    (composants inchangés : Hydraseal DPM 0,4 + quartz 0,4-0,9 à 1,
--    Protop 1000 + charge 1,8, SF41 garnissage 0,7). Une demande qui écrit
--    « composite » retient cette variante (`parMotDeVariante`).
-- 2. Variante « Antidérapant quartzé ≈ 1-1,5 mm » : SF41 couche 1 à 0,275
--    (0,25-0,30), quartz 0,6-1,2 (QUARTZ0612, sac 25 kg) saupoudré À REFUS
--    sur la couche fraîche, SF41 finition ≈ 0,8. Le quartz à refus n'a PAS de
--    dosage dans la synthèse : il reste sans consommation (« aucun dosage dans
--    la fiche »), à saisir — on ne l'invente pas.
--
-- Idempotente.
DO $$
DECLARE
  revetement uuid := '687dc0f9-1cb6-47af-bfe9-409a4f15c2c8'; -- Flowcoat SF41 0,5-1 mm
  nouveau uuid;
BEGIN
  UPDATE systemes SET nom = 'Flowcoat SF41', variante = 'Composite 2-3 mm'
  WHERE id = '328a4091-afc3-4b70-9eff-856e26ff1b03' AND nom = 'Flowcoat SF41 Composite';

  IF EXISTS (SELECT 1 FROM systemes WHERE nom = 'Flowcoat SF41' AND variante ILIKE 'Antidérapant%') THEN
    RETURN;
  END IF;

  INSERT INTO systemes (
    user_id, nom, famille, variante, usage, support, description, source_fiche,
    fiche_url, fiche_label, fiche_mention, surface_kit_m2, kit_surface_max_m2, actif
  )
  SELECT
    user_id, 'Flowcoat SF41', famille, 'Antidérapant quartzé ≈ 1-1,5 mm',
    'Zones humides ou grasses : quartz 0,6-1,2 saupoudré à refus, puis finition',
    support,
    'Flowcoat SF41 antidérapant : couche 1 (0,25-0,30 kg/m²), quartz 0,6-1,2 saupoudré à refus sur la couche fraîche, finition SF41 ≈ 0,8 kg/m². Total SF41 ≈ 1,05-1,1 kg/m².',
    'Synthèse Flowcoat SF41 — quatre systèmes (03/12/2026)', NULL, NULL, NULL, NULL, NULL, true
  FROM systemes WHERE id = revetement
  RETURNING id INTO nouveau;

  INSERT INTO systeme_composants (
    systeme_id, ordre, produit_id, libelle, role, consommation, obligatoire, condition, phrase_source, au_kit
  ) VALUES
  (nouveau, 1, 'bf0b5a86-6ba9-4a42-971a-d455457da4de', 'Flowcoat SF41', 'revêtement - couche 1', 0.275, true,
   '0,25-0,30 kg/m²', 'SF41, couche 1 : 0,25-0,30', false),
  (nouveau, 2, '607ade3b-e01d-41e8-ae48-7d7e29eee629', 'Quartz 0,6-1,2 mm', 'saupoudrage', NULL, true,
   'saupoudré à refus sur la couche 1 fraîche — dose à saisir', 'Quartz 0,6-1,2, à refus, sur la couche fraîche', false),
  (nouveau, 3, 'bf0b5a86-6ba9-4a42-971a-d455457da4de', 'Flowcoat SF41', 'finition', 0.8, true,
   '≈ 0,8 kg/m²', 'SF41, finition : ≈ 0,8', false);
END $$;
