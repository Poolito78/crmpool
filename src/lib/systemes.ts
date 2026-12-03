import { useState, useCallback, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { Produit } from '@/lib/store';
import { avecMention, libelleFicheRecap, libelleFicheSysteme, type LienProduit } from '@/lib/liensProduit';

/**
 * Systèmes de mise en œuvre, tels que les décrivent les fiches techniques.
 *
 * Un article seul ne suffit pas à chiffrer un marquage. La peinture ALPES
 * s'applique à 440 g/m² sous l'homologation 1 RH 1216 S1 et à 515 g/m² sous
 * 1 H 1215 S3 — et jamais sans billes de verre, qui ont leur propre dosage. La
 * résine Flowfast 319 se mélange à une charge dans un rapport de 1 pour 1,5, se
 * catalyse selon la température du support, et réclame un primaire sur béton.
 *
 * `produit.consommation` sait dire « 2,5 kg/m² » pour un enduit couleur. Elle
 * ne sait rien dire de ce qui précède.
 */

/**
 * Le rôle tenu par un composant dans la mise en œuvre.
 *
 * Les valeurs ci-dessous sont celles qu'on écrit ; la base en porte d'autres,
 * recopiées mot pour mot des fiches système — « couche de masse - liant »,
 * « saupoudrage à refus », « finition teintée ». Les enfermer dans une union
 * fermée obligerait à réécrire la fiche pour la faire entrer dans nos cases,
 * et c'est la fiche qui fait foi. Le type reste donc ouvert, tout en gardant
 * l'autocomplétion sur les rôles courants.
 */
export type RoleComposant =
  | 'base' | 'charge' | 'billes' | 'pigment' | 'catalyseur'
  | 'primaire' | 'silice' | 'quartz' | 'durcisseur' | 'autre'
  | (string & {});

export interface PalierTemperature {
  de: number;
  a: number;
  pourcentage: number;
}

export interface SystemeComposant {
  id: string;
  systemeId: string;
  ordre: number;
  produitId?: string;
  libelle: string;
  role: RoleComposant;
  /** kg par m² traité. */
  consommation?: number;
  /** Multiple du composant de base — la charge vaut 1,5 fois la résine. */
  ratioBase?: number;
  /** Part du composant de base, en pourcentage — pigment à 0,5 %. */
  pourcentage?: number;
  /** Le catalyseur ne se dose pas au m² mais à la température du support. */
  dosageTemperature?: PalierTemperature[];
  obligatoire: boolean;
  condition?: string;
  phraseSource?: string;
  /**
   * Le composant entre dans le PETIT MÉLANGE du système : sa quantité
   * s'arrondit au kit entier. Voir `Systeme.surfaceKitM2`.
   */
  auKit?: boolean;
  /**
   * Le contenant, en kg, quand aucun article du catalogue ne le dit : le SNL
   * Concrete se vend en sacs de 1,255 kg et n'a pas d'article. Le poids de
   * l'article rattaché, lui, l'emporte toujours.
   */
  conditionnementKg?: number;
  /**
   * L'unité de `consommation` quand ce n'est pas le kilo. Des pavés à coller
   * se vendent au m² : « 1 m² par m² », et la quantité commandée est la
   * surface, pas une masse convertie en seaux. Absente = kg/m².
   */
  unite?: UniteComposant;
  /**
   * La tranche de surface où le composant s'applique, bornes en m² — la
   * borne basse EXCLUE, la haute INCLUSE. Le tarif ISOMARK des pavés change
   * d'article selon la surface commandée (< 30 m², 31 à 100, 101 à 300) :
   * chaque tranche est un composant, et seule celle qui contient la surface
   * est retenue.
   */
  surfaceMinM2?: number;
  surfaceMaxM2?: number;
  /**
   * Le groupe du DEVIS MODÈLE d'où vient le composant (« primaire »,
   * « Couche de masse », « FInition », « Outillage ») : c'est lui qui range
   * le devis, tel que le modèle l'écrit (`systemesDevis.ts`).
   */
  groupe?: string;
}

/** `kg` : consommation en kg/m² (le cas des résines). `m2` : en m²/m². */
export type UniteComposant = 'kg' | 'm2';

/** « kg » ou « m² », pour l'écran et pour la ligne de devis. */
export function libelleUnite(unite?: UniteComposant): string {
  return unite === 'm2' ? 'm²' : 'kg';
}

/** Le composant s'applique-t-il à cette surface ? Voir `surfaceMinM2`. */
export function composantDansTranche(c: SystemeComposant, surfaceM2: number): boolean {
  if (c.surfaceMinM2 != null && !(surfaceM2 > c.surfaceMinM2)) return false;
  if (c.surfaceMaxM2 != null && surfaceM2 > c.surfaceMaxM2) return false;
  return true;
}

export interface Systeme {
  id: string;
  nom: string;
  famille?: string;
  /** L'homologation ou la finition qui distingue deux variantes. */
  variante?: string;
  usage?: string;
  /**
   * Les exigences de support, telles que la fiche les écrit — « Béton ou
   * chape ciment, résistance mini 25 N/mm², HR max 93 % ». Trois valeurs
   * codées ne sauraient pas dire cela, et c'est cette phrase-là qu'un
   * applicateur doit lire avant de commander.
   */
  support: string;
  description?: string;
  sourceFiche?: string;
  sourceDrive?: string;
  /** La fiche du système (PDF) que le client reçoit avec le devis. */
  ficheUrl?: string;
  /** Texte du lien dans le mail ; à défaut, le nom du système. */
  ficheLabel?: string;
  /** Mention qui précède le texte ; à défaut « Fiche système ». */
  ficheMention?: string;
  /**
   * La FICHE RÉCAP ISOFLOOR du système (PDF) : couches, schémas, chiffres et
   * liens vers les fiches. Distincte de la fiche système du fabricant, elle
   * part avec elle dans le mail et au pied du devis.
   */
  recapUrl?: string;
  /** Texte du lien ; à défaut « Fiche récap - <nom du système> ». */
  recapLabel?: string;
  /**
   * Surface couverte par un petit mélange — 5 m² pour le Flowfast 319
   * Concrete : 2,5 kg de résine, 1,255 kg de SNL Concrete, 0,2 kg de pigments.
   * Une bande de 0,10 m ne se trace pas avec un mélange de 20 kg, qui prend
   * avant d'être posé.
   */
  surfaceKitM2?: number;
  /**
   * Au-delà, une surface PLEINE se chiffre au kilo. Une bande se chiffre
   * toujours en petits mélanges, quelle que soit sa longueur.
   */
  kitSurfaceMaxM2?: number;
  /**
   * Le système vient d'un devis modèle (statut « système »), pas de la table
   * `systemes` : son nom est celui d'un devis, où les nombres — 107, 319 —
   * distinguent les combinaisons. Voir `systemesDevis.ts`.
   */
  depuisDevis?: boolean;
  actif: boolean;
  composants: SystemeComposant[];
}

/* ── Mapping base ↔ application ──────────────────────────────────────────── */

function dbToComposant(r: any): SystemeComposant {
  return {
    id: r.id,
    systemeId: r.systeme_id,
    ordre: r.ordre ?? 0,
    produitId: r.produit_id || undefined,
    libelle: r.libelle,
    role: (r.role || 'base') as RoleComposant,
    consommation: r.consommation != null ? Number(r.consommation) : undefined,
    ratioBase: r.ratio_base != null ? Number(r.ratio_base) : undefined,
    pourcentage: r.pourcentage != null ? Number(r.pourcentage) : undefined,
    dosageTemperature: (r.dosage_temperature as PalierTemperature[]) || undefined,
    obligatoire: r.obligatoire ?? true,
    condition: r.condition || undefined,
    phraseSource: r.phrase_source || undefined,
    auKit: r.au_kit ?? false,
    conditionnementKg: r.conditionnement_kg != null ? Number(r.conditionnement_kg) : undefined,
    unite: r.unite === 'm2' ? 'm2' : undefined,
    surfaceMinM2: r.surface_min_m2 != null ? Number(r.surface_min_m2) : undefined,
    surfaceMaxM2: r.surface_max_m2 != null ? Number(r.surface_max_m2) : undefined,
  };
}

export function dbToSysteme(r: any): Systeme {
  return {
    id: r.id,
    nom: r.nom,
    famille: r.famille || undefined,
    variante: r.variante || undefined,
    usage: r.usage || undefined,
    support: (r.support || 'tous') as Systeme['support'],
    description: r.description || undefined,
    sourceFiche: r.source_fiche || undefined,
    sourceDrive: r.source_drive || undefined,
    ficheUrl: r.fiche_url || undefined,
    ficheLabel: r.fiche_label || undefined,
    ficheMention: r.fiche_mention || undefined,
    recapUrl: r.recap_url || undefined,
    recapLabel: r.recap_label || undefined,
    surfaceKitM2: r.surface_kit_m2 != null ? Number(r.surface_kit_m2) : undefined,
    kitSurfaceMaxM2: r.kit_surface_max_m2 != null ? Number(r.kit_surface_max_m2) : undefined,
    actif: r.actif ?? true,
    composants: ((r.systeme_composants as any[]) || [])
      .map(dbToComposant)
      .sort((a, b) => a.ordre - b.ordre),
  };
}

/* ── Calcul des quantités ────────────────────────────────────────────────── */

export interface LigneSysteme {
  composant: SystemeComposant;
  /**
   * Quantité pour la surface demandée, en kg — ou en m² pour un composant
   * qui se vend à la surface (`composant.unite === 'm2'`).
   */
  quantiteKg: number;
  /** Nombre de contenants, arrondi au supérieur — on n'achète pas un demi-seau. */
  contenants?: number;
  /** Ce qui a servi au calcul, à afficher pour que le chiffrage soit relisible. */
  explication: string;
  /** Nombre de petits mélanges, quand le composant se prépare en kits. */
  kits?: number;
  /** La surface d'un kit, en m² — celle de la fiche, ou zone ÷ nombre de kits choisi. */
  surfaceKitM2?: number;
  /** Sac préparé à la dose d'un kit (charge sans article au bon poids) : kg par sac. */
  sacParKitKg?: number;
  /** La teinte d'un pigment de hachure (`lignesDeHachure`) : un par teinte. */
  couleur?: string;
}

/**
 * UNE LIGNE DE HACHURES, chiffrée comme deux zones (`zonesDeHachure`) puis
 * ramenée à des lignes de système : composants communs additionnés, un
 * pigment par teinte. Le pigment d'une teinte porte un identifiant propre
 * (`<composant>:<zone>`) — deux teintes sans pigment dédié prennent chacune
 * leurs pigments standards, sur deux lignes.
 */
export function lignesDeHachure(
  systeme: Systeme,
  surfaceM2: number,
  teintes: [string, string],
  mode: ModeHachure,
  options: Parameters<typeof chiffrerZones>[2] & {
    bande?: boolean;
    /** Nombre de kits choisi par teinte, par identifiant de zone (`h`, `h:2`). */
    kitsParZone?: Record<string, number | undefined>;
  } = {},
): LigneSysteme[] {
  const { bande, kitsParZone, ...reste } = options;
  const zones = zonesDeHachure({ id: 'h', libelle: 'Hachures', surfaceM2, bande: !!bande }, teintes, mode)
    .map(z => (kitsParZone?.[z.id] ? { ...z, nombreKits: kitsParZone[z.id] } : z));
  return chiffrerZones(systeme, zones, reste).map(l => ({
    composant: l.zone ? { ...l.composant, id: l.cle } : l.composant,
    quantiteKg: l.quantiteKg,
    contenants: l.contenants,
    explication: l.explication,
    ...(l.kits ? { kits: l.kits } : {}),
    ...(l.zone?.couleur ? { couleur: l.zone.couleur } : {}),
  }));
}

/**
 * LES KITS D'UNE HACHURE, PAR TEINTE (03/12) : 26 m² de jaune et 13 m² de
 * noir par-dessus se préparent en 2 kits de jaune et 1 kit de noir, chaque
 * kit de 13 m² (319 pesé ≈ 6,5 kg + un sac de SNL Concrete ≈ 3,3 kg) — et non
 * en kits de 5 m² de la fiche, qui en faisaient neuf. Par défaut, un kit
 * couvre la plus petite des deux surfaces, sans dépasser le plafond des petits
 * mélanges de la fiche ; le nombre se change à l'écran, teinte par teinte.
 */
export function kitsParDefautHachure(
  systeme: Pick<Systeme, 'surfaceKitM2' | 'kitSurfaceMaxM2'>,
  zones: Pick<ZoneSysteme, 'id' | 'surfaceM2'>[],
): Record<string, number> {
  const out: Record<string, number> = {};
  if (!systeme.surfaceKitM2 || zones.length < 2) return out;
  const plusPetite = Math.min(...zones.map(z => z.surfaceM2).filter(s => s > 0));
  if (!(plusPetite > 0) || !Number.isFinite(plusPetite)) return out;
  const kit = Math.min(plusPetite, systeme.kitSurfaceMaxM2 ?? plusPetite);
  for (const z of zones) if (z.surfaceM2 > 0) out[z.id] = Math.max(1, Math.ceil(z.surfaceM2 / kit - 1e-9));
  return out;
}

/* ── Des mélanges plus petits ─────────────────────────────────────────────── */

/**
 * LES TAILLES DE MÉLANGE PROPOSÉES (02/12), en m² : celle de la fiche (5 m²
 * pour le Flowfast 319 Concrete), puis 2, 1 et 0,5 m². Sur une bande de 8 cm,
 * un mélange de 5 m² fait 62,5 ml : trop pour être posé avant de prendre sur
 * un chantier morcelé. 2 m² = 1 kg de résine = un sachet SNLC-1 ; 1 m² =
 * SNLC-05 ; 0,5 m² = SNLC-025 — les petites charges du calculateur Flowfast.
 *
 * ET DES MÉLANGES PLUS GRANDS (03/12) : 10, 20 et 40 m², soit 5, 10 et 20 kg
 * de résine — un sachet SNLC2, SNLC5 ou SNLC10 par mélange. Jamais au-delà du
 * plafond de la fiche (`kitSurfaceMaxM2`).
 */
export function taillesDeMelange(systeme: Pick<Systeme, 'surfaceKitM2'> & Partial<Pick<Systeme, 'kitSurfaceMaxM2'>>): number[] {
  const s = systeme.surfaceKitM2;
  if (!s || !(s > 0)) return [];
  const max = systeme.kitSurfaceMaxM2;
  const grands = [40, 20, 10].filter(t => t > s && (max == null || t <= max));
  return [...grands, s, ...[2, 1, 0.5].filter(t => t < s)];
}

/** Un article du catalogue, réduit à ce que le choix d'un sachet demande. */
export interface ArticleSachet {
  id: string;
  reference?: string;
  poids?: number;
}

/**
 * Les familles de sachets dosés « un par mélange », reconnues à la
 * référence : charges SNLC du Flowfast 319 Concrete (SNLC-1 0,504 kg,
 * SNLC-05, SNLC-025, SNLC1 1,26 kg, SNLC2, SNLC5, SNLC10 10,08 kg) et
 * pigments (PIGMENT02, PIGMENT05, PIGMENTKG, PIGMENT2KG…).
 */
const FAMILLES_SACHETS: readonly { composant: (c: SystemeComposant) => boolean; reference: RegExp }[] = [
  { composant: c => /\bcharge\b/i.test(c.role) && /\bsnl\b|\bsnlc\b/i.test(c.libelle), reference: /^SNLC-?\d/i },
  { composant: c => estPigment(c), reference: /^PIGMENT(?:\d|KG)/i },
];

/**
 * UN SACHET DOSÉ PAR MÉLANGE, quelle que soit sa taille : 16 mélanges de
 * 2 m² prennent 16 sachets SNLC-1 de 0,504 kg, pas 7 sacs de 1,255 kg à
 * partager à la balance ; un mélange de 5 m² prend un SNLC1 (1,26 kg), un de
 * 40 m² un SNLC10 (10,08 kg).
 *
 * Le sachet se trouve au catalogue par sa FAMILLE (référence) et son POIDS,
 * à 2 % près de la dose d'un mélange. Aucun sachet de ce poids : la ligne
 * reste telle quelle et le dit (« à peser ») — on n'invente pas un
 * conditionnement. La résine, elle, se pèse au seau.
 */
export function sachetsParMelange(
  lignes: LigneSysteme[],
  surfaceMelangeM2: number,
  catalogue: readonly ArticleSachet[],
): LigneSysteme[] {
  return lignes.map((ls) => {
    const c = ls.composant;
    if (!ls.kits || c.consommation == null || !c.auKit) return ls;
    const famille = FAMILLES_SACHETS.find(f => f.composant(c));
    if (!famille) return ls;
    const dose = Math.round(c.consommation * surfaceMelangeM2 * 1000) / 1000;
    const sachet = catalogue
      .filter(a => famille.reference.test(a.reference ?? '') && a.poids && a.poids > 0)
      .find(a => Math.abs(a.poids! - dose) <= dose * 0.02);
    const fr = (n: number) => String(n).replace('.', ',');
    if (!sachet) {
      return { ...ls, explication: `${ls.explication} — pas de sachet de ${fr(dose)} kg au catalogue : à peser` };
    }
    return {
      ...ls,
      composant: { ...c, produitId: sachet.id, conditionnementKg: sachet.poids },
      contenants: ls.kits,
      explication: `${ls.explication} — 1 sachet ${sachet.reference} (${fr(sachet.poids!)} kg) par mélange`,
    };
  });
}

/* ── Changer de conditionnement ───────────────────────────────────────────── */

/**
 * LES CONDITIONNEMENTS DU CATALOGUE pour un composant (03/12) : ceux de sa
 * famille (charge SNLC, pigment), du plus léger au plus lourd. Rien pour un
 * composant hors famille — on ne propose pas un seau de résine à la place
 * d'un sachet de pigment.
 */
export function conditionnementsPossibles(
  c: SystemeComposant,
  catalogue: readonly ArticleSachet[],
): ArticleSachet[] {
  const famille = FAMILLES_SACHETS.find(f => f.composant(c));
  if (!famille) return [];
  const vus = new Set<string>();
  return catalogue
    .filter(a => famille.reference.test(a.reference ?? '') && a.poids && a.poids > 0)
    .filter(a => { const k = (a.reference ?? a.id).toUpperCase(); if (vus.has(k)) return false; vus.add(k); return true; })
    .sort((a, b) => a.poids! - b.poids!);
}

/**
 * UN AUTRE CONDITIONNEMENT CHOISI À L'ÉCRAN (03/12) : le pigment de 0,2 kg
 * remplacé par un pot de 2 kg, par exemple.
 *
 * - Le poids tombe juste sur la dose d'un mélange (à 2 % près, un ou
 *   plusieurs contenants) : autant de contenants par mélange.
 * - Sinon le contenant est un GROS CONTENANT que l'applicateur PÈSE SUR
 *   PLACE : on en commande de quoi couvrir le total du chantier, et la dose
 *   d'un mélange s'affiche pour la pesée.
 */
export function imposerConditionnement<L extends {
  composant: SystemeComposant; quantiteKg: number; contenants?: number;
  kits?: number; explication: string; surfaceKitM2?: number;
}>(ls: L, article: ArticleSachet, surfaceMelangeM2?: number): L {
  const poids = article.poids;
  if (!poids || !(poids > 0) || ls.composant.unite === 'm2') return ls;
  const fr = (n: number) => String(Math.round(n * 1000) / 1000).replace('.', ',');
  const ref = article.reference ?? 'article';
  const composant = { ...ls.composant, produitId: article.id, conditionnementKg: poids };
  /* L'explication du calcul, sans ce qu'un sachet précédent y avait ajouté. */
  const base = ls.explication.replace(/ — (?:1 sachet .*? par mélange|pas de sachet .*? à peser)$/, '');
  const surface = ls.surfaceKitM2 ?? surfaceMelangeM2;
  const dose = ls.kits && ls.composant.consommation != null && surface
    ? ls.composant.consommation * surface : undefined;
  if (ls.kits && dose) {
    const n = Math.round(dose / poids);
    if (n >= 1 && Math.abs(dose / poids - n) <= 0.02 * n) {
      return {
        ...ls, composant, contenants: n * ls.kits,
        explication: `${base} — ${n} × ${ref} (${fr(poids)} kg) par mélange`,
      };
    }
  }
  return {
    ...ls, composant,
    contenants: Math.max(1, Math.ceil(ls.quantiteKg / poids - 1e-9)),
    explication: `${base} — ${ref} (${fr(poids)} kg) pesé sur place par l'applicateur`
      + (dose ? ` : ${fr(dose)} kg par mélange` : ''),
  };
}

/**
 * Nombre de petits mélanges pour une surface, ou `undefined` quand le système
 * se chiffre au kilo.
 *
 * Une bande se prépare TOUJOURS en petits mélanges ; une surface pleine
 * seulement jusqu'au plafond du système — au-delà, un grand mélange se pose
 * avant de prendre.
 */
export function kitsPour(systeme: Systeme, surfaceM2: number, bande = false): number | undefined {
  const s = systeme.surfaceKitM2;
  if (!s || !(s > 0) || !(surfaceM2 > 0)) return undefined;
  if (!bande && systeme.kitSurfaceMaxM2 != null && surfaceM2 > systeme.kitSurfaceMaxM2) {
    return undefined;
  }
  /* 96,5 m² font 19,3 kits : on en prépare 20. La tolérance évite qu'un
     arrondi flottant — 50,000000001 — n'en ajoute un. */
  return Math.ceil(surfaceM2 / s - 1e-9);
}

/**
 * Décline un système sur une surface.
 *
 * Les composants se calculent dans l'ordre : d'abord ceux qui ont une
 * consommation au m², qui donnent la masse de base ; ensuite ceux qui s'y
 * rapportent — la charge, le pigment, le catalyseur. Un composant qu'on ne
 * sait pas calculer est renvoyé à zéro avec son explication, jamais estimé au
 * jugé : sur un devis, une quantité inventée coûte plus cher qu'une case vide.
 */
export function declinerSysteme(
  systeme: Systeme,
  surfaceM2: number,
  options: {
    temperatureSupport?: number;
    /** Poids du contenant par article, pour convertir les kg en seaux. */
    poidsParProduit?: (produitId?: string) => number | undefined;
    /** Les composants conditionnels retenus, par identifiant. */
    conditionnelsRetenus?: Set<string>;
    /** La demande est une bande (0,10 m, 0,12 m…) : petits mélanges d'office. */
    bande?: boolean;
    /**
     * Nombre de kits CHOISI (03/12) : la surface se partage en autant de kits
     * égaux — 26 m² en 2 kits de 13 m² —, au lieu des kits de la fiche.
     */
    nombreKits?: number;
  } = {},
): LigneSysteme[] {
  const { temperatureSupport, poidsParProduit, conditionnelsRetenus, bande, nombreKits } = options;
  if (!(surfaceM2 > 0)) return [];
  const choisis = !!systeme.surfaceKitM2 && !!nombreKits && nombreKits > 0 ? Math.round(nombreKits) : undefined;
  const kits = choisis ?? kitsPour(systeme, surfaceM2, bande);
  const surfaceKit = choisis ? surfaceM2 / choisis : systeme.surfaceKitM2 ?? 0;
  const fr = (n: number) => String(Math.round(n * 1000) / 1000).replace('.', ',');

  const retenus = systeme.composants.filter(
    c => (c.obligatoire || conditionnelsRetenus?.has(c.id)) && composantDansTranche(c, surfaceM2),
  );

  /* LA BASE SERT DE RÉFÉRENCE AUX RATIOS ET AUX POURCENTAGES.
   *
   * Les fiches système n'écrivent presque jamais le mot « base » : elles
   * parlent de « couche de masse », de « revêtement », de « liant ». Prendre
   * le premier composant venu désignait le PRIMAIRE — 0,3 kg/m² — comme
   * référence, et la charge d'un mortier s'en trouvait divisée par quinze.
   * On cherche donc, dans l'ordre : la base déclarée, puis la couche qui en
   * tient lieu, puis n'importe quel composant qui sache dire un dosage. */
  const ROLE_PORTEUR = /base|masse|rev[eê]tement|liant|autolissant|mortier/i;
  /* Un composant vendu au m² — le pavé — n'a pas de masse : il ne sert
     jamais de référence à un ratio en kilos. */
  const pesables = retenus.filter(c => c.unite !== 'm2');
  const base =
    pesables.find(c => c.role === 'base' && c.consommation != null)
    ?? pesables.find(c => ROLE_PORTEUR.test(c.role) && c.consommation != null)
    ?? pesables.find(c => c.consommation != null)
    ?? pesables[0];
  const masseBase = base?.consommation ? base.consommation * surfaceM2 : 0;

  return retenus.map((c) => {
    let kg = 0;
    let explication = '';

    let kitsComposant: number | undefined;

    if (c.consommation != null && c.unite === 'm2') {
      /* Vendu à la surface : 4 m² de pavés pour 4 m² de chantier. */
      kg = c.consommation * surfaceM2;
      explication = c.consommation === 1
        ? `${surfaceM2} m²`
        : `${c.consommation} m²/m² × ${surfaceM2} m²`;
    } else if (c.consommation != null && c.auKit && kits) {
      /* Le petit mélange se prépare entier : 20 kits de 5 m² pour 96,5 m². */
      kitsComposant = kits;
      kg = c.consommation * surfaceKit * kits;
      explication = `${kits} kit${kits > 1 ? 's' : ''} de ${fr(surfaceKit)} m² × ${c.consommation} kg/m²`
        + (choisis ? ` — ${fr(c.consommation * surfaceKit)} kg par kit` : '');
    } else if (c.consommation != null) {
      kg = c.consommation * surfaceM2;
      explication = `${c.consommation} kg/m² × ${surfaceM2} m²`;
    } else if (c.ratioBase != null && masseBase > 0) {
      kg = c.ratioBase * masseBase;
      explication = `${c.ratioBase} × ${masseBase.toFixed(1)} kg de ${base?.libelle}`;
    } else if (c.pourcentage != null && masseBase > 0) {
      kg = (c.pourcentage / 100) * masseBase;
      explication = `${c.pourcentage} % de ${masseBase.toFixed(1)} kg`;
    } else if (c.dosageTemperature?.length) {
      if (temperatureSupport == null) {
        explication = 'température du support non renseignée — dosage non calculé';
      } else {
        const palier = c.dosageTemperature.find(
          p => temperatureSupport >= p.de && temperatureSupport < p.a,
        );
        if (!palier) {
          explication = `aucun palier pour ${temperatureSupport} °C`;
        } else if (masseBase > 0) {
          kg = (palier.pourcentage / 100) * masseBase;
          explication = `${palier.pourcentage} % à ${temperatureSupport} °C`;
        } else {
          explication = 'masse de base inconnue — dosage non calculé';
        }
      }
    } else {
      explication = 'aucun dosage dans la fiche';
    }

    /* L'article du catalogue dit le contenant ; à défaut, la fiche. Un
       composant vendu au m² n'a pas de contenant : la surface est la
       quantité. */
    const article = c.unite === 'm2' ? undefined : poidsParProduit?.(c.produitId);
    /* UN SAC PAR KIT, PRÉPARÉ À SA DOSE : la charge sans article au catalogue
       (SNL Concrete) ne se compte pas en sacs de 1,255 kg quand le kit fait
       13 m² — on prépare un sac de 3,26 kg par kit. Un article qui a son
       contenant (seau de 319, sachet de pigment) garde le sien. */
    if (choisis && kitsComposant && c.auKit && !article && /\bcharge\b/i.test(c.role) && c.consommation != null && kg > 0) {
      const dose = Math.round(c.consommation * surfaceKit * 1000) / 1000;
      return {
        composant: { ...c, conditionnementKg: dose, libelle: libelleAuPoids(c.libelle, dose) },
        quantiteKg: Math.round(kg * 1000) / 1000,
        contenants: kitsComposant,
        explication: `${explication} — 1 sac de ${fr(dose)} kg par kit, à préparer`,
        kits: kitsComposant, surfaceKitM2: surfaceKit, sacParKitKg: dose,
      };
    }
    const poids = c.unite === 'm2' ? undefined : article ?? c.conditionnementKg;
    return {
      composant: c,
      quantiteKg: Math.round(kg * 1000) / 1000,
      contenants: c.unite === 'm2' ? m2Commandes(kg)
        : kg > 0 && poids ? Math.ceil(kg / poids - 1e-9) : undefined,
      explication: c.unite === 'm2' ? explicationM2(kg, explication) : explication,
      ...(kitsComposant ? { kits: kitsComposant, surfaceKitM2: surfaceKit } : {}),
    };
  });
}

/** « SNL Concrete (1,255 kg) » → « SNL Concrete (3,26 kg) » ; sans poids écrit, il s'ajoute. */
function libelleAuPoids(libelle: string, kg: number): string {
  const p = `${String(Math.round(kg * 1000) / 1000).replace('.', ',')} kg`;
  return /\(\s*\d+(?:[.,]\d+)?\s*kg\s*\)/i.test(libelle)
    ? libelle.replace(/\(\s*\d+(?:[.,]\d+)?\s*kg\s*\)/i, `(${p})`)
    : `${libelle} (${p})`;
}

/**
 * UN COMPOSANT VENDU AU m² SE COMMANDE AU m² ENTIER (règle du 28/09).
 *
 * 22 ml de pavés 15×20 font 3,3 m² posés ; ISOMARK les livre au m² : on en
 * commande 4. La quantité du devis est ce qui se commande, `quantiteKg`
 * garde la surface réellement posée — c'est elle que compte le coût
 * chantier, jamais les 0,7 m² de chute.
 */
function m2Commandes(m2: number): number | undefined {
  return m2 > 0 ? Math.ceil(m2 - 1e-9) : undefined;
}

function explicationM2(m2: number, base: string): string {
  const commandes = m2Commandes(m2);
  const reel = Math.round(m2 * 1000) / 1000;
  return commandes && commandes !== reel
    ? `${base} posés → ${commandes} m² commandés (m² entier)`
    : base;
}

/* ── Un système, plusieurs zones ─────────────────────────────────────────── */

/** Une zone d'un même chantier : une ligne jaune, des flèches bleues… */
export interface ZoneSysteme {
  id: string;
  libelle: string;
  surfaceM2: number;
  bande: boolean;
  couleur?: string;
  /**
   * Couche posée PAR-DESSUS une autre teinte (le noir d'une hachure sur le
   * jaune) : le support est déjà préparé, ni primaire ni saupoudrage.
   */
  surCouche?: boolean;
  /** Nombre de kits choisi pour cette zone : sa surface en kits égaux (`declinerSysteme`). */
  nombreKits?: number;
}

/**
 * Les deux façons de poser des hachures jaune/noir (02/12) :
 *  - `superpose` : la première teinte sur toute la surface, la seconde
 *    par-dessus sur la moitié (26 m² → 26 m² de jaune + 13 m² de noir) ;
 *  - `moitie` : chacune sur sa moitié (13 m² + 13 m²).
 */
export type ModeHachure = 'superpose' | 'moitie';

/** Une zone de hachures en ses deux teintes, selon le mode de pose. */
export function zonesDeHachure(zone: ZoneSysteme, teintes: [string, string], mode: ModeHachure): ZoneSysteme[] {
  const [a, b] = teintes;
  const moitie = Math.round(zone.surfaceM2 / 2 * 1000) / 1000;
  return mode === 'superpose'
    ? [
      { ...zone, couleur: a, libelle: `${zone.libelle} — ${a} sur toute la surface` },
      { ...zone, id: `${zone.id}:2`, couleur: b, surfaceM2: moitie, surCouche: true, libelle: `${zone.libelle} — ${b} par-dessus, sur la moitié` },
    ]
    : [
      { ...zone, couleur: a, surfaceM2: moitie, libelle: `${zone.libelle} — ${a} sur la moitié` },
      { ...zone, id: `${zone.id}:2`, couleur: b, surfaceM2: moitie, libelle: `${zone.libelle} — ${b} sur la moitié` },
    ];
}

/* ── Les phases d'un système, en groupes du devis ────────────────────────── */

/**
 * LE DEVIS RANGE UN SYSTÈME PAR PHASES (02/12) : Primaire, Masse, Finition —
 * ou « Marquage sur existant » pour un système posé sur un sol déjà revêtu.
 * Un seul groupe alignait primaire, quartz, résine et vernis sans dire à quoi
 * chacun sert sur le chantier.
 *
 * La phase se lit au rôle : primaire, finition ; une couche de masse ou
 * teintée fait la Masse. Ce qui accompagne une couche — saupoudrage, charge,
 * pigment, catalyseur — reste dans la phase de la couche qui la précède : le
 * quartz saupoudré sur le primaire est du Primaire, le « saupoudrage et
 * regarnissage » du Flowcoat SF41 Composite est de la Masse.
 */
export function phasesDuSysteme(systeme: Pick<Systeme, 'nom' | 'composants'>): Map<string, string> {
  const masse = /\bsur existant\b/i.test(systeme.nom) ? 'Marquage sur existant' : 'Masse';
  const phases = new Map<string, string>();
  let precedente: string | undefined;
  for (const c of [...systeme.composants].sort((a, b) => a.ordre - b.ordre)) {
    const role = c.role || '';
    const phase = /^(primaire|primer)\b/i.test(role) ? 'Primaire'
      : /\b(finition|vernis|clear|top\s?coat)\b/i.test(role) ? 'Finition'
        : /\b(saupoudrage|charge|pigments?|catalyseur|durcisseur|quartz|silice|billes)\b/i.test(role) && precedente
          ? precedente
          : masse;
    phases.set(c.id, phase);
    precedente = phase;
  }
  return phases;
}

/** Le primaire et son saupoudrage préparent le SUPPORT : pas sous une couche posée sur une autre. */
const PREPARE_LE_SUPPORT = /\b(primaire|primer|saupoudrage)\b/i;

export interface LigneChiffreeSysteme {
  /** Clé stable de la ligne — composant, et zone pour un pigment. */
  cle: string;
  composant: SystemeComposant;
  /** La zone, pour une ligne qui lui est propre (le pigment de sa teinte). */
  zone?: ZoneSysteme;
  libelle: string;
  quantiteKg: number;
  contenants?: number;
  kits?: number;
  explication: string;
}

/* Le mot entier : « Flowfast 319 Unpigmented » est une résine, pas un pigment. */
const EST_PIGMENT = /\bpigments?\b/i;

export const estPigment = (c: Pick<SystemeComposant, 'role' | 'libelle'>): boolean =>
  EST_PIGMENT.test(c.role) || EST_PIGMENT.test(c.libelle);

/** La teinte d'un pigment dosé à part (« pigment jaune ») ; rien pour les pigments standards. */
export function teinteDuComposant(c: Pick<SystemeComposant, 'role' | 'libelle'>): string | undefined {
  if (!estPigment(c)) return undefined;
  return ['jaune', 'blanc', 'vert', 'bleu', 'rouge', 'noir', 'gris', 'orange']
    .find(t => new RegExp(`\\b${t}`, 'i').test(`${c.role} ${c.libelle}`));
}

/**
 * LE PIGMENT DE LA TEINTE REMPLACE LES PIGMENTS STANDARDS.
 *
 * Une zone jaune prend le pigment jaune que la fiche dose à part (0,1 kg/m²
 * sur Flowfast 319 Concrete), et plus les « pigments standards » : les deux
 * partaient ensemble, et le chargé d'affaires mettait le standard à zéro à la
 * main. Un pigment d'une autre teinte n'est jamais retenu. Sans pigment
 * propre à la teinte, les standards restent.
 */
export function composantsPourTeinte(
  composants: SystemeComposant[],
  specifique: SystemeComposant | undefined,
): SystemeComposant[] {
  return composants
    .filter((c) => {
      if (!estPigment(c)) return true;
      if (specifique) return c.id === specifique.id;
      return !teinteDuComposant(c);
    })
    .map(c => (c.id === specifique?.id ? { ...c, obligatoire: true } : c));
}


/**
 * Chiffre un système sur plusieurs zones, comme le devis Odoo AF037640 :
 * primaire, quartz, résine, charge et finition une fois pour tout le
 * chantier ; le PIGMENT une fois par teinte.
 *
 * Chaque zone se décline d'abord seule — une bande se prépare en petits
 * mélanges, une surface pleine de plus de 50 m² au kilo — puis on additionne
 * les kilogrammes avant de les convertir en contenants : 117,5 kg de 319 font
 * six seaux de 20 kg, pas un seau par zone arrondi quatre fois.
 *
 * La teinte choisit le pigment : une zone jaune prend le pigment jaune que la
 * fiche dose à part (0,1 kg/m²), les autres les pigments standards. Un pigment
 * de teinte ne sert jamais une zone d'une autre couleur.
 */
export function chiffrerZones(
  systemeEntier: Systeme,
  zones: ZoneSysteme[],
  options: {
    temperatureSupport?: number;
    poidsParProduit?: (produitId?: string) => number | undefined;
    conditionnelsRetenus?: Set<string>;
  } = {},
): LigneChiffreeSysteme[] {
  const { poidsParProduit } = options;
  const utiles = zones.filter(z => z.surfaceM2 > 0);
  if (!utiles.length) return [];

  /* LA TRANCHE SE LIT SUR LE CHANTIER ENTIER, pas zone par zone : trois
     zones de 20 m² font une commande de 60 m², au tarif « 31 à 100 m² ».
     Une fois la tranche choisie, ses bornes n'ont plus à jouer. */
  const surfaceChantier = utiles.reduce((s, z) => s + z.surfaceM2, 0);
  const systeme: Systeme = {
    ...systemeEntier,
    composants: systemeEntier.composants
      .filter(c => composantDansTranche(c, surfaceChantier))
      .map(({ surfaceMinM2: _min, surfaceMaxM2: _max, ...c }) => c),
  };

  const cumul = new Map<string, LigneChiffreeSysteme>();
  /** Les kits de chaque zone, par composant commun : nombre, surface d'un kit, sac sur mesure. */
  const lots = new Map<string, { kits: number; surface: number; sac?: number }[]>();
  const pigments: LigneChiffreeSysteme[] = [];

  for (const z of utiles) {
    /* Le pigment de la teinte de la zone, s'il existe, remplace les
       pigments standards ; ceux des autres teintes sont écartés. */
    const specifique = systeme.composants.find(c => z.couleur && teinteDuComposant(c) === z.couleur);
    const retenus = new Set(options.conditionnelsRetenus ?? []);
    if (specifique) retenus.add(specifique.id);
    const composants = composantsPourTeinte(systeme.composants, specifique)
      .filter(c => !z.surCouche || !PREPARE_LE_SUPPORT.test(c.role));

    const declinees = declinerSysteme({ ...systeme, composants }, z.surfaceM2, {
      ...options, conditionnelsRetenus: retenus, bande: z.bande, nombreKits: z.nombreKits,
    });

    for (const ls of declinees) {
      const c = ls.composant;
      if (estPigment(c)) {
        pigments.push({
          cle: `${c.id}:${z.id}`, composant: c, zone: z,
          libelle: `${c.libelle} — ${z.couleur ?? z.libelle}`,
          quantiteKg: ls.quantiteKg, contenants: ls.contenants, kits: ls.kits,
          explication: `${z.libelle} : ${ls.explication}`,
        });
        continue;
      }
      const lot = ls.kits ? [{ kits: ls.kits, surface: ls.surfaceKitM2 ?? systeme.surfaceKitM2 ?? 0, sac: ls.sacParKitKg }] : [];
      const prec = cumul.get(c.id);
      if (prec) {
        prec.quantiteKg += ls.quantiteKg;
        prec.kits = (prec.kits ?? 0) + (ls.kits ?? 0) || undefined;
        lots.get(c.id)!.push(...lot);
      } else {
        cumul.set(c.id, {
          cle: c.id, composant: c, libelle: c.libelle,
          quantiteKg: ls.quantiteKg, kits: ls.kits, explication: '',
        });
        lots.set(c.id, lot);
      }
    }
  }

  const fr = (n: number) => String(Math.round(n * 1000) / 1000).replace('.', ',');
  const communs = [...cumul.values()].map(l => {
    const kg = Math.round(l.quantiteKg * 1000) / 1000;
    const c = l.composant;
    const sesLots = lots.get(c.id) ?? [];
    /* Les kits de chaque zone, tels quels : « 2 kits de 13 m² + 1 kit de 13 m² ». */
    const detailKits = sesLots.map(k => `${k.kits} kit${k.kits > 1 ? 's' : ''} de ${fr(k.surface)} m²`).join(' + ');
    /* Des sacs préparés à la dose d'un kit : un par kit, quelle que soit la dose. */
    const sacs = sesLots.length > 0 && sesLots.every(k => k.sac) ? sesLots.reduce((s, k) => s + k.kits, 0) : undefined;
    const poids = c.unite === 'm2' ? undefined
      : poidsParProduit?.(c.produitId) ?? c.conditionnementKg;
    const contenants = sacs ?? (c.unite === 'm2' ? m2Commandes(kg)
      : kg > 0 && poids ? Math.ceil(kg / poids - 1e-9) : undefined);
    const doses = [...new Set(sesLots.map(k => k.sac).filter((s): s is number => !!s))];
    const explication = kg <= 0
      ? 'aucun dosage calculable dans la fiche'
      : c.unite === 'm2'
        ? explicationM2(kg, `${kg} m²`)
        : l.kits
        ? `${detailKits} × ${c.consommation} kg/m² = ${kg} kg`
          + (sacs ? ` — 1 sac de ${doses.map(fr).join(' / ')} kg par kit, à préparer` : '')
        /* La surface que CE composant couvre : le primaire ne passe pas sous
           le noir d'une hachure posé par-dessus — 588 kg à 0,5 font 1 176 m²,
           pas les 1 189 m² peints. */
        : c.consommation
          ? `${c.consommation} kg/m² × ${Math.round(kg / c.consommation * 1000) / 1000} m² = ${kg} kg`
          : `${kg} kg`;
    /* Deux doses de sac différentes : le libellé n'en annonce aucune. */
    const composant = doses.length > 1
      ? { ...c, libelle: c.libelle.replace(/\(\s*\d+(?:[.,]\d+)?\s*kg\s*\)/i, '(sac à la dose du kit)') }
      : c;
    return { ...l, composant, libelle: composant.libelle, quantiteKg: kg, contenants, explication };
  });

  /* L'ordre de la fiche, les pigments à la suite de leur composant. */
  return [...communs, ...pigments].sort((a, b) => a.composant.ordre - b.composant.ordre);
}

/* ── Hook ────────────────────────────────────────────────────────────────── */

let dernierJeuSystemes: Systeme[] | null = null;

export function useSystemes() {
  /* Le dernier jeu lu sert d'état initial : le rendu caché qui fabrique le
     PDF de l'e-mail n'attend pas la requête pour lister les fiches système. */
  const [systemes, setSystemes] = useState<Systeme[]>(() => dernierJeuSystemes ?? []);
  const [chargement, setChargement] = useState(dernierJeuSystemes === null);

  const recharger = useCallback(async () => {
    const { data, error } = await supabase
      .from('systemes')
      .select('*, systeme_composants(*)')
      .eq('actif', true)
      .order('nom');
    if (error) {
      // La table peut ne pas exister sur un environnement pas encore migré :
      // le devis doit continuer de fonctionner sans les systèmes.
      console.warn('[systemes]', error.message);
      setSystemes([]);
    } else {
      dernierJeuSystemes = (data || []).map(dbToSysteme);
      setSystemes(dernierJeuSystemes);
    }
    setChargement(false);
  }, []);

  useEffect(() => { void recharger(); }, [recharger]);

  return { systemes, chargement, recharger };
}

/** Systèmes proposés pour un article donné, via son rôle de base. */
export function systemesPour(systemes: Systeme[], produit?: Produit | null) {
  if (!produit) return [];
  return systemes.filter(s =>
    s.composants.some(c => c.produitId === produit.id && c.role === 'base'));
}

/* ── Fiches des systèmes ─────────────────────────────────────────────────── */

/** Les systèmes dont l'article est un composant (quel que soit son rôle). */
export function systemesDeLArticle(systemes: Systeme[], produitId: string): Systeme[] {
  return systemes.filter(s => s.composants.some(c => c.produitId === produitId));
}

const norm = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/**
 * Le système est-il l'OBJET de ce devis ? Oui quand le système nommé sur le
 * devis (`devis.systeme`) est le sien — au nom près, l'un pouvant contenir
 * l'autre (« Flowfast 319 Concrete » / « Système Flowfast 319 Concrete »).
 * Un nom trop court (< 4 caractères) ne rapproche rien.
 */
export function systemeEstObjet(s: Pick<Systeme, 'nom'>, textes: (string | undefined)[]): boolean {
  const nom = norm(s.nom);
  if (nom.length < 4) return false;
  return textes.some(t => {
    const n = norm(t ?? '');
    return n.length >= 4 && (n === nom || n.includes(nom) || nom.includes(n));
  });
}

/**
 * Les liens des fiches de systèmes pour les articles d'un devis : par système
 * (même si plusieurs articles en sont composants), sa FICHE SYSTÈME puis sa
 * FICHE RÉCAP, chacune seulement si elle a une adresse.
 */
export function liensFichesSystemes(
  systemes: Systeme[],
  articles: { id: string }[],
  /** Textes nommant le système du devis : son système est proposé même si aucun article n'en est un composant référencé. */
  objets: (string | undefined)[] = [],
): LienProduit[] {
  const vus = new Set<string>();
  const out: LienProduit[] = [];
  const aDesFiches = (s: Systeme) => !!(s.ficheUrl?.trim() || s.recapUrl?.trim());
  const ajouter = (s: Systeme, produitId: string) => {
    vus.add(s.id);
    const url = s.ficheUrl?.trim();
    if (url) {
      out.push({
        id: `sys:${s.id}`,
        produitId,
        cible: 'systeme',
        label: avecMention(s.ficheLabel?.trim() || libelleFicheSysteme(s.nom), s.ficheMention || 'systeme'),
        url,
      });
    }
    const recap = s.recapUrl?.trim();
    if (recap) {
      out.push({
        id: `sys:${s.id}:recap`,
        produitId,
        cible: 'systeme',
        label: s.recapLabel?.trim() || libelleFicheRecap(s.nom),
        url: recap,
      });
    }
  };
  for (const a of articles) {
    for (const s of systemesDeLArticle(systemes, a.id)) {
      if (!vus.has(s.id) && aDesFiches(s)) ajouter(s, a.id);
    }
  }
  for (const s of systemes) {
    if (!vus.has(s.id) && aDesFiches(s) && systemeEstObjet(s, objets)) ajouter(s, articles[0]?.id ?? '');
  }
  return out;
}

/** Le système d'un lien de `liensFichesSystemes` — fiche (`sys:<id>`) ou récap (`sys:<id>:recap`). */
export function systemeDuLien<T extends { id: string }>(systemes: T[], lienId: string): T | undefined {
  const m = /^sys:([^:]+)(?::recap)?$/.exec(lienId);
  return m ? systemes.find(s => s.id === m[1]) : undefined;
}

export const estLienRecap = (lienId: string): boolean => lienId.endsWith(':recap');

/** Enregistre la fiche d'un système. Rend un message d'erreur, ou null. */
export async function enregistrerFicheSysteme(
  id: string, fiche: { url?: string; label?: string; mention?: string },
): Promise<string | null> {
  const { error } = await supabase.from('systemes').update({
    fiche_url: fiche.url?.trim() || null,
    fiche_label: fiche.label?.trim() || null,
    fiche_mention: fiche.mention?.trim() || null,
  } as never).eq('id', id);
  return error ? error.message : null;
}

/** Enregistre la fiche récap d'un système. Rend un message d'erreur, ou null. */
export async function enregistrerRecapSysteme(
  id: string, recap: { url?: string; label?: string },
): Promise<string | null> {
  const { error } = await supabase.from('systemes').update({
    recap_url: recap.url?.trim() || null,
    recap_label: recap.label?.trim() || null,
  } as never).eq('id', id);
  return error ? error.message : null;
}
