-- SNLC1 : le sac pèse 1,26 kg (étiquette SNLC_1, libellé « SNLC 319 Concrete
-- (1,26 Kg) », composant SNLC1200 à 1,26 kg) ; la fiche portait 1,165 kg, le
-- poids du SNLR-1. Le poids sert au port et au prix au kg.
update produits set poids = 1.26 where reference = 'SNLC1' and poids = 1.165;
