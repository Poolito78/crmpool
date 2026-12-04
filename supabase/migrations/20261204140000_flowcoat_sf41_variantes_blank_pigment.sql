-- Flowcoat SF41 : les QUATRE variantes en SF41 BLANK pigmenté — règle du 04/12/2026.
--
-- Suite de `20261204120000` (BC Uni et marquage filmogène) : Filmogène
-- 0,35-0,43, 0,5-1 mm, Antidérapant quartzé et Composite 2-3 mm prennent
-- aussi FLOWCOATSF41B (kit de 14 kg) au lieu de FLOWCOATSF41, et :
--   * pigment standard PIGMENTKG : 1 kg par kit de 14 kg, soit la SOMME des
--     consommations de SF41 du système (toutes couches) ÷ 14 ;
--   * « pigment jaune » facultatif PIGMENT2KG : le double (2 kg par kit).
-- Les deux lignes se placent juste après la dernière couche de SF41 ; les
-- composants suivants (finition antidérapante du Filmogène) reculent de 2.
-- Rôle « revêtement - pigment » : jamais « saupoudrage » (le Composite finit
-- par « saupoudrage et regarnissage »), qui sortirait le pigment d'une couche
-- posée sur une autre (`PREPARE_LE_SUPPORT`).
-- Dose tronquée à 6 décimales (jamais un sachet de trop sur des kits pile).
--
--   0,5-1 mm      : 0,35 + 0,25 = 0,6    → 0,042857 (jaune 0,085714)
--   Antidérapant  : 0,275 + 0,8 = 1,075  → 0,076785 (jaune 0,153571)
--   Composite     : 0,7                  → 0,05     (jaune 0,1)
--   Filmogène     : 0,275 + 0,275 = 0,55 → 0,039285 (jaune 0,078571)
--
-- Idempotente.
DO $$
DECLARE
  sf41 uuid := 'bf0b5a86-6ba9-4a42-971a-d455457da4de';        -- FLOWCOAT SF41 (14 kg)
  sf41_blank uuid := 'da51b6f4-e863-4230-b769-1b70defcdf76';  -- FLOWCOAT SF41 BLANK (14 kg)
  pigment_kg uuid := '41fcb7fd-0277-4c2f-80e3-02106629d11a';  -- PIGMENTKG
  pigment_2kg uuid := 'ecd7be30-0431-48f1-824c-470476ab5f2b'; -- PIGMENT2KG
  s record;
  total numeric;
  dernier int;
BEGIN
  FOR s IN SELECT id FROM systemes WHERE nom = 'Flowcoat SF41' LOOP
    UPDATE systeme_composants
    SET produit_id = sf41_blank,
        libelle = replace(libelle, 'Flowcoat SF41', 'Flowcoat SF41 Blank')
    WHERE systeme_id = s.id AND produit_id = sf41;

    IF EXISTS (SELECT 1 FROM systeme_composants WHERE systeme_id = s.id AND role ILIKE '%pigment%') THEN
      CONTINUE;
    END IF;

    SELECT sum(consommation), max(ordre) INTO total, dernier
    FROM systeme_composants
    WHERE systeme_id = s.id AND produit_id = sf41_blank AND consommation IS NOT NULL;
    IF total IS NULL OR total <= 0 THEN
      CONTINUE;
    END IF;

    UPDATE systeme_composants SET ordre = ordre + 2
    WHERE systeme_id = s.id AND ordre > dernier;

    INSERT INTO systeme_composants (
      systeme_id, ordre, produit_id, libelle, role, consommation, obligatoire, condition, phrase_source, au_kit
    ) VALUES
    (s.id, dernier + 1, pigment_kg, 'Pigment poudre micronisé (1 kg)', 'revêtement - pigment',
     trunc(total / 14, 6), true,
     '1 kg de pigment par kit de 14 kg de SF41 Blank — règle du 04/12/2026',
     'SF41 Blank pigmenté : 1 kg par seau de 14 kg, le double pour le jaune', false),
    (s.id, dernier + 2, pigment_2kg, 'Pigment poudre micronisé (2 kg) — jaune', 'revêtement - pigment jaune',
     trunc(2 * total / 14, 6), false,
     'teinte jaune : 2 kg de pigment par kit de 14 kg de SF41 Blank (le double) — règle du 04/12/2026',
     'SF41 Blank pigmenté : 1 kg par seau de 14 kg, le double pour le jaune', false);
  END LOOP;
END $$;
