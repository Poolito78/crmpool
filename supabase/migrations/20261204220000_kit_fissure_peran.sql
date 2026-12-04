-- Article KIT « KITFISSUREPERAN » (04/12/2026) : le traitement des fissures
-- Peran à insérer dans un devis (bouton Kit), repris du groupe de
-- DEV-2026-221 / « SYS - Réparation mortier fissure ».
--
-- Saignée 15 × 10 mm, mortier 2,12 kg/m²/mm → 0,318 kg/ml, ratio 1:5 :
--   Peran STC (12 kg)   0,053 kg/ml, 100 ml → 1 kit
--   SNL Filler (25 kg)  0,265 kg/ml, 100 ml → 2 sacs
--   Quartz 0,3-0,8      3 kg/m² saupoudré à refus sur 10 m² → 2 sacs
-- Lignes au ML (`uniteSurface`, `consommationMl`, `surfaceM2` de LigneKit,
-- ajoutés ce jour) ; le quartz reste au m², comme dans le devis.
-- Prix = prix PUBLIC des articles, convention des kits (l'éditeur de kit
-- reprend `prixHT`).
--
-- Forme recopiée de KIT21535C. Idempotente.
DO $$
DECLARE
  kit uuid := '3f1d7c52-9a0e-4b6f-8e21-f155e0a1ce55';
BEGIN
  IF NOT EXISTS (SELECT 1 FROM produits WHERE id = kit) THEN
    INSERT INTO produits
    SELECT (jsonb_populate_record(null::produits, to_jsonb(p) || jsonb_build_object(
      'id', kit,
      'reference', 'KITFISSUREPERAN',
      'code_tarif', null, 'prix_tarif', null, 'source_tarif', null, 'reference_odoo', null,
      'description', 'Kit traitement des fissures Peran STC (saignée 15 × 10 mm, pour 100 ml)',
      'description_variante', null, 'modele_cle', null,
      'categorie', 'ISOMARK / FLOORING / EPOXY',
      'notes', 'Mortier Peran STC + SNL Filler ratio 1:5 à 2,12 kg/m²/mm × saignée 15 × 10 mm = 0,318 kg/ml. Linéaire à saisir sur les deux premières lignes.',
      'lignes_kit', jsonb_build_array(
        jsonb_build_object('produitId', 'e2bcd579-2b89-4f8b-949e-3e80286fa0f0',
          'description', 'Peran STC (12 kg)', 'quantite', 1, 'unite', 'U', 'prixUnitaireHT', 304.61, 'remise', 0,
          'uniteSurface', 'ml', 'surfaceM2', 100, 'consommationMl', 0.053, 'consommation', 0.053,
          'note', 'Peran STC : SNL Filler ratio 1:5 — mortier 2,12 kg/m²/mm × saignée 15 × 10 mm = 0,318 kg/ml, dont 0,053 kg/ml de Peran STC'),
        jsonb_build_object('produitId', '07caa4c0-c3dd-4374-814d-45aca90f7219',
          'description', 'Charge autolissante SNL Filler (25 kg)', 'quantite', 2, 'unite', 'U', 'prixUnitaireHT', 30.66, 'remise', 0,
          'uniteSurface', 'ml', 'surfaceM2', 100, 'consommationMl', 0.265, 'consommation', 0.265,
          'note', 'SNL Filler : 5 parts pour 1 de Peran STC — 0,265 kg/ml'),
        jsonb_build_object('produitId', 'c6b6f9b3-0f76-47fc-8a6a-f7f56baeff6d',
          'description', 'Quartz 0,3- 0,8 (25 kg)', 'quantite', 2, 'unite', 'U', 'prixUnitaireHT', 28.21, 'remise', 0,
          'uniteSurface', 'm2', 'surfaceM2', 10, 'consommation', 3,
          'note', 'Joints saupoudrés à refus pour application du primaire ultérieure, sinon primaire en frais sur frais')
      ),
      'updated_at', now(), 'created_at', now(), 'date_creation', now()
    ))).*
    FROM produits p WHERE p.reference = 'KIT21535C';
  END IF;
END $$;
