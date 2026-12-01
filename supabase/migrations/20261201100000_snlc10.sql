-- SNLC10 : sac de charge SNL Concrete de 10,08 kg, pour 20 kg de Flowfast 319
-- (un seau). Le seul format SNLC qui manquait au catalogue : l'étiquette
-- SNLC_10.pdf existait déjà (ISOFLOOR\02 MARKETING\ETIQUETTES\SNLC).
--
-- Même modèle que SNLC1 / SNLC2 / SNLC5 (règle du 01/12/2026) :
--   * composants : SNLC1200 au poids (10,08 kg), main d'œuvre QRM en
--     consommationPct de MOQRM (100 €), forfait de préparation QRM
--     0,15 × MOQRMSNLR5 = 15 € par commande ;
--   * main d'œuvre 6,50 € = tarif QRM 2026 « SNLC 11 » (sac de 10,04 kg chez
--     QRM, 10,08 kg chez nous : 4 g de HDK N20 par kg de résine au lieu de 2)
--     — à confirmer par QRM, la note de la fiche le dit ;
--   * coefficient 3,0748 sur l'achat, comme SNLC5 ; public = revendeur ÷ 0,7 ;
--   * paliers 1 à 8 : les paliers des SNLC existants sont saisis à la main et
--     suivent à peu près (achat + 15 € / qté) × 1,85, arrondi à 0,50 €. C'est
--     cette courbe qui fait ceux de SNLC10 — à relire.
--
-- Idempotente : SNLC10 déjà présent n'est pas touché.

with m as (
  select * from produits where reference = 'SNLC5' limit 1
),
c as (
  select m.*,
         (select id from produits where reference = 'SNLC1200' limit 1) as sac_id,
         round((select prix_achat::numeric * 10.08 / poids::numeric from produits where reference = 'SNLC1200' limit 1) + 6.50, 2) as achat
  from m
)
insert into produits (
  user_id, reference, description, description_detaillee, categorie, catalogue,
  unite, tva, poids, consommation, origine, proprietaire, est_modele, nb_variantes,
  disponible_vente, remise_revendeur,
  prix_achat, prix_revendeur, prix_ht, coefficient, coeff_revendeur,
  prix_achat_maj, prix_vente_maj, date_creation,
  composants, paliers_prix, notes
)
select
  c.user_id, 'SNLC10', 'SNLC 319 Concrete (10,08 Kg)',
  'à mélanger avec 20 kg de Flowfast 319 unpigmented (1 sac pour 20 kg de résine)',
  c.categorie, c.catalogue, c.unite, c.tva, 10.08, c.consommation,
  'crm', 'isosign', true, 1, true, c.remise_revendeur,
  c.achat, round(c.achat * c.coefficient, 2), round(round(c.achat * c.coefficient, 2) / 0.7, 2),
  c.coefficient, c.coefficient,
  now(), now(), date_trunc('day', now()),
  jsonb_build_array(
    jsonb_build_object('produitId', c.sac_id, 'poidsKg', 10.08, 'quantite', 0.0084),
    jsonb_build_object('produitId', (select id from produits where reference = 'MOQRM' limit 1),
                       'quantite', 1, 'baseComposantId', '', 'consommationPct', 6.5),
    jsonb_build_object('produitId', (select id from produits where reference = 'MOQRMSNLR5' limit 1),
                       'quantite', 0.15, 'forfaitCommande', true)
  ),
  (select jsonb_agg(jsonb_build_object(
            'qteMin', q,
            'prixAchat', c.achat,
            'prixRevendeur', round(round((c.achat + 15.0 / q) * 1.85 * 2) / 2, 2),
            'prixHT', round(round((c.achat + 15.0 / q) * 1.85 * 2) / 2 / 0.7, 2)) order by q)
     from generate_series(1, 8) q),
  '⚠️ MAIN D''ŒUVRE QRM 6,50 € PAR SAC — À CONFIRMER PAR LE FABRICANT QRM : tarif QRM 2026 « SNLC 11 » '
  || '(sac de 10,04 kg chez QRM, 10,08 kg ici). Forfait préparation de commande QRM : 15 € par commande. '
  || 'Paliers proposés sur la courbe des SNLC existants ((achat + 15 € / qté) × 1,85, arrondi à 0,50 €) — à relire.'
from c
where not exists (select 1 from produits where reference = 'SNLC10');
