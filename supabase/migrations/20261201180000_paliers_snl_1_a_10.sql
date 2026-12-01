-- Charges SNLR / SNLC : un palier par quantité de 1 à 10 sacs (règle du
-- 01/12/2026). Les paliers déjà saisis sont GARDÉS tels quels ; les
-- quantités manquantes sont complétées par la règle de l'article :
--   * SNLR et petits SNLC : revendeur = (achat + forfait QRM 15 € / qté) × 1,8 ;
--   * SNLC1 / SNLC2 / SNLC5 / SNLC10 (paliers saisis à la main) : la même
--     courbe × 1,85, arrondie à 0,50 € ;
--   * jamais plus cher que le palier précédent (SNLR5 : 5 sacs = 20 €, comme 4) ;
--   * public = revendeur ÷ 0,7 ; achat = celui des paliers existants.
-- Un palier au-delà de 10 (SNLR1 : 20 sacs) est conservé.

with base as (
  select id, paliers_prix,
         (select (e->>'prixAchat')::numeric from jsonb_array_elements(paliers_prix) e
           order by (e->>'qteMin')::numeric limit 1) pa,
         reference in ('SNLC1', 'SNLC2', 'SNLC5', 'SNLC10') manuel
  from produits
  where reference in ('SNLR-025', 'SNLR-05', 'SNLR-1', 'SNLR1', 'SNLR2', 'SNLR5', 'SNLR11',
                      'SNLC-025', 'SNLC-05', 'SNLC-1', 'SNLC1', 'SNLC2', 'SNLC5', 'SNLC10')
),
gen as (
  select b.id, b.pa, q, (ex->>'prixRevendeur')::numeric ex_rev, (ex->>'prixHT')::numeric ex_pub,
         coalesce((ex->>'prixRevendeur')::numeric,
                  case when b.manuel then round((b.pa + 15.0 / q) * 1.85 * 2) / 2
                       else round((b.pa + 15.0 / q) * 1.8, 2) end) rev0
  from base b cross join generate_series(1, 10) q
  left join lateral (select e from jsonb_array_elements(b.paliers_prix) e
                      where (e->>'qteMin')::numeric = q) x(ex) on true
),
fin as (
  select id, pa, q, ex_rev, ex_pub,
         round(min(rev0) over (partition by id order by q rows unbounded preceding), 2) rev
  from gen
),
paliers as (
  select id, jsonb_agg(jsonb_build_object(
           'qteMin', q,
           'prixAchat', pa,
           'prixRevendeur', rev,
           'prixHT', case when ex_rev = rev then ex_pub else round(rev / 0.7, 2) end) order by q) liste
  from fin group by id
)
update produits p
   set paliers_prix = pl.liste || coalesce((select jsonb_agg(e order by (e->>'qteMin')::numeric)
                                              from jsonb_array_elements(p.paliers_prix) e
                                             where (e->>'qteMin')::numeric > 10), '[]'::jsonb),
       prix_vente_maj = now()
  from paliers pl
 where pl.id = p.id;
