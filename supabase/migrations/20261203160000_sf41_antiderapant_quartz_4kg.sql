-- Flowcoat SF41 antidérapant : quartz 0,6-1,2 saupoudré à refus à 4 kg/m²
-- (règle du chargé d'affaires, 03/12/2026). La synthèse ne chiffrait pas la
-- dose « à refus » : le composant était resté sans consommation.
UPDATE systeme_composants c
SET consommation = 4,
    condition = 'saupoudré à refus sur la couche 1 fraîche — 4 kg/m² (règle du 03/12/2026)'
FROM systemes s
WHERE s.id = c.systeme_id
  AND s.nom = 'Flowcoat SF41'
  AND s.variante ILIKE 'Antidérapant%'
  AND c.role = 'saupoudrage';
