-- Flowcoat SF41 BLANK + pigment par défaut — règle du 04/12/2026.
--
-- Dans Flowshield BC Uni (les deux variantes de primaire) et dans
-- « Marquage sur existant Flowcoat SF41 filmogène », le SF41 se prend en
-- version BLANK (FLOWCOATSF41B, kit de 14 kg), pigmenté à la teinte voulue :
--   * pigment standard : 1 kg par kit de 14 kg (PIGMENTKG), soit la
--     consommation de SF41 ÷ 14 ;
--   * jaune : le double, 2 kg par kit (PIGMENT2KG), composant « pigment
--     jaune » facultatif — il remplace le standard dès que la zone ou la
--     demande est jaune (`composantsPourTeinte`, `optionRetenue`).
-- La dose est écrite en kg/m² (et non en % de la « base ») : dans BC Uni la
-- base des pourcentages serait le Peran STC de la couche d'usure.
--
-- Dose TRONQUÉE à 6 décimales, jamais arrondie au-dessus : 0,0429 au lieu de
-- 1/14 faisait 4 kg de pigment pour 3 kits pile (70 m²).
-- BC Uni : finition 0,75 kg/m² → 0,053571 kg/m² (jaune 0,107142).
-- Marquage SF41 filmogène : 0,6 kg/m² → 0,042857 kg/m² (jaune 0,085714).
--
-- Idempotente.
DO $$
DECLARE
  sf41 uuid := 'bf0b5a86-6ba9-4a42-971a-d455457da4de';        -- FLOWCOAT SF41 (14 kg)
  sf41_blank uuid := 'da51b6f4-e863-4230-b769-1b70defcdf76';  -- FLOWCOAT SF41 BLANK (14 kg)
  pigment_kg uuid := '41fcb7fd-0277-4c2f-80e3-02106629d11a';  -- PIGMENTKG
  pigment_2kg uuid := 'ecd7be30-0431-48f1-824c-470476ab5f2b'; -- PIGMENT2KG
  s record;
  sf41_ligne record;
  prefixe text;
BEGIN
  FOR s IN
    SELECT id, nom FROM systemes
    WHERE nom IN ('Flowshield BC Uni', 'Marquage sur existant Flowcoat SF41 filmogène')
  LOOP
    SELECT * INTO sf41_ligne FROM systeme_composants
    WHERE systeme_id = s.id AND produit_id IN (sf41, sf41_blank)
    ORDER BY ordre DESC LIMIT 1;
    IF sf41_ligne IS NULL OR sf41_ligne.consommation IS NULL THEN
      CONTINUE;
    END IF;

    UPDATE systeme_composants
    SET produit_id = sf41_blank,
        libelle = CASE WHEN s.nom = 'Flowshield BC Uni' THEN 'Flowcoat SF41 Blank'
                       ELSE 'Flowcoat SF41 Blank (2 couches)' END
    WHERE id = sf41_ligne.id;

    IF EXISTS (SELECT 1 FROM systeme_composants WHERE systeme_id = s.id AND role ILIKE '%pigment%') THEN
      CONTINUE;
    END IF;

    prefixe := split_part(sf41_ligne.role, ' - ', 1);

    INSERT INTO systeme_composants (
      systeme_id, ordre, produit_id, libelle, role, consommation, obligatoire, condition, phrase_source, au_kit
    ) VALUES
    (s.id, sf41_ligne.ordre + 1, pigment_kg, 'Pigment poudre micronisé (1 kg)', prefixe || ' - pigment',
     trunc(sf41_ligne.consommation / 14, 6), true,
     '1 kg de pigment par kit de 14 kg de SF41 Blank — règle du 04/12/2026',
     'SF41 Blank pigmenté : 1 kg par seau de 14 kg, le double pour le jaune', false),
    (s.id, sf41_ligne.ordre + 2, pigment_2kg, 'Pigment poudre micronisé (2 kg) — jaune', prefixe || ' - pigment jaune',
     trunc(2 * sf41_ligne.consommation / 14, 6), false,
     'teinte jaune : 2 kg de pigment par kit de 14 kg de SF41 Blank (le double) — règle du 04/12/2026',
     'SF41 Blank pigmenté : 1 kg par seau de 14 kg, le double pour le jaune', false);
  END LOOP;
END $$;

-- Première application (04/12) arrondie à 4 décimales : on retronque.
UPDATE systeme_composants c
SET consommation = trunc(
      (CASE WHEN c.role ILIKE '%pigment jaune%' THEN 2 ELSE 1 END) * sf.consommation / 14, 6)
FROM systeme_composants sf
JOIN systemes s ON s.id = sf.systeme_id
WHERE c.systeme_id = sf.systeme_id
  AND sf.produit_id = 'da51b6f4-e863-4230-b769-1b70defcdf76'
  AND s.nom IN ('Flowshield BC Uni', 'Marquage sur existant Flowcoat SF41 filmogène')
  AND c.produit_id IN ('41fcb7fd-0277-4c2f-80e3-02106629d11a', 'ecd7be30-0431-48f1-824c-470476ab5f2b')
  AND c.role ILIKE '%pigment%';
