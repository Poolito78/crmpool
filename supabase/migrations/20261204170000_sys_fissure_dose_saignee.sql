-- « SYS - Réparation mortier fissure » : dose recalculée au VOLUME de la
-- saignée (04/12/2026, règle donnée par l'utilisateur).
--
-- Le mortier Peran STC + SNL Filler consomme ~2,12 kg/m²/mm, soit 2,12 kg/L.
-- Saignée 15 × 10 mm = 150 mm² de section = 0,15 L/ml → 0,318 kg/ml de
-- mortier, partagés au ratio 1:5 :
--   Peran STC  0,318 / 6     = 0,053 kg/ml → 5,3 kg pour 100 ml = 1 kit de 12 kg
--   SNL Filler 0,318 × 5 / 6 = 0,265 kg/ml → 26,5 kg pour 100 ml = 2 sacs de 25 kg
-- (DEV-2026-221 portait 0,475 + 2,375 = 2,85 kg/ml, ~9× le volume.)
--
-- Idempotente : réécrit les deux lignes repérées par leur produit.
UPDATE devis d
SET lignes = (
  SELECT jsonb_agg(
    CASE e.l->>'produitId'
      WHEN 'e2bcd579-2b89-4f8b-949e-3e80286fa0f0' THEN e.l || jsonb_build_object(
        'consommation', 0.053, 'consommationMl', 0.053, 'quantite', 1,
        'note', 'Peran STC : SNL Filler ratio 1:5 — mortier 2,12 kg/m²/mm × saignée 15 × 10 mm = 0,318 kg/ml, dont 0,053 kg/ml de Peran STC')
      WHEN '07caa4c0-c3dd-4374-814d-45aca90f7219' THEN e.l || jsonb_build_object(
        'consommation', 0.265, 'consommationMl', 0.265, 'quantite', 2,
        'note', 'SNL Filler : 5 parts pour 1 de Peran STC — 0,265 kg/ml')
      ELSE e.l
    END ORDER BY e.ord)
  FROM jsonb_array_elements(d.lignes) WITH ORDINALITY AS e(l, ord)
)
WHERE d.numero = 'SYS - Réparation mortier fissure';
