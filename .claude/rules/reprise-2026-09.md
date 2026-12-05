# Reprise — travaux de septembre 2026

Ce que la session du 6-9 septembre 2026 a établi, pour qu'une session neuve
n'ait pas à le redécouvrir. Tout ce qui suit est **en production**.

⚠️ `.claude/session-handoff.md` date du **23 mai 2026** : ses « migrations en
attente » sont appliquées depuis longtemps. Ne pas s'y fier sans vérifier.

## La désignation d'un article

`produits.description` porte la désignation du **modèle** — « IS KC1 » pour les
douze déclinaisons de KC1. Elle ne dit jamais ce qu'on vend.
`produits.description_variante` porte celle de la **déclinaison**, importée
d'Odoo (« KC1 800 600 C1 BRUT (MARCO POLO) »).

**Un seul point de vérité : `designationProduit(p)`** dans `store.ts`. Elle rend
la déclinaison quand elle existe, le modèle sinon, efface les parenthèses vides
qu'Odoo laisse, et **rapatrie ce que le modèle annonce après un `+`** — sans
quoi « IS KD22A **+ PA** » perdait sa pointe amovible. Y passent : le sélecteur
d'article, la ligne de devis, la colonne Description de la page Produits, et le
référentiel envoyé au rapprochement. Ne jamais lire `p.description` directement
pour afficher ou nommer une ligne.

⚠️ **Le champ Odoo est `variant_description_sale`, PAS `name`** — `name` est la
colonne « Nom » de l'écran Odoo et vaut « IS A11 », comme chez nous. Une
première version de l'import s'y est trompée et a versé 5 616 fois la
désignation du modèle. Détails dans le doc projet `claude/designations-odoo.md`.

## La ligne de devis prend le nom de l'article

Dès qu'un article est retenu, **sa désignation fait foi**, pas le texte du
document client (« mât 1.50M », « plot PVC »). Ordre de priorité : libellé
corrigé à la main > désignation de l'article > texte du document. Une ligne
sans article garde le texte du document, où il EST l'information.

À l'ouverture d'un devis, une ligne dont le libellé est **exactement** la
désignation du modèle reprend celle de la déclinaison. L'égalité exacte est le
garde-fou : elle prouve que le libellé a été posé automatiquement et jamais
retouché.

## La recherche d'article

- **Mot à mot**, le point vaut l'espace : « A13A 700 » doit trouver
  `A13A.700.C1.BTR.IS.BRUT`. Un seul `includes` sur la saisie entière ne
  trouvait rien.
- **La vue « modèles » tombe dès qu'un mot est tapé** : le modèle des A13A est
  A13A.500, sa référence ne porte pas « 700 ». Chercher, c'est chercher partout.
- **BRUT devant les laquées** à rang égal, tant qu'aucun mot ne nomme un RAL
  (un mot qui commence par L, ou « BRUT »). Attention : « A11 **1000** » demande
  une cote, pas le laquage L1000.
- Les seaux de résultats sont plafonnés **séparément** : plafonner avant de
  trier ferait disparaître les BRUT quand assez de laquées les précèdent.
- ⚠️ **Un code IISR nommé en tête retient l'article local d'office**
  (`codesEnTete`, `rapprochementArticle.ts`) : « B1 sens interdit » restait
  « à choisir » alors qu'Odoo trouvait B1.650.C2.BTR.IS.BRUT. Code écrit
  exactement comme le premier segment de la référence (B1, jamais B14), dans
  les trois premiers mots significatifs ; la variante suit ensuite l'écran.
  Un code en fin de phrase (« au style des panneaux KC1 ») reste proposé.
  « J 4 » se recolle en « J4 » (seulement si c'est un code du catalogue), un
  code se reconnaît aussi avant le `#` (J4#1CHEVRON), et « N flèche(s) »
  départage les familles N CHEVRON(S). À égalité, le plus petit format.
- ⚠️ **Un mot en L d'une demande n'est pas un RAL** (`buildFunnel`) :
  « B14 **limitation** de vitesse » exigeait une finition « LIMITATION », ne
  trouvait rien et laissait le B14 450 C1. Ne contraint que L + chiffre, BRUT,
  ou une finition réellement portée par une variante.
- ⚠️ **Code tronqué « B6- »** (`normaliserCodes`, `tarifPanneaux.ts`) : le
  catalogue n'a pas de B6 seul. Règle métier : avec M6i → **B6D** ; sinon
  « arrêt et stationnement interdits » → B6D, « stationnement interdit » →
  B6A1 ; sinon rien. Appliqué dans `texteDemande` (calcul), pas au champ
  affiché. Le panneau part au devis et le M6I en ligne panonceau dessous.
- Le sélecteur reçoit le catalogue **entier** par `produits` et la
  pré-sélection par `suggestions`. Ne jamais borner `produits` aux candidats
  d'un rapprochement : la recherche manuelle devient aveugle.

## La proposition Odoo retenue d'office : ISOSIGN d'abord

Odoo mélange sous un même code les articles **ISOSIGN** (« IS AB4 », segment
`.IS.` dans la référence) et ceux de **Sud Ouest Signalisation** (« SO AB4 »,
`AB4.600.C2.BRUT`, sans `.IS.`). Les SO ne se prennent **jamais par défaut** :
`variantesParDefaut` (`variantFunnel.ts`) écarte tout ce qui n'est pas
ISOSIGN dès qu'une variante ISOSIGN existe (`estIsosign`), sauf si la demande
nomme SO. Sans variante ISOSIGN, les SO restent proposés plutôt qu'une ligne
sans prix. Le choix à la main reste libre.

⚠️ **La règle vaut aussi pour l'article LOCAL retenu d'office** (tag,
rapprochement) : un tag « cédez passage » appris sur AB3A.700.C1 retenait le C1
avec Classe 2 à l'écran. `varianteSelonDemande` le ramène à la variante
conforme (classe, gamme, IS), et une proposition Odoo retenue d'office se
réévalue quand la classe change. Seul un clic fige le choix.

## Les brides

**Une bride par rail.** Le nombre de rails se lit dans
`railsPanneaux.donnees.ts` — table du catalogue, famille par famille et taille
par taille. `compterBrides` (`bridesDevis.ts`) l'applique aux lignes du devis ;
un encart sous les lignes donne le total.

**On n'invente jamais un nombre de rails** : famille ou cote absente de la
table → « à vérifier », hors du total. Un rail en trop se facture au client, un
rail en moins manque sur le chantier. Voir `claude/brides-et-rails.md`.

## L'ensemble de police est une somme d'options (septembre 2026)

Un panneau de police ne part plus seul au devis. L'encart de tarif de
`AnalyseDocumentDialog` porte, **une case par ligne**, le support et les
fixations ; seul ce qui est coché part au devis, et le total de l'écran ne
compte que cela — il annonçait 91,33 € pour une ligne qui en facturait 36,01.

- **Un seul calcul** : `ensembleDeLigne(i)` sert l'affichage ET
  `handleCreerDevis`. Deux calculs finiraient par se contredire.
- **La section commande la fixation** : sélecteur unique pour toute l'affaire
  (`sectionSupport`), et `fixationDeSection` (`bridesDevis.ts`) en déduit
  l'article — collier galvanisé sur Ø60, bride acier sur les profils carrés,
  collier alu sur les tubes. Les cases « tous les supports » / « toutes les
  fixations » cochent d'un geste.
- **Les fixations se comptent par les rails**, jamais « une par élément porté »
  comme le faisait `supportPour`. La fonction ne les compte plus du tout :
  `fixationsPour` s'en charge, et une cote hors table se signale au lieu de se
  deviner — la case reste alors hors de portée.
- ⚠️ **AUCUN PANONCEAU N'EST PROPOSÉ.** Un M9z partait d'office sous chaque
  panneau : il s'affichait, mais surtout il allongeait le mât de sa hauteur et
  ajoutait un rail, donc une bride — un « AB4 STOP » seul annonçait un mât de
  3,50 m et trois colliers pour un ensemble qui n'en demande que deux.
  `ensembleDeLigne` ne retient donc un panonceau **que si le client en nomme
  un**, de deux façons :
  - **sur la ligne du panneau** — « AB3a+M9c Cédez le passage »
    (`panonceauDansTexte`, qui cherche après le code du panneau) : la ligne ne
    désigne que le panneau, le panonceau a donc sa **case, cochée par défaut**
    (`d{i}:pano`, clé absente = coché) et part en ligne sous le panneau.
    ⚠️ **Décoché = le client n'en veut pas du tout** : il sort du devis, mais
    AUSSI de la hauteur du mât et du compte des brides (`panonceauPose`) ;
  - **à la ligne suivante** : il y a déjà sa ligne au devis (le reprendre le
    facturerait deux fois) et ne paraît à l'encart, en gris, que parce qu'il
    pèse sur le mât et sur les brides.
- ⚠️ **Une ligne chiffrée à la grille part SOUS SA RÉFÉRENCE, pas en négoce.**
  Panonceau d'option et panneau sans article partaient en ligne libre, sans
  référence : Odoo les créait en « GE NEGOCE ISO » (devis AF037419). La
  référence se déduit du chiffrage — `M9C.350.150.C1.BTR.IS.BRUT`, code,
  cotes, classe, BTR, IS, BRUT — et `articlePolice` ne la retient **que si
  l'article existe au catalogue** (une référence fabriquée se ferait
  rapprocher d'une voisine chez Odoo). Le panneau sans article part au prix de
  la grille, plus à 0 €. Et la recherche Odoo du panneau retire le panonceau
  accolé (« AB3a+M9c ») qui la brouillait.
- **`PANO_CLASS` se lit sans casse** : la table écrit « M4c », la lecture d'une
  demande rend « M4C » ; toute classe fixe était ratée.
- ⚠️ **Sous un AB3a, la page du catalogue l'emporte sur la table de groupe**
  (`PANO_PAR_PANNEAU`) : M9c 350x150 en P (et non 500x150), M5a 500x500 en N.
  Le panonceau prend la **classe de rétroréflexion du panneau** : classe 2 par
  défaut sur les AB, classe 1 si le client la demande — c'est le sélecteur de
  classe commun, la classe n'est pas lue dans le texte de la ligne.
- **`SUP_SECT` est troué** (pas de 2 m ni de 3 m en 80×40, rien au-delà de 4 m
  en alu) : une longueur absente se prolonge depuis la plus proche inférieure au
  mètre linéaire du tarif, et l'écran l'annonce. Vérifié : 1,5 m + 1 × 6,95
  donne 18,60 là où le tarif porte 18,58.

### La hauteur sous panneau

2,10 m et 0,50 m d'ancrage partout, **sauf en pose basse**. Les chevrons B21 et
les balises J5 bordent l'obstacle qu'ils signalent : `estPoseBasse` les
reconnaît, la hauteur sous panneau y vaut par défaut **la hauteur du panneau**
— un B21a de 650 se pose à 650 mm, un J5 de 500 à 500 mm — et un sélecteur
permet de revenir à 2,10 m ou de saisir la valeur du terrain.

⚠️ **Le J5 n'a aucune grille dans `TARIFS`** et `codeDansTexte` ne le reconnaît
pas : la règle l'attend, mais il n'atteint pas encore le chiffrage. C'est
voulu — on ne lui invente pas un prix de triangle.

## Les systèmes résine : petits mélanges et fiches du dossier (16 sept.)

- **Flowfast 319 Concrete** est en base (migration `20260916120000`), tiré de
  `Fiches système\Flowfast 319 Concrete`. Couche teintée en **kits de 5 m²**
  (319 Unp. 2,5 kg + SNL Concrete 1,255 kg + pigments 0,2 kg) :
  `systemes.surface_kit_m2` / `kit_surface_max_m2` (50),
  `systeme_composants.au_kit` / `conditionnement_kg`. Une **bande** (largeur
  ≤ 0,15 m) passe toujours en kits ; une surface pleine au-delà de 50 m²
  revient au kilo (`kitsPour`).
- **La surface d'un tracé se calcule** (`traceDansTexte`) : « 0,10 m de largeur
  x 965 ml » → 96,5 m². Une **flèche** se chiffre à sa surface peinte
  (`surfaceFleche`) : 0,123 m² pour 1 400 mm, au carré de la longueur —
  **0,56 m² pour 3 m** (règle du chargé d'affaires). Le **logo piéton**
  aussi (`PICTOGRAMMES`) : 0,129 m² pour 1 000 mm de haut. Un logo absent de
  la table reste compté au rectangle (maximum).
- ⚠️ SNL Concrete 1,255 kg et pigments 0,2 kg **n'ont pas d'article** : lignes
  libres sans prix. `SNLC2` (SNLC 319 Concrete 2,51 kg, ISOMARK) **n'existe
  pas chez Odoo** : sa `reference_odoo` valait à tort SNLR1 (le SNL 319
  **Road**) et l'envoi l'y rattachait — remise à NULL le 17/09, la ligne part
  en NEG.SH.ISO.
- **Système nommé mais absent de la base** (`ressembleASysteme`) : la table est
  relue, puis `SystemeIntrouvable` cherche la fiche dans le dossier (choisi une
  fois, droit mémorisé en IndexedDB), la fait lire par Gemini, montre les
  dosages à relire, et n'enregistre qu'au clic.
- **Système nommé une fois pour tout le document** (`systemeDocument`,
  `AnalyseDocumentDialog`) : « un système Flowfast 319 Concrete : » puis des
  lignes « Ligne jaune 0,10 m de largeur » (la lecture range les 965 ml dans
  la QUANTITÉ). Les lignes de tracé deviennent des ZONES (`zoneDeDemande`) et
  le chantier se chiffre en un bloc (`chiffrerZones`) : composants communs
  additionnés puis mis en seaux, un pigment par teinte, le jaune avec le sien.
  Au devis : en-tête, note des zones, composants — portés par la 1re zone.

## Le négoce Odoo dépend de la gamme (17 sept.)

Un article **ISOMARK / ISOFLOOR** absent d'Odoo part en **NEG.SH.ISO**, le
reste en NEG.ISO. `codeNegoce` (`odooSync.ts`) lit la gamme sur l'article
(catalogue, catégorie « ISOMARK /… », `niveauGamme`), à défaut sur
`LigneDevis.gamme` — que l'analyse pose à « ISOFLOOR » sur les composants de
système sans article. La ligne envoyée porte `negoce` ; `odoo-devis`, le pont
et le script console résolvent chaque code, et retombent sur NEG.ISO si le
code manque chez Odoo (`rapport.negoceIntrouvable`).
**Déployé** (odoo-devis version 6, 28/09).

## L'export Odoo et la référence manquante (18 sept.)

Le devis partait avec la moitié de ses lignes en **GE NEGOCE SH ISO** alors
qu'Odoo porte les articles. Cause : les articles du **catalogue métier
ISOFLOOR** — `FLOWFAST319`, `QUARTZ0308`, `SNLFILLER`, `FLOWFAST107`,
`PIGMENTKG` — n'ont **pas de `reference_odoo`** (142 articles sur 22 726 ;
25 des 45 articles employés par les systèmes). L'export envoie alors la
référence MonCRM, qu'Odoo ne connaît pas, et `resoudreArticles` doit deviner.

⚠️ **ET IL DEVINAIT MAL.** `FLOWFAST107` — « FLOWFAST 107 Primer (20 kg) » —
se rapprochait à 92 % de `FLOWFASTF107`, « FLOWFAST 107 CERAMIC PRIMER
(**180KG**) » : treize unités commandées faisaient 2 340 kg au lieu de 260, et
rien ne le disait. Odoo porte pourtant `FLOWFASTPRIMER107.20` en 20 kg.

- **`conditionnementCompatible`** (`odoo-devis`) : quand les DEUX libellés
  annoncent un conditionnement et qu'ils diffèrent, le candidat est écarté —
  passes 3 et 4 seulement, un code exact fait toujours foi. Effet mesuré : le
  fût de 180 kg est refusé, et `FLOWFAST319` **se résout enfin** en
  `FLOWFAST31920` (100 %), le jumeau de 10 kg qui le bloquait à 97 % étant
  maintenant hors course.
- **`rapport.aRattacher`** : ce qui reste orphelin remonte avec les candidats
  Odoo nommés, et l'écran du devis propose « Retenir FLOWFASTPRIMER107.20 ».
  Le clic écrit `referenceOdoo` sur l'article : l'envoi suivant le trouve par
  code exact. Un candidat écarté au conditionnement s'affiche barré, sans
  bouton — on ne le retient pas d'un geste distrait.
- ⚠️ **On ne devine toujours pas à la place de l'utilisateur.** Un candidat
  sous le seuil est proposé, jamais retenu. C'est la règle de la maison : un
  rail en trop se facture, un rail en moins manque au chantier.
- **Déployé** (odoo-devis version 6, 28/09) : le rapport porte `aRattacher`.
- ⚠️ Les helpers `conditionnement` / `conditionnementCompatible` vivent dans
  la fonction Edge : **vitest ne les couvre pas** (`include: src/**`). Ils ont
  été vérifiés sur les vraies données du catalogue.

## EB10 / EB20 : des panneaux directionnels P50 (26 sept.)

Un panneau d'agglomération part en DR50 et se fixe comme un Lapérouse P50 :
`colliersAgglo` (`AnalyseDocumentDialog`) ajoute, case cochée par défaut, les
fixations `fixationsP50` (`bridesDevis.ts`) — 1 par rail et par support, rails
de `railsLaperouse`, référence d'après la section de l'affaire (Ø76 alu →
CO76SFP50, 80×80 → BR8080SFP50…), prix de la grille du niveau. Nombre de
supports saisissable (1 par défaut).

## odoo-prix : la Variant Sale Description (26 sept.)

La désignation renvoyée par `odoo-prix` est la **Variant Sale Description**
(« DF50 1000 250 C1 50 O BRUT FLECHE LAPEROUSE P50 »), champ retrouvé par son
libellé (`champDescriptionVariante`, un `fields_get` par instance, `null` en
cas d'échec → repli sur `display_name`). Avant, l'`Article` construit depuis
la lecture Odoo perdait `display_name` et la réponse de prix rendait le nom du
modèle (« IS DF [P50] »).
⚠️ **À déployer** : `.\deploy-function.ps1 odoo-prix`.

## Plans directionnels : les DV de position (27 sept.)

DV12, DV21a/b, DV43a/b, DV44, DV61 (« Dv21b 600x100 » chez Kadri) ne sont
pas des Lapérouse P50 : profil P25, deux finitions qui sont des GAMMES
comme Lapérouse ou Vasco, réglées sur la gamme Kadri qui les porte
(« MICROSERT CL1 », `gammeProposee` / `gammeDuPanneau`) — **bords pliés par défaut**
(modèle Odoo `IS BPSP`, référence LUE dans `VARIANTES_BPSP` : deux sans
`.ST`, quatre absentes) ou **Champlain** `DR25.l.h.Cn.25.IS.BRUT` (grille,
pas de 100 de haut). Colliers `CO{Ø}SFP25`, **2 rails** par panneau en
Champlain comme en bords pliés (confirmé le 27/09). BPSP n'est dans aucun
contrat cadre : Odoo le tarife à la liste de prix du client — **c'est voulu** (ATS 43,30 € là où le
catalogue R4 dit 34,71 €).

## Pavés à coller ISOMARK : un système au m² (28 sept.)

Demande EMPREINTE SIGNA « Pavé rustique 15×20 jaune clair avec la colle et la
silice pour les joints » : aucun système reconnu, et Odoo retenait d'office un
POCHOIR à 19,20 €. Migration `20260928100000` :

- **Système « Pavés à coller »**, variantes 10x10 / 15x15 / 15x20 (les formats
  du tarif ; le 10x20 est chez Odoo mais pas au tarif — pas proposé). Pavés
  **au m²** (`systeme_composants.unite = 'm2'` : la quantité est la surface,
  jamais convertie en contenants), **un article par tranche de surface**
  (`surface_min_m2` exclue / `surface_max_m2` incluse : < 30, 31-100, 101-300 ;
  > 300 = ligne sans article, « nous consulter »). La tranche se lit sur le
  chantier entier dans `chiffrerZones`. Colle **Eclipse** (ECLIPSE25) à
  **5 kg/m²** par défaut (le tarif dit 4), en seaux de 25 kg. **Silice
  par défaut = QUARTZGRI0.7-1.3** (quartz gris clair 0,7-1,3, sac 25 kg,
  acheté chez URBADECCO sous sa propre référence — règle du 28/09, migration
  `20260928120000`), à ½ sac par seau : facultative, **cochée d'office quand
  la demande nomme son rôle** (`composantDemande`). L'article `SILICE0409`
  (0,4/0,9 du tarif, créé le 28/09) n'est plus employé par le système.
- **Client retrouvé par la personne** (`clientsParPersonne`) : même partie
  personnelle d'adresse (`martialmarliere@gorez.fr` ↔
  `martialmarliere@empreintesignalisation.fr`) ou prénom + nom d'un contact
  cités dans le mail — entre l'adresse exacte et le domaine. Et **après la
  réponse d'Odoo** : si aucun client n'est retenu, le contact Odoo
  présélectionné et la fiche Odoo sont cherchés au fichier de la même façon
  (réponse unique seulement, jamais par-dessus un choix).
- **Note sous les pavés** (`precisionDemande`, `noteSysteme`) : l'aspect et la
  teinte du client (« Pavé rustique couleur Jaune clair ») partent en ligne
  de texte sous le premier composant vendu au m² ; champ modifiable à l'écran.
- **Des mètres linéaires ne sont pas des m²** (`lineaireDeDemande`,
  `surfaceDepuisLineaire`, `lineaireDeLigne`) : « 22 ml » de pavés 15×20 se
  chiffre en bande sur le plus petit côté du format, 22 × 0,15 = 3,3 m². L'unité
  vient de la lecture (`LigneAnalysee.unite`, ajoutée au prompt), à défaut du
  texte de la ligne ou du document (« 22ml »). Sans format lisible, rien n'est
  converti ; un tracé ou une surface écrite gardent leur calcul.
- **ADR** (`produits.adr`, case « Matière dangereuse (ADR) » de la fiche,
  migration `20260928160000`, cochée sur ECLIPSE25 / ECLIPSE) : un envoi
  ISOMARK H2 qui en contient se paie à la **grille au poids, sans franco**
  (règle du 28/09 ; le tarif dit « franco 1 000 € hors ADR »). Sans ADR, le
  forfait H2 reste de 51 €.
- **Le poids de la fiche passe avant le libellé** (`LigneGamme.poidsUnitaire`,
  `poidsUnitaireDe`) : pour des pavés au m², `produits.poids` = poids d'un m².
  Le bloc système affiche le poids de l'envoi et nomme ce qui n'en a pas ;
  le port affiche son poids. Les PAVPREF pèsent **8 kg/m²** (règle du 28/09, migration `20260928170000`).
- **Coût chantier : une ligne au m² se compte au m²** (`coutChantier`,
  `DevisPreview`) : les pavés (conso « 1 m²/m² ») étaient divisés par leur
  poids — DEV-2026-112 annonçait 31,55 €/m² pour 73,11.
- **Le port part sous son mode d'expédition Odoo** (`modeExpeditionSH`,
  `devis.frais_port_libelle`, migration `20260928180000`) : un envoi unique
  payé à la tranche de poids porte « FRAIS DE PORT SH DE 26 A 100KG » (1-25,
  26-100, 101-700, > 700), et `odoo-devis` retrouve l'article de ce nom
  (PORTSH100) au lieu du générique. Forfait, franco ou plusieurs expéditions
  payantes : port générique. **Déployé** (odoo-devis version 6, 28/09).
  Le script console n'en tient pas compte. Depuis la version 8, le nom se
  cherche d'abord dans les **modes d'expédition** (`delivery.carrier`) : son
  article fait la ligne (`is_delivery`), et il devient le transporteur du
  devis ; l'article du même nom n'est plus que le repli.
  ⚠️ **Lu en `lang: fr_FR`** (version 10) : le nom d'un `delivery.carrier`
  est traduit — sans langue, les quatre modes SH s'appellent « Transport » et
  leur article « PORTSH100 ». Vérifié par `sonde: "port"` (lecture seule) :
  modes 9/10/11/12 → PORTSH25/100/700/701, société 13.
- **Le port des gammes compte les composants d'un système** (`transport`,
  `composantAuPort`) : une ligne système ne retient aucun article et était
  sautée — « Pavés à coller », tout en ISOMARK H2, partait sans les 51 € de
  port H2. Chaque composant rattaché à un article rejoint le sac de sa gamme
  (ISOMARK H1/H2, ISOFLOOR, sinon ISOSIGN), système de ligne comme système
  du document.
- **Pavés commandés au m² entier, coût chantier à la surface posée** (règle
  du 28/09) : 3,3 m² posés → 4 m² au devis (`m2Commandes`, `systemes.ts`) ;
  `quantiteKg` et `LigneDevis.surfaceM2` gardent 3,3, que `coutChantier`
  (`m2Consommes`) et `DevisPreview` comptent. `calcQuantiteSurface`
  (`Devis.tsx`) traite une ligne en m² en m²/m², jamais au poids.
- ⚠️ **Le devis ne re-tarife plus un article ISOMARK / ISOFLOOR au prix
  revendeur de la fiche** (recopié d'Odoo, faux sur les pavés) : passer
  DEV-2026-114 en R4 remettait les pavés à 67,87 € et l'Eclipse à 141,99 €.
  `prixDeBase` applique `prixGamme` (`remiseGammes.ts`), la règle de
  l'analyse. ⚠️ **Revue le 14/10** : base = **prix public de la FICHE**, jamais
  `prixTarif` ; remise saisie sur la fiche client → public − remise ; client
  revendeur sans remise → remise de gamme ; sinon **prix public** (SPIE :
  FLOWFASTF1 à 130,36 €, et non 79,22 € = 30 % d'un `prixTarif` de 113,17 €).
- **Le port partait en [PORT] générique** depuis le devis ouvert :
  `preparerOdoo` reconstruisait le devis sans `fraisPortLibelle`. Corrigé.
- **L'assistante de la fiche client suit le devis Odoo** (`odoo-devis`) :
  l'écran d'Odoo la remplit par un onchange que la création par l'API ne
  déclenche pas. Les champs many2one libellés « assistant(e) » du devis et
  de la fiche société sont appariés (même libellé et relation, sinon le seul
  de même relation) et recopiés ; `rapport.assistante` dit ce qui a été vu.
  **Déployé** (odoo-devis version 7, 28/09).
- La fonction Odoo « (Vide) » n'est pas une fonction : filtrée à la lecture
  des contacts (3 fiches nettoyées en base le 28/09).
- ⚠️ **LES PRIX ODOO DES PAVÉS SONT FAUX, LE TARIF FAIT FOI.** Le public Odoo
  est divisé deux fois par 0,7 (96,96 € pour 47,50 € applicateur), > 300 m² à
  1,41 €, ECLIPSE25 à 202,84 € pour 99,50 €. Le tarif applicateur du
  15/07/2026 est rangé en **`prix_tarif` = tarif ÷ 0,7** (le public), que
  `prixDetail` lisait avant `prix_ht`. ⚠️ **Plus depuis le 14/10** : le prix
  de la fiche fait foi, et les 9 fiches PAVPREF ont reçu leur `prix_tarif`
  en `prix_ht`, daté du jour (migration `20261014160000`) — le prix le plus
  récent l'emporte sur la synchro Odoo.
- **Reconnaissance** : `rapprocherSysteme` compare des **radicaux** (« pavé »
  = « Pavés », « colle » = « coller ») et **le format choisit la variante**
  (« 15×20 », « 15 x 20 »).
- **Système choisi à la main après l'analyse** : lien « chiffrer en
  système… » sous chaque ligne de demande (`systemeManuel`, `systemeImpose`) ;
  « aucun — chiffrer en article » annule une reconnaissance.
- Teintes standard : sable, rouge brun, gris. « Jaune clair » n'y est pas —
  à valider avec ISOMARK (BAT), le système ne le dit que dans sa description.

## CA Odoo : Flooring & Quartz hors FM (11 oct.)

`ca-refresh` (`extraireFlooringQuartz`) publie `summary.flooring_quartz` : le
CA de **tous les commerciaux** par mois, ISOFLOOR / quartz & granit, moins la
part de François MOUHOT = **hors FM** (national hors IDF Nord). Affiché sous
le réalisé mensuel de la tuile CA Odoo, et onglet « CA ISOFLOOR » de l'export
Excel du site `ca-mouhot`.
⚠️ **Le périmètre est le favori Odoo « Analyse des factures Flooring&Quartz »,
relu dans `ir.filters`**, jamais une liste de catégories : les quartz et
granits sont en « ISOMARK / H2 » avec les BAO GRANITE. Favori introuvable
(privé à un autre compte que celui de l'API) ou domaine dynamique → erreur
affichée, aucun chiffre.
**Déployé** (ca-refresh version 6, 11/10). Bouton « Actualiser » dans la
tuile CA Odoo du CRM (`actualiserCaOdoo`, `caOdoo.ts`).
⚠️ Factures et avoirs CLIENTS seulement (`move_type`) : le favori ne porte
pas ce filtre, et les factures fournisseurs entraient en négatif.
**CA du jour** (15 oct., `summary.jour`, `commandesDuJour`) : facturé daté du
jour + commandes CONFIRMÉES du jour (`date_order` = instant de confirmation,
UTC → trié en heure de Paris), portefeuille FM. Photo à l'actualisation :
l'écran signale une photo d'un autre jour. **À déployer** :
`.\deploy-function.ps1 ca-refresh`.

**Rémunération variable FM** (23 nov., `remunerationFM.ts`) : CA ISOSIGN ×
0,5 % + CA ISOMARK × 1 % (réalisé mensuel du portefeuille FM) + Flooring
national hors FM × **1 %** (2 % jusqu'au 23/11). Encart dans la tuile CA Odoo
(total du dernier mois complet à l'arrêté) et onglet « Rémunération FM » de
l'export, en formules lisant les taux de la colonne F.

## Relance des devis (12 oct.)

`relanceDevis.ts` + `RelanceDevisDialogs.tsx` (migration `20261012100000`) :
`devis.relances` (jsonb `[{date, mode: 'email'|'tel', note}]`) et
`devis.date_relance` (prochaine relance SAISIE ; absente = 7 j après la
dernière relance ou l'envoi, et **jamais avant 30 j avant la date de
réalisation** — règle du 12/10). Modifiable sur la carte, dans le devis
ouvert et au CRM (`DateRelanceInput`, « ↺ » revient au calcul) ; une date
proposée et non retouchée n'est pas enregistrée comme saisie. Relance par mail = `DevisEmailDialog` en mode `relance`
(même PDF, mêmes PJ, .eml) avec mails types — 3 de base selon le rang +
ceux de l'utilisateur (`devis_message_templates.usage = 'relance'`, écartés
du dialogue d'archivage). Relance tél. = compte rendu + prochaine date.
Chaque relance va au devis, à l'historique (`action: 'relance'`) et au CRM
(action réalisée). Points d'entrée : menu ⚙ du devis, menu Action du devis
ouvert, ligne « Relance » des cartes, colonne Relance, filtre de statut
« Relancé » / « À relancer », onglet CRM **Relances**, alerte du tableau de
bord (`/crm?tab=relances`).
⚠️ **« Relancé » N'EST PAS UN STATUT** : `statut` reste `'envoyé'`, sinon les
devis relancés sortiraient de tous les comptes de devis en cours.

## Devis fournisseur : type choisi d'avance, articles Odoo (15 oct.)

- **« Document à traiter »** au-dessus d'« Analyser » (`typeImpose`) : vide =
  détection par l'IA ; un type choisi est imposé au modèle
  (`analyserDocument(…, typeImpose)`) et court-circuite l'offre Odoo et le
  plan Kadri s'ils ne sont pas de ce type. Le bloc « fiche technique » se
  masque dès qu'un type est choisi.
- **Odoo dans le panneau devis fournisseur** (`odooAchat.ts`, fonction
  `odoo-achat`) : article retenu d'office seulement s'il est lu par un code,
  propositions par les mots. ⚠️ **ODOO EN LECTURE SEULE** (règle du 15/10) :
  aucune création ni modification chez Odoo — la case « Créer dans Odoo » et
  le mode `creer` de la fonction ont été retirés. Les prix restent dans
  MonCRM, le plus récent l'emporte.
- **Créer dans MonCRM**, y compris sur une ligne mal rapprochée (« Ce n'est
  pas cet article : créer un nouvel article ») : **code article et intitulé
  saisis à la main** (code proposé en grisé ; un code déjà pris est refusé),
  catégorie, prix public, remise revendeur. Un écart de prix au-delà de ×3
  signale un rapprochement douteux et ne coche rien d'office.
- **L'analyse apprend de « Corriger le type »** (`memoireDocuments.ts`) :
  l'émetteur se reconnaît à son SIREN / domaine, son sens (fournisseur /
  client) et son fournisseur sont rappelés au document suivant. ISOSIGN n'est
  jamais le partenaire d'un document fournisseur (`emetteurDuTexte`). Totaux
  contrôlés par la somme des lignes (`verifierTotaux`) ; prix CONSEILLÉ
  (brut) → prix public, prix NET → prix d'achat.
  Migration `20261015120000_memoire_documents.sql` **appliquée** le 15/10
  (table, RLS et deux règles vérifiées). `types.ts` n'est pas régénéré : le
  module lit la table en `as never`, comme `memoire_articles`.
- ⚠️ **Plusieurs PDF dans un mail : l'IA ne lit que le principal**, choisi
  par `choisirPdfPrincipal` (`pdfPrincipal.ts`) — montants, en-tête, colonnes
  de prix ; des CGV en sont écartées. AFC DV5214 joignait ses CGV avant le
  devis : zéro ligne lue. La pièce retenue passe en tête de l'écran.
- **Lignes du devis reçu corrigeables** (réf., désignation, qté, conseillé,
  `ChampLigne` validé en quittant le champ) et « Ajouter une ligne ». Un
  article **absent du catalogue est proposé à la création, case cochée**,
  fiche ouverte : code, intitulé, catégorie, réf. fournisseur, prix d'achat,
  unité, TVA, poids, prix public, remise. Les lignes de frais (port,
  maquette — `estFraisAnnexe`) restent à cocher à la main ; un article à
  créer sans prix d'achat bloque l'enregistrement.
- ⚠️ **Un « Brut HT » égal au PU n'est pas un prix conseillé**
  (`sansFauxConseille`, `analyseDocument.ts`) : COM'ROAD 260067 faisait d'un
  achat à 50 € un public à 50 €. **Tarif de revente du pied de devis**
  (`coefficientsDeVente`) : « client final X 2 » → public = achat × 2,
  « applicateur X 1,6 » → remise revendeur 20 %, les autres paliers (grand
  compte) affichés et notés. Fiche : **intitulé de VENTE** (désignation de
  l'article) ≠ **intitulé d'ACHAT** (celui du fournisseur, gardé au devis
  fournisseur et dans `produits.notes` avec les paliers — `noteAchat`).
  Pas de colonne dédiée à l'intitulé d'achat sur `produit_fournisseurs`.
- **Prix revendeur = achat × coefficient** (règle du 20/10,
  `prixVenteParCoef`, `COEF_REVENDEUR_DEFAUT` = **1,67**, modifiable ;
  celui de l'applicateur conseillé par le fournisseur s'il y en a un) : la
  remise revendeur s'en DÉDUIT du public, elle n'est plus saisie. Article
  existant : ligne « Vente » sous la ligne (achat, public et revendeur
  actuels, case « Nouveau revendeur = achat × [1,67] ») ; article créé :
  « Prix de vente précédent : aucun (création) ». **Prix au kg**
  (`prixAuKg`) partout où le poids d'une unité est connu (fiche, ou
  conditionnement écrit dans l'intitulé « PRIMER 180KG » — `poidsDepuisLibelle`).
- ⚠️ **Ordre des prix de la fiche de création** (règle du 20/10) : 1. achat ×
  coef. = **revendeur** ; 2. **remise** de la catégorie
  (`remiseRevendeurCategorie`, 30 % à défaut) ; 3. **public = revendeur ÷
  (1 − remise)** (`publicDepuisRevendeur`). Un public ÉCRIT par le
  fournisseur (conseillé, palier « client final ») passe avant ; le
  coefficient public mesuré sur la catégorie n'est plus employé.
- **La gamme commande la catégorie** (`categorieParGamme`) : FLOWFAST →
  « ISOMARK / FLOORING / MMA » (23 articles, contre 15 en « MMA » et 4 en
  EPOXY) — mot rare (3 à 300 articles) dont les porteurs s'accordent à plus
  de la moitié ; sinon catégorie habituelle du fournisseur.
- ⚠️ **« 1 160,57 € » lu 160,57** (tarifs FLOWFAST TREMCO du 20/10) :
  `redresserMilliers` (`analyseDocument.ts`) relit le texte source — un prix
  qui n'y figure QUE comme fin d'un montant à milliers reprend le montant
  entier. Appelé après chaque analyse.
- **Revendeur Odoo en face de l'article** : la fiche Odoo retenue a souvent
  son jumeau MonCRM (même `reference` / `reference_odoo`, `origine = 'odoo'`
  prioritaire) ; son revendeur, son public et son achat s'affichent (au kg
  si poids), avec « Retenir … au lieu de créer un article ». FLOWFASTF107
  existe : achat 1 693,19 €, revendeur 2 861,97 €, public 4 088,53 €.
- **Articles MonCRM à comparer avant de créer** (`articlesComparables`) :
  sous une ligne absente du catalogue (ou « ce n'est pas cet article »),
  5 articles proches — mots communs pesés par leur rareté, un mot rare
  (≤ 5 % du catalogue) exigé — avec achat (écart au devis), revendeur et
  public, au kg, et « Retenir ». « CRAMIC » ne rapprochait pas FLOWFASTF107.
  Cellules Conseillé / Prix net à la largeur du chiffre.
- ⚠️ **Un kit sur un devis reçu** (`kitFournisseur.ts`, 7 nov., TTS 74164) : une
  ligne chiffrée suivie de lignes SANS prix. `regrouperKits` (appliqué par
  `avecKits`, sans IA) les range en `composants`, quantité ramenée à UN kit
  (9 optiques ÷ 3 kits = 3 ; une division qui ne tombe pas juste se signale) ;
  une mention sans code ni quantité devient `notesKit`. Le prix retenu est le
  P.U. NET d'un kit. ⚠️ **Le code de tête est générique** (0046062 pour deux kits
  différents) : `cleLigneAchat` = code + intitulé, le lien ne vaut que pour le
  même intitulé, et le rapprochement par les mots ne retient rien. À la création,
  les composants absents se créent à 0 € (non chiffrés, jamais devinés), une fois
  s'ils servent à deux kits. ⚠️ **Le coût du kit est porté par `prixAchatManuel`**
  sur la 1re ligne (`composantsDuKit`) : un composé recalcule son achat d'après
  ses composants, à 0 € il le perdrait ; `appliquerPrix` reporte un nouveau prix
  (`reporterPrixKit`). « Ce n'est pas un kit : séparer » rend les lignes.
- **Le texte d'un PDF se relit par position** (`lignesParPosition`) : à plat,
  les codes TTS tombaient après les prix de la ligne, collés à ceux de la suivante.
- Groq rendait 400 `json_validate_failed` vide sur un devis long : repli
  sur Gemini (budget 8192) au lieu d'une erreur.
- **Déployé** (odoo-achat, 15/10). Si la fonction ne répond pas, l'écran dit
  « Odoo n'a pas répondu » et seul MonCRM est rapproché. Redéployée le 15/10
  sans le mode `creer` : la fonction ne fait plus que lire.

## Un devis garde les prix de sa conception (21 oct.)

⚠️ **Règle** : un nouveau prix vaut pour les devis faits après lui, jamais
pour ceux d'avant. DEV-2026-039 (11/06, 10 493,12 € au revendeur) était à
11 277,20 € le 20/10 — les FLOWFAST remis à jour les 19-20/10 réappliqués à
ses lignes, et le Catalyst passé de 7 à 5 — sans entrée « modification » à
l'historique : écrit par un enregistrement silencieux (`save(true)`).

- **Lignes figées** (`lignesFigeesRef`, `prixConserve`, `Devis.tsx`) : celles
  d'un devis enregistré, à l'ouverture. Un recalcul de quantité (surface,
  conso, unité, épaisseur, paliers, granulats) garde leur prix unitaire. Une
  ligne ajoutée aujourd'hui, ou un autre article / une autre variante choisi,
  prend le prix du jour.
- **Plus de re-tarif à l'ouverture** : `populateForm` recalculait les lignes
  à variante (prixDiff) au prix du jour — retiré.
- **Changement de client sur un devis enregistré** : aucun re-tarif d'office,
  une notification propose « Re-tarifer pour ce client ». Changer de devis
  dialogue ouvert n'est plus pris pour un changement de client.
- **Re-tarif explicite** (bouton, sélecteur de niveau) : confirmation « Ce
  devis a été établi le … » sur un devis enregistré.
- **Catalyseur et granulats** ne bougent plus à la seule ouverture
  (`calculsAOuverture`) : ils suivent dès que résine, mortier, épaisseur ou
  température changent.
- **Le port automatique non plus** (22 oct., `portOuvertureRef`,
  `signaturePort`) : ouvrir DEV-2026-157 recalculait le port (franco au
  barème du jour → 0 €) et l'enregistrement automatique l'écrivait — 178 €
  perdus sans rien toucher (remis en base le 22/10). Le calcul reprend dès
  que lignes, transporteur, express ou case « auto » changent.
- ⚠️ **19 devis re-tarifés silencieusement** (16/11, DEV-2026-004 à 130) :
  la synchro prix d'octobre avait réappliqué les tarifs sans entrée à
  l'historique (`save(true)`). Restaurés au prix de leur dernier
  enregistrement en base (seul le prix unitaire ; quantités, remises et
  textes intacts). DEV-2026-135 non touché : sa ligne KIT FLOWFAST 319
  ROAD est à 0 € (fiche article vidée depuis le 11/10 — à clarifier).

## Envoi Odoo : contact et chantier (15 oct.)

Le devis arrivait chez Odoo sans contact ni chantier. `buildOdooPayload`
n'envoyait pas `devis.chantier` (seul le script console le lisait) ; la
fonction ne reconnaissait le contact que sous `x_studio_contact_de_laffaire`
et prenait pour chantier le PREMIER champ dont le libellé contient
« chantier », de tout type. Désormais `odoo-devis` lit les champs AVANT la
vérification (nom connu, sinon type + libellé : many2one `res.partner`
« contact… », texte « chantier »), écrit chantier et contact **à part puis
les relit** (`rapport.chantier`, `rapport.contact.champ`) ; ce qu'Odoo n'a
pas gardé s'affiche. Chantier = case Chantier, à défaut la réf. d'affaire ;
la réf. d'affaire que le chantier ne porte pas va en `client_order_ref`.
⚠️ **Le contact se cherche par le NOM d'abord** (`trouverContact`) : la
fiche générique « APPLIC SOL » portait l'e-mail de Yahia ARBANE et partait
comme contact (AF040055). Un e-mail ne retient une fiche que si elle partage
un mot avec le nom ; civilité (« M. ») ignorée ; recherche en `child_of`,
sociétés exclues.
**À déployer** : `.\deploy-function.ps1 odoo-devis`.

## Envoi Odoo : la société cherchée par ses mots (21 oct.)

« HELIOS 62 AGENCE CÔTE D'OPALE » : aucune société de ce nom chez Odoo, qui
la porte sous « 01ISO16621 – T1 GROUPE HELIOS (62 ST MARTIN B.) » avec
« AGENCE CÔTE D'OPALE » dessous. Le nom entier introuvable, `odoo-devis`
cherche désormais ses MOTS (`motsClient`, tirés par `motsRechercheOdoo`,
`clientOdoo.ts`) dans le nom, la société mère et l'adresse des fiches, en
lecture seule, et rend `client-proche` ; l'écran classe (`classerClientsOdoo`)
et l'utilisateur clique — **rien n'est retenu d'office**. Le clic est mémorisé
(`setOdooPartnerId`, `odooSync.ts` : nom + id par client) et l'id part avec
les envois suivants tant que le nom du prompt n'est pas changé. Choisir une
fiche pendant une VÉRIFICATION reste une vérification (avant, le clic créait
le devis). **À déployer** : `.\deploy-function.ps1 odoo-devis`.

## Prix d'article refusé par « statement timeout » (21 oct.)

⚠️ SNLR5 : « Enregistrement du produit refusé : canceling statement due to
statement timeout ». Tout changement de prix d'un article à référence Odoo
déclenche `synchroniser_jumeaux_odoo` (et `synchroniser_jumeaux_fiches`
pour une fiche technique), qui cherchent les jumeaux par
`upper(btrim(reference_odoo))` — expression que l'index sur la colonne brute
ne couvre pas : parcours des 22 800 articles mesuré à **10,2 s**, au-delà
des 8 s du `statement_timeout`. Index d'expression
`idx_produits_reference_odoo_cle` (migration `20261021220000`, **appliquée**
le 21/10) : 0,13 s, vérifié par un enregistrement réel de la fiche SNLR5.
La fiche vérifie aussi l'écriture de CE clic (`attendreEcritureProduit(id,
depuis)`) et renvoie ses prix si rien n'est parti.
Note : SNLR5 est COMPOSÉ — son achat se recalcule depuis ses composants
(SNLR775 au prorata 3,14 € + main d'œuvre = 8,15 €) ; un 8,14 posé en base
redevient 8,15 au prochain enregistrement de la fiche.

## Envoi Odoo : la référence suit la TEINTE choisie (8 nov.)

⚠️ Chez Odoo une teinte est un article (`PIGMENT2KG.L7037`) ; la fiche
MonCRM n'a qu'une `reference_odoo` (`PIGMENT2KG.L1000`, la 1re teinte). Un
pigment choisi en RAL 7037 partait en L1000 : devis AF041510 et achat P29317
imprimés en RAL 1000. `referenceSelonTeinte` (`referenceTeinte.ts`, appelé
par `buildLignes`) remplace le segment `.L{RAL}` par le RAL de l'option
choisie ; teinte sans RAL ou non choisie → pas de référence (négoce, teinte
dans le libellé) et `payload.avertissements` « À vérifier » à l'écran.
`odoo-devis` (`ecartTeinte`) refuse tout rapprochement par ressemblance vers
une autre teinte (L7035 pour L7037). **À déployer** :
`.\deploy-function.ps1 odoo-devis`.

## Dictée / email du devis : surfaces par couleur et pigments (9 nov.)

Demande EMPREINTE SIGNA « système flowcoat sf41 version Blank et pigment » +
tableau « RAL 5017 bleu · Anti glissant · 13 allées… · 493,6 m² », traçages
en ml, pictos. `demandeTeintes.ts` lit le texte **sans IA** (l'IA ne complète
que client et chantier) : une ligne avec teinte + mesure = une zone ; le
détail (« 1 + 17,6 + 2 + 58 ») est recalculé et un écart se signale.

- **Le modèle fait la dose** : devis modèle (statut « système ») portant une
  ligne pigment, choisi à l'écran (`modelesPourDemande` : antiglisse si la
  demande dit anti glissant / dérapant). Résine et quartz à la surface
  PEINTE, **un pigment par teinte** à la dose de la ligne pigment du modèle
  (0,072 kg/m² = un pot d'1 kg par kit de 14 kg).
- **La règle d'une teinte se lit dans les devis réalisés** (`reglePigment`) :
  RAL 1023 → PIGMENT2KG à dose × 2 (DEV-2026-168), comparé à la dose que le
  plus de pigments du devis partagent ; seuls comptent les devis qui partagent
  la RÉSINE du modèle (le quartz est commun à trop de systèmes). Couleur sans
  RAL (« jaune », « noir ») → RAL le plus employé (`ralDeCouleur`), modifiable.
- ⚠️ **Rien n'est supposé** : des ml sans largeur, des pictos à l'unité
  restent « à préciser », hors du calcul, tant que la cote n'est pas saisie.
  **Zébra bicolore** = 1re teinte sur toute la surface, 2de sur la moitié
  (DEV-2026-029 : 221 m² jaune, 110 m² noir).
- `duplicateSystemeEtRemplir` (seul appelant : ce dialogue) : note des zones
  en tête, pigments du modèle remplacés (`remplacerPigments`), lignes « Qté
  chantier » arrondies une fois (`quantitesChantier`), et une ligne qui
  portait la surface du modèle prend celle du chantier.
- ⚠️ **Le bouton « Claude » a été RETIRÉ le 09/11** (décision de
  l'utilisateur) : l'API Claude demande une clé ET du crédit sur
  platform.claude.com, distincts de l'abonnement claude.ai — Anthropic
  répondait 400 « credit balance is too low ». `claudeIA.ts` et la fonction
  `claude` sont supprimés du dépôt ; la fonction déployée (version 1) et le
  secret `ANTHROPIC_API_KEY` restent chez Supabase tant que l'utilisateur ne
  les supprime pas. Ne pas le reproposer sans qu'il le demande.
- **Une phrase dictée à plusieurs surfaces ET plusieurs teintes** (« 120 m² en
  RAL 5017, 30 m² en RAL 3020 ») n'est pas lue sans IA : rien ne dit quelle
  surface va avec quelle teinte. L'IA range les zones (`zonesDepuisIA`).
- **Client tapé avec une faute** (`clientAUneFautePres`, `rapprochementClient.ts`) :
  « empriente signa » reprend « Empreinte Signa » — une faute par mot de cinq
  lettres ou plus, une seule société, sinon rien.

## Bandes de délimitation : largeur saisie, marquage sur existant (2 déc.)

« Bandes de délimitation (jaune) · 400 » chiffré en Flowfast 319 Concrete :
400 m² au lieu de 400 ml × 0,08 m = 32 m², avec primaire et quartz que le
chargé d'affaires mettait à zéro (bandes posées sur un sol déjà revêtu).
- **Système « Marquage sur existant Flowfast 319 Concrete »** (variante
  « Marquage sur résine », migration `20261202100000`, **appliquée** le 02/12) :
  copie du 319 Concrete SANS primaire ni saupoudrage, mêmes dosages et petits
  mélanges de 5 m². À choisir dans « Chiffrer en système ».
- **Largeur de bande** (`estDemandeDeBande`, `surfaceDeBande`, état
  `largeurBande`) : sur une ligne système qui parle de bande / ligne /
  délimitation (ou unité ml) sans largeur écrite, champ « Largeur de bande
  [cm] » ; surface = longueur (ml lus, sinon la quantité) × largeur. Jamais
  supposée : tant qu'elle manque, l'écran le dit. ≤ 15 cm → petits mélanges.
- **Le pigment de la teinte remplace les standards** aussi ligne par ligne
  (`composantsPourTeinte`, comme `chiffrerZones`) et se coche d'office quand
  la demande nomme sa couleur (« (jaune) »).
- **Vérifié en production** le 02/12 : 400 ml × 0,08 m = 32 m², 7 petits
  mélanges, 1 seau de 319, 7 SNL, 7 sachets de pigment jaune, ni primaire ni
  quartz. L'écran donne aussi les **ml par mélange** (5 m² ÷ 0,08 = 62,5 ml),
  repris dans l'en-tête du groupe au devis.
- **Mélanges plus petits au choix** (`taillesDeMelange`, `sachetsParMelange`,
  état `tailleMelange`) : 5 m² (fiche), 2, 1 ou 0,5 m², avec les ml par
  mélange. Un sachet dosé par mélange quand le catalogue en a un du bon poids
  (±2 %, famille par référence : SNLC-1 / -05 / -025, PIGMENT02…), sinon
  « à peser ». Vérifié en production : 32 m² en 2 m² = 16 mélanges de 25 ml,
  16 SNLC-1, 16 PIGMENT02, 1 seau de 319. Ligne système seulement (pas les
  zones du système du document).
  **Et plus grands** (03/12) : 10, 20, 40 m² (5, 10, 20 kg de résine) →
  SNLC2, SNLC5, SNLC10, pigment PIGMENT05 / PIGMENTKG / PIGMENT2KG, jamais
  au-delà de `kit_surface_max_m2`. Le sachet se cherche **à toutes les
  tailles**, celle de la fiche comprise : 5 m² → SNLC1 (1,26 kg).
- **Conditionnement au choix** (03/12, `conditionnementsPossibles`,
  `imposerConditionnement`, état `conditionnementChoisi`) : sur une charge
  SNLC ou un pigment (ligne système ou système du document), sélecteur des
  autres contenants du catalogue. Un poids qui tombe sur la dose d'un
  mélange (±2 %) = n contenants par mélange ; sinon **gros contenant pesé
  sur place par l'applicateur** : de quoi couvrir le total, dose d'un
  mélange dans l'explication. « revenir au conditionnement calculé » annule.
- **Kits par défaut, même au-delà de 50 m²** (03/12, `enKits`, état `auKilo`) :
  100 m² de 319 Concrete = « 20 kits de 5 m² à réaliser par kit », repris dans
  l'en-tête du groupe au devis ; « au kilo (grand mélange) » reste au choix
  au-delà du plafond `kit_surface_max_m2`. Ligne système seulement.
- **Kits par teinte sur des hachures** (03/12, `kitsParDefautHachure`,
  `ZoneSysteme.nombreKits`, option `nombreKits` de `declinerSysteme`, états
  `kitsZone` / `kitsAuChoix`) : 26 m² de jaune + 13 m² de noir par-dessus =
  **2 kits jaunes + 1 kit noir de 13 m²** (un kit couvre la plus petite
  surface, plafonné à `kit_surface_max_m2`), nombre modifiable teinte par
  teinte ; « nombre de kits au choix » sur une ligne d'une teinte. La charge
  sans article (SNL Concrete) part en **un sac à la dose du kit** (« SNL
  Concrete (3,263 kg) », 3 sacs) ; résine et pigments gardent leur contenant.
- **Flèches et piétons comptés sans cote** (03/12, `signaletiqueDansTexte`,
  état `tailleSignaletique`) : « 2 flèches + minimum 10 pictogrammes piétons »
  → flèche de **1 m** (0,06 m²), piéton de **1 000 mm** (0,129 m²) par
  défaut, taille au choix par sorte. Le nombre est écrit, sinon la quantité
  quand la ligne ne compte qu'une sorte ; jamais supposé.
- ⚠️ **« 2 flèches + 10 pictogrammes piétons » lu en DEUX lignes muettes**
  (« Signalétique au sol » × 2 et × 10, article à 36 € chacune) :
  `recollerSignaletique` (`analyseDocument.ts`, demandes de devis) relit le
  texte source et refond ces lignes en une, au texte entier, que
  `signaletiqueDansTexte` compte.
- **Flèches et pictogrammes en BLANC par défaut** (règle du 03/12,
  `couleurDeSignaletique`, `ZoneDemande.couleurParDefaut`) : sans couleur
  écrite, la zone prend le blanc — donc le pigment blanc au chiffrage du
  système, RAL 9010 à défaut de devis réalisé (`ralDeTeinte`). Teinte au
  choix sur la zone (`couleurZone`). Ni un passage piéton ni des hachures.
- **Marquage sur existant Flowfast 319 Unpigmented** (migration
  `20261203100000`, **appliquée** le 03/12) : au choix, à côté du 319
  Concrete qui reste le défaut. Deux couches de 319 Unpigmented pigmenté,
  sans charge, **0,7 kg/m² de résine pour les deux couches** (0,35 par
  couche — confirmé le 03/12), pigment 10 % = 0,07 kg/m² en
  PIGMENT04 (un sachet de 0,4 kg par kit de 5 m²), Clear en option. Ne sort
  d'office que si la demande dit « unpigmented » (tous les mots du nom).
- **Marquage sur existant Flowcoat SF41 filmogène** (migration
  `20261203120000`, **appliquée** le 03/12) : FLOWCOATSF41 (kit 14 kg) à
  **0,6 kg/m² en deux couches de 0,3** — UN composant à 0,6, pas deux
  lignes de 0,3 qui s'arrondiraient chacune au kit. Ni primaire ni
  antidérapant. Sur un sol du document en SF41, les zones de marquage le
  prennent d'office (`marquagesSurExistant` : marquage dont le nom porte un
  code du système du sol — SF41, 319 —, sinon 319 Concrete).
- **Flowcoat SF41 = quatre variantes** (migration `20261203140000`,
  **appliquée** le 03/12, d'après la synthèse « Quatre systèmes ») :
  Filmogène 0,35-0,43, 0,5-1 mm, **Antidérapant quartzé ≈ 1-1,5 mm**
  (créé : SF41 couche 1 0,275, QUARTZ0612 à refus à **4 kg/m²** — dose
  donnée par l'utilisateur le 03/12, migration `20261203160000` —, SF41
  finition 0,8) et **Composite 2-3 mm** (l'ancien
  système « Flowcoat SF41 Composite », renommé). Le mot écrit choisit la
  variante (`parMotDeVariante` : « composite », « antidérapant »,
  « filmogène » — mot propre à une seule variante).
- **Flowshield BC Uni : primaire Peran STC au choix** (migration
  `20261204100000`, **appliquée** le 04/12, fiche récap couche 2 :
  « Flowprime LW, Protop 1000 ou Peran STC » à 0,30 kg/m²). Deux variantes :
  « Couche d'usure quartzée, primaire Flowprime LW » (l'existante, renommée)
  et « …, primaire Peran STC » (PERANSTC 12 kg à 0,30, le reste identique).
  « Peran » ou « Flowprime » écrit choisit ; « primaire » seul ne tranche pas.
  Le devis modèle « SYS - Flowshield BC Uni » reste la 3e entrée du menu.
- **SF41 BLANK pigmenté par défaut** (règle du 04/12, migration
  `20261204120000`, **appliquée**) dans Flowshield BC Uni (deux variantes)
  et Marquage sur existant Flowcoat SF41 filmogène : FLOWCOATSF41B (14 kg)
  au lieu de FLOWCOATSF41, + pigment standard PIGMENTKG à 1 kg par kit de
  14 kg (conso SF41 ÷ 14) et « pigment jaune » facultatif PIGMENT2KG au
  double (2 kg par kit), qui remplace le standard sur une zone / demande
  jaune (`composantsPourTeinte`). ⚠️ Dose en kg/m² **tronquée à 6
  décimales** : arrondie à 0,0429, 70 m² (3 kits pile) donnaient 4 kg.
  Pas en % de la base : dans BC Uni la base serait le Peran STC.
  **Étendu aux quatre variantes de Flowcoat SF41** (migration
  `20261204140000`, **appliquée**) : dose = SOMME des couches de SF41 ÷ 14
  (0,5-1 mm 0,6 ; antidérapant 1,075 ; composite 0,7 ; filmogène 0,55),
  pigments juste après la dernière couche, rôle « revêtement - pigment »
  (jamais « saupoudrage » : `PREPARE_LE_SUPPORT` l'écarterait d'une
  sur-couche). Plus aucun système n'emploie FLOWCOATSF41.
- ⚠️ **Le RAL d'un pigment ne se modifiait pas** (`ChampRalTeinte`, corrigé
  le 04/12) : le champ affichait `ralDeTeinte`, qui ne rend un RAL qu'à 4
  chiffres — la 1re touche le vidait. Brouillon local le temps de la saisie,
  texte sélectionné au focus.
- **Listes de systèmes triées par ordre alphabétique** (04/12,
  `nomsSystemes`) : « Chiffrer en système », système du document.
- **Système cherché à la frappe** (04/12, `SelecteurSysteme.tsx`,
  `filtreSystemes.ts`) : remplace les trois `Select` de système de
  l'analyse (système du document, zone, ligne). Mot à mot, sans casse ni
  accents ; ↑ ↓ Entrée Échap. Popover **`modal`** (sinon le verrou de
  défilement du dialogue bloque la molette sur la liste), hauteur bornée à
  `--radix-popover-content-available-height`, focus posé par
  `onOpenAutoFocus` (`autoFocus` ne prenait pas). Vérifié dans un dialogue
  Radix au navigateur.
- **« ↧ toutes les lignes »** à côté du système d'une ligne
  (`appliquerSystemeATout`) : impose ce système ET sa variante effective
  (choisie ou lue dans le texte) à toutes les lignes non retirées.
- **Deux devis modèles de réparation** (04/12, migration `20261204160000`,
  **appliquée**, repris des groupes de DEV-2026-221) : « SYS - Réparation
  CEMREP MG4 » (VANMG4 31,8 kg/m² = 2,12 kg/m²/mm × 15 mm, 128 sacs pour
  100 m², migration `20261204180000` ; le devis portait 30) et « SYS - Réparation
  mortier fissure » (100 ml 15 × 10 mm ; quartz 0,3-0,8 3 kg/m² sur 10 m²).
  Dose fissure **au volume de la saignée** (règle utilisateur, migration
  `20261204170000`, appliquée) : mortier 2,12 kg/m²/mm × 150 mm² =
  0,318 kg/ml, ratio 1:5 → Peran STC 0,053 + SNL Filler 0,265 kg/ml (1 kit
  12 kg + 2 sacs pour 100 ml). DEV-2026-221 portait 2,85 kg/ml, ~9× trop.
  DEV-2026-221 lui-même corrigé en base (MG4, fissures, et pigment SF41 à
  1 kg/kit = 143 kg au lieu de 200).
- **« SYS - Réparation mortier hydraulique rapide CEMREP 202 »** (04/12,
  migration `20261204190000`, appliquée) : Vandex CEMREP 202 (prise rapide,
  carrossable 1 h, 5-100 mm, sac 25 kg) à 2,3 kg/m²/mm (règle utilisateur ;
  la fiche dit 2,2) → 34,5 kg/m², 138 sacs pour 100 m² sur 1,5 cm.
  Article **VANCEM202** créé et relié (migration `20261204200000`) : achat
  29,90 €/sac (offre Tremco 20157622, réf. VX609390025 ; surcharge matières
  et port hors prix), coefficient famille Vandex 1,53 → revendeur 45,75 €,
  public 65,36 € ; `dosage_epaisseur` 2,3 kg/m²/mm. Code VANCEM202 choisi
  faute de code Odoo connu. Fournisseur TREMCO CPG = fiche **« Catherine
  LEBEAU »** (4bf1b3ae-…, la société est dans `societe`, pas dans `nom` :
  chercher un fournisseur sur `nom` ET `societe`) — rattaché par la
  migration `20261204210000` (prix 29,90, réf. VX609390025, prioritaire).
- **Kit KITFISSUREPERAN** (04/12, migration `20261204220000`) : bouton Kit
  du devis ou code saisi en Réf. → groupe Peran STC 0,053 + SNL Filler
  0,265 kg/ml sur 100 ml, quartz 3 kg/m² sur 10 m². Prix PUBLICS (convention
  des kits). Pour qu'un kit porte des lignes au ml, `LigneKit` gagne
  `uniteSurface` / `consommationMl` / `surfaceM2`, recopiés par `insertKit`
  (Devis.tsx) ; l'éditeur de kit (Produits.tsx) montre « Conso kg/ml » sur
  une ligne au ml. Pas vérifié au navigateur (connexion requise).
- **BC Uni 4 mm Hydraseal : quartz 0,3-0,8 sur la couche Hydraseal 1**
  (05/12, migration `20261205100000` sur le devis modèle ; fiche récap
  régénérée dans `FichesSystemes/flowshield-bc-uni-4mm-hydraseal` + copie
  ISOFLOOR, quantités : quartz 0,3-0,8 = 300 kg / 12 sacs). ⚠️ Le PDF joint
  aux fichiers du devis modèle (devis-pj) reste l'ancien : à remplacer à la
  main dans le CRM.
- **« Chiffrer en système » sur chaque ZONE** du système du document
  (flèches, pictogrammes, hachures) : un système choisi fait de la ligne une
  ligne système (`systemeManuel`) ; « aucun » la ramène dans les zones.
- **Flèches et piétons : une ligne ou deux, au choix** (03/12,
  `separerSignaletique`, `paireSignaletique`) : « séparer flèches et piétons
  (2 lignes) » garde les flèches sur la ligne et ajoute les piétons EN FIN de
  demande (aucun réglage d'une autre ligne ne se décale) ; système, variante,
  teinte et taille suivent ; chacune choisit sa taille de kit. « regrouper »
  défait (la jumelle est retirée si elle est la dernière, sinon mise en ligne
  retirée). Les tailles affichent les m² à l'unité et le total.
- **× sur chaque composant d'une ligne système** (`composantsRetires`) : la
  ligne sort de l'écran, du total et du devis ; « Retirés : … » la rétablit
  d'un clic (outillage de la fiche, etc.). Aussi sur le **système du
  document** (03/12, clé `doc:{cle}`, filtrée dans `chiffrageDocument` :
  total, port et devis suivent).
- **Deux couleurs sur une ligne système** (« Passages piétons (jaune et
  noir) ») = deux pigments, comme une hachure (`hachureDeLigne` lit
  `couleursDansTexte`). **Chaque pigment affiche son RAL, modifiable**
  (`ChampRalTeinte`, état `ralTeinte`) : écrit dans la demande, sinon celui
  des devis réalisés (`ralDeCouleur` : jaune 1023, noir 9005) ; la ligne de
  devis part avec cette teinte. « Pigments standards (0,25 kg) » des deux
  systèmes 319 Concrete rattachés à PIGMENT025 (migration `20261202140000`).
  Vérifié en production le 02/12.
- **Devis modèles** : FLOWFAST 107 à **0,5 kg/m²** là où le modèle n'avait
  pas de dosage (règle du 02/12, migration `20261202160000`, 11 lignes) ;
  `roleDe` (`systemesDevis.ts`) lit « pigment » en mot entier — la résine
  « 319 … UNPIGMENTED » se dédoublait par teinte de zone (BC UNI 3-5 mm).
- **Hachures à deux teintes** (`hachureDansTexte` → `ZoneDemande.hachure`,
  `zonesDeHachure`) : « hachures jaune/noir » sur une zone du système du
  document se pose au choix — 1re teinte sur toute la surface + 2de
  par-dessus sur la moitié (défaut, comme DEV-2026-029 : 26 m² + 13 m²), ou
  moitié chacune (13 + 13). La couche par-dessus (`surCouche`) ne reprend ni
  primaire ni saupoudrage.
- **Le marquage se pose sur le sol du document** (03/12,
  `marquagesSurExistant`) : « atelier 700 m² » + « parking 450 m² » +
  hachures et flèches en Flowfast BC UNI comptaient 1 190,41 m² peints —
  le marquage prenait primaire, masse et finition. Dès que le système du
  document a une vraie surface de sol, ses zones de marquage (hachure,
  signalétique, couleur par défaut, bande) passent d'office en « Marquage
  sur existant » (319 Concrete d'abord) et sortent de sa surface. Le
  sélecteur de la ligne les y ramène : « nouvelle zone du système du
  document » (`DANS_DOCUMENT`).
- **Système du document choisi à la main** (`systemeDocumentManuel`) : liste
  à la place du nom, « Marquage sur existant » pour des hachures sur sol revêtu.
- **Le devis range un système par phases** (`phasesDuSysteme`, `enPhases`) :
  groupes Primaire / Masse / Finition, ou « Marquage sur existant » au lieu de
  Masse ; saupoudrage, charge, pigment suivent la couche qui les précède. Un
  système tiré d'un devis modèle garde son en-tête unique (ses groupes sont
  déjà dans ses rôles).

## Analyse croisée et ventes Odoo Flooring (11 nov.)

`AnalyseCroisee.tsx` + `analyseCroisee.ts` : tableau croisé dynamique (vue
pivot d'Odoo) dans Devis, Commandes, Factures, tableau de bord et onglet
**Ventes** de la fiche client. Sources « Factures Odoo » / « Commandes Odoo »
= table `ventes_odoo` (migration `20261111150000`, **appliquée** le 11/11),
remplie par le bouton « Importer d'Odoo » (fonction `odoo-ventes`, lecture
seule) : lignes **Flooring** seules (« ISOMARK / FLOORING… »), tous
commerciaux, factures comptabilisées + commandes confirmées de l'année, avoir
en négatif. Client absent → fiche CRÉÉE (choix du 11/11).
⚠️ **Jamais dans `factures_client` / `commandes_client`** : le trigger
`figer_facture_client` remet une facture insérée en brouillon sans numéro, à
« émettre » — une seconde facture légale.
**Déployé** (odoo-ventes version 1, 11/11). Import 2026 fait le 11/11 :
151 factures/avoirs (273 436,45 € HT, identique au CA Flooring de
`ca-refresh` mois par mois), 153 commandes ; 33 fiches créées, dont 4 doublons
fusionnés (lignes repointées, fiches supprimées) et 2 écartées (ISOSIGN SAS
(MS), COROS « NE PAS UTILISER ») → `client_id = 'ecarte'`, jamais recréées.
Import **2025** fait le 11/11 (97 factures + 1 avoir, 146 863,42 € HT ; 98
commandes ; 6 fiches créées). Comparaison annuelle : lignes « Mois de
l'année (N / N-1) » (`moisAnnee`) × colonnes « Année ».
À vérifier par l'utilisateur : « ASM Alpha Sud » (2e fiche du contact
d'ALPHA SUD MEDITERANNEE, non touchée) et « CADDENZ 92 - GENNEVILLIERS »
(créée en 2025, à côté de CADDENZ / CADDENZ Paris Sud).
- **Listes** : pastille violette « Odoo (N) » dans Commandes Client et
  Factures Client (`DocumentsOdooListe.tsx`), lecture seule, lignes Flooring
  dépliables. ⚠️ Les pages Devis / Commandes / Factures s'ouvrent **toujours
  sur la liste** : mémoriser la vue Analyse faisait croire les commandes
  disparues.
- **Ergonomie Odoo** (choix de l'utilisateur, « comme Odoo ») : ⊞/⊟ sur les
  en-têtes de lignes ET de colonnes (colonnes à plusieurs niveaux), ⊞ après
  un repli redemande le regroupement (pas le précédent), un choix ne détaille
  **que l'en-tête cliqué** (« Tout déplier » pour le reste). Barre à
  facettes, menus Filtres (périodes glissantes) / Regrouper par / Favoris.
  Favoris en base, propres à l'utilisateur et à l'écran (table créée le
  11/11). Périodes sans vente affichées vides (T1…T4, 3 mois), jamais au-delà
  des dates lues.

## L'agent apprend des corrections faites dans le devis (11 nov.)

`correctionsDevis.ts` + `CorrectionsAgentEncart.tsx` (migration
`20261111200000`, **appliquée** le 11/11) : à la création par l'analyse,
le mail déposé (.msg/.eml, ses PDF ; texte collé → « demande client.txt »)
rejoint « Notes & Fichiers » du devis, et la proposition est figée dans
`devis.chiffrage_analyse` (lignes + texte analysé). Chaque enregistrement,
automatique compris, compare les lignes **par identifiant** : un article
changé sur une ligne qui porte `demandeClient` est écrit dans
`memoire_articles` (`souvenirsAEcrire` : rien si la mémoire dit déjà la même
chose ; une ligne revenue à l'article proposé défait un essai appris).
Quantités, ajouts, retraits : encart « Proposition de l'agent » sous les
brides, relevé à copier. Devis antérieurs au 11/11 : rien de figé, rien appris.

## Commande fournisseur reçue comparée aux prix du CRM (7 nov., commité le 11)

`comparaisonCommande.ts` + `ComparaisonCommandePanel.tsx` (droit Achat) :
dans l'analyse d'une commande / d'un devis fournisseur, prix du document
(ramené au conditionnement) face au prix d'achat de la fiche au palier, ligne
par ligne puis au total, port compris. **Les kits se reconnaissent** par leurs
composants déclarés (quantités proportionnelles) ou par le libellé qui annonce
leurs parties (FLOWFASTF1 « A 2,2 KG + B 17,8 kG » ↔ MORTAR LIQUID 2,2 KG +
POWDER 17,8 KG). Une ligne sans article ou sans prix sort de la comparaison,
et le total CRM n'est donné que si tout est comparé. Seule écriture, au clic :
le coût lu d'un kit sur sa fiche (`reportDuKit`), refusé pour un kit à
composants ou un prix tiré d'un palier.

## Agent mail : ne garder que ce qui attend, rapprocher Odoo (8-11 nov.)

Macros `outlook_macro/` : `ExporterMailsNonLus.bas` (module),
`ThisOutlookSession.vba` (export à l'arrivée, passage au démarrage, rangement
au fil de l'eau), `lien-outlook.reg` (protocole `outlook:` → `OUTLOOK.EXE
/select`, HKCU). Dossier `OneDrive - ISOSIGN\Documents\MonCRM\Mails a
traiter`, index `entryids.txt` (ANSI) pour « Ouvrir dans Outlook ».
- **Export** : non lus 14 j, lus sans réponse 7 j, drapeau 30 j, tout sur 2 j.
- **Règle : un mail traité part dans `Traites`, jamais supprimé** : répondu /
  transféré, fil ayant reçu un envoi après lui, sorti de la boîte (supprimé,
  **archivé ou classé**, même sans réponse), ou > 30 j. Premier passage le
  10-11/11 : 709 → 195 fichiers, 536 dans `Traites`.
- **Rapprochement Odoo** (`devisOdooMails.ts`, fonction `odoo-devis-mails`,
  lecture seule, **déployée**) : `sur` (même société, devis postérieur ≤ 60 j
  + preuve chantier/réf./articles) → section repliée « Déjà réalisés dans
  Odoo » ; `possible` (sans preuve) → bandeau « C'est lui » / « Non ». Jamais
  classé sans preuve. Pas encore vu tourner sur données réelles.
- **Numéros Odoo cliquables** (v2, déployée 16/11) : **AF + 6 chiffres**
  (devis/commande client) et **P + 5 chiffres** (commande achat) reconnus
  dans le sujet et le texte du mail ; chaque numéro devient un bouton qui
  ouvre la fiche Odoo dans un nouvel onglet. « P50 »/« P25 » non reconnus.
- Tri IA : no-reply hors modèle, plus récents d'abord, pause 15 min après 2
  échecs (quota Gemini gratuit = 20 requêtes, qui menace aussi l'analyse de
  documents). Tri gardé en localStorage. Repli par catégorie (bouton −/+ et
  nombre sur le 1er mail du groupe, mémorisé par navigateur).
- Bouton « Rechercher dans Outlook » (remplace « Relire ») : lance la macro
  via le lien, relit le dossier ; automatique à l'ouverture (≤ 1 fois / 5 min)
  après un premier succès. ⚠️ **Demander le dossier AVANT de suivre le lien**
  : sinon Chrome refuse le sélecteur (« Must be handling a user gesture »).
  L'accès au dossier est mémorisé par navigateur ET par adresse.
- « Écarter » = masqué dans ce navigateur seulement (le fichier reste) ;
  proposition d'un sous-dossier `Ecartes` restée sans réponse.
- **Reste à faire (utilisateur)** : coller la dernière
  `ThisOutlookSession.vba` (Ctrl+S, redémarrer Outlook) et double-cliquer
  `lien-outlook.reg` — non faits au 11/11 ; puis me demander de lancer la
  commande pour vérifier qu'Outlook répond. Dire ce que donne « Déjà réalisés
  dans Odoo ».

## Mémoire des sessions terminées (11 nov.)

Crochet **`SessionStart`** (`.claude/hooks/memoire-sessions.mjs`) : au
démarrage d'une session, les conversations TERMINÉES du projet (dernière
ligne `cost-state`, /clear compris) pas encore traitées (registre
`memoire-sessions.json` à côté des conversations) partent dans une session
`claude -p` de fond. Elle écrit des COPIES de cette reprise et de la mémoire
dans un dossier de travail ; le script les reporte par fusion à trois et
committe « Reprise : … » seul. Journal : `%TEMP%\claude-memoire-au-clear\`.
Premier passage réussi le 11/11 (3 sessions).
- ⚠️ **`SessionEnd` ne marche pas** : le /clear de l'application de bureau
  ne le déclenche pas (deux essais, aucune trace).
- ⚠️ Claude Code protège tout `.claude/` : même autorisée nommément, une
  session de fond n'y écrit pas — d'où les copies.
- ⚠️ `%TEMP%` en nom court (`FCCDA~1.MOU`) : Claude Code n'y reconnaît pas
  son dossier courant et refuse d'écrire → `realpathSync.native`.
- ⚠️ Exige `claude auth login` dans un terminal (identifiants de `~/.claude`,
  pas ceux de l'application) ; refus de connexion et limite d'usage sont
  retentés au démarrage suivant.
- Un crochet n'est lu qu'au démarrage d'une session. **Premier déclenchement
  automatique confirmé le 16/11** : `journal.log` a enregistré le démarrage
  à 18:56:43, session `7dd35961` traitée (4 messages, ~9 900 caractères).

## Pièges d'implémentation rencontrés

- **Pas de `<select>` natif dans un dialogue Radix** : sa liste s'ouvre hors du
  DOM, le dialogue la prend pour un clic « en dehors », reprend le focus et
  annule le choix. Utiliser le composant `Select` du projet. (C'est ce qui
  bloquait le niveau de remise sur R4.)
- ⚠️ **Une notification (sonner) vit hors du dialogue Radix** : un clic sur son
  bouton est un « clic à l'extérieur ». Sur l'analyse, « Retenir « … » comme
  tag ? » fermait le dialogue et `reset()` effaçait tout. `onInteractOutside`
  ignore désormais `[data-sonner-toaster]`, et tout clic extérieur une fois
  l'analyse faite. Même garde à poser sur tout dialogue qui émet un toast à
  bouton.
- ⚠️ **Une pièce jointe de .msg se lit dans la STRUCTURE, pas au flair**
  (`lirePiecesJointesMsg`, `lireMsg.ts`) : le balayage binaire coupait le PDF
  au PREMIER `%%EOF`, or un PDF linéarisé en porte un dès sa table de première
  page — le fichier partait tronqué et pdf.js le refusait avec « Invalid Root
  reference. » On lit désormais l'arbre du conteneur OLE : le dossier
  `__attach_version1.0_#…`, son flux `37010102` pour les octets, `3707`/`3704`
  pour le nom — qui devient celui affiché, au lieu de « piece-jointe-1.pdf ».
  Le balayage reste en secours et garde le DERNIER `%%EOF`.
- **Fonction Edge** : ne pas appeler `fields_get` à chaque page d'un traitement
  par lots — c'est ce qui faisait tomber `odoo-designations` en 500 une page
  sur sept. Passer le nom du champ dans le corps.
- **Traitement long** : curseur sur une colonne unique et ordonnable (la
  référence), jamais un offset, et un fichier d'état pour reprendre.

- ⚠️ **Écran blanc au démarrage après un déploiement** (11/11, Chrome,
  /produits) : une ancienne copie d'`index.html` réclamait un
  `/assets/index-….js` remplacé ; Vercel renvoyait index.html (« MIME type
  text/html ») et le garde-fou d'`App.tsx` ne tournait jamais, l'entrée
  n'ayant pas chargé. Désormais un script EN LIGNE dans `index.html` purge
  service worker + caches et recharge une fois, puis affiche un bouton ;
  `vercel.json` ne réécrit plus `/assets/*` (404 franc) et sert `index.html`
  et `sw.js` en `no-cache`.

## Onglets de navigation (16 nov.)

`onglets.ts`, `useOnglets.ts`, `PageOnglet.tsx`, `BarreOnglets.tsx` : barre
d'onglets au-dessus du titre, comme Chrome. Ctrl+clic ou clic molette sur une
entrée du menu ouvre un onglet. Clic simple : bascule sur l'onglet déjà ouvert,
sinon change de page dans l'onglet courant. Max 10. Fermer : croix ou clic
molette (confirmation si un dialogue est ouvert). Un onglet Devis s'intitule
« Devis · DEV-2026-… ». Restaurés au rechargement (position non restaurée).
⚠️ **Le bouton « Précédent » du navigateur ne connaît qu'un seul historique** pour
tous les onglets. ⚠️ La barre est masquée sur mobile.

## Fiche produit depuis une ligne libre de devis (11 nov.)

`ficheDepuisLigne.ts` + bouton (icône 📄+) dans `Devis.tsx` + ouverture dans
`Produits.tsx` : sur une ligne qui a une désignation mais pas d'article, le
bouton ouvre « Nouveau produit » pré-rempli (désignation, unité, TVA, prix
d'achat, référence Odoo proposée comme code). URL existante
`/produits?highlight=…&returnDevis=…` + `?editDevis=` au retour. La ligne
garde son prix ; une ligne à 0 € prend le prix de la fiche. Si l'on ferme la
fiche sans l'enregistrer, rien n'est relié.

## Import fournisseur depuis Odoo dans la fiche article (11 nov.)

`fournisseurOdoo.ts` : module partagé par l'onglet Fournisseurs de la fiche
article et l'analyse de documents. Bouton « Chercher dans Odoo » à côté du
champ Société ; résultats avec CP, ville, courriel, téléphone. Clic : fournisseur
créé s'il est absent (même courriel ou même raison sociale = réutilisé). Référence
Odoo dans les notes (« partenaire #… »). La recherche passe par `odoo-prix`,
déjà déployée. ⚠️ Un contact rattaché → la société mère est retenue.

**Fournisseur absent d'une offre reçue** (3 déc.) : un CLIENT peut aussi être
fournisseur. Sous « … n'est pas dans vos fournisseurs », les clients MonCRM
qui portent un mot distinctif du nom lu (`clientsPourFournisseur` : ni forme
juridique, ni « signalisation ») sont proposés ; un clic recopie leurs
coordonnées (`fournisseurDepuisClient`, TVA/SIRET en note, conditions à zéro,
fournisseur existant réutilisé). Rien n'est retenu d'office. La recherche
Odoo part du nom lu, **sans la ponctuation** (« REFLEX' » ne trouvait rien),
puis mot distinctif par mot distinctif si le nom entier ne rend rien
(`chercherPartenairesOdooParMots`) — l'écran dit alors « à vérifier ».

## Options avec variantes dans la fenêtre des options (16 nov.)

`OptionsArticleDialog.tsx` : quand on coche une option dont l'article a des
variantes (ex. PIGMENTKG / Teinte), un sélecteur apparaît. Sans teinte choisie :
« à choisir » en orange. La teinte choisie va sur la ligne insérée et sur ses
composants (`variantesCompo`) ; elle ne se redemande pas si la ligne en a déjà
une. ⚠️ **RAL par défaut supprimé** : l'appli ne pose plus le RAL 1000 d'office
à la saisie d'un PIGMENT.

## Désignation de la ligne : variante et intitulé mémorisé (16 nov.)

`Devis.tsx` / `intituleCompo` : la ligne mémorise son dernier intitulé posé
automatiquement (`intituleRef`). Tant que la désignation n'a pas été retouchée
à la main, elle suit la fiche y compris lors du renommage d'une variante.
L'intitulé **exclut** les composants imprimés en sous-ligne avec leur RAL
(pigments) ; s'ils sont masqués (œil fermé), leur mention revient. Nom de
variante vide : la fenêtre de choix affiche ses composants à la place.
⚠️ Une désignation saisie ou retouchée à la main n'est **jamais** modifiée.

## Plans image — carnets de signalisation (16 nov.)

`planImage.ts` : quand le cartouche annonce une surface totale mais qu'aucun
panneau n'est lisible en texte (images collées), la page est convertie en image
et Gemini lit les cotes. Deux contrôles sans IA : cote (largeur × hauteur =
surface) et page (somme = surface totale du cartouche). Cote incohérente écartée ;
page discordante signalée en orange. Lectures 2 par 2 (quota Gemini), 5 réessais,
lien « Relire ces pages » si des pages restent non lues.

Mâts bisection :
| Mât Kadri | Mât neuf | Colliers |
|---|---|---|
| MD + coulisseau MC | MDREH | CO89 |
| ME + coulisseau MC | MEREH | CO89 |
| MF + coulisseau MC renf | MFREH | CO114 |
| MG + coulisseau MD | MGREH | CO140 |
| MC + coulisseau MB | MC.89 (mono) | CO89 |

Ensembles dos à dos : « 0030 (avant) » + « 0030 (arrière) » = un seul ensemble,
un mât, colliers double face (CO76DFP50). 3 rails à 600 de haut (GAR-59) =
6 colliers CO60 (règle utilisateur). « TUB60 » → SG60 + CO60.

Plan Kadri refait par ISOSIGN (version 9.6.5) :  « Nouvelles normes » au-dessus
des panneaux comptés comme panneaux à fabriquer ; accents sur « MÂT ANCRÉ MD »
ignorés ; cartouche avec ligne supplémentaire (numéro + nom d'ensemble).

## Offre de prix Odoo comparée au CRM (16 nov.)

Nouveau type de document « Offre de prix (à comparer au CRM) ». Devis Odoo en
PDF lu sans IA : références, quantités, montants (vérifiés à la somme). Détecté
avant un plan Kadri joint au même mail. Vue **« Par référence »** (par défaut
au-delà de 40 lignes) : quantités et montants cumulés par article, triés par
écart de montant. Rapport copiable. Bouton « Corriger le type » si l'IA s'est
trompée.

## Apprentissage des prix de l'offre (16 nov.)

Table `memoire_prix` (RLS) : « Apprendre de ce devis » retient, **pour ce
client**, les références substituées, les prix pratiqués et le taux PAL de
l'offre. Priorité : prix appris > contrat Odoo > liste de prix. L'écran annonce
« prix appris de AF… » sous la ligne. 2 centimes d'écart résiduels = arrondis
normaux.

## Paramètres → onglet Mails (16 nov.)

`mailsTypes.ts` + table `mails_types` (RLS, un utilisateur = ses propres mails) :
4 types (envoi devis, commande fournisseur, facture client, AR de commande).
Champs `{…}` insérables au curseur, `[[ ]]` disparaît si l'un de ses champs
est vide. Aperçu rempli.
- **Mise en forme** : gras, italique, souligné, police (Calibri, Aptos, Arial,
  Verdana, Tahoma, Segoe UI, Georgia, Times New Roman, Courier New), taille
  8-24 pt, couleur 10 teintes + libre, gomme.
- **Images** : PNG/JPEG ≤ 400 Ko, réduites à 600 px, intégrées dans le mail.
  « Reprendre » pour réutiliser l'image d'un autre mail type.
- **`{fiches}`** : champ qui place les liens des fiches produit à l'endroit
  voulu (avant la signature). Mail type de devis de l'utilisateur déjà mis
  à jour avec `{fiches}` avant la signature.
⚠️ Sans réglage, les textes d'origine sont ceux qu'utilisait l'application.
⚠️ Les mails types de **relance** restent dans le dialogue de relance.

## Sous-totaux par groupe (16 nov.)

Le sous-total de chaque groupe s'affiche sur sa ligne de titre (à droite), dans
l'éditeur et dans le PDF. L'ancienne « ligne de sous-total » à la fin du groupe
devient un repère de fermeture sans montant. Sur les devis de signalisation
verticale (lignes sans m² ni ml) : seul le sous-total s'affiche, pas de coût
chantier. La liste récapitulative des montants par ensemble en bas du devis n'est
plus imprimée.

## Coût chantier : m² ou ml (16 nov.)

Boutons **m² | ml** dans l'aperçu à côté du champ Surface. Au passage en ml :
question « Consos déjà en kg/ml ? » — « Oui, garder les valeurs » ou « Non,
conso des fiches ». Réglage enregistré sur le devis. L'unité s'affiche sur toutes
les lignes de coût (€/m² ou €/ml, groupes, sous-totaux).

## PDF allégé (11 nov.)

`pdfImage.ts` + `pdfFolder.ts` + `pdfImage.test.ts`. 2 pages : **2,4 Mo → 0,5 Mo
(−78 %)**, qualité meilleure qu'avant.

- **Logo ISOFLOOR** réduit à 660 px (était 1 376 px, 1,2 Mo à lui seul en tête
  des pages 2+). Reste 600 dpi à l'impression.
- **Pages sans photo** : PNG à palette 256 couleurs (écart max 6/255 contre 104/255
  pour l'ancien JPEG 0,92). Une page avec photo reste en JPEG.
- Vaut pour tous les PDF : devis, ARC, commandes, mise en œuvre.

## Devis : APERÇU, coût chantier et catalyseur (11 nov.)

- **« APERÇU »** retiré du numéro de devis provisoire (`Devis.tsx` ligne ~3489) et
  du nom du fichier PDF. Sur un devis enregistré, le vrai numéro s'affiche comme avant.
- **Coût chantier** : était calculé uniquement quand m²/conso était affiché. Corrigé :
  même formule que la conception et Odoo (montant × €/m²), indépendamment du tableau
  m²/conso.
- **Catalyseur** calculé sur la résine **consommée** (non le total du chantier) —
  corrige DEV-2026-152 : écart de 0,008 € dû à l'arrondi au gramme du dosage
  (`calculerCatalyse`), attendu.
- **Case Coût/groupe** : ajoutée et conservée telle quelle.

## Calculateur Flowfast : bande, unités et améliorations (11–18 nov.)

Fichier `scripts/site-isofloor/calculateur-flowfast.html`, publié sur isofloor.fr et
intégré au CRM. Chaque publication contrôle SHA-256 avant/après via la vue Odoo 1791
(voir mémoire `publier-calculateur-flowfast.md`).

- **Mode bande (ml)** : bouton Surface (m²) | Bande (ml), largeurs 10/12/15/20/25/30/50 cm
  + champ libre (défaut 10 cm). Conso affichée en kg/ml, longueur couverte en ml et m².
- **Curseur SNLC** : 0,8 kg/m² par défaut, de 0,6 à 1,3 (SNLR existait déjà à 1 kg/m²,
  de 0,7 à 1,2).
- **Petites unités** dans les kits : SNLR-025 (0,291 kg), SNLR-05 (0,583 kg), SNLR-1
  (1,165 kg) et leurs équivalents SNLC — libellés « SNLR-05 · pour 0,5 kg de résine ».
- **Sachets pigment** : formats 200 g, 400 g, 500 g, 1 kg, 2 kg (pas de 4 kg — seau de
  résine ≤ 20 kg). Combinaison automatique, format unique ou poids libre.
- **Catalyst** : sachet 80 g / sachet 150 g / sachet 2 kg (défaut). ⚠️ Sachet 2 kg s'appelle
  « sachet » (non « seau » ni « pot »).
- **Résine** : seaux de **20 kg uniquement** (seau de 10 kg retiré).
- **Préconisation** : section 4 suit le kit choisi en section 3 ; « Total à préparer »
  détaille le conditionnement et le nombre entre parenthèses (ex. « Catalyst C2
  (4 sachets de 2 kg) », « Charge SNLR (171 sachets SNLR1) »).
- **Formules SNLR/SNLC** : retirées du calculateur public. Remplacées par un bouton
  « Détail de la charge : espace client ISOFLOOR — se connecter » (voir ci-dessous).

## CRM : calculateur Flowfast → Créer devis (17–18 nov.)

Page `src/pages/CalculateurFlowfast.tsx`, logique `src/lib/calculateurFlowfastDevis.ts`.
Menu **Web › Calculateur Flowfast**. Sources identiques au site : un seul fichier,
pas de divergence possible.

- Choix du client + bouton **« Créer devis »** : devis brouillon ouvert aussitôt.
- Lignes du devis : résine en seaux 20 kg (FLOWFAST319 × n), pigment par sachet
  (PIGMENT02 à PIGMENT2KG), catalyst (CATALYST2 ou DUR50FT150 pour sachet 150 g ;
  sachet 80 g = « à vérifier »), kits SNLR/SNLC (SNLR11, SNLC-05…).
- **Jaune → RAL 1023 (Traffic Yellow)** posé d'office sur chaque sachet de pigment jaune.
- **Température** du calculateur reportée sur la ligne Catalyst (T° chantier).
- **Surface** du calculateur (ml si mode bande) transmise au devis, qui s'ouvre en mode
  surface correspondant.
- **Note récap** dans le devis : nombre de kits × détail d'un kit (résine, pigment
  dose/seau, catalyst dose/seau, charge sachets, mélange total et surface) ; si kits
  multiples (combinaison), un bloc par format.
- Prix suivent les règles du client (prix convenu > remise de gamme > prix public au palier).
- ⚠️ Article absent du catalogue → ligne « à vérifier », notification à la création.

## Fiche client : onglet WEB et formules charges (17–18 nov.)

- **Onglet WEB** (après Tarifs) : « Accès à son tarif en ligne » déplacé depuis l'onglet
  Tarifs ; bouton Enregistrer disponible.
- **Case « Accès au détail des formules SNLR/SNLC »** : visible admin seulement, colonne
  `acces_formules` (migration appliquée 17/11). Client coché → voit dans son tarif en
  ligne un bloc « Formules des charges Flowfast 319 » : saisit sa quantité de résine,
  clique « Voir le détail » de chaque charge.
- Formules : SNLR = SNL Filler 0,75 kg + quartz 0,1–0,3 0,4 kg + HDK N20 15 g **par kg
  de résine** (11,65 kg pour 10 kg) ; SNLC = SNL Filler 0,5 kg + HDK N20 4 g (peut
  descendre à 3 g) par kg de résine (5,04 kg pour 10 kg).
- **Calculateur public** : compositions retirées du code source. Bouton de connexion espace
  client ; client coché = détail visible ; sinon message « contacter ISOFLOOR ».
- Fonction `tarif-catalogue` déployée (version 5, `verify_jwt` désactivé, 18/11).
  Anonyme refusé avec message explicite.
- ⚠️ **À déployer** si jamais modifié : `.\deploy-function.ps1 tarif-catalogue`.

## Re-tarif depuis modèle (16 nov.)

Bug corrigé : une ligne d'article reprise d'un modèle système (via « + lignes »
ou duplication) gardait le prix public du modèle, ignorant la remise de gamme.
Désormais toutes les lignes d'article d'un modèle passent par le calcul de tarif
client. Défaut corrigé : en dupliquant pour un autre client, les remises du client
ouvert étaient appliquées. Lien **« ↻ Re-tarifer les lignes »** sous « Niveau de
tarif » (un prix modifié à la main est remplacé).

## Articles supprimés — liste noire (16 nov.)

Table `produits_supprimes` (migration appliquée) : suppression d'un article dans
Produits → sa référence Odoo (ou CRM si absent) est inscrite. L'analyse de
documents écarte ces articles de la recherche Odoo et ne peut pas les recréer.
Un article recréé à la main avec la même référence sort de la liste.
⚠️ Les autres recherches Odoo (devis concurrent, etc.) ne filtrent pas encore.

## Synchronisation des prix entre articles jumeaux Odoo (16 nov.)

Migration `20261008140000_produits_jumeaux_odoo_prix.sql` **appliquée** le 16/11 :
deux articles à même `reference_odoo` se synchronisent les prix d'achat et de
vente (le plus récent l'emporte). Garde-fou : écart > ×2 bloque la synchro
(DENT466 / DENT6 : même code, conditionnements différents). Déclencheur permanent.
Paires synchronisées : FLOWFAST319/FLOWFAST31920, FLOWFAST107/FLOWFASTPRIMER107.20,
GRANITEGRIS58/GRANITGRIS5-8.

## RAL complets sur tous les pigments (16 nov.)

PIGMENTKG, PIGMENT015, PIGMENT02, PIGMENT04, PIGMENT05, PIGMENT2KG, PIGMENT10KG,
PIGMENT25KG → 220 teintes (215 RAL Classic + teintes Quartz), posées directement
en base. PIGMENTBLEUEAC, PIGMENTJAUNEEAC, PIGMENTVERTEAC non touchés (couleur fixe).

## Contact du devis pris pour l'envoi du mail (16 nov.)

`DevisEmailDialog` : destinataire, « Bonjour » et adresse e-mail suivent le
**contact du devis**, non le contact principal de la fiche. Repli sur la fiche
si le contact n'a pas d'adresse.
⚠️ Le contact est lu sur le devis **enregistré** : enregistrer avant d'ouvrir
« Envoyer ».

## Timeout sur la page Produits — correctif provisoire (16 nov.)

La page Produits relance sa lecture jusqu'à 3 fois (attente croissante) avant de
renoncer. Un timeout passager ne vide plus la liste. La vraie cause (lecture
complète du catalogue en tâche de fond au démarrage) n'est pas supprimée : si
le bandeau orange revient, consulter la console (F12, lignes `[catalogue]`).

## Prix de composant saisi à la main (16 nov.)

Sur la fiche d'un article composé, le coût de chaque composant est devenu un
champ modifiable (`prixAchatManuel`). Saisir 0 est possible. Le ✕ revient au
calcul prix × quantité. ⚠️ La valeur est le coût total de la ligne composant,
pas un prix unitaire : elle ne change pas si la quantité du composant change.

## RAL en pastilles sur les sous-lignes (16 nov.)

Le RAL d'un composant imprimé en sous-ligne (pigment) apparaît en **pastille de
couleur** sur sa propre sous-ligne (devis et PDF). Le RAL ne se répète plus sur
la ligne principale si ses composants l'ont déjà. Si le détail est masqué (œil
de ligne fermé) : bandeau gris « Tout ce détail est masqué », et le RAL revient
sur la ligne principale.
⚠️ **Rouvrir l'œil d'un composant rouvre aussi l'œil de la ligne** : un composant
ne peut pas s'imprimer si sa ligne est masquée.

## Plusieurs systèmes proposés à l'analyse (16 nov.)

`rapprochementSysteme.ts` / `nomsCandidats` : quand plusieurs systèmes répondent
à une demande, un encadré « N systèmes possibles » s'affiche sous la ligne. Un
clic retient le choix. Sans clic, le système le plus précis reste le défaut.

## Proposition des systèmes CRM à la saisie du champ Système (16 nov.)

Le champ « Système » du devis propose les systèmes (devis au statut « modèle »)
pendant la frappe. Tab ou → accepte la suggestion. La liste sous le champ montre
jusqu'à 6 résultats : clic sur le nom = nom seul ; clic sur **« + N lignes »** =
nom + ajout des lignes du modèle au devis (quantités et prix recalculés à la
surface du devis et au tarif de son client).

## Clavier sur la bannière de mise à jour et logo 4FLOOR (17 nov.)

Deux changements poussés sur main le 17/11, en ligne au prochain déploiement Vercel.

**Clavier sur la bannière « Nouvelle version disponible »** (commit bdb26a4,
`src/main.tsx` + `src/App.tsx`) :
- **Entrée** clique « Recharger » ; **← / →** basculent entre « Recharger » et « ✕ » ; **Entrée** valide le bouton sélectionné (entouré de blanc).
- Ces touches **n'interceptent rien** si le curseur est dans un champ, sur un autre bouton ou si un dialogue est ouvert.
- Sur l'écran « Mise à jour en cours… », « Recharger maintenant » est sélectionné d'office.
- ⚠️ Non testé en vrai : la bannière n'apparaît qu'en production, à la prochaine mise à jour.

**Logo 4FLOOR** (commit 398990b) : favicon, appli installée (PC / Android), Apple touch icon — sur fond blanc. Chrome garde longtemps l'ancienne icône en cache (Ctrl+Maj+R pour forcer l'onglet ; le raccourci et l'appli installée se mettent à jour d'eux-mêmes, sans délai garanti).

## Ce qui reste ouvert

1. **La RÉFÉRENCE de la bride** reste à trancher. La section est désormais
   demandée à l'écran, et l'article s'en déduit par famille (collier galva,
   bride acier, collier alu) avec son prix — mais pas encore par référence
   catalogue : le profil du panneau en désigne la moitié (BP → P25, BTR → P50)
   et cette moitié-là n'est pas lue. Les lignes partent donc au devis en ligne
   libre, sans `produitId`.
1bis. **Le J5 n'est ni détecté ni tarifé** : `codeDansTexte` ne le reconnaît
   pas et `TARIFS` ne le porte pas. La règle de pose basse l'attend
   (`estPoseBasse`), le chiffrage ne l'atteint pas.
2. **Panonceau 350×350** : 1 rail page AB, 2 rails page B. On retient 2. À
   trancher sur le catalogue papier.
3. **Familles de rails non saisies** : fluviaux, décors spécifiques, points de
   rassemblement, volets d'occultation, J10.
4. **Assistant IA du devis — LENT, PAS EN PANNE** (18 sept.). La chaîne de
   repli du 14 sept. est **déployée** (version 7, vérifiée identique au dépôt) :
   l'ancienne mention « à déployer » était périmée. Mesuré le 18 :
   `gemini-3.6-flash` répond **503 « high demand »** en une demi-seconde (sans
   gravité, c'est un incident Google du jour) et `gemini-3.5-flash-lite` prend
   **62 s** sur un devis de vingt lignes — il réfléchit avant d'écrire. La
   fonction rendait donc bien sa réponse ; l'écran ne montrait qu'un rouet.
   Depuis : chrono à l'écran, mot qui rassure passé 15 s, bouton « Arrêter »,
   modèle et durée sous la réponse ; côté fonction, une borne par appel
   (`ATTENTE_MODELE_MS`, 90 s), un budget de chaîne (`BUDGET_MS`, 170 s) et la
   durée de chaque tentative dans les journaux comme dans `essais`.
   **À déployer** : `.\deploy-function.ps1 devis-assistant`.
5. **DEV-2026-135** : ligne « KIT FLOWFAST 319 ROAD (45,8 kg) » à 0 €. La fiche
   FLOWFAST319R est à 0 € depuis le 11/10 (prix passé de 458,49 → 379 → 0 €).
   À clarifier : kit chiffré par ses composants (voulu), ou prix perdu sur la fiche.

## Prix spécifiques dans la fiche client (17 nov.)

Fiche client → Tarifs → **Prix spécifiques** (`PrixSpecifiquesClient.tsx`) :
un article + un prix HT convenu avec ce client. Même table que les prix
appris des offres (`memoire_prix`, clé = référence Odoo, sinon MonCRM —
`referencePrixClient`) ; `numero_offre` vide = prix saisi. Écrit aussitôt
(fiche déjà enregistrée), « Annuler » ne le défait pas. Le devis l'applique
dans `prixDeBase` AVANT niveau, gamme et palier (`prixClientDeProduit`),
sauf sur un modèle système ; repère « PC » à côté du Net HT. Les lignes
figées d'un devis enregistré gardent leur prix. ⚠️ Les 2 prix appris
existants s'appliquent désormais aussi dans l'éditeur de devis.
Lignes d'un modèle système insérées (« + N lignes », `insererLignesSysteme`)
ou dupliquées pour un client (`duplicateSystemeEtRemplir`) : prix du client
(prix spécifique d'abord) et **remise du modèle remise à 0** — elle
s'ajoutait au prix net du client (SYS Flowfast 215 2mm Quartz collor :
4 lignes remisées). Une remise dictée reste.

## Kits SNLR/SNLC petits conditionnements (17 nov.)

6 articles créés en base : SNLR-025, SNLR-05, SNLR-1, SNLC-025, SNLC-05, SNLC-1.
Catégorie ISOMARK / FLOORING / GRANULATS, TVA 20 %. Calculés comme SNLR2 :
achat = charge sac au prorata + main d'œuvre QRM ; revendeur = achat × 1,8 ;
public = revendeur ÷ 0,7 ; paliers 1 / 5 / 10 (forfait préparation QRM 15 €
par commande réparti). Note sur chaque fiche : « à mélanger avec 0,25 / 0,5 / 1 kg
de Flowfast 319 unpigmented ».

Migration `20261117150000_kits_charge_flowfast319.sql` (calcul initial) puis
`20261117160000_kits_charge_mo_qrm.sql` (recalcul selon tarif QRM 2026) —
les deux appliquées, committées et poussées.

**Main d'œuvre QRM extrapolée du tarif :**
- SNLR : ≈ 2,00 €/sac + 0,514 €/kg (droite des 3 sacs du tarif : 2,91 / 5,83 / 11,65 kg → 3,50 / 5,00 / 8,00 €).
- SNLC : ≈ 1,10 €/sac + 0,677 €/kg (prolongation de SNLC2 et SNLC5 ; moins fiable).

⚠️ **À CONFIRMER PAR LE FABRICANT QRM.** Chaque fiche porte la note interne
« MAIN D'ŒUVRE QRM x € PAR SAC — À CONFIRMER PAR LE FABRICANT QRM ». Corriger
la main d'œuvre sur la fiche → achat se recalcule ; **les paliers sont enregistrés
en dur et ne suivent pas** : les reprendre à la main ou demander un recalcul.

⚠️ SNLR1 (1,455 kg, hors tarif QRM) : MO fiche = 2,07 €, règle QRM ≈ 2,75 €. Non touché.
⚠️ SNLC1/SNLC2/SNLC5 existants : coefficient ≈ 3,07, paliers saisis à la main — calcul différent des 3 nouveaux SNLC.

## Fiche client : recherche dans Odoo (18 nov.)

Bouton **« Rechercher dans Odoo »** (nouveau client) ou **« Compléter depuis Odoo »** (fiche existante)
dans l'onglet Infos. Code : `ficheClientOdoo.ts`, `RechercheClientOdoo.tsx`, `Clients.tsx` ;
côté fonction, mode `ficheClient` d'`odoo-prix` (**version 89 déployée**).

- **Recherche mot à mot** (et multi-mot dans le désordre) dans nom, société, courriel, ville, TVA.
- **Encart de résultats** : société, adresses de facturation/livraison, contacts à cocher.
  - **Adresse principale** = adresse de facturation Odoo s'il y en a une, sinon siège.
  - **Adresses de la fiche** = autres adresses (livraison, siège quand la facturation est ailleurs) ;
    la première livraison est cochée par défaut. ⚠️ Doublon = même rue + CP + rôle ; rôle seul
    différent → deux adresses distinctes.
  - Contacts cochés d'office si la recherche portait sur eux.
- **Remplir** : adresse, téléphone, courriel, TVA, SIRET, règlement (ramené à 30J, 45J FDM…),
  contacts, note « partenaire #id » ; puis tarifs Odoo relus automatiquement.
- Sur une **fiche existante** : ne remplit que les champs vides, ne duplique pas les contacts
  ni les adresses existantes.
- ⚠️ Le n° de TVA absent chez Odoo reste vide (pas calculé depuis le SIRET).
- ⚠️ Nom tout en majuscules → tout dans le champ nom, sans découper le prénom.
- **Si le client est déjà dans le CRM** (même TVA, SIRET, courriel ou raison sociale),
  bandeau orange avec « Ouvrir cette fiche ».
- Rien n'est jamais écrit dans Odoo.
- ⚠️ Hover sur le bouton : fond violet foncé (correctif f11e0ea, 18/11).

## F1 Mortar : dosage selon l'épaisseur (oct. 2026)

`dosageEpaisseur.ts`, migration `20261014140000_dosage_epaisseur_f1_mortar.sql`.
Devis système **DEV-2026-142 « Flowfast F1 Mortar »** (client SYSTEME, statut système) :
groupe Primaire (FLOWFAST 107 Primer + Quartz 0,3-0,8 + Catalyst 2 kg) + groupe F1 Mortar.

**Calcul** : 2,12 kg/m²/mm s'applique au **mélange entier** (granulats compris).
La part du kit = poids total × (poids kit / poids mélange). Ex. 30 mm :
2,12 × 30 = 63,6 kg/m² total → kit = 63,6 × 20/28 = **45,43 kg/m²** (28 kg = 20 kg kit + 8 kg sable 2-8
du palier 25 mm). Validé par l'utilisateur.

Paliers (épaisseur min du palier, conso kit, granulats par kit) :
6 mm → 12,72 kg/m², aucun granulat | 25 mm → 37,86 kg/m², 8 kg 2-8 |
50 mm → 60,57 kg/m², 3 kg 2-8 + 12 kg 8-16 | 120 mm → 129,80 kg/m², 4,8 kg 2-8 + 6,4 kg 8-16 + 8 kg 16-32.

- Champ **« Épaisseur mm »** dans le devis, pris en compte à la sortie du champ.
- Granulats cochés d'office sous la ligne, lien restant après changement d'épaisseur.
- **Épaisseur affichée sur le PDF** : « Épaisseur : 30 mm » (tableau système) ou « ép. 30 mm » (standard).
- ⚠️ Sable 2-8, 8-16, 16-32 : pas d'article catalogue, lignes libres à 0 €, « prix à saisir ».
  Dès qu'un article existe, le rattacher dans le tableau de la fiche FLOWFASTF1.
- ⚠️ La modification refusée (`dosageEpaisseur.ts`) avait malgré tout été écrite ; elle a été annulée
  (calcul d'origine rétabli, tests verts).
- **280 kg de sable sur PDF** : colonne KG (non Unité) pour une ligne libre vendue au kilo.
- **Duplication / reprise modèle** : les lignes de granulat conservent leur lien avec leur ligne F1
  (correctif `ffc1897`).

## Menu : déplacement par appui long et inter-groupes (21 nov.)

`useReordonnerAppuiLong.ts`, `ordreNav.ts`, branché dans `CRMLayout.tsx`.
Commits 22e8fc9 (appui long), e49adaf (inter-groupes), b67b4eb (mâts neufs).

- **Appui long ~0,5 s** puis glisser : réordonne les entrées du menu. Un clic bref ouvre toujours la page.
- **Premier niveau entre lui** : Tableau de bord, CRM, groupes Vente/Achat/Paramètres…
- **Pages d'un groupe** : peuvent sortir du groupe, changer de groupe, ou rejoindre le premier niveau.
  Maintenir ~0,6 s sur l'en-tête d'un groupe l'ouvre et y insère l'entrée en tête.
- **Un groupe entier** ne bouge qu'au premier niveau ; CRM est un lien simple : on ne peut rien y déposer.
- Message « Menu réorganisé » + bouton **« Ordre d'origine »**. Ordre gardé dans ce navigateur seulement.
- Rien ne se déplace menu replié en icônes. ⚠️ Le menu de l'appui long mobile est supprimé par le geste.
- ⚠️ Testé uniquement par tests automatiques (50 tests) ; à essayer sur mobile.

## Chiffrage ISOSIGN : lien dans le menu (21 nov.)

Clic sur **« Chiffrage ISOSIGN »** dans le menu CRM → lance `Chiffrage ISOSIGN.bat`
(protocole custom enregistré dans le registre Windows par `Installer le lien MonCRM.bat`),
qui ouvre la fenêtre noire (serveur Python) et la page. Si la fenêtre tourne déjà, seule la page s'ouvre.
Sur un autre poste ou si le dossier change de place, relancer `Installer le lien MonCRM.bat`.
Bulle au lancement : « Lancement du Chiffrage ISOSIGN… » (note de dossier retirée, commit e5c5dca).

## Plans directionnels : mâts neufs tous/aucun (21 nov.)

Boutons **Tous** / **Aucun** dans l'encart des plans pour cocher ou décocher tous les mâts neufs
d'un clic. Compteur « N / M ensemble(s)… ». Case par ensemble toujours disponible pour le détail.
Bouton grisé quand sans effet. Commit b67b4eb.

## CA Odoo : tableau par commercial et hors FM (21 nov.)

Dans la tuile CA Odoo et dans l'onglet **CA ISOFLOOR** de l'export Excel :

- **Tableau par commercial** (modèle Odoo) : colonnes = mois de jan. à oct., Total HT ;
  lignes = Total + un commercial par ligne.
- **Ligne CA national hors FM** = Total − François MOUHOT, pour chaque mois.
  Cumul 2026 au 11/10 : Total 273 283,17 €, FM 247 366,35 €, hors FM **25 916,82 €**.
- **Sous ISOSIGN** : ligne « dont signalisation verticale (hors STI et RTE) » = `isosign_sv`.
- ⚠️ Factures CLIENTS seulement (`move_type`) : sans ce filtre, les factures fournisseurs
  entraient en négatif (ligne « Sans commercial » à −166 068,75 €).

**Bouton « Extraire vers Excel »** dans la tuile, à côté d'« Actualiser ».
Fichier `CA_Odoo_<date>.xlsx` : onglets Marques / Réalisé mensuel / CA ISOFLOOR / **Rémunération FM**.
L'onglet Rémunération FM = recap par mois (Total isofloor, FM, hors FM, Rémunération brute FM
= hors FM × taux en vigueur), en formules Excel. Taux actuellement 2 % (voir reprise section Rémunération).

**STI 2025 réel** : chaque mois 2025 complet provient du fichier Excel
`12 CA ISOSIGN 2025 y compris STI.xlsx`, ligne François Mouhot, non d'Odoo.
Chiffres retenus (jan → déc. 2025, €) :
47 425 / 85 260 / 74 497 / 70 528 / 95 280 / 141 620 / 117 306 / 43 453 / 74 407 / 126 720 / 59 960 / 10 192.
⚠️ Redéployer `ca-refresh` AVANT d'actualiser, sinon l'actualisation écrase les mois du fichier.

## Pièces jointes visibles sur les cartes de devis (21 nov.)

`DocumentsDevis.tsx`, `piecesJointesDevis.ts`, branché dans `Devis.tsx`.
- **Vue cartes** : lien par document sous la ligne client/date (icône PDF/image/lien, nom).
  Clic → ouvre dans un nouvel onglet, sans ouvrir le devis.
- **Vue tableau** : trombone à côté du n° ; un seul document → ouverture directe ;
  plusieurs → compte + liste déroulante.
- Document ajouté depuis « Notes & Fichiers » → visible sur la carte après fermeture du devis.
- Document confidentiel affiché avec un cadenas.

## Allègement JSON du Chiffrage (21 nov.)

`projetChiffrage.ts` (branché dans `DevisChatter.tsx`) : un `Projet_….json` joint à un devis
ne garde que les images des articles effectivement posés ou chiffrés. Sur DISPAM 45 :
2,10 Mo → 0,37 Mo (56 images de panneaux retirées, plan et métré intacts).

Le Chiffrage lui-même (`chiffrage.html`, dossier ChiffrageISOSIGN) : même filtre à l'enregistrement
(`btnSaveProj`, fonctions `codesDuProjet` / `imagesDuProjet`). **Pas de git** dans ChiffrageISOSIGN,
modification directe dans le fichier ; historique OneDrive permet de revenir en arrière.
⚠️ Si une autre session touche `chiffrage.html`, vérifier que les deux modifications cohabitent.
À l'ouverture d'un projet allégé, le Chiffrage ajoute ses images à la bibliothèque existante : rien n'est perdu.

## Systèmes depuis les devis modèles (21 nov.)

`systemesDevis.ts`, `rapprochementSysteme.ts`. Les devis au statut **« système »** (client SYSTEME)
sont lus comme modèles de système, en plus de la table `systemes` (Flowcrete).
- Consommation absente → lue dans la note de la ligne (« @ 0,5 kg/m² »).
- Groupe « Tire à zéro » du modèle → facultatif.
- Nombres dans le nom (« 107 », « 319 ») comptent dans le rapprochement : « 107 flowfast 319 Road »
  retrouve DEV-2026-036 (Flowfast 107 + 319 Road), pas la version Road seule.
- ⚠️ DEV-2026-036 incomplet : quartz `consommation: 1` mais note dit 0,5 kg/m² ;
  primaire sans consommation propre. À corriger sur le devis modèle.
- ⚠️ Devis avec vrai client (DEV-2026-012…) ne sont PAS sources de modèle.

## Bug : enregistrer une fiche article effaçait la remise des lignes (21 nov.)

**Cause** : `Produits.tsx`, à l'enregistrement d'une fiche article, réécrivait le prix public
sur **toutes les lignes de tous les devis** portant cet article — remise client remise à zéro,
désignation repassée à celle du modèle. Déclenchait aussi via « ↗ modifier la fiche » depuis une ligne.
DEV-2026-139 (TOP SIGNALISATION) : FLOWFASTF1 passé de 85,28 € (−30 %) à 121,83 € et envoyé
au client à ce prix.

**Correction** : enregistrer une fiche n'écrit plus aucune ligne de devis.
Pour répercuter un changement de prix, utiliser **« ↻ Re-tarifer les lignes »** dans le devis.
⚠️ DEV-2026-139 : re-tarifer et renvoyer une version corrigée si nécessaire.

## Articles Odoo retenus : remise négociée appliquée (21 nov.)

Auparavant, un article retenu chez Odoo se chiffrait toujours au tarif de gamme.
Désormais :
- Si la fiche locale est plus récente qu'Odoo → chiffré comme un article local (remise client, gamme, contrat).
- La **remise négociée** du client (les 30 % de TOP SIGNALISATION) s'applique en premier.
- Désignation, catégorie et unité restent reprises d'Odoo sans comparaison de date.

## Filtre par client dans l'onglet Relances (21 nov.)

Liste déroulante « Tous les clients » à droite des boutons de filtre. Ne propose que les clients
ayant au moins un devis en attente ; compteurs des trois boutons suivent le filtre.
Lien « effacer » remet tous les clients. Remis sur « Tous » en quittant la page.

## Assistant vocal (21 nov.)

`AssistantVocal.tsx`, `assistantVocal.ts`, `stockDisponible.ts`, branché dans `CRMLayout.tsx` et `VoiceButton`.

- Bouton 🎤 « Assistant vocal » dans le menu, sous « Analyse de document » (séparé par un trait).
  Raccourci **Alt+M**. Panneau en bas à droite ; dire « aide » pour la liste des commandes.
- **Un seul micro** dans toute l'application : fusionne le micro de l'en-tête du devis,
  les boutons Dicter (analyse, assistant IA, devis vocal, veille vocale) et l'assistant.
- **Navigation** : « ouvre les devis », « va aux clients », « ouvre le stock dans une nouvelle fenêtre »…
- **CRM** : « nouvelle tâche », « nouvel appel pour Dupont », « nouveau rendez-vous »,
  client pré-rempli si non ambigu.
- **Devis** : « nouveau devis », « cherche le devis 112 », « ouvre le devis Eiffage Pantin ».
- **Stock** : « stock du produit KC1 800 », « combien de ECLIPSE25 en stock » — disponible, stock, Odoo.
- **Champs ouverts** : « aller au titre », « description », « date planifiée demain », « valider »,
  « clique sur Envoyer »… Dictée libre dans les champs ; « corrige », « efface tout ».
- **Apprentissage** : phrase inconnue → « me l'apprendre ? » ; geste à la souris → « terminé » → « oui ».
  Bouton « Oublie la commande … » ou croix dans l'aide. Stocké dans ce navigateur seulement.
- **Pendant la dictée dans une zone ciblée** (analyse, veille…) : aucune commande interprétée,
  panneau affiche « Dictée dans … ». « Fin de dictée » ou « stop » pour revenir aux commandes.
- ⚠️ Chrome / Edge uniquement. Phrases apprises locales (pas en base).

## Trame TRAMPAV2.10X10 : consommation m² (26 nov.)

Fiche TRAMPAV2.10X10.DROITE.2958.696 réglée en base : consommation en **m²**, **12 m²/carton**.
Sur DEV-2026-181, la ligne affiche « ↳ 10,5 m² chantier (390,93 €) · 12 m² cond. »
et le coût chantier est à 390,93 € (au lieu du carton entier).

## Autorisations SQL Supabase et permission Claude (26 nov.)

`.claude/settings.json` : noms des connecteurs Supabase SQL autorisés mis à jour
(ancien + nouveau nom), commit 34ca5c9. Claude peut désormais exécuter des requêtes
SQL directes (lecture, écriture, suppression) sans demande de confirmation.

## Agent mail : catégorie "Devis fournisseur" (29 nov.)

`CategorieMail` a une 5e valeur : `'devis_fournisseur'`. Un fournisseur qui envoie
son devis, offre ou proforma n'est **pas** une demande de devis.

- **Tri IA** : consigne ajoutée au prompt Gemini.
- **Correction déterministe** à l'affichage (s'applique aux tris déjà en cache sans
  relancer Gemini) : un mail passe en `devis_fournisseur` si l'objet annonce un devis
  « pour ISOSIGN / ISOFLOOR / ISOMARK » (sans le mot « demande »), **ou** si l'adresse
  expéditeur correspond à une fiche fournisseur et aucun client.
  `corrigerTriFournisseur` dans `agentMail.ts`.
- **Bouton** « Créer devis fournisseur » à la place de « Proposer un devis » ; ouvre
  l'analyse avec `typeImpose = 'devis_fournisseur'`.
- **Rang** dans la liste : après les suites de devis, avant les commandes.
- Commit 49afbc6. 5 nouveaux tests (78 au total).

## Analyse : peinture neutre ISOMARK teintée (29 nov.)

Nouveau module `src/lib/peintureTeintee.ts`. Déclenché seulement si le document
contient le mot « neutre ».

**Règles :**
- Consommation : **0,75 kg/m²**, arrondi au seau de 25 kg supérieur **par teinte**.
- Pigment : **10 % du poids de peinture** par teinte (20 % pour un jaune = deux
  pigments par seau).
- Un nombre de seaux écrit par le client est pris tel quel.
- Blanc = RAL 9010, jaune = RAL 1023. Couleur sans RAL : « RAL à préciser ».
- Article neutre : `ISOMARK.NEUTRE.25KG.12SEAUX` (`referenceImposee = true` →
  Odoo ne peut pas le remplacer par un article voisin).
- Article pigment : `PIGMENT2,5KG.L{RAL}` (`referenceImposee = true`).
- Fautes de frappe : couleur reconnue au début du mot (« BLANCHECHE » = blanc).
- Une ligne en seaux sans le mot « peinture » est quand même convertie si le
  document parle de peinture neutre et que la ligne nomme une teinte (`estLignePeinture`).
- Code RAL à 4 chiffres juste après une couleur (« blanc 9010 ») lu comme RAL
  s'il est valide. Pas devant m² ou kg.

Exemple D2Z (220 m² RAL 3016 + 2 seaux blanc 9010) → 9 × NEUTRE, 7 × PIGMENT2,5KG.L3016,
2 × PIGMENT2,5KG.L9010.

Commits 158cee8 (module + tests), 125567d (blanc seaux sans « peinture »). 14 tests.

⚠️ **À vérifier au premier essai réel :** `PIGMENT2,5KG.L{RAL}` peut être absent
d'Odoo → négoce sans prix. Neutre au prix contrat Odoo (72,80 €). Port attendu :
9 × 25 + 9 × 2,5 = 247,5 kg → tranche 101-700 kg = 178 € — non vérifié en live.

## Pigment 2,5 kg pris dans MonCRM + suppression de lignes (29 nov.)

**Pigment pris dans MonCRM** (commit 7931b2b) :
- Si Odoo ne connaît pas `PIGMENT2,5KG.L{RAL}`, la fiche **PIGMENT2,5KG** de MonCRM
  est utilisée avec la teinte RAL choisie. Prix MonCRM (remise client).
- `referenceImposee = true` : Odoo ne remappe plus par ressemblance (évite le retour
  de PIGMENT25KG à 0,70 €).
- À l'export Odoo : gamme ISOFLOOR → ligne en **NEG.SH**, teinte dans le libellé.

**Suppression / ajout de lignes à l'analyse** :
- Chaque ligne a une **corbeille**. La ligne retirée est grisée/barrée ; « Rétablir » la remet.
- Une ligne retirée ne compte plus dans le total, le port ni les brides, et ne part pas au devis.
- **Mémorisation** : une ligne retirée est retenue pour la même demande ; la fois
  suivante elle est déjà retirée avec la mention « déjà retirée sur une demande identique ».
- « Rétablir » efface ce souvenir.
- Lignes ajoutées à la main : non retenues automatiquement (décision du 29/11).

## Port Odoo : poids lu dans la désignation (29 nov.)

⚠️ **DEV-2026-213 (AF043043)** : neutre ISOMARK à 0 kg sur sa fiche → port parti en
tranche 1-25 kg (22,5 kg) au lieu de 101-700 kg (247,5 kg). Corrigé à la main dans Odoo.

**Correctif** (commit 2daabb0) : quand `produits.poids` est absent ou nul,
`poidsUnitaireDe` lit le premier « X kg » dans la désignation de l'article
(« ISOMARK NEUTRE 25 KG » → 25 kg). Appliqué partout : port automatique du devis,
aperçu, choix du port SH envoyé à Odoo.

⚠️ **Odoo ne connaît pas le poids** du neutre ni des pigments sur ses propres lignes.
Si quelqu'un clique « Mettre à jour les frais d'expédition » dans Odoo, le port sera
recalculé à 0 kg. Renseigner les poids directement dans Odoo pour l'éviter.

## Assistant vocal : diagnostic et appli installée (29 nov.)

Commits 9dda007, e4d43d2, d149785, 7a674e9, 236e4dd.

**Cause trouvée** : dans l'appli MonCRM installée (PWA, Chrome 158, Windows),
`webkitSpeechRecognition` reçoit le son mais ne renvoie jamais de résultat
(erreur « aborted »). Dans un **onglet Chrome normal**, la dictée fonctionne.

**Message dans l'appli** : si Chrome détecte le mode standalone, le panneau affiche
« dans l'appli installée, Chrome ne renvoie pas la dictée. Ouvrez MonCRM dans un
onglet Chrome (crmpool.vercel.app) pour dicter. »

Traces console `[assistant vocal]` : micro ouvert / son reçu / fin du son /
mots reconnus / erreurs / dictée envoyée. Utiles pour diagnostiquer un prochain incident.

## Articles et étiquettes SNLC/SNLR : complétion (01 déc.)

### SNLC10 et étiquettes SNLC

**SNLC10** créé en base sur le modèle de SNLC5 : « SNLC 319 Concrete (10,08 Kg) »,
20 kg de résine. Migration `20261201100000_snlc10.sql`.

**Étiquettes SNLC** (dossier `ISOFLOOR\02 MARKETING\ETIQUETTES\SNLC`) :
SNLC-025.pdf, SNLC-05.pdf, SNLC-1.pdf générées sur le modèle de SNLC_1.pdf.
Générateur : `scripts/etiquettes/etiquettes_snlc.py`.

**Règles arrêtées pour toutes les étiquettes SNLC :**
- Pigments : **10 % du poids de résine** (l'étiquette originale SNLC_1 était à 8 % — corrigée).
  Migration `20261201120000_pigment_10pct_snlc.sql` (système « Flowfast 319 Concrete » aussi corrigé).
- Catalyst : au gramme inférieur ; au **dixième de gramme dès que l'arrondi retire > 5 % de la dose**.
- Composition SNLC-025 en corps 7,8 (légèrement réduit pour tenir sur 2 lignes) : accepté.
- Mention « * RAL 1024 x2 » recopiée telle quelle.

**Poids SNLC1 corrigé** : 1,26 kg (était 1,165 kg — confusion avec SNLR-1). Migration `20261201140000_snlc1_poids.sql`.

### Étiquettes SNLR

**9 étiquettes** dans `ISOFLOOR\02 MARKETING\ETIQUETTES\SNLR`, sur le modèle visuel SNLC :
SNLR_11, SNLR_5, SNLR_2, SNLR_1 (1,455 kg / 1,25 kg résine), SNLR-1 (1,165 kg / 1 kg),
SNLR-05, SNLR-025, SNLR_AD, SNLR_T.
Générateur : `scripts/etiquettes/etiquettes_snlr.py`.

Différences par rapport au modèle SNLC :
- **Ligne supplémentaire** « < 0°C + 404 Accelerator » (5,0 %).
- **Surface : 1 kg/m²** pour tous, y compris AD et T (22,6 m² par kit de 22,65 kg).
- Pigments à 10 % et règle Catalyst identiques aux SNLC.
- ⚠️ **SNLR_1 ≠ SNLR-1** : SNLR_1 = article SNLR1 du CRM (1,455 kg / 1,25 kg résine) ;
  SNLR-1 = petit kit (1,165 kg / 1 kg résine).

**ETIQUETTE SNLR.xlsx corrigé** : feuilles SNLR5, SNLR2, SNLR1 avaient la composition de SNLR11 ;
corrigées sur la résine de leur propre sac. Feuille SNLR11 inchangée.
⚠️ Originaux sauvegardés dans le dossier temporaire de la session (`scratchpad\etiq\origine`).

### Paliers de prix SNLR et SNLC dans le CRM (01 déc.)

**14 articles** (SNLR-025 à SNLR11, SNLC-025 à SNLC10) ont maintenant un palier
pour chaque quantité de **1 à 10 sacs** (SNLR1 garde en plus son palier à 20 sacs).

Règles :
- **SNLR et petits SNLC** (-025, -05, -1) : revendeur = (achat + 15 € ÷ qté) × 1,8 ; public = revendeur ÷ 0,7.
- **SNLC1, SNLC2, SNLC5, SNLC10** : même courbe × 1,85, arrondie à 0,50 €.
- Un palier n'est jamais plus cher que le précédent (SNLR5 : 20 € à 4 et 5 sacs).

Migrations : `20261201160000_snlr11_paliers.sql` (SNLR11 recalculé — l'ancien 1 sac < 2 sacs),
`20261201180000_paliers_snl_1_a_10.sql`.

⚠️ **Points ouverts :**
- Main d'œuvre QRM à confirmer pour SNLR1, SNLR-1, SNLR-05, SNLR-025 et SNLC1, SNLC-1, SNLC-05, SNLC-025.
- **Paliers de SNLR1 calculés sur l'ancien achat de 2,70 €** (fiche à 2,86 €) : incohérence gardée pour homogénéité, à corriger quand QRM confirme.
- **HDK N20 : 4 g/kg** de résine dans nos fiches et étiquettes ; tarif QRM dit 2 g/kg → à clarifier avec QRM.
- **Formules SNLR AD et SNLR T** (sacs de 5,825 kg × 2 par 10 kg résine) : composition propre non encore transmise à Odoo.

### Mail nomenclatures Odoo

Mail rédigé prêt à envoyer (destinataire = personne chargée des nomenclatures Odoo) :
formules SNLR (1,165 kg/kg résine) et SNLC (0,504 kg/kg résine), niveaux vrac (SNLR775 / SNLC1200)
et sacs, prix QRM par sac, paliers 1 à 10. Hors Odoo : rien n'a été écrit dans Odoo.

## Devis : « Qté chantier » lisible et basculée d'un geste (3 déc.)

- **Contenants de la couche** (`contenantsCouche.ts`) : en « Qté chantier »,
  la quantité d'une ligne est le besoin cumulé de l'article (184 sacs de
  quartz sur le primaire, 0 sur la masse). Sous la quantité, en gris,
  ce que la couche demande SEULE — « (23 × 25 kg) » — dans l'éditeur et
  dans le PDF (`DevisPreview`, colonne quantité). Information seulement,
  jamais comptée dans le total de la ligne.
- **Bouton « Quantités » en tête du devis** (encart surface globale,
  `basculerToutChantier`) : « Qté auto (par couche) » / « Qté chantier (tout
  le devis) ». Bascule les lignes dont la quantité se calcule (article,
  surface, conso) ; une quantité forcée à la main, un granulat ou une option
  qui suit sa ligne, le catalyseur ne bougent pas. Le libellé dit
  « (n/m en chantier) » quand le devis est mélangé.
- **Kits à préparer dans la Mise en œuvre** (`kitsMiseEnOeuvre.ts`, en tête
  de « (Re)générer le récap », onglet MO) : par groupe, les kits et la dose
  de chaque article par kit, SANS PRIX. Taille de kit écrite dans les notes
  du groupe (« 20 kits de 2 m² » du marquage), sinon zones d'environ 20 m².
  Lignes à la surface du groupe = communes ; lignes plus petites dont la
  somme refait la surface (gris clair 700 + gris foncé 450, hachures jaune
  26 + noir 13) = une zone chacune avec ses kits. Contenant quand la dose
  tombe juste (« 1 × SNLC-1 »), sinon « à peser dans … ». En fin de groupe,
  « À sortir » : total kg et contenants. **Un mélange par couche** : la même
  résine sur deux lignes (319 à 0,5 puis 0,3 kg/m²) = deux couches, chacune
  son mélange par kit ; pigment et catalyseur partagés au prorata de la
  résine de la couche (dosés sur elle).

