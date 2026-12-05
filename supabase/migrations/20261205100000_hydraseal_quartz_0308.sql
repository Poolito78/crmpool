-- « SYS - Flowshield BC Uni 4mm (Hydraseal DPM) » : quartz de la couche
-- Hydraseal 1 passé de 0,4-0,8 HN Clair (f50af970) à 0,3-0,8 (c6b6f9b3),
-- 05/12/2026, à la demande de l'utilisateur — comme la fiche récap
-- (FichesSystemes/flowshield-bc-uni-4mm-hydraseal, régénérée le même jour).
-- Même prix (19,75 €), même dose (0,5 kg/m²), note gardée. Idempotente.
UPDATE devis d
SET lignes = (
  SELECT jsonb_agg(
    CASE WHEN e.l->>'produitId' = 'f50af970-3ee8-4343-b283-d74b401b1f3d'
      THEN e.l || jsonb_build_object(
        'produitId', 'c6b6f9b3-0f76-47fc-8a6a-f7f56baeff6d',
        'description', 'Quartz 0,3- 0,8 (25 kg)')
      ELSE e.l
    END ORDER BY e.ord)
  FROM jsonb_array_elements(d.lignes) WITH ORDINALITY AS e(l, ord)
)
WHERE d.id = '07a7247d-1f5e-4c03-972a-4f1b091e485f';
