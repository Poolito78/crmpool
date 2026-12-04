-- « SYS - Réparation CEMREP MG4 » : mortier à 2,12 kg/m²/mm (04/12/2026,
-- règle donnée par l'utilisateur, la même que pour le mortier fissure).
-- 2,12 × 15 mm = 31,8 kg/m² → 3 180 kg pour 100 m² = 128 sacs de 25 kg
-- (DEV-2026-221 portait 30 kg/m², 120 sacs).
--
-- Idempotente : réécrit la ligne repérée par son produit (VANMG4).
UPDATE devis d
SET lignes = (
  SELECT jsonb_agg(
    CASE e.l->>'produitId'
      WHEN 'd0c299d7-0443-4422-9721-d85e9646f654' THEN e.l || jsonb_build_object(
        'consommation', 31.8, 'quantite', 128,
        'note', '@ 31,8 kg/m² pour 1,5 cm (2,12 kg/m²/mm)')
      ELSE e.l
    END ORDER BY e.ord)
  FROM jsonb_array_elements(d.lignes) WITH ORDINALITY AS e(l, ord)
)
WHERE d.numero = 'SYS - Réparation CEMREP MG4';
