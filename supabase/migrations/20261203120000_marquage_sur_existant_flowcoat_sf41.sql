-- Marquage sur existant Flowcoat SF41 filmogène — 03/12/2026.
--
-- Règle du chargé d'affaires : sur un sol Flowcoat SF41, le marquage (bandes,
-- hachures, flèches) se chiffre en Flowcoat SF41 filmogène, à 0,6 kg/m²
-- appliqué en DEUX COUCHES de 0,3 kg/m². Ni primaire ni finition
-- antidérapante : le support est déjà revêtu.
--
-- UN SEUL composant à 0,6 kg/m² (et non deux lignes de 0,3) : chaque ligne
-- s'arrondit à son kit de 14 kg — 20 m² en deux lignes commandaient 2 kits
-- (28 kg) pour 12 kg posés. Même choix que le marquage 319 Unpigmented.
-- Article = celui du système « Flowcoat SF41 » filmogène (FLOWCOATSF41, 14 kg).
-- Fiche = la fiche filmogène 0,35-0,43 mm.
--
-- Idempotente : rien n'est fait si le système existe déjà.
DO $$
DECLARE
  source uuid := '6f594755-a9f3-4009-95e5-1a65cb21ce7a'; -- Flowcoat SF41, filmogène 0,35-0,43 mm
  nouveau uuid;
BEGIN
  IF EXISTS (SELECT 1 FROM systemes WHERE nom = 'Marquage sur existant Flowcoat SF41 filmogène') THEN
    RETURN;
  END IF;

  INSERT INTO systemes (
    user_id, nom, famille, variante, usage, support, description, source_fiche,
    fiche_url, fiche_label, fiche_mention, surface_kit_m2, kit_surface_max_m2, actif
  )
  SELECT
    user_id, 'Marquage sur existant Flowcoat SF41 filmogène', famille, 'Deux couches de 0,3 kg/m² (0,6 kg/m²)',
    'Marquage en bande sur revêtement existant',
    'Revêtement résine existant (marquage sur résine) : ni primaire ni saupoudrage.',
    'Marquage en Flowcoat SF41 filmogène sur un sol déjà revêtu : 0,6 kg/m² appliqué en deux couches de 0,3 kg/m².',
    source_fiche, fiche_url, fiche_label, fiche_mention, NULL, NULL, true
  FROM systemes WHERE id = source
  RETURNING id INTO nouveau;

  INSERT INTO systeme_composants (
    systeme_id, ordre, produit_id, libelle, role, consommation, obligatoire, condition, phrase_source, au_kit
  ) VALUES
  (nouveau, 1, 'bf0b5a86-6ba9-4a42-971a-d455457da4de', 'Flowcoat SF41 (2 couches)',
   'revêtement - 2 couches', 0.6, true,
   'deux couches de 0,3 kg/m²',
   'Marquage en Flowcoat SF41 filmogène à 0,6 kg/m² en deux couches de 0,3 (règle du 03/12/2026)',
   false);
END $$;
