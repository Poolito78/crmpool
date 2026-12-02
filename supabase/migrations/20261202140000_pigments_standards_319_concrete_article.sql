-- Pigments standards (0,25 kg) des systèmes Flowfast 319 Concrete et Marquage
-- sur existant : rattachés au sachet PIGMENT025, « Pigment poudre micronisé
-- (0,25 kg) » — même produit, même poids (02/12/2026).
--
-- Sans article, la ligne partait « prix à saisir » et ne pouvait pas porter de
-- teinte : le pigment noir d'une hachure jaune/noir n'avait pas de RAL 9005.
-- Le sachet du catalogue porte les 220 teintes RAL : la ligne prend la sienne.
--
-- Retour arrière : UPDATE systeme_composants SET produit_id = NULL
--   WHERE libelle = 'Pigments standards (0,25 kg)';
UPDATE systeme_composants c
SET produit_id = (SELECT id FROM produits WHERE reference = 'PIGMENT025' LIMIT 1),
    condition = 'un sachet de 0,25 kg (PIGMENT025) par kit de 5 m² — 10 % de la résine, règle du 01/12/2026'
FROM systemes s
WHERE c.systeme_id = s.id
  AND s.nom IN ('Flowfast 319 Concrete', 'Marquage sur existant Flowfast 319 Concrete')
  AND c.libelle = 'Pigments standards (0,25 kg)'
  AND c.produit_id IS NULL
  AND EXISTS (SELECT 1 FROM produits WHERE reference = 'PIGMENT025');
