import type { Systeme } from '@/lib/systemes';

/**
 * Reconnaissance d'un SYSTÈME dans une ligne de demande client.
 *
 * Une demande de résine ne nomme pas un article, elle nomme une mise en
 * œuvre : « SYSTEME FLOWSHIELD COMFORT 3MM · 30 ». Il n'existe aucun article
 * de ce nom au catalogue, et le rapprochement par le libellé allait chercher
 * ce qui contenait le mot « système » — un SYSTÈME D'ACCROCHE (KIT DE 2
 * CROCHETS) POUR PANNEAU à 0,70 €, chiffré 30 fois, soit 21 € pour un
 * chantier de 1 980 €.
 *
 * Le bon geste n'est pas de mieux noter les articles : c'est de reconnaître
 * qu'on ne cherche pas un article. Un système se décline ensuite en ses
 * composants — primaire, couche de masse, finition — chacun avec son dosage
 * au m², son conditionnement et son prix.
 *
 * La reconnaissance est EXIGEANTE : tous les mots significatifs du nom du
 * système doivent figurer dans la demande. « Flowshield SL » ne répond pas à
 * « flowshield comfort », et « système d'accroche » ne répond à rien. Un
 * système reconnu à tort coûte plus cher qu'un système non reconnu : le
 * second se voit, le premier remplace un chiffrage par un autre.
 */

export interface RapprochementSysteme {
  /** Le nom retenu, tel qu'il est en base — « Flowshield Comfort ». */
  nom: string;
  /** Toutes les variantes portant ce nom, dans l'ordre de la base. */
  variantes: Systeme[];
  /**
   * La variante que la demande désigne sans ambiguïté : l'unique, ou celle
   * dont l'épaisseur correspond. Absente quand il reste à choisir — on ne
   * tranche pas entre 2 mm et 3 mm à la place du chargé d'affaires, l'écart
   * est de 620 € sur 30 m².
   */
  retenu?: Systeme;
  /** Épaisseur lue dans la demande, en millimètres. */
  epaisseurMm?: number;
  /** Surface lue dans la demande, en m². Absente si la demande n'en porte pas. */
  surfaceM2?: number;
  /** Les dimensions d'un tracé — « 0,10 m de largeur x 965 ml ». */
  trace?: DimensionsTrace;
  /** À afficher tel quel : ce qui a été compris, ou ce qui manque. */
  pourquoi: string;
}

/* ── Normalisation ───────────────────────────────────────────────────────── */

/**
 * Minuscules, sans accents, et un espace entre un nombre et l'unité qui le
 * suit : « 3MM » devient « 3 mm », faute de quoi ni l'épaisseur ni le
 * découpage en mots ne retrouvent leurs petits.
 */
export function normaliser(texte: string): string {
  return (texte || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    /* « m² » s'écrit aussi « m2 » : une seule forme à chercher ensuite. */
    .replace(/²/g, '2')
    /* « 1000×400 mm » : le signe de multiplication est un x. */
    .replace(/×/g, 'x')
    /* Flowcrete écrit ses gammes en anglais, ceux qui les vendent écrivent en
       français : « Flowshield Comfort » se demande « flowshield confort », et
       le système n'était pas reconnu pour une lettre. Les deux graphies sont
       la même chose. */
    .replace(/\bcomfort\b/g, 'confort')
    /* « 965ml », « 0.10m » : le mètre et le mètre linéaire aussi. */
    .replace(/(\d)\s*(mm|cm|ml|m2|m)\b/g, '$1 $2')
    .replace(/[^a-z0-9,.]+/g, ' ')
    .trim();
}

/**
 * Mots que le client ajoute et que la base ne porte pas — ou l'inverse. Les
 * écarter des deux côtés évite qu'un « système » de trop fasse échouer la
 * comparaison, et qu'un « système » tout court la fasse réussir.
 */
const MOTS_VIDES = new Set([
  'systeme', 'systemes', 'system', 'de', 'du', 'la', 'le', 'les', 'des', 'et',
  'en', 'pour', 'sur', 'au', 'aux', 'a', 'avec', 'ou', 'mm', 'cm', 'm2', 'kg',
  'ml', 'ep', 'epaisseur', 'fourniture', 'sol', 'resine',
]);

function motsSignificatifs(texte: string): string[] {
  return normaliser(texte)
    /* « 15 x 20 » et « 15x20 » : un format est un seul mot. */
    .replace(/(\d)\s*x\s*(\d)/g, '$1x$2')
    .split(/[^a-z0-9]+/)
    .filter(m => m.length > 1 && !MOTS_VIDES.has(m) && !/^\d+([.,]\d+)?$/.test(m));
}

/**
 * Le radical d'un mot, pour comparer un nom de système à une demande.
 *
 * Le client écrit « pavé rustique avec la colle », la base « Pavés à
 * coller » : sans radical, ni le pluriel ni l'infinitif ne se retrouvaient,
 * et le système n'était pas reconnu pour une lettre. On retire la finale
 * (-s, -e, -es, -er, -ee, -ees) des mots de quatre lettres et plus, des DEUX
 * côtés : la comparaison reste exacte sur ce qui reste.
 */
function radical(mot: string): string {
  return mot.length >= 4 ? mot.replace(/(ees|es|ee|er|e|s)$/, '') : mot;
}

/** Premier nombre suivi de « mm », en millimètres. */
export function epaisseurDansTexte(texte: string): number | undefined {
  const m = normaliser(texte).match(/(\d+(?:[.,]\d+)?)\s*mm\b/);
  return m ? parseFloat(m[1].replace(',', '.')) : undefined;
}

/** Premier nombre suivi de « m² » ou « m2 », en mètres carrés. */
export function surfaceDansTexte(texte: string): number | undefined {
  const m = normaliser(texte).match(/(\d+(?:[.,]\d+)?)\s*m2\b/);
  if (m) return parseFloat(m[1].replace(',', '.'));
  return traceDansTexte(texte)?.surfaceM2;
}

/* ── Tracés : bandes, lignes, flèches ────────────────────────────────────── */

/**
 * Largeur au-delà de laquelle un tracé n'est plus une BANDE. Le marquage se
 * demande en 0,10 m, parfois en 0,12 ou 0,15 m ; une flèche de 1,40 m n'en
 * est pas une.
 */
export const LARGEUR_BANDE_MAX_M = 0.15;

export interface DimensionsTrace {
  longueurMl: number;
  largeurM: number;
  /** « x 16 unités » : le nombre de tracés identiques. 1 par défaut. */
  nombre: number;
  surfaceM2: number;
  /** Largeur ≤ 0,15 m : on prépare de petits mélanges. */
  bande: boolean;
  /** « 965 ml × 0,1 m = 96,5 m² », à afficher tel quel. */
  calcul: string;
}

const enNombre = (v: string) => parseFloat(v.replace(',', '.'));
const enFrancais = (n: number) => String(Math.round(n * 1000) / 1000).replace('.', ',');

/**
 * Les dimensions d'un tracé : « Ligne jaune 0,10 m de largeur x 965ml »,
 * « Flèches bleu dimension 3ml x 1,40m x 16 unités », « bande de 10 cm sur
 * 120 ml ».
 *
 * La surface d'un marquage n'est presque jamais écrite : le client donne une
 * longueur et une largeur, et c'est la surface qui fait la consommation. Rien
 * n'est rendu sans une longueur ET une largeur — une largeur devinée ferait
 * une surface fausse que rien ne signalerait.
 *
 * ⚠️ Pour une flèche, la surface rendue est celle du RECTANGLE qui la
 * contient : un maximum, pas la surface peinte.
 */
export function traceDansTexte(texte: string): DimensionsTrace | undefined {
  const t = normaliser(texte);
  const ml = t.match(/(\d+(?:[.,]\d+)?)\s*ml\b/);
  if (!ml) return undefined;
  const longueurMl = enNombre(ml[1]);

  let largeurM: number | undefined;
  const m = t.match(/(\d+(?:[.,]\d+)?)\s*m\b/);
  const cm = t.match(/(\d+(?:[.,]\d+)?)\s*cm\b/);
  /* « bande 0,10 », « largeur 0,12 » : le mètre est sous-entendu. */
  const nu = t.match(/\b(?:bandes?|largeur|larg)\s*(?:de\s*)?(0[.,]\d+)(?![\d.,])/);
  if (m) largeurM = enNombre(m[1]);
  else if (cm) largeurM = enNombre(cm[1]) / 100;
  else if (nu) largeurM = enNombre(nu[1]);
  if (!(longueurMl > 0) || !largeurM || !(largeurM > 0)) return undefined;

  const n = t.match(/\bx\s*(\d+)\s*(?:unites?|u|pieces?|pcs?|fleches?)\b/)
    ?? t.match(/\b(\d+)\s*(?:unites?|pieces?|fleches?)\b/);
  const nombre = n ? parseInt(n[1], 10) : 1;

  const surfaceM2 = Math.round(longueurMl * largeurM * nombre * 1000) / 1000;
  return {
    longueurMl,
    largeurM,
    nombre,
    surfaceM2,
    bande: largeurM <= LARGEUR_BANDE_MAX_M,
    calcul: `${enFrancais(longueurMl)} ml × ${enFrancais(largeurM)} m`
      + (nombre > 1 ? ` × ${nombre}` : '')
      + ` = ${enFrancais(surfaceM2)} m²`,
  };
}

/* ── Bande dont la largeur reste à définir ───────────────────────────────── */

/**
 * UNE BANDE SANS LARGEUR : « Bandes de délimitation (jaune) », quantité 400.
 *
 * Le client donne une longueur et laisse la largeur au chiffreur (« 8 cm à
 * définir »). La quantité était prise pour une surface : 400 m² chiffrés pour
 * 400 ml × 0,08 m = 32 m², douze fois trop. La ligne se reconnaît à ses mots —
 * bande, ligne, délimitation, liseré… — ou à son unité (ml) ; une largeur
 * ÉCRITE (« 0,10 m de largeur x 965 ml ») relève de `traceDansTexte`, et une
 * surface écrite (« 120 m² ») n'est pas une bande.
 */
export function estDemandeDeBande(texte: string, unite?: string | null): boolean {
  const t = normaliser(texte);
  if (traceDansTexte(t) || /\d\s*m2\b/.test(t)) return false;
  if (/^(ml|m\.?\s*l\.?|metres? lineaires?|mètres? linéaires?)$/i.test(String(unite ?? '').trim())) return true;
  return /\b(bandes?|lignes?|delimitations?|liseres?|filets?|bordures?)\b/.test(t);
}

export interface BandeSaisie {
  longueurMl: number;
  largeurM: number;
  surfaceM2: number;
  /** Largeur ≤ 0,15 m : petits mélanges, comme un tracé. */
  bande: boolean;
  /** « 400 ml × 0,08 m = 32 m² », à afficher tel quel. */
  calcul: string;
}

/** La surface d'une bande dont la largeur a été SAISIE. Rien sans les deux cotes. */
export function surfaceDeBande(longueurMl: number | null | undefined, largeurM: number | null | undefined): BandeSaisie | undefined {
  if (!(longueurMl && longueurMl > 0) || !(largeurM && largeurM > 0)) return undefined;
  const surfaceM2 = Math.round(longueurMl * largeurM * 1000) / 1000;
  return {
    longueurMl, largeurM, surfaceM2,
    bande: largeurM <= LARGEUR_BANDE_MAX_M,
    calcul: `${enFrancais(longueurMl)} ml × ${enFrancais(largeurM)} m = ${enFrancais(surfaceM2)} m²`,
  };
}

/* ── Zones d'un système nommé une fois pour tout le document ─────────────── */

/**
 * La teinte d'une zone, au masculin : « Ligne jaune », « bandes blanches ».
 * Elle choisit le pigment — le jaune a le sien, dosé à part.
 */
export function couleurDansTexte(texte: string): string | undefined {
  const m = normaliser(texte).match(
    /\b(jaune|blanc|vert|bleu|rouge|noir|gris|orange)(?:he|e)?s?\b/);
  return m?.[1];
}

/** Toutes les teintes d'un texte, dans l'ordre : « hachures jaune/noir » → jaune, noir. */
export function couleursDansTexte(texte: string): string[] {
  const vues: string[] = [];
  for (const m of normaliser(texte).matchAll(/\b(jaune|blanc|vert|bleu|rouge|noir|gris|orange)(?:he|e)?s?\b/g)) {
    if (!vues.includes(m[1])) vues.push(m[1]);
  }
  return vues;
}

/**
 * DES HACHURES À DEUX TEINTES : « Zonage de sécurité piéton (hachures
 * jaune/noir) ». Elles se posent de deux façons, au choix du chargé
 * d'affaires (`ModeHachure`, `zonesDeHachure`) : la première teinte partout
 * et la seconde par-dessus sur la moitié, ou chacune sur sa moitié. Rien
 * sans un mot de hachure : « bandes jaunes et blanches » sont deux bandes.
 */
export function hachureDansTexte(texte: string): [string, string] | undefined {
  if (!/\b(hachures?|zebras?|damiers?|rayures?)\b/.test(normaliser(texte))) return undefined;
  const c = couleursDansTexte(texte);
  return c.length === 2 ? [c[0], c[1]] : undefined;
}

/** Les mots d'un tracé : ce qui distingue une zone d'un article. */
const MOTS_TRACE = /\b(lignes?|bandes?|fleches?|logos?|pictogrammes?|pictos?|marquages?|passages?|zones?|damiers?|chevrons?|bordures?|allees?|cheminements?|zebras?|hachures?|ilots?|aplats?)\b/;

/**
 * La flèche de référence : 0,123 m² peints pour 1 400 mm de long.
 *
 * Une flèche plus grande est la même, agrandie : sa surface croît au CARRÉ
 * de la longueur. 0,123 × (3000 / 1400)² = 0,564 — on retient 0,56 m² pour
 * une flèche de 3 m (arrondi au centième, règle du chargé d'affaires).
 */
export const FLECHE_REFERENCE = { longueurM: 1.4, surfaceM2: 0.123 } as const;

/** Surface peinte d'une flèche de `longueurM` mètres, au centième. */
export function surfaceFleche(longueurM: number): number | undefined {
  if (!(longueurM > 0)) return undefined;
  const r = longueurM / FLECHE_REFERENCE.longueurM;
  return Math.round(FLECHE_REFERENCE.surfaceM2 * r * r * 100) / 100;
}

/**
 * Les pictogrammes dont on connaît la surface peinte, pour une hauteur de
 * référence. Comme la flèche, un pictogramme agrandi garde sa forme : sa
 * surface croît au CARRÉ de la hauteur.
 *
 * Logo piéton : 1 000 mm de haut, ≈ 368 mm de large, 0,129 m² de blanc
 * (règle du chargé d'affaires). Un logo absent de cette table reste compté à
 * son rectangle, et l'écran le dit : un maximum, jamais une surface devinée.
 */
export const PICTOGRAMMES: readonly { nom: string; motif: RegExp; hauteurM: number; surfaceM2: number }[] = [
  { nom: 'piéton', motif: /\bpietons?\b/, hauteurM: 1, surfaceM2: 0.129 },
];

/** Surface peinte d'un pictogramme connu de `hauteurM` mètres, au millième. */
export function surfacePictogramme(texte: string, hauteurM: number): number | undefined {
  if (!(hauteurM > 0)) return undefined;
  const p = PICTOGRAMMES.find(x => x.motif.test(normaliser(texte)));
  if (!p) return undefined;
  const r = hauteurM / p.hauteurM;
  return Math.round(p.surfaceM2 * r * r * 1000) / 1000;
}

/* ── Signalétique au sol sans cote : flèches et piétons comptés ──────────── */

/**
 * « Signalétique au sol : 2 flèches directionnelles + minimum 10 pictogrammes
 * piétons » : des pièces comptées, AUCUNE cote. La ligne ne donnait aucune
 * surface et sortait du chiffrage.
 *
 * Règle du chargé d'affaires (03/12/2026) : une flèche sans cote se chiffre
 * pour **1 m** de long, un piéton sans cote pour **1 000 mm** de haut — tailles
 * modifiables à l'écran (`TAILLES_FLECHE_M`, `TAILLES_PIETON_M`), la surface
 * suivant au carré (`surfaceFleche`, `surfacePictogramme`). Le NOMBRE, lui,
 * n'est jamais supposé : écrit devant le mot (« 2 flèches »), sinon la
 * quantité de la ligne quand elle ne compte qu'une sorte de pièce.
 */
export type GenreSignaletique = 'fleche' | 'pieton';

export const TAILLE_DEFAUT_M: Record<GenreSignaletique, number> = { fleche: 1, pieton: 1 };
export const TAILLES_FLECHE_M = [0.5, 1, 1.4, 2, 3, 4, 5] as const;
export const TAILLES_PIETON_M = [0.5, 0.8, 1, 1.2, 1.5, 2] as const;

export interface ElementSignaletique {
  genre: GenreSignaletique;
  nombre: number;
  /** Longueur d'une flèche, hauteur d'un piéton, en mètres. */
  tailleM: number;
  /** La taille est celle par défaut, rien ne l'a écrite ni choisie. */
  defaut: boolean;
  unitaireM2: number;
  surfaceM2: number;
}

export interface SignaletiqueDemande {
  elements: ElementSignaletique[];
  surfaceM2: number;
  /** « 2 flèches de 1 m × 0,06 m² + 10 piétons de 1 m × 0,129 m² = 1,41 m² ». */
  calcul: string;
}

const PICTO = /\b(pictogrammes?|pictos?|logos?|symboles?|pochoirs?)\b/;

export function signaletiqueDansTexte(
  texte: string,
  quantite?: number | null,
  tailles?: Partial<Record<GenreSignaletique, number>>,
): SignaletiqueDemande | undefined {
  const t = normaliser(texte);
  /* Une cote écrite relève du calcul au tracé, au format ou à la surface. */
  if (/\d\s*(?:mm|cm|ml|m2|m)\b/.test(t)) return undefined;
  const aFleche = /\bfleches?\b/.test(t);
  const aPieton = /\bpietons?\b/.test(t) && PICTO.test(t);
  if (!aFleche && !aPieton) return undefined;
  const q = quantite && quantite > 0 ? Math.round(quantite) : undefined;
  const seul = aFleche !== aPieton;

  const nombreDe = (...motifs: RegExp[]) => {
    for (const motif of motifs) {
      const m = t.match(motif);
      if (m) return parseInt(m[1], 10);
    }
    return seul ? q : undefined;
  };
  const elements: ElementSignaletique[] = [];
  const ajouter = (genre: GenreSignaletique, nombre: number | undefined) => {
    if (!nombre || nombre <= 0) return;
    const choisie = tailles?.[genre];
    const tailleM = choisie && choisie > 0 ? choisie : TAILLE_DEFAUT_M[genre];
    const unitaireM2 = (genre === 'fleche' ? surfaceFleche(tailleM) : surfacePictogramme('pieton', tailleM)) ?? 0;
    elements.push({
      genre, nombre, tailleM, defaut: !(choisie && choisie > 0), unitaireM2,
      surfaceM2: Math.round(unitaireM2 * nombre * 1000) / 1000,
    });
  };
  if (aFleche) ajouter('fleche', nombreDe(/(\d+)\s*(?:grandes?\s+|petites?\s+)?fleches?\b/));
  if (aPieton) {
    ajouter('pieton', nombreDe(
      /(\d+)\s*(?:pictogrammes?|pictos?|logos?|symboles?|pochoirs?)\s*(?:de\s+|d')?pietons?\b/,
      /(\d+)\s*pietons?\b/));
  }
  if (!elements.length) return undefined;

  const surfaceM2 = Math.round(elements.reduce((s, e) => s + e.surfaceM2, 0) * 1000) / 1000;
  const morceau = (e: ElementSignaletique) => {
    const nom = e.genre === 'fleche' ? 'flèche' : 'piéton';
    return `${e.nombre} ${nom}${e.nombre > 1 ? 's' : ''} de ${enFrancais(e.tailleM)} m × ${enFrancais(e.unitaireM2)} m²`;
  };
  return { elements, surfaceM2, calcul: `${elements.map(morceau).join(' + ')} = ${enFrancais(surfaceM2)} m²` };
}

/**
 * UNE LIGNE « 2 FLÈCHES + 10 PICTOGRAMMES PIÉTONS » COUPÉE EN DEUX, au choix
 * de l'utilisateur (03/12) : chacune garde son système et choisit sa taille
 * de kit. Les morceaux sont ceux du client (« 2 flèches directionnelles »,
 * « minimum 10 pictogrammes piétons »), précédés de ce qui annonce la ligne
 * (« Signalétique au sol : »). `undefined` si la ligne ne porte pas les deux.
 */
export function separerSignaletique(texte: string): { fleche: string; pieton: string } | undefined {
  const s = signaletiqueDansTexte(texte);
  if (!s || s.elements.length < 2) return undefined;
  const deux = texte.indexOf(':');
  const tete = deux >= 0 ? texte.slice(0, deux).trim() : '';
  const corps = deux >= 0 ? texte.slice(deux + 1) : texte;
  const morceaux = corps.split(/\s*(?:\+|,|;|\bet\b)\s*/i).map(m => m.trim()).filter(Boolean);
  const trouver = (motif: RegExp) => morceaux.find(m => motif.test(normaliser(m)));
  const prefixe = (m: string) => (tete ? `${tete} : ${m}` : m);
  const nombre = (g: GenreSignaletique) => s.elements.find(e => e.genre === g)!.nombre;
  const fleche = trouver(/\bfleches?\b/) ?? `${nombre('fleche')} flèche${nombre('fleche') > 1 ? 's' : ''}`;
  const pieton = trouver(/\bpietons?\b/) ?? `${nombre('pieton')} pictogrammes piétons`;
  return { fleche: prefixe(fleche), pieton: prefixe(pieton) };
}

export interface ZoneDemande {
  surfaceM2: number;
  bande: boolean;
  couleur?: string;
  /** « 965 ml × 0,1 m = 96,5 m² », à afficher tel quel. */
  calcul: string;
  /** La surface est celle d'un rectangle englobant : un maximum. */
  maximum: boolean;
  /** Hachures à deux teintes, dans l'ordre écrit (`hachureDansTexte`). */
  hachure?: [string, string];
  /** Flèches et piétons comptés sans cote, à la taille par défaut ou choisie. */
  signaletique?: ElementSignaletique[];
  /** La couleur n'est pas écrite : flèches et piétons se peignent en blanc. */
  couleurParDefaut?: boolean;
}

/**
 * FLÈCHES ET PICTOGRAMMES SE PEIGNENT EN BLANC (règle du 03/12) : sans
 * couleur écrite, la zone prend le blanc (pas un passage piéton : c'est une
 * bande, pas un pictogramme) — c'est lui qui appelle le pigment au
 * chiffrage du système — et l'écran dit que c'est un défaut, modifiable.
 */
const couleurDeSignaletique = (t: string): { couleur?: string; couleurParDefaut?: boolean } => {
  const ecrite = couleurDansTexte(t);
  if (ecrite) return { couleur: ecrite };
  return /\b(?:fleches?|pictogrammes?|pictos?|logos?)\b/.test(t) ? { couleur: 'blanc', couleurParDefaut: true } : {};
};

/**
 * La zone que décrit une ligne quand le système est nommé ailleurs — « Merci
 * de chiffrer un système Flowfast 319 Concrete : » suivi de « Ligne jaune
 * 0,10 m de largeur x 965 ml ».
 *
 * La lecture du document range souvent la longueur dans la QUANTITÉ : la
 * ligne devient « Ligne jaune 0,10 m de largeur », quantité 965. On recolle
 * donc les deux :
 *   - largeur écrite sans longueur → la quantité est la longueur en ml ;
 *   - tracé complet (« 3 ml x 1,40 m ») → la quantité est le nombre de
 *     tracés, sauf si elle répète la longueur ;
 *   - « logo 1000×400 mm », quantité 20 → vingt rectangles.
 *
 * Rien n'est rendu pour une ligne qui ne parle pas d'un tracé : un « seau de
 * primaire » ne devient pas une zone.
 *
 * Une SURFACE donnée telle quelle — « Zébra teinte jaune : 205 m² », ou la
 * quantité lue en m² (`unite`) — est la zone elle-même : le métré sur plan du
 * Chiffrage ISOSIGN envoie ainsi zébras, îlots et aplats, surface PEINTE déjà
 * calculée (un zébra « vide + plein » n'en peint que la moitié).
 */
export function zoneDeDemande(
  texte: string,
  quantite?: number | null,
  unite?: string | null,
  tailles?: Partial<Record<GenreSignaletique, number>>,
): ZoneDemande | undefined {
  const t = normaliser(texte);
  if (!MOTS_TRACE.test(t)) return undefined;
  /* Flèches et piétons comptés, sans cote : taille par défaut (1 m), modifiable.
     Pas pour une quantité lue en m² : c'est alors la surface. */
  if (!/^m\s*(2|²)$/i.test(String(unite ?? '').trim())) {
    const s = signaletiqueDansTexte(t, quantite, tailles);
    if (s) {
      return {
        surfaceM2: s.surfaceM2, bande: false, calcul: s.calcul, maximum: false,
        signaletique: s.elements, ...couleurDeSignaletique(t),
      };
    }
  }
  const q = quantite && quantite > 0 ? quantite : 1;
  const hachure = hachureDansTexte(t);
  /* Une flèche ou un piéton sans couleur écrite : blanc. Pas une hachure. */
  const teinte = hachure ? (couleurDansTexte(t) ? { couleur: couleurDansTexte(t) } : {}) : couleurDeSignaletique(t);
  const fin = (surface: number, bande: boolean, calcul: string, maximum: boolean): ZoneDemande => ({
    surfaceM2: Math.round(surface * 1000) / 1000, bande, calcul, maximum,
    ...teinte,
    ...(hachure ? { hachure } : {}),
  });

  const trace = traceDansTexte(t);
  const uniteM2 = /^m\s*(2|²)$/i.test(String(unite ?? '').trim());

  /* UNE FLÈCHE SE CHIFFRE À SA SURFACE, PAS À SON RECTANGLE : 16 flèches de
     3 m × 1,40 m comptaient 67,2 m², pour moins de 9 m² peints. */
  if (/\bfleches?\b/.test(t)) {
    let longueurM: number | undefined = trace?.longueurMl;
    if (longueurM == null) {
      const r = t.match(/(\d+(?:[.,]\d+)?)\s*x\s*(\d+(?:[.,]\d+)?)\s*(mm|cm|m)\b/);
      const div = r?.[3] === 'mm' ? 1000 : r?.[3] === 'cm' ? 100 : 1;
      const m = t.match(/(\d+(?:[.,]\d+)?)\s*(mm|cm|m)\b/);
      if (r) longueurM = Math.max(enNombre(r[1]), enNombre(r[2])) / div;
      else if (m) longueurM = enNombre(m[1]) / (m[2] === 'mm' ? 1000 : m[2] === 'cm' ? 100 : 1);
    }
    const unitaire = longueurM ? surfaceFleche(longueurM) : undefined;
    if (unitaire) {
      const nombre = trace && trace.nombre > 1 ? trace.nombre
        : q === trace?.longueurMl ? 1 : q;
      const surface = unitaire * nombre;
      return fin(surface, false,
        `${nombre} flèche${nombre > 1 ? 's' : ''} de ${enFrancais(longueurM!)} m × ${enFrancais(unitaire)} m² = ${enFrancais(surface)} m²`,
        false);
    }
  }

  if (trace) {
    const nombre = trace.nombre > 1 || q === trace.longueurMl ? trace.nombre : trace.nombre * q;
    const surface = trace.longueurMl * trace.largeurM * nombre;
    return fin(surface, trace.bande,
      `${enFrancais(trace.longueurMl)} ml × ${enFrancais(trace.largeurM)} m`
        + (nombre > 1 ? ` × ${nombre}` : '') + ` = ${enFrancais(surface)} m²`,
      !trace.bande);
  }

  /* Une surface écrite, ou une quantité lue en m² : la zone elle-même. AVANT la
     « largeur seule » : « 0,10 m de largeur », 91,7 m² ne font pas 9,17 m². */
  const ecrite = t.match(/(\d+(?:[.,]\d+)?)\s*m2\b/);
  if (ecrite || (uniteM2 && quantite != null && quantite > 0)) {
    const surface = ecrite ? enNombre(ecrite[1]) : q;
    if (surface > 0) return fin(surface, false, `${enFrancais(surface)} m²`, false);
  }

  /* Largeur seule : la longueur est dans la quantité. */
  if (q > 1) {
    const avecLongueur = traceDansTexte(`${t} x ${q} ml`);
    if (avecLongueur) {
      return fin(avecLongueur.surfaceM2, avecLongueur.bande, avecLongueur.calcul, !avecLongueur.bande);
    }
  }

  /* Un logo, un pictogramme : ses cotes en mm, une pièce par unité. */
  const r = t.match(/(\d+(?:[.,]\d+)?)\s*x\s*(\d+(?:[.,]\d+)?)\s*(mm|cm|m)\b/);
  if (r) {
    const div = r[3] === 'mm' ? 1000 : r[3] === 'cm' ? 100 : 1;
    const a = enNombre(r[1]) / div;
    const b = enNombre(r[2]) / div;
    /* Un pictogramme connu : sa surface peinte, la plus grande cote étant
       sa hauteur. */
    const hauteur = Math.max(a, b);
    const unitaire = surfacePictogramme(t, hauteur);
    if (unitaire) {
      const surface = unitaire * q;
      return fin(surface, false,
        `${q} logo${q > 1 ? 's' : ''} de ${enFrancais(hauteur)} m × ${enFrancais(unitaire)} m² = ${enFrancais(surface)} m²`,
        false);
    }
    const surface = a * b * q;
    return fin(surface, false,
      `${enFrancais(a)} m × ${enFrancais(b)} m` + (q > 1 ? ` × ${q}` : '') + ` = ${enFrancais(surface)} m²`,
      true);
  }
  return undefined;
}

/* ── Rapprochement ───────────────────────────────────────────────────────── */

/**
 * Les variantes dont le FORMAT (« 15x20 », « 10x10 ») figure dans la demande.
 * Seuls les formats comptent : une variante « 2 mm » se départage à
 * l'épaisseur, plus bas, et un mot de variante comme « compact » n'est pas une
 * cote.
 */
function parFormat(variantes: Systeme[], motsDemande: Set<string>): Systeme[] {
  return variantes.filter(v => {
    const formats = motsSignificatifs(v.variante || '').filter(m => /^\d+x\d+$/.test(m));
    return formats.length > 0 && formats.every(f => motsDemande.has(f));
  });
}

/**
 * LA DEMANDE NOMME LA VARIANTE (03/12) : « Flowcoat SF41 composite »,
 * « SF41 antidérapant », « SF41 filmogène ». Le Composite vivait sous son
 * propre nom ; devenu une variante de Flowcoat SF41, il doit se retrouver
 * d'après le mot que le client écrit. Ne compte qu'un mot propre à UNE
 * variante (ni nombre, ni « mm ») : un mot commun à deux ne départage rien.
 */
export function parMotDeVariante(variantes: Systeme[], motsDemande: Set<string>): Systeme[] {
  const motsDe = (v: Systeme) => new Set(motsSignificatifs(v.variante || '')
    .filter(m => m.length >= 4 && !/\d/.test(m))
    .map(radical));
  const mots = variantes.map(motsDe);
  const compte = new Map<string, number>();
  for (const s of mots) for (const m of s) compte.set(m, (compte.get(m) ?? 0) + 1);
  return variantes.filter((_, i) => [...mots[i]].some(m => compte.get(m) === 1 && motsDemande.has(m)));
}

/**
 * Le système que désigne une demande, s'il y en a un.
 *
 * Tous les mots significatifs du nom doivent être présents. À plusieurs noms
 * possibles — « Peran STB » et « Peran STB Compact » répondent tous deux à
 * « peran stb compact » — le plus précis l'emporte : il porte davantage de ce
 * que le client a écrit.
 */
export function rapprocherSysteme(
  texte: string,
  systemes: Systeme[],
): RapprochementSysteme | null {
  const [meilleurNom] = nomsCandidats(texte, systemes);
  if (!meilleurNom) return null;
  return rapprochementDuNom(meilleurNom, normaliser(texte), systemes);
}

/**
 * TOUS les systèmes que la demande peut désigner, le plus précis d'abord.
 *
 * `rapprocherSysteme` n'en retient qu'un ; quand plusieurs répondent, l'écran
 * doit le dire et laisser choisir — « Peran STB » et « Peran STB Compact »
 * répondent tous deux à « peran stb compact », et rien ne dit lequel est voulu.
 */
export function nomsCandidats(texte: string, systemes: Systeme[]): string[] {
  const demande = normaliser(texte);
  if (!demande || !systemes.length) return [];

  const motsDemande = new Set(motsSignificatifs(demande).map(radical));
  if (!motsDemande.size) return [];

  const noms = new Set(systemes.map(s => s.nom));

  /* Les mots de la demande, nombres compris : « 107 » et « 319 » distinguent
     les combinaisons des devis modèles. */
  const motsBruts = new Set(normaliser(demande).split(/[^a-z0-9]+/).filter(Boolean).map(radical));
  const depuisDevis = new Set(systemes.filter(s => s.depuisDevis).map(s => s.nom));
  const base = new Set(systemes.filter(s => !s.depuisDevis).map(s => s.nom));

  const trouves: { nom: string; poids: number }[] = [];
  for (const nom of noms) {
    const modele = depuisDevis.has(nom) && !base.has(nom);
    /* Le nom d'un modèle de devis garde ses nombres entiers (107, 319) : sans
       eux « 319 Road » et « 107 + 319 Road » ne se distinguent plus. */
    const mn = modele
      ? normaliser(nom).split(/[^a-z0-9]+/)
        .filter(m => m.length > 1 && !MOTS_VIDES.has(m) && !/^\d+[.,]\d+$/.test(m))
      .map(radical)
      : motsSignificatifs(nom).map(radical);
    if (!mn.length) continue;
    /* Un nom d'un seul mot doit être distinctif : « Coracoat », « Corafloor »
       le sont ; un nom de trois lettres ne le serait pas. */
    if (mn.length === 1 && mn[0].length < 5) continue;
    if (!mn.every(m => (modele ? motsBruts : motsDemande).has(m))) continue;

    /* Le nombre de mots reconnus départage, et à égalité la longueur du nom. */
    trouves.push({ nom, poids: mn.length * 1000 + nom.length });
  }
  const candidats = trouves.length
    ? trouves.sort((x, y) => y.poids - x.poids).map(t => t.nom)
    : nomsParSigle(motsDemande, motsBruts, [...noms]);
  return avecFinitionParDefaut(candidats, [...noms]);
}

/**
 * SANS FINITION ÉCRITE, C'EST LE MAT (règle du 08/11/2026) : « EPW » comme
 * « Flowseal EPW » désignent « Flowseal EPW Mat » dès que ce système existe.
 * Le nom générique reste choisissable à la main (`systemeImpose`).
 */
function avecFinitionParDefaut(candidats: string[], noms: string[]): string[] {
  if (!candidats.length) return candidats;
  const attendu = `${candidats[0]} mat`.toLowerCase();
  const mat = noms.find(n => n.toLowerCase() === attendu);
  return mat ? [mat] : candidats;
}

/**
 * Les sigles d'un nom de système : « EPW » dans « Flowseal EPW Mat ». En
 * capitales, trois lettres au moins, jamais le premier mot (la gamme). Un nom
 * tout en capitales (« ISOMARK DIAMANT ») n'en a pas : la casse n'y distingue rien.
 */
function siglesDuNom(nom: string): string[] {
  const parts = nom.trim().split(/\s+/);
  if (parts.every(p => p === p.toUpperCase())) return [];
  return parts.slice(1).filter(p => /^[A-Z]{3,}$/.test(p)).map(p => p.toLowerCase());
}

/**
 * LE CLIENT ÉCRIT LE SIGLE, PAS LA GAMME : « 125 m² de EPW ral 5015 » (Top
 * Signalisation, 06/11/2026) ne contient pas « Flowseal », et aucun système ne
 * ressortait. N'intervient que si aucun nom complet ne répond.
 *
 * Une finition écrite (« EPW brillant ») ne garde que ce qui la porte. Sans
 * finition, tous les systèmes du sigle restent candidats, le nom le plus court
 * d'abord ; `avecFinitionParDefaut` tranche ensuite s'il existe un Mat.
 */
function nomsParSigle(motsDemande: Set<string>, motsBruts: Set<string>, noms: string[]): string[] {
  const notes = noms
    .filter(nom => siglesDuNom(nom).some(s => motsBruts.has(s)))
    .map(nom => ({ nom, score: motsSignificatifs(nom).map(radical).filter(m => motsDemande.has(m)).length }));
  const meilleur = Math.max(0, ...notes.map(n => n.score));
  return notes
    .filter(n => n.score === meilleur)
    .sort((x, y) => x.nom.length - y.nom.length)
    .map(n => n.nom);
}

/**
 * Le système CHOISI À LA MAIN pour une ligne, après l'analyse.
 *
 * La reconnaissance est exigeante, et c'est voulu : « pavé rustique jaune »
 * ne nomme aucun système. Le chargé d'affaires qui sait que c'est un pavé à
 * coller le désigne donc lui-même ; la variante, la surface et les options
 * se lisent ensuite dans la demande exactement comme si elle l'avait nommé.
 */
export function systemeImpose(
  nom: string,
  texte: string,
  systemes: Systeme[],
): RapprochementSysteme | null {
  if (!systemes.some(s => s.nom === nom)) return null;
  const r = rapprochementDuNom(nom, normaliser(texte), systemes);
  return { ...r, pourquoi: `${r.pourquoi} — choisi à la main` };
}

/**
 * Un composant FACULTATIF que la demande réclame elle-même.
 *
 * « avec la colle et la silice pour les joints » : la silice est une option
 * du système, mais le client l'a demandée — la laisser décochée la ferait
 * disparaître du devis sans que rien ne le dise. Le RÔLE du composant
 * (« silice », « primaire ») doit figurer en mot entier dans la demande ; son
 * libellé ne suffit pas, il porte des mots communs à tout le système
 * (« épaississant colle Eclipse » répondrait à toute demande de colle).
 */
export function composantDemande(role: string, texte: string): boolean {
  const mots = motsSignificatifs(role).map(radical);
  if (!mots.length) return false;
  const demande = new Set(motsSignificatifs(texte).map(radical));
  return mots.every(m => demande.has(m));
}

function rapprochementDuNom(
  meilleurNom: string,
  demande: string,
  systemes: Systeme[],
): RapprochementSysteme {
  const motsDemande = new Set(motsSignificatifs(demande).map(radical));
  const variantes = systemes.filter(s => s.nom === meilleurNom);
  const epaisseurMm = epaisseurDansTexte(demande);
  const surfaceM2 = surfaceDansTexte(demande);
  const trace = traceDansTexte(demande);

  let retenu: Systeme | undefined;
  let pourquoi: string;

  if (variantes.length === 1) {
    retenu = variantes[0];
    pourquoi = retenu.variante
      ? `${meilleurNom} — ${retenu.variante}`
      : meilleurNom;
  } else if (parFormat(variantes, motsDemande).length === 1) {
    /* « Pavé rustique 15×20 » : le format désigne la variante. */
    retenu = parFormat(variantes, motsDemande)[0];
    pourquoi = `${meilleurNom} — ${retenu.variante} (format lu dans la demande)`;
  } else if (parMotDeVariante(variantes, motsDemande).length === 1) {
    retenu = parMotDeVariante(variantes, motsDemande)[0];
    pourquoi = `${meilleurNom} — ${retenu.variante} (nommée dans la demande)`;
  } else if (epaisseurMm != null) {
    const parEpaisseur = variantes.filter(
      v => epaisseurDansTexte(v.variante || '') === epaisseurMm,
    );
    if (parEpaisseur.length === 1) {
      retenu = parEpaisseur[0];
      pourquoi = `${meilleurNom} — ${retenu.variante} (épaisseur lue dans la demande)`;
    } else {
      pourquoi = `${meilleurNom} — ${epaisseurMm} mm ne désigne pas une seule `
        + `variante : ${variantes.map(v => v.variante).filter(Boolean).join(', ')}`;
    }
  } else {
    pourquoi = `${meilleurNom} — variante à choisir : `
      + variantes.map(v => v.variante).filter(Boolean).join(', ');
  }

  return {
    nom: meilleurNom, variantes, retenu, epaisseurMm, surfaceM2, pourquoi,
    ...(trace ? { trace } : {}),
  };
}

/**
 * La précision que le client a donnée sur ce qu'on pose : l'aspect et la
 * teinte. « Pavé rustique 15×20 jaune clair avec la colle… » →
 * « Pavé rustique couleur Jaune clair ».
 *
 * Le système chiffre des articles — « m² Pavés préfabriqués à coller 15x20 »
 * — qui ne disent ni l'aspect ni la teinte. Sans cette phrase, le devis
 * perdait ce que le client avait demandé, et la commande partait sans.
 * `sujet` est le nom de ce qu'on pose (« Pavé ») ; rien n'est rendu quand la
 * demande ne dit ni aspect ni teinte.
 */
export function precisionDemande(texte: string, sujet: string): string | undefined {
  const t = normaliser(texte);
  const aspect = t.match(/\b(rustiques?|coupe droite|arrondis?)\b/)?.[1];
  const teinte = t.match(
    /\b(rouge brun|gris granit|jaune|blanc|rouge|gris|sable|noir|vert|bleu|orange|beige|ocre|brun|anthracite|terre cuite)s?(?:\s+(clair|fonce|pale|vif))?\b/);
  if (!aspect && !teinte) return undefined;
  const couleur = teinte
    ? [teinte[1], teinte[2] === 'fonce' ? 'foncé' : teinte[2] === 'pale' ? 'pâle' : teinte[2]]
      .filter(Boolean).join(' ')
    : undefined;
  return [
    sujet,
    aspect?.replace(/s$/, ''),
    couleur ? `couleur ${couleur.charAt(0).toUpperCase()}${couleur.slice(1)}` : undefined,
  ].filter(Boolean).join(' ');
}

/**
 * La longueur, en mètres linéaires, que la demande donne au lieu d'une
 * surface : « 22 ml », « 22 mètres linéaires ». L'unité lue par l'analyse
 * (`unite`) fait foi ; à défaut le texte de la ligne, puis celui du document
 * entier, pourvu qu'il écrive ce nombre-là suivi de « ml ».
 */
export function lineaireDeDemande(args: {
  texteLigne: string;
  quantite?: number | null;
  unite?: string | null;
  texteDocument?: string;
}): number | undefined {
  const ML = /^(ml|m\.?\s*l\.?|metres? lineaires?|mètres? linéaires?)$/i;
  const q = args.quantite && args.quantite > 0 ? args.quantite : undefined;
  if (args.unite && ML.test(args.unite.trim()) && q) return q;
  const enLigne = normaliser(args.texteLigne)
    .match(/(\d+(?:[.,]\d+)?)\s*(?:ml|metres? lineaires?)\b/);
  if (enLigne) return enNombre(enLigne[1]);
  if (q && args.texteDocument) {
    const n = String(q).replace('.', '[.,]');
    const re = new RegExp(`(^|[^\\d.,])${n}\\s*(?:ml|metres? lineaires?)\\b`);
    if (re.test(normaliser(args.texteDocument))) return q;
  }
  return undefined;
}

/**
 * Une longueur posée en BANDE, convertie en surface : la largeur est le plus
 * petit côté du format (« 15x20 » → 0,15 m). 22 ml de pavés 15×20 font
 * 3,3 m², pas 22. Rien sans format lisible — on ne devine pas une largeur.
 */
export function surfaceDepuisLineaire(ml: number, variante?: string):
  { surfaceM2: number; largeurM: number; calcul: string } | undefined {
  const f = normaliser(variante || '').match(/(\d+(?:[.,]\d+)?)\s*x\s*(\d+(?:[.,]\d+)?)/);
  if (!f || !(ml > 0)) return undefined;
  const largeurM = Math.min(enNombre(f[1]), enNombre(f[2])) / 100;
  if (!(largeurM > 0)) return undefined;
  const surfaceM2 = Math.round(ml * largeurM * 1000) / 1000;
  return {
    surfaceM2, largeurM,
    calcul: `${enFrancais(ml)} ml × ${enFrancais(largeurM)} m = ${enFrancais(surfaceM2)} m²`,
  };
}

/**
 * Surface à chiffrer pour une ligne.
 *
 * La demande porte parfois « 30 m² » dans son libellé ; le plus souvent la
 * surface est simplement la QUANTITÉ de la ligne — le client écrit « 30 » en
 * face de « système Flowshield Comfort 3 mm ». Un système ne se commande pas
 * à l'unité : la quantité d'une ligne système est une surface.
 */
export function surfaceDeDemande(
  rap: RapprochementSysteme | null | undefined,
  quantite?: number | null,
): number {
  if (rap?.surfaceM2 != null && rap.surfaceM2 > 0) return rap.surfaceM2;
  return quantite && quantite > 0 ? quantite : 0;
}
