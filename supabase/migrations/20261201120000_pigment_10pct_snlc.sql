-- Règles du 01/12/2026 sur le Flowfast 319 Concrete.
--
-- 1. Pigments = 10 % de la résine. Le système « Flowfast 319 Concrete »
--    (migration 20260916120000, tirée de la fiche) dosait 0,2 kg de pigments
--    pour un kit de 5 m² (2,5 kg de résine), soit 8 % : c'était une erreur,
--    comme sur l'étiquette SNLC_1. → 0,25 kg par kit, 0,05 kg/m².
-- 2. Le HDK N20 se dose à 4 g par kg de résine, chez QRM aussi : les poids
--    des sacs SNLC (1,26 / 2,52 / 5,04 / 10,08 kg) sont les bons, et la
--    réserve de la note SNLC10 sur le sac QRM de 10,04 kg tombe.

update systeme_composants sc
   set libelle = 'Pigments standards (0,25 kg)',
       consommation = 0.05,
       conditionnement_kg = 0.25,
       condition = 'un sachet par kit de 5 m² (10 % de la résine — règle du 01/12/2026, la fiche disait 0,2 kg) — aucun article au catalogue'
  from systemes s
 where sc.systeme_id = s.id
   and s.nom = 'Flowfast 319 Concrete'
   and sc.role = 'couche teintée - pigment';

update produits
   set notes = 'Main d''œuvre QRM 6,50 € par sac : tarif QRM 2026 « SNLC 11 », HDK N20 à 4 g par kg de résine '
            || '(règle du 01/12/2026). Forfait préparation de commande QRM : 15 € par commande. '
            || 'Paliers proposés sur la courbe des SNLC existants ((achat + 15 € / qté) × 1,85, arrondi à 0,50 €) — à relire.'
 where reference = 'SNLC10';
