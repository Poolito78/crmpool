-- FLOWFAST 107 Primer : 0,5 kg/m² dans les devis modèles qui n'en portaient
-- pas (règle du 02/12/2026). Sans dosage, le primaire partait à 0 seau dans le
-- chiffrage d'un système tiré d'un devis modèle (Flowfast BC UNI 3-5 mm…).
-- Seules les lignes SANS consommation sont touchées : 0,45 (107 & 319 Road),
-- 0,4 (Pavé Mortar 208) et 0,5 déjà posés restent tels quels.
UPDATE devis d
SET lignes = (
  SELECT jsonb_agg(
    CASE
      WHEN l->>'produitId' = (SELECT id::text FROM produits WHERE reference = 'FLOWFAST107')
       AND coalesce((l->>'consommation')::numeric, 0) = 0
      THEN l || '{"consommation": 0.5}'::jsonb
      ELSE l
    END ORDER BY o)
  FROM jsonb_array_elements(d.lignes) WITH ORDINALITY x(l, o)
)
WHERE d.statut = 'système'
  AND EXISTS (
    SELECT 1 FROM jsonb_array_elements(d.lignes) l
    WHERE l->>'produitId' = (SELECT id::text FROM produits WHERE reference = 'FLOWFAST107')
      AND coalesce((l->>'consommation')::numeric, 0) = 0
  );
