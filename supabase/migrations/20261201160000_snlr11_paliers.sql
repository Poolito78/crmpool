-- SNLR11 : paliers recalculés comme SNLR2 (règle du 01/12/2026).
-- Ils valaient « < 2 sacs 31 € · 2 sacs 36 € · 4 sacs 32 € » au revendeur :
-- un sac seul revenait moins cher que deux.
--   * revendeur = (achat + forfait QRM 15 € / qté) × 1,8, public = ÷ 0,7 ;
--   * paliers 1 / 5 / 10 ; prix de base = achat × 1,8 (coefficient 1,8).
-- L'achat (14,30 € : SNLR775 au prorata + main d'œuvre QRM 8 €) ne change pas.

update produits p set
  prix_revendeur  = round(p.prix_achat * 1.8, 2),
  prix_ht         = round(round(p.prix_achat * 1.8, 2) / 0.7, 2),
  coefficient     = round(round(p.prix_achat * 1.8, 2) / p.prix_achat, 4),
  coeff_revendeur = round(round(p.prix_achat * 1.8, 2) / p.prix_achat, 4),
  prix_vente_maj  = now(),
  paliers_prix = (
    select jsonb_agg(jsonb_build_object(
             'qteMin', q,
             'prixAchat', p.prix_achat,
             'prixRevendeur', round((p.prix_achat + 15.0 / q) * 1.8, 2),
             'prixHT', round(round((p.prix_achat + 15.0 / q) * 1.8, 2) / 0.7, 2)) order by q)
    from unnest(array[1, 5, 10]) q
  )
where p.reference = 'SNLR11';
