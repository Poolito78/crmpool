import { useState, useCallback, useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { estTypeFiche, type TypeFiche } from './liensProduit';
import type { VarianteCompo } from './variantesCompo';
import { lireDosage, type DosageEpaisseur } from './dosageEpaisseur';
import type { QteTeinte } from './optionsQuantite';
import type { ChiffrageAnalyse } from './correctionsDevis';
import { cederLaMain } from './prioriteLecture';
import { poidsUnitaireFiche } from './transportGammes';
import {
  lireCacheCatalogue, ecrireCacheCatalogue, lireDeltaCatalogue, appliquerDelta, curseurDe,
} from './cacheCatalogue';
import type { CategorieOperation } from './factureConforme';
import { prendreCompte, rendreCompte, type EtatQuota } from './quotaEgress';

export type TypeAdresse = 'livraison' | 'facturation';

export interface AdresseLivraison {
  id: string;
  libelle: string;
  adresse: string;
  ville: string;
  codePostal: string;
  contact?: string;
  telephone?: string;
  parDefaut: boolean;
  type: TypeAdresse;
}

export interface Contact {
  id: string;
  nom: string;
  prenom?: string;
  email?: string;
  telephone?: string;
  telephoneMobile?: string;
  fonction?: string;
  facturation?: boolean; // contact destinataire de la facturation (défaut : le 1er/principal)
  livraison?: boolean;   // contact destinataire de la livraison
}

export interface Client {
  id: string;
  /** Créateur (commercial) — user_id Supabase. */
  userId?: string;
  nom: string;
  email: string;
  telephone: string;
  telephoneMobile?: string;
  adresse: string;
  ville: string;
  codePostal: string;
  societe?: string;
  notes?: string;
  dateCreation: string;
  adressesLivraison: AdresseLivraison[];
  estRevendeur?: boolean;
  remisesParCategorie?: Record<string, number>;
  /** Accès au tarif en ligne `/tarif`, à ses prix (fonction `tarif-catalogue`). */
  accesTarif?: boolean;
  /** Le tarif en ligne montre le détail des formules SNLR / SNLC (`acces_formules`). */
  accesFormules?: boolean;
  contacts?: Contact[];
  delaiReglement?: string;
  /**
   * Niveau de tarif R0-R4 des devis de ce client (onglet Tarifs). Il n'est
   * qu'une valeur de DÉPART : chaque devis le reprend et peut le changer.
   * `null` = prix de la fiche article. Voir `grilleTarif.ts`.
   */
  niveauTarif?: 'R0' | 'R1' | 'R2' | 'R3' | 'R4' | null;
  /** Liste de prix Odoo du client, telle que lue lors de la dernière récupération. */
  listePrixOdoo?: string;
  /** Intitulé du ou des contrats-cadres Odoo rattachés, même lecture. */
  contratCadreOdoo?: string;
  /** Date ISO de cette lecture : une information Odoo périmée doit se voir. */
  tarifsOdooMaj?: string;
  // Comptabilité / identification légale
  siret?: string;
  codeApe?: string;
  libelleApe?: string;
  formeJuridique?: string;
  tvaIntra?: string;
  rcs?: string;
  trancheEffectif?: string;
  dateCreationEntreprise?: string;
  capitalSocial?: string;
}

/** Mode d'expédition d'un palier de port : colis express, messagerie palette, camion complet. */
export type ModeTransport = 'chronopost' | 'messagerie' | 'affretement';

export interface PalierPortPoids {
  poidsMin: number;      // kg à partir desquels ce tarif s'applique
  coutTransport: number; // € HT
  mode?: ModeTransport;
  /**
   * Département de livraison pour lequel ce tarif a été relevé (« 13 », « 2A »),
   * le plus souvent sur un devis fournisseur. Absent = tarif valable partout.
   */
  dept?: string;
}

/**
 * Grille d'AFFRÈTEMENT d'un fournisseur (camion dédié) : un prix HT par
 * département de livraison et par nombre de palettes — ex. tarif QRM 2026,
 * « AIN 01 : 1 palette 222 €, 2 palettes 317 € … ». Lue telle quelle sur le
 * PDF du fournisseur (`grilleAffretement.ts`), rien n'est deviné.
 */
export interface TarifAffretementDept {
  dept: string;          // « 01 », « 2A »
  nom?: string;          // « AIN »
  service?: string;      // code de service du transporteur (« T3 », « TPO »)
  paliers: { palettes: number; prix: number }[];
}

export interface GrilleAffretement {
  titre?: string;
  /** Départ des camions (« ALIZAY (27) »). */
  depart?: string;
  /** Période de validité telle qu'écrite (« 01/07/2026 au 31/12/2026 »). */
  validite?: string;
  /** Suppléments et réserves écrits sur la grille (hayon, ADR, SG…). */
  conditions?: string[];
  /** Fichier d'où la grille a été lue. */
  source?: string;
  dateImport: string;    // YYYY-MM-DD
  /**
   * Poids maximal chargé sur une palette, SAISI sur la fiche (jamais lu ni
   * deviné) : c'est lui qui donne le nombre de palettes d'un envoi
   * (poids ÷ ce poids, arrondi au-dessus). Absent = la grille ne s'applique pas.
   */
  kgParPalette?: number;
  tarifs: TarifAffretementDept[];
}

/**
 * Grille MESSAGERIE d'un fournisseur (colis, petits poids) — à ne pas
 * confondre avec l'affrètement à la palette. Tarif QRM 2026 : un prix
 * forfaitaire par ZONE (01 à 10, Corse) et par tranche de poids (0-4 kg …
 * 90-99 kg), et une table département → zone. Lue telle quelle sur le PDF
 * (`grilleMessagerie.ts`).
 */
export interface GrilleMessagerie {
  titre?: string;
  depart?: string;
  validite?: string;
  /** Frais écrits sur la grille et NON comptés (ADR, RDV, zones urbaines…). */
  conditions?: string[];
  source?: string;
  dateImport: string;
  /** Tranches de poids en kg, bornes telles qu'écrites (« 5 à 9 kg » → 5, 9). */
  tranches: { min: number; max: number }[];
  /** Prix par zone, alignés sur `tranches`. */
  zones: { zone: string; prix: (number | null)[] }[];
  /** Département (« 01 », « 2A ») → zone (« 07 », « CORSE »). */
  departements: Record<string, string>;
  /** Frais facturés « pour tout envoi » (participation sûreté…) : ajoutés au prix. */
  supplementParEnvoi?: number;
}

/**
 * Prix messagerie d'un envoi : la zone du département, la tranche du poids
 * (« 0 à 4 kg » vaut jusqu'à 5 kg exclus), plus le supplément par envoi.
 * `null` si la grille ne le dit pas — département sans zone, poids nul ou
 * au-delà de la dernière tranche.
 */
export function prixMessagerie(
  grille: GrilleMessagerie | null | undefined,
  dept: string | undefined,
  poidsKg: number,
): { prix: number; zone: string; tranche: { min: number; max: number } } | null {
  if (!grille || !dept || !(poidsKg > 0)) return null;
  const zone = grille.departements[dept];
  const ligne = zone ? grille.zones.find(z => z.zone === zone) : undefined;
  if (!ligne) return null;
  const i = grille.tranches.findIndex((t, k) => poidsKg >= t.min
    && poidsKg < (grille.tranches[k + 1]?.min ?? t.max + 1));
  const prix = i >= 0 ? ligne.prix[i] : null;
  return prix != null
    ? { prix: Math.round((prix + (grille.supplementParEnvoi ?? 0)) * 100) / 100, zone, tranche: grille.tranches[i] }
    : null;
}

/** Poids à partir duquel la messagerie ne chiffre plus (fin de la dernière tranche). */
export function poidsMaxMessagerie(grille: Pick<GrilleMessagerie, 'tranches'>): number {
  const t = grille.tranches[grille.tranches.length - 1];
  return t ? t.max + 1 : 0;
}

/** Palettes d'un envoi d'après le poids par palette de la grille ; `undefined` si on ne peut pas le dire. */
export function palettesPourPoids(grille: Pick<GrilleAffretement, 'kgParPalette'> | null | undefined, poidsKg: number): number | undefined {
  const kg = grille?.kgParPalette;
  return kg && kg > 0 && poidsKg > 0 ? Math.ceil(poidsKg / kg - 1e-9) : undefined;
}

/**
 * Palettes d'un envoi ARTICLE PAR ARTICLE : chaque ligne occupe son poids ÷
 * le poids par palette de son article (`Produit.kgParPalette`), à défaut
 * celui de la fiche fournisseur (`defautKg`). Les fractions s'additionnent,
 * puis on arrondit au-dessus : 600 kg de quartz (1 000 kg/pal.) + 300 kg de
 * seaux (600 kg/pal.) = 0,6 + 0,5 → 2 palettes.
 * `undefined` si une ligne pesante n'a ni l'un ni l'autre : rien n'est deviné.
 */
export function palettesDesLignes(
  lignes: { poidsKg: number; kgParPalette?: number }[],
  defautKg?: number,
): number | undefined {
  let total = 0;
  for (const l of lignes) {
    if (!(l.poidsKg > 0)) continue;
    const kg = l.kgParPalette && l.kgParPalette > 0 ? l.kgParPalette : defautKg && defautKg > 0 ? defautKg : undefined;
    if (!kg) return undefined;
    total += l.poidsKg / kg;
  }
  return total > 0 ? Math.ceil(total - 1e-9) : undefined;
}

/**
 * Prix de la grille pour un département (déjà normalisé : « 01 », « 2A ») et
 * un nombre de palettes : le palier égal ou immédiatement supérieur. `null`
 * hors grille — département absent ou plus de palettes que la grille n'en
 * prévoit : rien n'est extrapolé.
 */
export function prixAffretementGrille(
  grille: Pick<GrilleAffretement, 'tarifs'> | null | undefined,
  dept: string | undefined,
  palettes: number,
): { prix: number; palettes: number; service?: string } | null {
  if (!grille || !dept || !(palettes > 0)) return null;
  const t = grille.tarifs.find(x => x.dept === dept);
  const p = t?.paliers.filter(x => x.palettes >= palettes).sort((a, b) => a.palettes - b.palettes)[0];
  return p ? { prix: p.prix, palettes: p.palettes, ...(t?.service ? { service: t.service } : {}) } : null;
}

/**
 * Pourquoi les grilles de la fiche (messagerie, affrètement) n'ont PAS
 * chiffré ce port — à afficher, pour qu'un port au palier ou au coût fixe ne
 * passe pas pour un tarif. `undefined` si la fiche n'a pas de grille, ou si
 * l'une d'elles s'applique. La messagerie vaut pour les poids de ses
 * tranches, l'affrètement au-delà. `palettes` : comptées article par article
 * (`palettesDesLignes`) ; absent = d'après le seul poids par palette de la fiche.
 */
export function raisonSansGrille(
  f: Pick<Fournisseur, 'grilleAffretement' | 'grilleMessagerie' | 'francoPort'>,
  poidsKg: number,
  montantHT: number,
  dept?: string,
  palettes?: number,
): string | undefined {
  if (f.francoPort > 0 && montantHT >= f.francoPort) return undefined;
  const m = f.grilleMessagerie;
  if (m && poidsKg > 0 && poidsKg < poidsMaxMessagerie(m)) {
    if (!dept) return 'grille messagerie : département de livraison inconnu';
    if (!m.departements[dept]) return `grille messagerie : dépt ${dept} sans zone`;
    return prixMessagerie(m, dept, poidsKg) ? undefined : 'grille messagerie : pas de prix pour ce poids';
  }
  const g = f.grilleAffretement;
  if (!g) {
    return m && poidsKg > 0
      ? `grille messagerie : ${poidsKg.toFixed(0)} kg, au-delà de ses tranches (pas de grille d’affrètement)`
      : undefined;
  }
  if (!dept) return 'grille d’affrètement : département de livraison inconnu';
  if (!(poidsKg > 0)) return 'grille d’affrètement : poids de l’envoi inconnu';
  const n = palettes ?? palettesPourPoids(g, poidsKg);
  if (!n) return 'grille d’affrètement : poids par palette à renseigner (fiche fournisseur, onglet Transport, ou fiche des articles)';
  if (!g.tarifs.some(t => t.dept === dept)) return `grille d’affrètement : dépt ${dept} absent de la grille`;
  if (!prixAffretementGrille(g, dept, n)) return `grille d’affrètement : ${n} palettes, au-delà de la grille`;
  return undefined;
}

/**
 * Port d'une commande fournisseur d'après sa fiche : 0 au-delà du franco,
 * sinon la GRILLE MESSAGERIE pour un poids de ses tranches (zone du
 * département × tranche de poids), sinon la GRILLE D'AFFRÈTEMENT
 * (département de livraison × nombre de palettes : `palettes` comptées
 * article par article par l'appelant — `palettesDesLignes` —, à défaut tirées
 * du poids et du poids par palette de la fiche), sinon le palier de poids
 * atteint, sinon le coût de transport fixe.
 * `null` = la fiche ne permet pas de le dire (rien n'est deviné).
 *
 * Avec un département de livraison (`dept`), le tarif relevé POUR ce département
 * passe d'abord, puis les tarifs valables partout, et seulement en dernier
 * recours celui d'une autre destination — rendu `approximatif`, avec son
 * département, pour que l'écran le dise : c'est une estimation, pas un tarif.
 */
export function portFournisseur(
  f: Pick<Fournisseur, 'francoPort' | 'coutTransport' | 'paliersPortPoids' | 'grilleAffretement' | 'grilleMessagerie'>,
  poidsKg: number,
  montantHT: number,
  dept?: string,
  palettesLignes?: number,
): {
  montant: number; source: 'franco' | 'messagerie' | 'affretement' | 'palier' | 'fixe'; mode?: ModeTransport;
  dept?: string; approximatif?: boolean; palettes?: number; service?: string; zone?: string;
} | null {
  if (f.francoPort > 0 && montantHT >= f.francoPort) return { montant: 0, source: 'franco' };
  const mes = prixMessagerie(f.grilleMessagerie, dept, poidsKg);
  if (mes) return { montant: mes.prix, source: 'messagerie', mode: 'messagerie', dept, zone: mes.zone };
  const palettes = palettesLignes ?? palettesPourPoids(f.grilleAffretement, poidsKg);
  const aff = palettes ? prixAffretementGrille(f.grilleAffretement, dept, palettes) : null;
  if (aff) {
    return {
      montant: aff.prix, source: 'affretement', mode: 'affretement', dept, palettes: aff.palettes,
      ...(aff.service ? { service: aff.service } : {}),
    };
  }
  /* Paliers de poids. LE POIDS D'ABORD (règle du 28/11/2026) : le palier
     atteint le plus haut l'emporte, quel que soit son département — un tarif
     relevé à 269 kg pour le 77 dit mieux le prix de 354 kg vers le 60 qu'un
     tarif générique « dès 0 kg » à 38,11 € (TREMCO, DEV-2026-212). À poids
     égal : département du devis, puis tarif valable partout, puis un autre
     département. Un tarif d'un autre département reste une ESTIMATION
     (`approximatif`), que l'écran signale. */
  const rang = (p: PalierPortPoids) => (dept && p.dept === dept ? 0 : !p.dept ? 1 : 2);
  const p = poidsKg > 0
    ? [...(f.paliersPortPoids ?? [])]
      .filter(x => poidsKg >= x.poidsMin)
      .sort((a, b) => b.poidsMin - a.poidsMin || rang(a) - rang(b))[0]
    : undefined;
  if (p) return { montant: p.coutTransport, source: 'palier', mode: p.mode, ...(p.dept ? { dept: p.dept } : {}), ...(rang(p) === 2 ? { approximatif: true } : {}) };
  if (f.coutTransport > 0) return { montant: f.coutTransport, source: 'fixe' };
  return null;
}

/** Département (« 13 », « 2A », « 971 ») d'un code postal ; `undefined` si le code n'en est pas un. */
export function departementDeCodePostal(cp?: string): string | undefined {
  const t = String(cp ?? '').replace(/\s/g, '').toUpperCase();
  if (/^20\d{3}$/.test(t)) return Number(t.slice(0, 3)) < 202 ? '2A' : '2B';
  if (/^9[78]\d{3}$/.test(t)) return t.slice(0, 3);
  return /^\d{5}$/.test(t) ? t.slice(0, 2) : undefined;
}

export interface Fournisseur {
  id: string;
  nom: string;
  email: string;
  telephone: string;
  telephoneMobile?: string;
  adresse: string;
  ville: string;
  codePostal: string;
  societe: string;
  notes?: string;
  francoPort: number;
  coutTransport: number;
  /** Port par tranche de poids : le palier le plus haut dont `poidsMin` est atteint s'applique. */
  paliersPortPoids?: PalierPortPoids[];
  /** Grille d'affrètement par département et nombre de palettes. `null` = retirée (efface la colonne). */
  grilleAffretement?: GrilleAffretement | null;
  /** Grille messagerie (colis) par zone et tranche de poids. `null` = retirée. */
  grilleMessagerie?: GrilleMessagerie | null;
  delaiReglement: string;
  dateCreation: string;
  estStockiste?: boolean;
  delaiExpedition?: number; // jours d'expédition
}

// ── Entrepôts ────────────────────────────────────────────────────────────────
export interface Entrepot {
  id: string;
  nom: string;
  adresse?: string;
  ville?: string;
  codePostal?: string;
  notes?: string;
  estDefaut: boolean;
  createdAt: string;
}

export interface StockEntrepot {
  produitId: string;
  entrepotId: string;
  stock: number;
}

export interface ComposantProduit {
  produitId: string;
  quantite: number;
  consommationPct?: number;   // si défini : quantite = baseQuantite × consommationPct / 100
  baseComposantId?: string;   // (optionnel) produitId d'un autre composant — synchronise baseQuantite automatiquement
  baseQuantite?: number;      // valeur de base pour le calcul % (saisie manuelle ou issue de baseComposantId)
  /**
   * Forfait PAR COMMANDE (préparation, mise à disposition…) : son coût d'achat
   * s'ajoute UNE fois au coût du devis, quel que soit le nombre de pièces. Il
   * reste donc HORS du prix d'achat unitaire de l'article (`calcPrixAchatCompose`).
   */
  forfaitCommande?: boolean;
  /**
   * Coût d'achat saisi À LA MAIN pour ce composant (€, total de la ligne). Il
   * remplace le calcul prix × quantité — 0 compris : un composant offert ou
   * déjà compté ailleurs ne doit rien coûter.
   */
  prixAchatManuel?: number;
  poidsKg?: number;           // si défini : mode poids — quantite = poidsKg / produit.poids (ou = poidsKg si unite kg)
}

export interface LigneKit {
  produitId?: string;
  description: string;
  quantite: number;
  unite: string;
  prixUnitaireHT: number;
  remise: number;
  consommation?: number;  // kg/m² — utilisé en mode calcul surface dans le devis
  /**
   * Kit au LINÉAIRE (04/12, kit fissure Peran) : unité propre de la ligne
   * (`LigneDevis.uniteSurface`), sa conso en kg/ml et sa surface/linéaire
   * par défaut. Absents = ligne au m² de l'unité du devis, comme avant.
   */
  uniteSurface?: UniteSurface;
  consommationMl?: number;
  surfaceM2?: number;
  note?: string;
  /** Variantes composées : prix saisi à la main, qui ne suit plus le prix de l'article. */
  prixFige?: boolean;
  /** Options : `true` = incluse à la ligne de l'article, NON chiffrée ; absent = ligne en plus, chiffrée. */
  inclusALaLigne?: boolean;
  /** Options : `quantite` vaut PAR UNITÉ (kit) de l'article — la ligne suit sa quantité (`optionsQuantite.ts`). */
  parUnite?: boolean;
  /** Options : quantité propre à une teinte (RAL 1023 : 2 kg de pigment au lieu de 1). */
  quantitesParTeinte?: QteTeinte[];
}

/** Une consommation d'un article pour un usage précis (« Primaire », « Finition »…), en plus de la consommation par défaut. */
export interface ConsoUsage {
  valeur: number;
  usage: string;
}

/** Conso d'un article dosée en % du poids d'autres articles (`produits` : leurs id ; vide = les résines Flowfast). */
export interface ConsoRelativeProduit {
  /** Toujours en pourcentage (× 0,5 = 50). */
  pct: number;
  produits?: string[];
  /** Saisi et affiché en coefficient (« × 0,5 ») plutôt qu'en % ; le calcul est le même. */
  mode?: 'coef';
}

/** Lit la colonne `conso_relative` : `undefined` si absente ou sans pourcentage. */
function lireConsoRelative(v: unknown): ConsoRelativeProduit | undefined {
  if (!v || typeof v !== 'object') return undefined;
  const o = v as { pct?: unknown; produits?: unknown };
  const pct = Number(o.pct);
  if (!(pct > 0)) return undefined;
  const produits = Array.isArray(o.produits) ? o.produits.filter((x): x is string => typeof x === 'string' && !!x) : [];
  return { pct, ...(produits.length ? { produits } : {}), ...((o as { mode?: unknown }).mode === 'coef' ? { mode: 'coef' as const } : {}) };
}

export interface PrixPalier {
  qteMin: number;        // quantité/poids minimum pour déclencher ce palier
  prixAchat: number;     // prix achat HT à ce palier
  prixRevendeur: number; // prix revendeur HT à ce palier
  prixHT: number;        // prix public HT à ce palier
}

/**
 * Palier de prix côté fournisseur.
 *
 * Distinct de PrixPalier : un tarif dégressif fournisseur n'a ni prix
 * revendeur ni prix public — ces deux notions sont des prix de vente, et le
 * fournisseur ne nous en communique pas. Les exiger obligeait à inventer des
 * zéros dont personne ne se servait.
 */
export interface PalierAchat {
  qteMin: number;
  prixAchat: number;
}

// Achat daté : prix d'achat unitaire à une date + quantité achetée (valorisation stock)
export interface AchatDate {
  date: string;      // YYYY-MM-DD
  prix: number;      // prix d'achat unitaire HT à cette date
  quantite: number;  // quantité achetée à cette date
  source?: 'manuel' | 'commande'; // origine (saisie ou commande fournisseur)
  ref?: string;      // n° de commande fournisseur si source = commande
}

export interface VarianteOption {
  id: string;
  label: string;       // ex: "RAL 9010 Blanc pur", "0.5-1 mm"
  prixDiff?: number;   // ajustement de prix HT (positif ou négatif)
  couleur?: string;    // couleur CSS hex (#A3B4C5) pour affichage swatch
  imageUrl?: string;   // URL vers une image/texture de l'option
}

export interface VarianteDimension {
  id: string;
  nom: string;         // ex: "Couleur RAL", "Granulométrie"
  options: VarianteOption[];
}

/** Un lien vers un document technique de l'article (PDF SharePoint, site fabricant). */
export interface FicheTechnique {
  url: string;
  /** Texte affiché du lien dans les mails. */
  label?: string;
  /** Fiche du fournisseur ou fiche ISOFLOOR — la mention précède le libellé. */
  type?: TypeFiche;
}

export interface Produit {
  id: string;
  reference: string;
  /** Désignation du MODÈLE, la même pour toutes ses déclinaisons (« IS KC1 »). */
  description: string;
  /**
   * Désignation de la DÉCLINAISON, telle qu'Odoo la vend
   * (« KC1 800 600 C1 BRUT (MARCO POLO) »).
   *
   * `description` ne distingue pas les douze KC1 les unes des autres : elle
   * vaut « IS KC1 » pour toutes. C'est cette ligne-ci qui dit ce qu'on vend,
   * et c'est donc elle qu'il faut afficher et chercher quand elle existe.
   * Absente sur les articles hors catalogue Odoo — d'où `designationProduit`.
   */
  descriptionVariante?: string;
  descriptionDetaillee?: string;
  prixAchat: number;
  coefficient: number;
  prixHT: number;
  coeffRevendeur: number;
  remiseRevendeur: number;
  prixRevendeur: number;
  tva: number;
  unite: string;
  poids?: number;
  consommation?: number;
  /**
   * Ce que `consommation` mesure : `kg` (kg/m², le cas général) ou `m2`
   * (m² d'article par m² traité — toile de verre, treillis : une unité de
   * vente couvre `surfaceUniteM2` m²). Absent = kg.
   */
  consoUnite?: 'kg' | 'm2';
  /**
   * Consommation au mètre linéaire, en kg/ml (joint, bande, solin) — lue à la
   * place de `consommation` quand le devis se chiffre au ml (`Devis.uniteSurface`).
   * Absente = l'article ne se calcule pas au ml : sa quantité reste à saisir.
   */
  consommationMl?: number;
  /** Notes libres de la fiche (texte et chiffres saisis à la main) — internes, jamais imprimées au devis. */
  notes?: string;
  /** m² couverts par UNE unité de vente (rouleau de 100,78 m²). Lu seulement si `consoUnite` = 'm2'. */
  surfaceUniteM2?: number;
  /** Autres consommations, chacune avec son usage — proposées au choix sur la ligne de devis. */
  consommations?: ConsoUsage[];
  /** Dosé selon l'épaisseur : conso par mm (kg/m², kg/ml), et granulats par kit pour un mortier chargé (`dosageEpaisseur.ts`). */
  dosageEpaisseur?: DosageEpaisseur;
  /**
   * Conso dosée en % du poids d'AUTRES articles du devis (pigment à 10 % de
   * la résine FLOWFAST 319) : recopiée sur la ligne quand l'article est choisi
   * dans un devis (`LigneDevis.consoRelative`, `consoRelative.ts`). `null` =
   * retirée de la fiche (efface la colonne).
   */
  consoRelative?: ConsoRelativeProduit | null;
  stock: number;
  stockMin: number;
  fournisseurId?: string;
  categorie?: string;
  composants?: ComposantProduit[];
  typeKit?: boolean;
  lignesKit?: LigneKit[];
  /** Options proposées (à cocher) quand l'article est saisi dans un devis — contrairement au kit, rien n'est inséré d'office. */
  typeOptions?: boolean;
  lignesOptions?: LigneKit[];
  /** Variantes composées : combinaisons de produits proposées AVANT les options, tenant sur une ligne (voir `variantesCompo.ts`). */
  typeVariantesCompo?: boolean;
  variantesCompo?: VarianteCompo[];
  ficheUrl?: string;
  ficheLinkLabel?: string;   // texte affiché du lien hypertexte dans les mails
  ficheType?: TypeFiche;     // type de la première fiche (les suivantes le portent dans leur objet)
  /** Fiches au-delà de la première (`ficheUrl`), dans l'ordre d'ajout. */
  fichesSupplementaires?: FicheTechnique[];
  /** Catalogue commercial : ISOFLOOR, ISOMARK ou ISOSIGN. */
  catalogue?: string;
  /** Référence du même article dans Odoo, quand elle diffère. */
  referenceOdoo?: string;
  /** D'où vient la fiche : importée d'Odoo ou créée dans MonCRM. Stockée, et
      non déduite de `referenceOdoo` : une copie de fiche Odoo est du CRM. */
  origine?: 'odoo' | 'crm';
  dateCreation: string;
  paliersPrix?: PrixPalier[];       // prix évolutifs par palier de quantité/poids
  variantes?: VarianteDimension[];  // dimensions de variantes (ex: RAL, granulométrie)
  proprietaire?: 'isosign' | 'fournisseur'; // propriétaire de la marchandise
  proprietaireFournisseurId?: string;        // si proprietaire = 'fournisseur'
  disponibleVente?: boolean;                 // produit proposé à la vente
  /** Matière dangereuse (ADR) : le port H2 passe alors à la grille au poids,
      sans franco (tarif ISOMARK, « hors ADR »). Absent = non renseigné. */
  adr?: boolean;
  /** Poids maximal sur une palette pour CET article (kg) ; absent = celui de la
      grille d'affrètement du fournisseur. Voir `palettesDesLignes`. */
  kgParPalette?: number;
  /** Désignation du modèle Odoo ; les articles qui la partagent en sont les variantes. */
  modeleCle?: string;
  /** Vrai pour l'article qui représente son modèle au premier rang de la liste. */
  estModele?: boolean;
  /** Nombre d'articles partageant ce modèle ; 1 = pas de déclinaison. */
  nbVariantes?: number;
  /**
   * Date de dernière modification du prix d'ACHAT, en ISO.
   *
   * C'est l'arbitre de la synchronisation Odoo : on ne remplace un prix que
   * par un plus RÉCENT. Sans cette date, une reprise depuis Odoo écrasait un
   * prix corrigé la veille à la main par une valeur plus ancienne, sans que
   * personne ne s'en aperçoive.
   */
  prixAchatMaj?: string;
  /** Même chose pour le prix de VENTE HT : les deux ne bougent pas ensemble. */
  prixVenteMaj?: string;
  /**
   * Stock constaté chez Odoo, à distinguer de `stock` qui est celui de
   * MonCRM. Les deux cohabitent : l'un est ce que l'ERP voit, l'autre ce que
   * MonCRM tient. Les confondre dans un seul champ ferait perdre l'un des
   * deux sans qu'on sache lequel.
   */
  stockOdoo?: number;
  /** Prévisionnel Odoo : constaté + réceptions attendues − sorties réservées. */
  stockOdooPrevu?: number;
  /** Quand ce stock a été lu. Un stock sans date ne veut rien dire. */
  stockOdooMaj?: string;
  /** Prix applicateur du catalogue métier, remises déjà comprises. */
  prixTarif?: number;
  /** Code de l'article dans ce catalogue. */
  codeTarif?: string;
  /** D'où vient prixTarif : ISOMARK ou ISOFLOOR. */
  sourceTarif?: string;
  achatsHistorique?: AchatDate[];            // historique manuel des achats datés (valorisation)
  /** Présent dans le catalogue tarif ISOFLOOR (catalogue_2026_preview.html). */
  catalogue_tarif?: boolean;
}

export interface PalierPort {
  montantMin: number;    // montant HT commande (€) déclenchant ce tarif
  coutTransport: number; // frais de port (0 = franco à ce palier)
}

export interface ProduitFournisseur {
  id: string;
  produitId: string;
  fournisseurId: string;
  prixAchat: number;
  referenceFournisseur: string;
  delaiLivraison: number;
  conditionnementMin: number;
  estPrioritaire: boolean;
  paliersFournisseur?: PalierAchat[]; // tarifs dégressifs propres à ce fournisseur
  paliersPort?: PalierPort[];         // frais de port dégressifs propres à ce fournisseur
}

/** Retourne le prix achat effectif d'un ProduitFournisseur à la quantité donnée */
export function getPfPrixPourQuantite(pf: ProduitFournisseur, qte: number): number {
  if (!pf.paliersFournisseur || pf.paliersFournisseur.length === 0) return pf.prixAchat;
  const sorted = [...pf.paliersFournisseur].sort((a, b) => b.qteMin - a.qteMin);
  const palier = sorted.find(p => qte >= p.qteMin);
  return palier?.prixAchat ?? pf.prixAchat;
}

/** Retourne les frais de port effectifs pour un ProduitFournisseur au montant HT donné.
 *  Si des paliers port sont définis sur le lien, ils priment sur la fiche fournisseur.
 *  Sinon la fiche commande : franco, puis palier de poids (si `poidsKg` est connu),
 *  puis coût fixe. */
export function getPfTransportPourMontant(
  pf: ProduitFournisseur,
  fourn: Pick<Fournisseur, 'francoPort' | 'coutTransport' | 'paliersPortPoids' | 'grilleAffretement' | 'grilleMessagerie'>,
  montantAchat: number,
  poidsKg = 0,
  dept?: string,
): number {
  if (pf.paliersPort && pf.paliersPort.length > 0) {
    const sorted = [...pf.paliersPort].sort((a, b) => b.montantMin - a.montantMin);
    const palier = sorted.find(p => montantAchat >= p.montantMin);
    return palier?.coutTransport ?? fourn.coutTransport;
  }
  const fiche = portFournisseur(fourn, poidsKg, montantAchat, dept);
  if (fiche) return fiche.montant;
  return montantAchat >= fourn.francoPort ? 0 : fourn.coutTransport;
}

export interface LigneReception {
  produitId: string;
  description: string;
  reference: string;
  quantiteCommandee: number;
  quantiteRecue: number;
}

export interface CommandeFournisseur {
  id: string;
  /** Société émettrice (multi-société, migration 20261017140000). Absent = ISOSIGN. */
  societeId?: string;
  /** Marque dont le logo s'imprime (ISOFLOOR, ISOSIGN, ISOMARK, STI, 4FLOORS…). Absent = marque par défaut de la société. */
  marque?: string;
  devisId?: string;
  fournisseurId: string;
  numero: string;
  dateCreation: string;
  statut: 'en_attente' | 'passee' | 'recue' | 'payee';
  lignes: { produitId: string; description: string; reference: string; quantite: number; prixAchat: number; total: number }[];
  totalHT: number;
  fraisTransport: number;
  totalTTC: number;
  notes?: string;
  dateEcheance?: string;
  dateReception?: string;
  dateLivraisonClientPrevue?: string;
  lignesRecues?: LigneReception[];
}

export type StatutCommandeClient = 'a_traiter' | 'accuse_envoye' | 'commande_envoyee' | 'livre' | 'facture' | 'payee';

export interface CommandeClient {
  id: string;
  /** Société émettrice (multi-société, migration 20261017140000). Absent = ISOSIGN. */
  societeId?: string;
  /** Marque dont le logo s'imprime (ISOFLOOR, ISOSIGN, ISOMARK, STI, 4FLOORS…). Absent = marque par défaut de la société. */
  marque?: string;
  /** Créateur (commercial) — user_id Supabase. */
  userId?: string;
  devisId?: string;
  clientId: string;
  numero: string;
  dateCreation: string;
  statut: StatutCommandeClient;
  lignes: LigneDevis[];
  totalHT: number;
  totalTVA: number;
  totalTTC: number;
  fraisPortHT: number;
  referenceAffaire?: string;
  notes?: string;
  dateDepart?: string;
  dateLivraisonPrevue?: string;
  dateEcheance?: string;
  adresseLivraisonId?: string;
  delaiReglement?: string;
  dateLivraison?: string;
}

// ── Facture Client ──────────────────────────────────────────────────────────
export type StatutFactureClient = 'brouillon' | 'envoyée' | 'payée' | 'annulée';

export interface FactureClient {
  id: string;
  /** Société émettrice (multi-société, migration 20261017140000). Absent = ISOSIGN. */
  societeId?: string;
  /** Marque dont le logo s'imprime (ISOFLOOR, ISOSIGN, ISOMARK, STI, 4FLOORS…). Absent = marque par défaut de la société. */
  marque?: string;
  /** Créateur (commercial) — user_id Supabase. */
  userId?: string;
  numero: string;
  clientId: string;
  commandeClientId?: string;
  devisId?: string;
  dateCreation: string;
  dateEcheance?: string;
  datePaiement?: string;
  statut: StatutFactureClient;
  lignes: LigneDevis[];
  totalHT: number;
  totalTVA: number;
  totalTTC: number;
  fraisPortHT: number;
  referenceAffaire?: string;
  notes?: string;
  estProforma?: boolean;
  /**
   * Réforme de la facture électronique (migration 20261017120000).
   * Une facture BROUILLON n'a pas de numéro (`numero` = '') : la base le lui
   * attribue à l'émission (`emettre_facture_client`), puis la fige — plus
   * aucune modification ni suppression, seuls le statut de paiement et les
   * notes bougent. Corriger une facture émise = émettre un avoir.
   */
  typeDocument?: 'facture' | 'avoir';
  /** Avoir : la facture qu'il corrige. */
  factureOrigineId?: string;
  categorieOperation?: CategorieOperation;
  /** Option pour le paiement de la TVA d'après les débits (prestations). */
  tvaSurDebits?: boolean;
  /** Client sans SIREN (particulier) : hors e-invoicing, relève de l'e-reporting. */
  horsEInvoicing?: boolean;
  /** Livré à l'adresse de facturation (aucune adresse de livraison à mentionner). */
  livraisonALaFacturation?: boolean;
  adresseLivraisonFigee?: { libelle?: string; adresse: string; codePostal: string; ville: string };
  /** Horodatage de l'émission. Présent = facture figée. */
  emiseLe?: string;
  clientFige?: Record<string, unknown>;
  emetteurFige?: Record<string, unknown>;
}

export const STATUTS_FACTURE_CLIENT: Record<StatutFactureClient, { label: string; color: string }> = {
  brouillon: { label: 'Brouillon', color: 'bg-muted text-muted-foreground' },
  envoyée:   { label: 'Envoyée',   color: 'bg-info/10 text-info' },
  payée:     { label: 'Payée',     color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' },
  annulée:   { label: 'Annulée',   color: 'bg-destructive/10 text-destructive' },
};

// ── Facture Fournisseur ─────────────────────────────────────────────────────
export type StatutFactureFournisseur = 'reçue' | 'validée' | 'payée' | 'contestée';

export interface FactureFournisseur {
  id: string;
  /** Société émettrice (multi-société, migration 20261017140000). Absent = ISOSIGN. */
  societeId?: string;
  /** Marque dont le logo s'imprime (ISOFLOOR, ISOSIGN, ISOMARK, STI, 4FLOORS…). Absent = marque par défaut de la société. */
  marque?: string;
  numero: string;
  numeroFacture: string;
  fournisseurId: string;
  commandeFournisseurId?: string;
  dateReception: string;
  dateEcheance?: string;
  datePaiement?: string;
  statut: StatutFactureFournisseur;
  montantHT: number;
  montantTVA: number;
  montantTTC: number;
  notes?: string;
}

export const STATUTS_FACTURE_FOURNISSEUR: Record<StatutFactureFournisseur, { label: string; color: string }> = {
  reçue:      { label: 'Reçue',      color: 'bg-warning/10 text-warning' },
  validée:    { label: 'Validée',    color: 'bg-info/10 text-info' },
  payée:      { label: 'Payée',      color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' },
  contestée:  { label: 'Contestée',  color: 'bg-destructive/10 text-destructive' },
};

export const STATUTS_COMMANDE_CLIENT: Record<StatutCommandeClient, { label: string; color: string }> = {
  a_traiter: { label: 'À traiter', color: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400' },
  accuse_envoye: { label: 'AR envoyé', color: 'bg-info/10 text-info' },
  commande_envoyee: { label: 'Envoyée', color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' },
  livre: { label: 'Livré', color: 'bg-success/10 text-success' },
  facture: { label: 'Facturé', color: 'bg-primary/10 text-primary' },
  payee: { label: 'Payée', color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' },
};

export interface LigneDevis {
  id: string;
  type?: 'ligne' | 'groupe' | 'soustotal' | 'texte';  // 'ligne' par défaut ; 'groupe' = en-tête ; 'soustotal' = marqueur fin de groupe ; 'texte' = ligne texte seul
  produitId?: string;
  description: string;
  quantite: number;
  unite: string;
  prixUnitaireHT: number;
  tva: number;
  remise: number;
  /**
   * Ligne « Pour mémoire » (PM) : son montant s'affiche (éditeur, PDF) mais
   * n'entre dans AUCUN total — ni total du devis, ni sous-total de groupe, ni
   * marge, ni coût chantier. Chez Odoo, elle part en ligne de note.
   */
  pourMemoire?: boolean;
  /** Surface de la ligne, dans SON unité (`uniteSurface`) : m² ou ml. */
  surfaceM2?: number;
  /** m² ou ml pour cette ligne seule ; absent = l'unité du devis. La conso suit (kg/m² ou kg/ml). */
  uniteSurface?: UniteSurface;
  /** Conso retouchée sur la ligne, en kg/m² (m²/m² pour un article couvrant). Lue quand la ligne est au m². */
  consommation?: number;
  /** Conso retouchée sur la ligne, en kg/ml. Lue quand la ligne est au ml ; les deux se gardent, changer d'unité n'efface rien. */
  consommationMl?: number;
  cellules?: number;
  note?: string;
  variantesChoisies?: Record<string, string>; // dimensionId -> option.label
  prixAchatLigne?: number; // coût achat unitaire pour lignes libres (ex: surcharges énergie)
  /** Fournisseur choisi à la main dans le comparatif (base du port réel, `portReel.ts`). Absent = le prioritaire, ou l'unique. */
  fournisseurId?: string;
  /**
   * Référence Odoo de l'article, pour les lignes qui n'ont pas d'article
   * MonCRM.
   *
   * L'analyse retient souvent un article trouvé chez Odoo et absent du
   * catalogue local : la ligne part alors « libre », sans `produitId`. Sa
   * référence ne vivait plus que dans le texte de la description, si bien
   * que l'envoi vers Odoo ne la retrouvait pas et basculait la ligne en
   * NÉGOCE — un article générique — alors que le bon article existe et
   * qu'on venait de le désigner.
   */
  referenceOdoo?: string;
  /**
   * La demande du client d'où vient la ligne, telle que l'analyse de document
   * l'a lue (« panneau AK3 », « plot PVC ») — jamais affichée : la ligne
   * porte la désignation de l'article. Elle permet, quand le devis réalisé
   * est comparé au chiffrage (`comparaisonDevis.ts`), d'apprendre quel
   * article cette demande voulait dire (`memoireArticles.ts`).
   */
  demandeClient?: string;
  /**
   * La gamme d'une ligne SANS article — « ISOFLOOR » pour le SNL Concrete
   * d'un système résine. Elle choisit l'article de négoce chez Odoo
   * (`codeNegoce`, `odooSync.ts`) ; une ligne avec article prend la gamme
   * de celui-ci.
   */
  gamme?: string;
  /**
   * D'où vient la quantité d'une ligne chiffrée à la surface (bouton « Qté auto »).
   * `surface` : arrondi au conditionnement de CETTE ligne ; `chantier` : besoin
   * cumulé de toutes les lignes du même article, porté par la première — les
   * autres passent à 0 ; `manuel` : saisie forcée. Absent = auto à la surface.
   */
  qteMode?: 'surface' | 'chantier' | 'manuel';
  /** Usage de la consommation retenue sur la ligne, quand elle vient de la liste de l'article (« Primaire »). */
  consoUsage?: string;
  /**
   * Ligne d'un mortier dosé selon l'épaisseur (`Produit.dosageEpaisseur`) :
   * l'épaisseur du chantier, en mm. Elle fixe la conso du kit et les
   * granulats à ajouter (`dosageEpaisseur.ts`).
   */
  epaisseurMm?: number;
  /** Ratio de charge retenu (« 1:5 ») quand la fiche en propose plusieurs (`DosageEpaisseur.ratios`). */
  ratioCharge?: string;
  /** Granulats du mélange que l'utilisateur a décochés (par libellé) : on ne les repropose pas d'office. */
  granulatsExclus?: string[];
  /**
   * Ligne de GRANULAT d'un mortier dosé : la ligne du mortier (`ligneId`) et
   * le granulat du tableau (`libelle`). Sa quantité suit les kits de la ligne
   * du mortier × le dosage par kit du palier.
   */
  granulatDe?: { ligneId: string; libelle: string };
  /**
   * Ligne d'OPTION dont la quantité suit l'article (`LigneKit.parUnite`) ou la
   * teinte (`quantitesParTeinte`) : la règle de la fiche, recopiée à l'insertion
   * (`optionsQuantite.ts`). Forcée à la main (`qteMode: 'manuel'`), elle ne suit plus.
   */
  optionDe?: { ligneId: string; quantite: number; parUnite?: boolean; quantitesParTeinte?: QteTeinte[] };
  /**
   * Ligne de CATALYSEUR (CATALYST2) : température du chantier, en °C, parmi
   * celles du tableau ISOFLOOR (`catalyseur.ts`). Absente = 20 °C. La quantité
   * s'en déduit, d'après la résine Flowfast du devis.
   */
  temperatureCatalyse?: number;
  /** Quantité de catalyseur saisie à la main : le calcul automatique ne la réécrit plus. */
  catalyseManuelle?: boolean;
  /**
   * Conso DOSÉE EN % du poids d'autres lignes (pigment à 10 % de la résine
   * Flowfast) : la conso et la quantité de la ligne s'en calculent
   * (`consoRelative.ts`). `inclus` / `exclus` : lignes cochées ou décochées
   * à la main, les résines du même groupe au-dessus étant prises d'office.
   */
  consoRelative?: { pct: number; mode?: 'coef'; produits?: string[]; inclus?: string[]; exclus?: string[] };
  /**
   * La phrase de dosage que l'appli a écrite dans `note` (« Dosage : × 2 le
   * poids de … »). Elle permet de la remplacer quand le dosage change, sans
   * jamais toucher au reste de la note saisi à la main (`noteAvecDosage`).
   */
  noteDosage?: string;
  /**
   * Ligne à variante composée DÉPLIÉE : l'éditeur montre ses composants un par
   * un, et le devis (aperçu, PDF) les détaille sous la ligne. Repliée (absent),
   * elle reste une seule ligne. Les prix forcés du détail vivent dans
   * `variantesChoisies` (`__prix/…`, voir variantesCompo.ts).
   */
  detailCompo?: boolean;
  /**
   * Le détail dépliée tel que l'éditeur l'a chiffré (tarif du client et du
   * niveau), POUR UNE unité de la ligne. L'aperçu et le PDF l'impriment tel
   * quel : ils ne connaissent pas le tarif. Si la somme ne fait plus le prix de
   * la ligne (prix retouché à la main), les composants s'impriment sans prix.
   */
  /** `masque` : composant compté dans le prix mais non imprimé (son œil est fermé). */
  /** `teinte` : le RAL du composant, imprimé en pastille sur SA sous-ligne (et retiré de la ligne principale). */
  detailImprime?: { designation: string; quantite: number; unite: string; prixUnitaire: number; masque?: boolean; teinte?: string }[];
  /**
   * L'œil du détail : le détail imprimé est MASQUÉ sur le devis et le PDF.
   * Sans lui, le détail s'imprime dès que la ligne est dépliée — et TOUJOURS
   * quand sa composition a été modifiée (pigments, SNLR…) : le client doit
   * voir ce qu'on lui vend.
   */
  detailMasque?: boolean;
  /**
   * Le dernier intitulé posé AUTOMATIQUEMENT (variante composée). Tant que la
   * désignation lui est identique, elle suit la composition — y compris un nom
   * de variante renommé sur la fiche. Retouchée à la main, elle ne bouge plus.
   */
  intituleAuto?: string;
}

export type RaisonArchive = 'doublon' | 'concurrent_prix' | 'concurrent_delai' | 'budget' | 'injoignable' | 'autre';

export const RAISON_ARCHIVE: Record<RaisonArchive, { label: string; color: string; messageDefaut: string }> = {
  doublon:          { label: 'Doublon',              color: 'bg-muted text-muted-foreground',            messageDefaut: 'Devis doublon — remplacé ou annulé.' },
  concurrent_prix:  { label: 'Concurrent — prix',    color: 'bg-destructive/10 text-destructive',         messageDefaut: 'Perdu face à la concurrence sur le prix. Client a choisi un concurrent moins cher.' },
  concurrent_delai: { label: 'Concurrent — délais',  color: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400', messageDefaut: 'Perdu face à la concurrence sur les délais de livraison.' },
  budget:           { label: 'Budget insuffisant',   color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',     messageDefaut: 'Projet annulé ou reporté — budget insuffisant.' },
  injoignable:      { label: 'Client injoignable',   color: 'bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400', messageDefaut: 'Client injoignable. Devis expiré sans retour.' },
  autre:            { label: 'Autre',                color: 'bg-muted text-muted-foreground',            messageDefaut: '' },
};

export interface ConcurrentProduit {
  produitId?: string;
  nomConcurrent?: string;
  prixConcurrent?: number;
  delaiConcurrent?: number;
  note?: string;
}

export interface DevisMessageTemplate {
  id: string;
  nom: string;
  contenu: string;
  raisonArchive?: RaisonArchive;
  /** Absent = mail type d'archivage ; 'relance' = mail type de relance de devis. */
  usage?: 'relance';
  createdAt: string;
}

/** Une relance d'un devis envoyé — voir `relanceDevis.ts`. */
export interface RelanceDevis {
  date: string; // YYYY-MM-DD
  mode: 'email' | 'tel';
  note?: string;
}

/** Le devis Odoo rattaché à un devis du CRM. */
export interface DevisOdooLie {
  /** Nom Odoo : « AF042095 ». */
  numero: string;
  /** Identifiant `sale.order`, quand on le connaît. */
  id?: number;
  /** Montant HT lu chez Odoo au rattachement. */
  montantHT?: number;
  /** Date ISO du rattachement. */
  le?: string;
}

export interface Devis {
  id: string;
  /** Société émettrice (multi-société, migration 20261017140000). Absent = ISOSIGN. */
  societeId?: string;
  /** Marque dont le logo s'imprime (ISOFLOOR, ISOSIGN, ISOMARK, STI, 4FLOORS…). Absent = marque par défaut de la société. */
  marque?: string;
  /** Créateur (commercial) — user_id Supabase. */
  userId?: string;
  numero: string;
  clientId: string;
  contactId?: string;
  adresseLivraisonId?: string;
  contactLivraisonId?: string;
  dateCreation: string;
  dateValidite: string;
  statut: 'brouillon' | 'envoyé' | 'accepté' | 'refusé' | 'expiré' | 'système' | 'archivé';
  dateEnvoi?: string;
  /**
   * Relances du devis envoyé, la plus ancienne d'abord. Le statut reste
   * « envoyé » : « Relancé » n'est qu'un libellé (`libelleStatutDevis`).
   */
  relances?: RelanceDevis[];
  /** Prochaine relance prévue (YYYY-MM-DD). Absente = calculée (`prochaineRelance`). */
  dateRelance?: string;
  lignes: LigneDevis[];
  referenceAffaire?: string;
  /**
   * Le CHANTIER, au sens d'Odoo : « PANTIN », « ZAC des Vignes ».
   *
   * ⚠️ **CE N'EST PAS LA RÉFÉRENCE D'AFFAIRE.** Odoo porte les deux côte à
   * côte — `client_order_ref` pour la référence que le client donne à sa
   * commande, `x_studio_chantier` pour le lieu des travaux — et les confondre
   * faisait partir la référence du client dans la case Chantier. Sur le devis
   * AF036911 elles se ressemblent (« CHANTIER PANTIN ») ; elles n'ont aucune
   * raison de coïncider en général, et c'est le chantier qui regroupe les
   * commandes d'un même site.
   */
  chantier?: string;
  /**
   * Niveau de tarif appliqué à CE devis — pré-rempli depuis la fiche client,
   * modifiable. `null` = prix de la fiche article. Voir `grilleTarif.ts`.
   */
  niveauTarif?: 'R0' | 'R1' | 'R2' | 'R3' | 'R4' | null;
  systeme?: string;
  notes?: string;
  conditions?: string;
  moContent?: string; // Mise en œuvre — document HTML riche (récap groupes/notes/lignes)
  probabiliteReussite?: number; // % de réussite estimé (0,25,50,75,100)
  dateRealisation?: string; // date de réalisation prévue/effective (YYYY-MM-DD)
  fraisPortHT?: number;
  fraisPortTVA?: number;
  /**
   * Le mode d'expédition Odoo des frais de port — « FRAIS DE PORT SH DE 26 A
   * 100KG ». L'envoi vers Odoo y retrouve l'article de port (PORTSH100) au
   * lieu du « FRAIS DE PORT » générique. Absent = port générique.
   */
  fraisPortLibelle?: string;
  /** Coût d'achat du transport corrigé à la main (récap / comparatif). Absent ou null = coût calculé. */
  portAchatManuel?: number | null;
  /** Transport choisi par fournisseur (« messagerie », « affretement:2 ») ; absent = calcul. Voir `optionsTransport` (portReel.ts). */
  choixTransport?: Record<string, string>;
  fraisPortAuto?: boolean;
  modeCalcul?: 'standard' | 'surface';
  /** Surface globale — en m², ou en mètres linéaires si `uniteSurface` = 'ml' (le nom du champ est historique). */
  surfaceGlobaleM2?: number;
  /** Ce que mesurent la surface globale et celles des lignes. Absent = m². */
  uniteSurface?: UniteSurface;
  raisonRefus?: string;
  /**
   * La proposition de l'analyse de document qui a créé ce devis, avec le texte
   * de la demande : chaque correction faite ensuite s'y compare et l'agent en
   * apprend (`correctionsDevis.ts`). Absente = devis saisi à la main.
   */
  chiffrageAnalyse?: ChiffrageAnalyse;
  /**
   * Le devis Odoo créé depuis celui-ci (« AF042095 ») : le mail au client
   * cite les deux numéros et joint le PDF d'Odoo (`devisOdooEnvoi.ts`).
   */
  odoo?: DevisOdooLie;
  // Champs archivage
  archiveDate?: string;
  archiveRaison?: RaisonArchive;
  archiveCommentaire?: string;
  archiveConcurrents?: ConcurrentProduit[];
}

// ── CRM Actions ─────────────────────────────────────────────────────────────
export type TypeCrmAction = 'visite' | 'appel' | 'email' | 'tache' | 'rdv';
export type StatutCrmAction = 'planifiee' | 'realisee' | 'annulee';
export type PrioriteCrmAction = 'basse' | 'normale' | 'haute';

export interface CrmActionConcurrent {
  produitRef?: string;      // référence ou nom du produit concerné
  nomConcurrent: string;
  tarif?: number;           // tarif concurrent (€)
  delai?: number;           // délai concurrent (jours)
  note?: string;
}

export interface CrmAction {
  id: string;
  clientId?: string;
  devisId?: string;
  type: TypeCrmAction;
  titre: string;
  description?: string;
  datePlanifiee?: string;   // ISO date string
  dateRealisee?: string;
  statut: StatutCrmAction;
  priorite: PrioriteCrmAction;
  concurrents?: CrmActionConcurrent[];
  createdAt: string;
}

export const TYPE_CRM_ACTION: Record<TypeCrmAction, { label: string; icon: string; color: string }> = {
  visite:  { label: 'Visite',    icon: '🏠', color: 'bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400' },
  appel:   { label: 'Appel',     icon: '📞', color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' },
  email:   { label: 'Email',     icon: '✉️',  color: 'bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-400' },
  tache:   { label: 'Tâche',     icon: '✅', color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' },
  rdv:     { label: 'Rendez-vous', icon: '📅', color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' },
};

export const STATUT_CRM_ACTION: Record<StatutCrmAction, { label: string; color: string }> = {
  planifiee: { label: 'Planifiée',  color: 'bg-info/10 text-info' },
  realisee:  { label: 'Réalisée',   color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' },
  annulee:   { label: 'Annulée',    color: 'bg-muted text-muted-foreground' },
};

// ---- DB <-> App mapping ----

/**
 * Forme canonique d'un délai de règlement : « Comptant », « 30J », « 45J FDM »…
 * La base garde des saisies anciennes (« 45j FDM », « 30j net ») : relues telles
 * quelles, elles ne correspondaient à aucune option du sélecteur de la fiche
 * fournisseur, qui affichait alors « Comptant » — et l'enregistrait si l'on
 * validait. Toute écriture comme toute lecture passe donc par cette forme.
 */
export function normalizeDelaiReglement(v: string): string {
  const t = (v || '').trim();
  if (/^comptant$/i.test(t)) return 'Comptant';
  const m = t.match(/^(\d+)\s*j(?:ours?)?\s*(fdm|fin de mois|net)?$/i);
  if (!m) return t;
  return `${m[1]}J${m[2] && !/^net$/i.test(m[2]) ? ' FDM' : ''}`;
}

function dbToClient(r: any): Client {
  return {
    id: r.id,
    nom: r.nom,
    email: r.email,
    telephone: r.telephone,
    telephoneMobile: r.telephone_mobile || undefined,
    adresse: r.adresse,
    ville: r.ville,
    codePostal: r.code_postal,
    societe: r.societe || undefined,
    notes: r.notes || undefined,
    dateCreation: r.date_creation?.split('T')[0] || '',
    userId: r.user_id || undefined,
    adressesLivraison: (r.adresses_livraison as any[]) || [],
    estRevendeur: r.est_revendeur || false,
    remisesParCategorie: (r.remises_par_categorie as Record<string, number>) || {},
    accesTarif: r.acces_tarif ?? undefined,
    accesFormules: (r as { acces_formules?: boolean }).acces_formules ?? undefined,
    contacts: (r.contacts as Contact[]) || [],
    delaiReglement: r.delai_reglement || undefined,
    niveauTarif: /^R[0-4]$/.test(r.niveau_tarif || '') ? r.niveau_tarif : undefined,
    listePrixOdoo: r.liste_prix_odoo || undefined,
    contratCadreOdoo: r.contrat_cadre_odoo || undefined,
    tarifsOdooMaj: r.tarifs_odoo_maj || undefined,
    siret: r.siret || undefined,
    codeApe: r.code_ape || undefined,
    libelleApe: r.libelle_ape || undefined,
    formeJuridique: r.forme_juridique || undefined,
    tvaIntra: r.tva_intra || undefined,
    rcs: r.rcs || undefined,
    trancheEffectif: r.tranche_effectif || undefined,
    dateCreationEntreprise: r.date_creation_entreprise || undefined,
    capitalSocial: r.capital_social || undefined,
  };
}

function clientToDb(c: Client, userId: string): Record<string, unknown> {
  return {
    id: c.id,
    user_id: c.userId || userId,
    nom: c.nom,
    email: c.email,
    telephone: c.telephone,
    telephone_mobile: c.telephoneMobile || null,
    adresse: c.adresse,
    ville: c.ville,
    code_postal: c.codePostal,
    societe: c.societe || null,
    notes: c.notes || null,
    date_creation: c.dateCreation,
    adresses_livraison: c.adressesLivraison,
    est_revendeur: c.estRevendeur || false,
    remises_par_categorie: c.remisesParCategorie || {},
    contacts: c.contacts || [],
    ...(c.delaiReglement !== undefined ? { delai_reglement: c.delaiReglement } : {}),
    ...(c.niveauTarif !== undefined ? { niveau_tarif: c.niveauTarif || null } : {}),
    ...(c.listePrixOdoo !== undefined ? { liste_prix_odoo: c.listePrixOdoo || null } : {}),
    ...(c.contratCadreOdoo !== undefined ? { contrat_cadre_odoo: c.contratCadreOdoo || null } : {}),
    ...(c.tarifsOdooMaj !== undefined ? { tarifs_odoo_maj: c.tarifsOdooMaj || null } : {}),
    ...(c.siret !== undefined ? { siret: c.siret } : {}),
    ...(c.codeApe !== undefined ? { code_ape: c.codeApe } : {}),
    ...(c.libelleApe !== undefined ? { libelle_ape: c.libelleApe } : {}),
    ...(c.formeJuridique !== undefined ? { forme_juridique: c.formeJuridique } : {}),
    ...(c.tvaIntra !== undefined ? { tva_intra: c.tvaIntra } : {}),
    ...(c.rcs !== undefined ? { rcs: c.rcs } : {}),
    ...(c.trancheEffectif !== undefined ? { tranche_effectif: c.trancheEffectif } : {}),
    ...(c.dateCreationEntreprise !== undefined ? { date_creation_entreprise: c.dateCreationEntreprise } : {}),
    ...(c.capitalSocial !== undefined ? { capital_social: c.capitalSocial } : {}),
    ...(c.accesTarif !== undefined ? { acces_tarif: c.accesTarif } : {}),
    ...(c.accesFormules !== undefined ? { acces_formules: c.accesFormules } : {}),
  };
}

function dbToFournisseur(r: any): Fournisseur {
  return {
    id: r.id,
    nom: r.nom,
    email: r.email,
    telephone: r.telephone,
    telephoneMobile: r.telephone_mobile || undefined,
    adresse: r.adresse,
    ville: r.ville,
    codePostal: r.code_postal,
    societe: r.societe,
    notes: r.notes || undefined,
    francoPort: Number(r.franco_port) || 0,
    coutTransport: Number(r.cout_transport) || 0,
    paliersPortPoids: Array.isArray(r.paliers_port_poids) && r.paliers_port_poids.length
      ? r.paliers_port_poids : undefined,
    grilleAffretement: r.grille_affretement && Array.isArray(r.grille_affretement.tarifs)
      ? r.grille_affretement : undefined,
    grilleMessagerie: r.grille_messagerie && Array.isArray(r.grille_messagerie.zones)
      ? r.grille_messagerie : undefined,
    delaiReglement: normalizeDelaiReglement(r.delai_reglement ? String(r.delai_reglement) : '45J FDM'),
    dateCreation: r.date_creation?.split('T')[0] || '',
    estStockiste: r.est_stockiste ?? false,
    delaiExpedition: r.delai_expedition != null ? Number(r.delai_expedition) : 0,
  };
}

function fournisseurToDb(f: Fournisseur, userId: string) {
  return {
    id: f.id,
    user_id: userId,
    nom: f.nom,
    email: f.email,
    telephone: f.telephone,
    telephone_mobile: f.telephoneMobile || null,
    adresse: f.adresse,
    ville: f.ville,
    code_postal: f.codePostal,
    societe: f.societe,
    notes: f.notes || null,
    franco_port: f.francoPort,
    cout_transport: f.coutTransport,
    ...(f.paliersPortPoids !== undefined ? { paliers_port_poids: f.paliersPortPoids } : {}),
    ...(f.grilleAffretement !== undefined ? { grille_affretement: f.grilleAffretement } : {}),
    ...(f.grilleMessagerie !== undefined ? { grille_messagerie: f.grilleMessagerie } : {}),
    delai_reglement: normalizeDelaiReglement(f.delaiReglement || '45J FDM'),
    date_creation: f.dateCreation,
    ...(f.estStockiste !== undefined ? { est_stockiste: f.estStockiste } : {}),
    ...(f.delaiExpedition !== undefined ? { delai_expedition: f.delaiExpedition } : {}),
  };
}

/** Même conversion, exposée pour la lecture à la demande du catalogue. */
/**
 * Ce qu'on montre et ce qu'on cherche : la désignation de la déclinaison
 * quand Odoo en donne une, sinon celle du modèle.
 *
 * Un seul point de vérité — l'écran, la ligne de devis et le référentiel
 * envoyé au rapprochement doivent nommer l'article de la même façon, faute
 * de quoi on cherche « KC1 800 600 C1 BRUT » et on imprime « IS KC1 ».
 */
export function designationProduit(p: { description?: string; descriptionVariante?: string }): string {
  const modele = (p.description || '').trim();
  /* Odoo laisse des parenthèses vides quand aucun attribut ne s'y loge :
     « KD22A BP 1000 300 C2 ST BRUT () ». 177 articles les portent. */
  const variante = (p.descriptionVariante || '')
    .replace(/\(\s*\)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!variante) return modele;

  /* CE QUE LE MODÈLE AJOUTE NE DOIT PAS SE PERDRE.
     « IS KD22A + PA » vend un panneau AVEC POINTE AMOVIBLE, et la
     désignation de déclinaison qu'Odoo renvoie — « KD22A BTR 1000 300 C2
     BRUT » — n'en dit rien : la pointe disparaissait du devis. Même chose
     pour « + BOUCHON » (51 articles) et « + POCHETTE A4 ». On rapatrie donc
     ce que le modèle annonce après un « + », mot à mot, en n'ajoutant que ce
     que la déclinaison ne dit pas déjà — sans quoi « IS KD22 + PA BRUT »
     donnerait « … BRUT + PA BRUT ». */
  const nu = (m: string) => m.replace(/[^a-z0-9]/gi, '').toLowerCase();
  const dejaLa = new Set(variante.split(/[^a-z0-9]+/i).filter(Boolean).map(nu));

  const ajouts: string[] = [];
  for (const groupe of modele.split('+').slice(1)) {
    const manquants = groupe.trim().split(/\s+/).filter(m => m && !dejaLa.has(nu(m)));
    if (manquants.length) ajouts.push(manquants.join(' '));
  }

  return ajouts.length ? `${variante} + ${ajouts.join(' + ')}` : variante;
}

/**
 * Poids d'une unité de l'article pour le PORT, en kg : la fiche, sinon le
 * conditionnement écrit dans sa désignation (« ISOMARK NEUTRE 25 KG »), sinon 0.
 * Voir `poidsUnitaireFiche` (`transportGammes.ts`).
 */
export function poidsDeLaFiche(
  p: { poids?: number; description?: string; descriptionVariante?: string } | null | undefined,
): number {
  if (!p) return 0;
  return poidsUnitaireFiche(p.poids, [designationProduit(p), p.description]) ?? 0;
}

/**
 * Les colonnes JSON volumineuses d'un article, par colonne → champ.
 *
 * ⚠️ Un message temps réel d'une MISE À JOUR n'embarque pas les colonnes lourdes
 * (TOAST) qui n'ont pas changé : la ligne reçue n'a alors PAS la clé
 * `variantes`, `composants`… Reconstruire l'article depuis ce message effaçait
 * les 220 teintes RAL d'un pigment dès qu'un prix ou une fiche bougeait — et
 * le prochain enregistrement les effaçait en base.
 */
const COLONNES_LOURDES: [string, keyof Produit][] = [
  ['variantes', 'variantes'], ['composants', 'composants'], ['lignes_kit', 'lignesKit'],
  ['lignes_options', 'lignesOptions'], ['variantes_compo', 'variantesCompo'],
  ['paliers_prix', 'paliersPrix'], ['achats_historique', 'achatsHistorique'],
  ['fiches_supplementaires', 'fichesSupplementaires'], ['consommations', 'consommations'],
  ['dosage_epaisseur', 'dosageEpaisseur'],
];

/** Garde la valeur en mémoire des colonnes lourdes absentes du message reçu. */
export function fusionnerColonnesLourdes(courant: Produit, recu: Produit, row: Record<string, unknown>): Produit {
  let out = recu;
  for (const [colonne, champ] of COLONNES_LOURDES) {
    if (colonne in row) continue;
    if (out === recu) out = { ...recu };
    (out as unknown as Record<string, unknown>)[champ] = courant[champ];
  }
  return out;
}

export function dbToProduitPublic(r: any): Produit { return dbToProduit(r); }

function dbToProduit(r: any): Produit {
  return {
    id: r.id,
    reference: r.reference,
    description: r.description,
    descriptionVariante: r.description_variante || undefined,
    descriptionDetaillee: r.description_detaillee || undefined,
    prixAchat: Number(r.prix_achat) || 0,
    coefficient: Number(r.coefficient) || 1,
    prixHT: Number(r.prix_ht) || 0,
    coeffRevendeur: Number(r.coeff_revendeur) || 1,
    remiseRevendeur: Number(r.remise_revendeur) || 0,
    prixRevendeur: Number(r.prix_revendeur) || 0,
    tva: Number(r.tva) || 20,
    unite: r.unite,
    poids: r.poids != null ? Number(r.poids) : undefined,
    consommation: r.consommation != null ? Number(r.consommation) : undefined,
    consoUnite: r.conso_unite === 'm2' ? 'm2' : undefined,
    consommationMl: r.consommation_ml != null ? Number(r.consommation_ml) : undefined,
    notes: r.notes || undefined,
    consommations: Array.isArray(r.consommations) && r.consommations.length ? r.consommations : undefined,
    dosageEpaisseur: lireDosage(r.dosage_epaisseur),
    consoRelative: lireConsoRelative(r.conso_relative),
    surfaceUniteM2: r.surface_unite_m2 != null ? Number(r.surface_unite_m2) : undefined,
    stock: Number(r.stock) || 0,
    stockMin: Number(r.stock_min) || 0,
    fournisseurId: r.fournisseur_id || undefined,
    categorie: r.categorie || undefined,
    composants: r.composants ? (Array.isArray(r.composants) ? r.composants : JSON.parse(r.composants)) : undefined,
    typeKit: r.type_kit ?? false,
    lignesKit: r.lignes_kit ? (Array.isArray(r.lignes_kit) ? r.lignes_kit : JSON.parse(r.lignes_kit)) : undefined,
    typeVariantesCompo: r.type_variantes_compo ?? false,
    variantesCompo: r.variantes_compo ? (Array.isArray(r.variantes_compo) ? r.variantes_compo : JSON.parse(r.variantes_compo)) : undefined,
    typeOptions: r.type_options ?? false,
    lignesOptions: r.lignes_options ? (Array.isArray(r.lignes_options) ? r.lignes_options : JSON.parse(r.lignes_options)) : undefined,
    ficheUrl: r.fiche_url || undefined,
    ficheLinkLabel: r.fiche_link_label || undefined,
    ficheType: estTypeFiche(r.fiche_type) ? r.fiche_type : undefined,
    fichesSupplementaires: r.fiches_supplementaires ? (Array.isArray(r.fiches_supplementaires) ? r.fiches_supplementaires : JSON.parse(r.fiches_supplementaires)) : undefined,
    catalogue: r.catalogue || undefined,
    referenceOdoo: r.reference_odoo || undefined,
    origine: r.origine === 'odoo' || r.origine === 'crm' ? r.origine : undefined,
    dateCreation: r.date_creation?.split('T')[0] || '',
    paliersPrix: r.paliers_prix ? (Array.isArray(r.paliers_prix) ? r.paliers_prix : JSON.parse(r.paliers_prix)) : undefined,
    variantes: r.variantes ? (Array.isArray(r.variantes) ? r.variantes : JSON.parse(r.variantes)) : undefined,
    proprietaire: (r.proprietaire as 'isosign' | 'fournisseur') || 'isosign',
    proprietaireFournisseurId: r.proprietaire_fournisseur_id || undefined,
    disponibleVente: r.disponible_vente ?? true,
    adr: r.adr ?? undefined,
    kgParPalette: Number(r.kg_par_palette) > 0 ? Number(r.kg_par_palette) : undefined,
    modeleCle: r.modele_cle || undefined,
    estModele: r.est_modele !== false,
    nbVariantes: Number(r.nb_variantes) || 1,
    stockOdoo: r.stock_odoo != null ? Number(r.stock_odoo) : undefined,
    stockOdooPrevu: r.stock_odoo_prevu != null ? Number(r.stock_odoo_prevu) : undefined,
    stockOdooMaj: r.stock_odoo_maj || undefined,
    prixAchatMaj: r.prix_achat_maj || undefined,
    prixVenteMaj: r.prix_vente_maj || undefined,
    prixTarif: r.prix_tarif != null ? Number(r.prix_tarif) : undefined,
    codeTarif: r.code_tarif || undefined,
    sourceTarif: r.source_tarif || undefined,
    achatsHistorique: r.achats_historique ? (Array.isArray(r.achats_historique) ? r.achats_historique : JSON.parse(r.achats_historique)) : undefined,
    catalogue_tarif: r.catalogue_tarif ?? undefined,
  };
}

/**
 * Les seules colonnes qu'une modification d'article a changées.
 *
 * ⚠️ **UN ARTICLE NE SE RÉÉCRIT JAMAIS EN ENTIER.** La copie en mémoire peut
 * dater : un autre onglet, un collègue, l'analyse de document ont pu modifier
 * l'article depuis. Réécrire ses quarante colonnes pour en changer une
 * reposait les anciennes valeurs par-dessus les nouvelles — une fiche
 * technique ajoutée à FLOWFASTF1 depuis l'analyse disparaissait dès qu'un
 * devis contenant l'article était ouvert ailleurs (la relecture du stock
 * Odoo réenregistrait l'article entier, `fiche_url` vide compris). On n'envoie
 * donc que ce qui diffère entre l'article avant et après la modification.
 */
export function colonnesModifiees(avant: Produit, apres: Produit, userId: string): Record<string, unknown> {
  const a = produitToDb(avant, userId) as Record<string, unknown>;
  const b = produitToDb(apres, userId) as Record<string, unknown>;
  const patch: Record<string, unknown> = {};
  for (const [cle, v] of Object.entries(b)) {
    if (cle === 'id' || cle === 'user_id') continue;
    if (!(cle in a) || JSON.stringify(a[cle]) !== JSON.stringify(v)) patch[cle] = v;
  }
  return patch;
}

function produitToDb(p: Produit, userId: string) {
  return {
    id: p.id,
    user_id: userId,
    reference: p.reference,
    description: p.description,
    description_detaillee: p.descriptionDetaillee || null,
    prix_achat: p.prixAchat,
    prix_achat_maj: p.prixAchatMaj || null,
    stock_odoo: p.stockOdoo ?? null,
    stock_odoo_prevu: p.stockOdooPrevu ?? null,
    stock_odoo_maj: p.stockOdooMaj || null,
    coefficient: p.coefficient,
    prix_ht: p.prixHT,
    prix_vente_maj: p.prixVenteMaj || null,
    coeff_revendeur: p.coeffRevendeur,
    remise_revendeur: p.remiseRevendeur,
    prix_revendeur: p.prixRevendeur,
    tva: p.tva,
    unite: p.unite,
    poids: p.poids ?? null,
    consommation: p.consommation ?? null,
    /* Spread conditionnel : sans la colonne (migration pas encore passée),
       PostgREST rejetterait toute la ligne. Envoyées seulement si la fiche
       les porte ; repasser en kg écrit 'kg'. */
    /* Seulement si la fiche porte des notes (ou vient d'en vider) : sans la colonne, PostgREST rejetterait la ligne. */
    ...(p.consommations !== undefined ? { consommations: p.consommations.filter(c => c.valeur > 0).length ? p.consommations.filter(c => c.valeur > 0) : null } : {}),
    ...(p.notes !== undefined ? { notes: p.notes.trim() ? p.notes : null } : {}),
    ...(p.dosageEpaisseur !== undefined ? { dosage_epaisseur: lireDosage(p.dosageEpaisseur) ?? null } : {}),
    // Seulement si la fiche en porte un (ou vient de le retirer) : sans la colonne, PostgREST rejetterait la ligne.
    ...(p.consoRelative !== undefined ? { conso_relative: lireConsoRelative(p.consoRelative) ?? null } : {}),
    ...(p.consoUnite !== undefined || p.surfaceUniteM2 ? { conso_unite: p.consoUnite ?? 'kg', surface_unite_m2: p.surfaceUniteM2 ?? null } : {}),
    ...(p.consommationMl !== undefined ? { consommation_ml: p.consommationMl > 0 ? p.consommationMl : null } : {}),
    stock: p.stock,
    stock_min: p.stockMin,
    fournisseur_id: p.fournisseurId || null,
    categorie: p.categorie || null,
    composants: p.composants && p.composants.length > 0 ? p.composants : null,
    type_kit: p.typeKit ?? false,
    lignes_kit: p.lignesKit && p.lignesKit.length > 0 ? p.lignesKit : null,
    ...(p.typeVariantesCompo !== undefined ? { type_variantes_compo: p.typeVariantesCompo } : {}),
    ...(p.variantesCompo !== undefined ? { variantes_compo: p.variantesCompo.length > 0 ? p.variantesCompo : null } : {}),
    ...(p.typeOptions !== undefined ? { type_options: p.typeOptions } : {}),
    ...(p.lignesOptions !== undefined ? { lignes_options: p.lignesOptions.length > 0 ? p.lignesOptions : null } : {}),
    fiche_url: p.ficheUrl || null,
    fiche_link_label: p.ficheLinkLabel || null,
    ...(p.ficheType !== undefined ? { fiche_type: p.ficheType || null } : {}),
    /* Envoyée seulement quand la fiche article l'a touchée : un article chargé
       sans la colonne ne la réécrit pas, et vider la liste la remet à null. */
    ...(p.fichesSupplementaires !== undefined ? {
      fiches_supplementaires: p.fichesSupplementaires.filter(f => f.url?.trim()).length
        ? p.fichesSupplementaires.filter(f => f.url?.trim())
        : null,
    } : {}),
    catalogue: p.catalogue || null,
    reference_odoo: p.referenceOdoo || null,
    ...(p.origine !== undefined ? { origine: p.origine } : {}),
    date_creation: p.dateCreation,
    paliers_prix: p.paliersPrix && p.paliersPrix.length > 0 ? p.paliersPrix : null,
    variantes: p.variantes && p.variantes.length > 0 ? p.variantes : null,
    ...(p.proprietaire !== undefined ? { proprietaire: p.proprietaire } : {}),
    ...(p.proprietaireFournisseurId !== undefined ? { proprietaire_fournisseur_id: p.proprietaireFournisseurId || null } : {}),
    ...(p.disponibleVente !== undefined ? { disponible_vente: p.disponibleVente } : {}),
    ...(p.adr !== undefined ? { adr: p.adr } : {}),
    ...(p.kgParPalette !== undefined ? { kg_par_palette: p.kgParPalette > 0 ? p.kgParPalette : null } : {}),
    ...(p.achatsHistorique !== undefined ? { achats_historique: p.achatsHistorique && p.achatsHistorique.length > 0 ? p.achatsHistorique : null } : {}),
    ...(p.descriptionVariante !== undefined ? { description_variante: p.descriptionVariante || null } : {}),
    ...(p.catalogue_tarif !== undefined ? { catalogue_tarif: p.catalogue_tarif } : {}),
  };
}

function dbToDevis(r: any): Devis {
  return {
    id: r.id,
    societeId: r.societe_id || undefined,
    marque: r.marque || undefined,
    numero: r.numero,
    userId: r.user_id || undefined,
    clientId: r.client_id || '',
    contactId: r.contact_id || undefined,
    adresseLivraisonId: r.adresse_livraison_id || undefined,
    contactLivraisonId: r.contact_livraison_id || undefined,
    dateCreation: r.date_creation?.split('T')[0] || '',
    dateValidite: r.date_validite?.split('T')[0] || '',
    statut: r.statut as Devis['statut'],
    dateEnvoi: r.date_envoi?.split('T')[0] || undefined,
    relances: Array.isArray(r.relances) && r.relances.length > 0 ? (r.relances as RelanceDevis[]) : undefined,
    dateRelance: r.date_relance?.split('T')[0] || undefined,
    /* Les lignes au ml d'avant `consommationMl` portaient leur kg/ml dans `consommation` :
       elles le retrouvent à sa place, et `consommation` redevient des kg/m². */
    lignes: Array.isArray(r.lignes)
      ? (r.lignes as LigneDevis[]).map(l => uniteDeLigne(l, r.unite_surface === 'ml' ? 'ml' : 'm2') === 'ml' && l.consommation != null && l.consommationMl == null
        ? { ...l, consommationMl: l.consommation, consommation: undefined }
        : l)
      : [],
    referenceAffaire: r.reference_affaire || undefined,
    chantier: r.chantier || undefined,
    niveauTarif: /^R[0-4]$/.test(r.niveau_tarif || '') ? r.niveau_tarif : undefined,
    systeme: r.systeme || undefined,
    notes: r.notes || undefined,
    conditions: r.conditions || undefined,
    moContent: r.mo_content || undefined,
    probabiliteReussite: r.probabilite_reussite != null ? Number(r.probabilite_reussite) : undefined,
    dateRealisation: r.date_realisation || undefined,
    fraisPortHT: r.frais_port_ht != null ? Number(r.frais_port_ht) : undefined,
    fraisPortTVA: r.frais_port_tva != null ? Number(r.frais_port_tva) : undefined,
    fraisPortLibelle: r.frais_port_libelle || undefined,
    chiffrageAnalyse: r.chiffrage_analyse && Array.isArray(r.chiffrage_analyse.lignes) ? r.chiffrage_analyse : undefined,
    odoo: r.odoo_devis && typeof r.odoo_devis.numero === 'string' ? r.odoo_devis : undefined,
    portAchatManuel: r.port_achat_manuel != null ? Number(r.port_achat_manuel) : undefined,
    choixTransport: r.choix_transport && typeof r.choix_transport === 'object' && Object.keys(r.choix_transport).length
      ? r.choix_transport : undefined,
    fraisPortAuto: r.frais_port_auto != null ? Boolean(r.frais_port_auto) : undefined,
    modeCalcul: r.mode_calcul || 'standard',
    surfaceGlobaleM2: r.surface_globale_m2 != null ? Number(r.surface_globale_m2) : undefined,
    uniteSurface: r.unite_surface === 'ml' ? 'ml' : undefined,
    raisonRefus: r.raison_refus || undefined,
    archiveDate: r.archive_date || undefined,
    archiveRaison: r.archive_raison as RaisonArchive || undefined,
    archiveCommentaire: r.archive_commentaire || undefined,
    archiveConcurrents: r.archive_concurrents as ConcurrentProduit[] || undefined,
  };
}

function devisToDb(d: Devis, userId: string) {
  return {
    id: d.id,
    ...(d.societeId !== undefined ? { societe_id: d.societeId } : {}),
    ...(d.marque !== undefined ? { marque: d.marque || null } : {}),
    user_id: d.userId || userId,
    numero: d.numero,
    client_id: d.clientId || null,
    contact_id: d.contactId || null,
    adresse_livraison_id: d.adresseLivraisonId || null,
    ...(d.contactLivraisonId !== undefined ? { contact_livraison_id: d.contactLivraisonId || null } : {}),
    date_creation: d.dateCreation,
    date_validite: d.dateValidite || null,
    statut: d.statut,
    date_envoi: d.dateEnvoi || null,
    ...(d.relances !== undefined ? { relances: d.relances.length > 0 ? d.relances : null } : {}),
    ...(d.dateRelance !== undefined ? { date_relance: d.dateRelance || null } : {}),
    lignes: d.lignes as any,
    reference_affaire: d.referenceAffaire || null,
    /* Colonne ajoutée par migration : incluse conditionnellement, sinon
       PostgREST rejette la ligne ENTIÈRE sur un environnement pas encore
       migré — et l'écriture étant en « fire-and-forget », la perte serait
       silencieuse. */
    ...(d.chantier !== undefined ? { chantier: d.chantier || null } : {}),
    ...(d.niveauTarif !== undefined ? { niveau_tarif: d.niveauTarif || null } : {}),
    systeme: d.systeme || null,
    notes: d.notes || null,
    conditions: d.conditions || null,
    mo_content: d.moContent || null,
    ...(d.probabiliteReussite !== undefined ? { probabilite_reussite: d.probabiliteReussite } : {}),
    ...(d.dateRealisation !== undefined ? { date_realisation: d.dateRealisation || null } : {}),
    frais_port_ht: d.fraisPortHT ?? 0,
    frais_port_tva: d.fraisPortTVA ?? 20,
    ...(d.fraisPortLibelle !== undefined ? { frais_port_libelle: d.fraisPortLibelle || null } : {}),
    ...(d.chiffrageAnalyse !== undefined ? { chiffrage_analyse: d.chiffrageAnalyse } : {}),
    ...(d.odoo !== undefined ? { odoo_devis: d.odoo } : {}),
    ...(d.portAchatManuel !== undefined ? { port_achat_manuel: d.portAchatManuel } : {}),
    ...(d.choixTransport !== undefined ? { choix_transport: Object.keys(d.choixTransport).length ? d.choixTransport : null } : {}),
    ...(d.fraisPortAuto !== undefined ? { frais_port_auto: d.fraisPortAuto } : {}),
    mode_calcul: d.modeCalcul || 'standard',
    surface_globale_m2: d.surfaceGlobaleM2 ?? null,
    ...(d.uniteSurface !== undefined ? { unite_surface: d.uniteSurface } : {}),
    raison_refus: d.raisonRefus || null,
    archive_date: d.archiveDate || null,
    archive_raison: d.archiveRaison || null,
    archive_commentaire: d.archiveCommentaire || null,
    archive_concurrents: d.archiveConcurrents || null,
  };
}

// ── CrmAction DB mapping ────────────────────────────────────────────────────
function dbToCrmAction(r: any): CrmAction {
  return {
    id: r.id,
    clientId: r.client_id || undefined,
    devisId: r.devis_id || undefined,
    type: r.type as TypeCrmAction,
    titre: r.titre,
    description: r.description || undefined,
    datePlanifiee: r.date_planifiee ? r.date_planifiee.split('T')[0] : undefined,
    dateRealisee: r.date_realisee ? r.date_realisee.split('T')[0] : undefined,
    statut: r.statut as StatutCrmAction,
    priorite: r.priorite as PrioriteCrmAction,
    concurrents: r.concurrents || undefined,
    createdAt: r.created_at?.split('T')[0] || '',
  };
}

function crmActionToDb(a: CrmAction, userId: string) {
  return {
    id: a.id,
    user_id: userId,
    client_id: a.clientId || null,
    devis_id: a.devisId || null,
    type: a.type,
    titre: a.titre,
    description: a.description || null,
    date_planifiee: a.datePlanifiee ? `${a.datePlanifiee}T00:00:00` : null,
    date_realisee: a.dateRealisee ? `${a.dateRealisee}T00:00:00` : null,
    statut: a.statut,
    priorite: a.priorite,
    ...(a.concurrents !== undefined ? { concurrents: a.concurrents } : {}),
  };
}

export function useCrmActions() {
  const [actions, setActions] = useState<CrmAction[]>([]);
  const [loading, setLoading] = useState(true);
  const userIdRef = useRef<string | null>(null);

  useEffect(() => {
    async function load() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      userIdRef.current = session.user.id;
      const { data } = await supabase.from('crm_actions').select('*').order('date_planifiee', { ascending: true });
      if (data) setActions(data.map(dbToCrmAction));
      setLoading(false);
    }
    load();
  }, []);

  const addAction = useCallback(async (a: Omit<CrmAction, 'id' | 'createdAt'>) => {
    const userId = userIdRef.current;
    if (!userId) return;
    const newAction: CrmAction = { ...a, id: crypto.randomUUID(), createdAt: new Date().toISOString().split('T')[0] };
    const { error } = await supabase.from('crm_actions').insert(crmActionToDb(newAction, userId) as any);
    if (!error) setActions(prev => [...prev, newAction].sort((a, b) => (a.datePlanifiee || '') > (b.datePlanifiee || '') ? 1 : -1));
    return error;
  }, []);

  const updateAction = useCallback(async (a: CrmAction) => {
    const userId = userIdRef.current;
    if (!userId) return;
    const { error } = await supabase.from('crm_actions').update(crmActionToDb(a, userId) as any).eq('id', a.id);
    if (!error) setActions(prev => prev.map(x => x.id === a.id ? a : x));
    return error;
  }, []);

  const deleteAction = useCallback(async (id: string) => {
    const { error } = await supabase.from('crm_actions').delete().eq('id', id);
    if (!error) setActions(prev => prev.filter(x => x.id !== id));
    return error;
  }, []);

  return { actions, loading, addAction, updateAction, deleteAction };
}

// ── Message Templates ────────────────────────────────────────────────────────
function dbToTemplate(r: any): DevisMessageTemplate {
  return {
    id: r.id,
    nom: r.nom,
    contenu: r.contenu,
    raisonArchive: r.raison_archive as RaisonArchive || undefined,
    usage: r.usage === 'relance' ? 'relance' : undefined,
    createdAt: r.created_at?.split('T')[0] || '',
  };
}

export function useDevisMessageTemplates() {
  const [templates, setTemplates] = useState<DevisMessageTemplate[]>([]);
  const userIdRef = useRef<string | null>(null);

  useEffect(() => {
    async function load() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      userIdRef.current = session.user.id;
      const { data } = await supabase.from('devis_message_templates').select('*').order('created_at', { ascending: false });
      if (data) setTemplates(data.map(dbToTemplate));
    }
    load();
  }, []);

  const addTemplate = useCallback(async (t: Omit<DevisMessageTemplate, 'id' | 'createdAt'>) => {
    const userId = userIdRef.current;
    if (!userId) return;
    const newT: DevisMessageTemplate = { ...t, id: crypto.randomUUID(), createdAt: new Date().toISOString().split('T')[0] };
    const { error } = await supabase.from('devis_message_templates').insert({
      id: newT.id, user_id: userId, nom: newT.nom, contenu: newT.contenu, raison_archive: newT.raisonArchive || null,
      ...(newT.usage ? { usage: newT.usage } : {}),
    } as never);
    if (!error) setTemplates(prev => [newT, ...prev]);
    return error;
  }, []);

  const deleteTemplate = useCallback(async (id: string) => {
    const { error } = await supabase.from('devis_message_templates').delete().eq('id', id);
    if (!error) setTemplates(prev => prev.filter(t => t.id !== id));
    return error;
  }, []);

  return { templates, addTemplate, deleteTemplate };
}

// ---- ProduitFournisseur mapping ----

function dbToProduitFournisseur(r: any): ProduitFournisseur {
  return {
    id: r.id,
    produitId: r.produit_id,
    fournisseurId: r.fournisseur_id,
    prixAchat: Number(r.prix_achat) || 0,
    referenceFournisseur: r.reference_fournisseur || '',
    delaiLivraison: Number(r.delai_livraison) || 0,
    conditionnementMin: Number(r.conditionnement_min) || 1,
    estPrioritaire: r.est_prioritaire || false,
    paliersFournisseur: r.paliers_fournisseur
      ? (Array.isArray(r.paliers_fournisseur) ? r.paliers_fournisseur : JSON.parse(r.paliers_fournisseur))
      : undefined,
    paliersPort: r.paliers_port
      ? (Array.isArray(r.paliers_port) ? r.paliers_port : JSON.parse(r.paliers_port))
      : undefined,
  };
}

function produitFournisseurToDb(pf: ProduitFournisseur, userId: string) {
  return {
    id: pf.id,
    user_id: userId,
    produit_id: pf.produitId,
    fournisseur_id: pf.fournisseurId,
    prix_achat: pf.prixAchat,
    reference_fournisseur: pf.referenceFournisseur,
    delai_livraison: pf.delaiLivraison,
    conditionnement_min: pf.conditionnementMin,
    est_prioritaire: pf.estPrioritaire,
    ...(pf.paliersFournisseur !== undefined ? {
      paliers_fournisseur: pf.paliersFournisseur && pf.paliersFournisseur.length > 0 ? pf.paliersFournisseur : null
    } : {}),
    ...(pf.paliersPort !== undefined ? {
      paliers_port: pf.paliersPort && pf.paliersPort.length > 0 ? pf.paliersPort : null
    } : {}),
  };
}

// ---- CommandeFournisseur mapping ----

function dbToCommandeFournisseur(r: any): CommandeFournisseur {
  return {
    id: r.id,
    societeId: r.societe_id || undefined,
    marque: r.marque || undefined,
    devisId: r.devis_id || undefined,
    fournisseurId: r.fournisseur_id,
    numero: r.numero,
    dateCreation: r.date_creation?.split('T')[0] || '',
    statut: r.statut as CommandeFournisseur['statut'],
    lignes: Array.isArray(r.lignes) ? (r.lignes as CommandeFournisseur['lignes']) : [],
    totalHT: Number(r.total_ht) || 0,
    fraisTransport: Number(r.frais_transport) || 0,
    totalTTC: Number(r.total_ttc) || 0,
    notes: r.notes || undefined,
    dateEcheance: r.date_echeance || undefined,
    dateReception: r.date_reception || undefined,
    dateLivraisonClientPrevue: r.date_livraison_client_prevue || undefined,
    lignesRecues: r.lignes_recues ? (Array.isArray(r.lignes_recues) ? r.lignes_recues : JSON.parse(r.lignes_recues)) : undefined,
  };
}

function commandeFournisseurToDb(cf: CommandeFournisseur, userId: string) {
  return {
    id: cf.id,
    ...(cf.societeId !== undefined ? { societe_id: cf.societeId } : {}),
    ...(cf.marque !== undefined ? { marque: cf.marque || null } : {}),
    user_id: userId,
    devis_id: cf.devisId || null,
    fournisseur_id: cf.fournisseurId,
    numero: cf.numero,
    date_creation: cf.dateCreation,
    statut: cf.statut,
    lignes: cf.lignes as any,
    total_ht: cf.totalHT,
    frais_transport: cf.fraisTransport,
    total_ttc: cf.totalTTC,
    notes: cf.notes || null,
    date_echeance: cf.dateEcheance || null,
    date_reception: cf.dateReception || null,
    date_livraison_client_prevue: cf.dateLivraisonClientPrevue || null,
    lignes_recues: cf.lignesRecues && cf.lignesRecues.length > 0 ? cf.lignesRecues as any : null,
  };
}

// ---- CommandeClient mapping ----

function dbToCommandeClient(r: any): CommandeClient {
  return {
    id: r.id,
    societeId: r.societe_id || undefined,
    marque: r.marque || undefined,
    userId: r.user_id || undefined,
    devisId: r.devis_id || undefined,
    clientId: r.client_id,
    numero: r.numero,
    dateCreation: r.date_creation?.split('T')[0] || '',
    statut: r.statut as StatutCommandeClient,
    lignes: Array.isArray(r.lignes) ? (r.lignes as LigneDevis[]) : [],
    totalHT: Number(r.total_ht) || 0,
    totalTVA: Number(r.total_tva) || 0,
    totalTTC: Number(r.total_ttc) || 0,
    fraisPortHT: Number(r.frais_port_ht) || 0,
    referenceAffaire: r.reference_affaire || undefined,
    notes: r.notes || undefined,
    dateDepart: r.date_depart || undefined,
    dateLivraisonPrevue: r.date_livraison_prevue || undefined,
    dateEcheance: r.date_echeance || undefined,
    adresseLivraisonId: r.adresse_livraison_id || undefined,
    delaiReglement: r.delai_reglement || undefined,
    dateLivraison: r.date_livraison || undefined,
  };
}

function commandeClientToDb(cc: CommandeClient, userId: string) {
  return {
    id: cc.id,
    ...(cc.societeId !== undefined ? { societe_id: cc.societeId } : {}),
    ...(cc.marque !== undefined ? { marque: cc.marque || null } : {}),
    user_id: cc.userId || userId,
    devis_id: cc.devisId || null,
    client_id: cc.clientId,
    numero: cc.numero,
    date_creation: cc.dateCreation,
    statut: cc.statut,
    lignes: cc.lignes as any,
    total_ht: cc.totalHT,
    total_tva: cc.totalTVA,
    total_ttc: cc.totalTTC,
    frais_port_ht: cc.fraisPortHT,
    reference_affaire: cc.referenceAffaire || null,
    notes: cc.notes || null,
    date_depart: cc.dateDepart || null,
    date_livraison_prevue: cc.dateLivraisonPrevue || null,
    date_echeance: cc.dateEcheance || null,
    adresse_livraison_id: cc.adresseLivraisonId || null,
    delai_reglement: cc.delaiReglement || null,
    date_livraison: cc.dateLivraison || null,
  };
}

// ---- FactureClient mapping ----

export function dbToFactureClient(r: any): FactureClient {
  return {
    id: r.id,
    societeId: r.societe_id || undefined,
    marque: r.marque || undefined,
    userId: r.user_id || undefined,
    numero: r.numero,
    clientId: r.client_id,
    commandeClientId: r.commande_client_id || undefined,
    devisId: r.devis_id || undefined,
    dateCreation: r.date_creation?.split('T')[0] || '',
    dateEcheance: r.date_echeance?.split('T')[0] || undefined,
    datePaiement: r.date_paiement?.split('T')[0] || undefined,
    statut: r.statut as StatutFactureClient,
    lignes: Array.isArray(r.lignes) ? (r.lignes as LigneDevis[]) : [],
    totalHT: Number(r.total_ht) || 0,
    totalTVA: Number(r.total_tva) || 0,
    totalTTC: Number(r.total_ttc) || 0,
    fraisPortHT: Number(r.frais_port_ht) || 0,
    referenceAffaire: r.reference_affaire || undefined,
    notes: r.notes || undefined,
    estProforma: r.est_proforma ?? false,
    typeDocument: r.type_document === 'avoir' ? 'avoir' : 'facture',
    factureOrigineId: r.facture_origine_id || undefined,
    categorieOperation: r.categorie_operation || undefined,
    tvaSurDebits: r.tva_sur_debits ?? false,
    horsEInvoicing: r.hors_e_invoicing ?? false,
    livraisonALaFacturation: r.livraison_a_la_facturation ?? false,
    adresseLivraisonFigee: r.adresse_livraison_figee || undefined,
    emiseLe: r.emise_le || undefined,
    clientFige: r.client_fige || undefined,
    emetteurFige: r.emetteur_fige || undefined,
  };
}

function factureClientToDb(f: FactureClient, userId: string) {
  return {
    id: f.id,
    ...(f.societeId !== undefined ? { societe_id: f.societeId } : {}),
    ...(f.marque !== undefined ? { marque: f.marque || null } : {}),
    user_id: f.userId || userId,
    numero: f.numero,
    client_id: f.clientId,
    commande_client_id: f.commandeClientId || null,
    devis_id: f.devisId || null,
    date_creation: f.dateCreation,
    date_echeance: f.dateEcheance || null,
    date_paiement: f.datePaiement || null,
    statut: f.statut,
    lignes: f.lignes as any,
    total_ht: f.totalHT,
    total_tva: f.totalTVA,
    total_ttc: f.totalTTC,
    frais_port_ht: f.fraisPortHT,
    reference_affaire: f.referenceAffaire || null,
    notes: f.notes || null,
    est_proforma: f.estProforma ?? false,
    /* emise_le, client_fige et emetteur_fige ne s'écrivent JAMAIS d'ici :
       seule la fonction d'émission les pose (le déclencheur refuse le reste). */
    ...(f.typeDocument !== undefined ? { type_document: f.typeDocument } : {}),
    ...(f.factureOrigineId !== undefined ? { facture_origine_id: f.factureOrigineId || null } : {}),
    ...(f.categorieOperation !== undefined ? { categorie_operation: f.categorieOperation || null } : {}),
    ...(f.tvaSurDebits !== undefined ? { tva_sur_debits: f.tvaSurDebits } : {}),
    ...(f.horsEInvoicing !== undefined ? { hors_e_invoicing: f.horsEInvoicing } : {}),
    ...(f.livraisonALaFacturation !== undefined ? { livraison_a_la_facturation: f.livraisonALaFacturation } : {}),
    ...(f.adresseLivraisonFigee !== undefined ? { adresse_livraison_figee: f.adresseLivraisonFigee || null } : {}),
  };
}

// ---- FactureFournisseur mapping ----

function dbToFactureFournisseur(r: any): FactureFournisseur {
  return {
    id: r.id,
    societeId: r.societe_id || undefined,
    marque: r.marque || undefined,
    numero: r.numero,
    numeroFacture: r.numero_facture || '',
    fournisseurId: r.fournisseur_id,
    commandeFournisseurId: r.commande_fournisseur_id || undefined,
    dateReception: r.date_reception?.split('T')[0] || '',
    dateEcheance: r.date_echeance?.split('T')[0] || undefined,
    datePaiement: r.date_paiement?.split('T')[0] || undefined,
    statut: r.statut as StatutFactureFournisseur,
    montantHT: Number(r.montant_ht) || 0,
    montantTVA: Number(r.montant_tva) || 0,
    montantTTC: Number(r.montant_ttc) || 0,
    notes: r.notes || undefined,
  };
}

function factureFournisseurToDb(f: FactureFournisseur, userId: string) {
  return {
    id: f.id,
    ...(f.societeId !== undefined ? { societe_id: f.societeId } : {}),
    ...(f.marque !== undefined ? { marque: f.marque || null } : {}),
    user_id: userId,
    numero: f.numero,
    numero_facture: f.numeroFacture,
    fournisseur_id: f.fournisseurId,
    commande_fournisseur_id: f.commandeFournisseurId || null,
    date_reception: f.dateReception,
    date_echeance: f.dateEcheance || null,
    date_paiement: f.datePaiement || null,
    statut: f.statut,
    montant_ht: f.montantHT,
    montant_tva: f.montantTVA,
    montant_ttc: f.montantTTC,
    notes: f.notes || null,
  };
}

// ---- Sync helpers ----

/**
 * Ce qui a changé entre deux versions d'une table.
 *
 * La version précédente cherchait chaque ligne par `prev.find()` et
 * comparait DEUX `JSON.stringify` par ligne. Sur le catalogue — 22 637
 * articles — cela faisait 256 millions de comparaisons et 45 000
 * sérialisations, le tout dans le corps d'un `setState`, donc bloquant :
 * mesuré à 1,9 SECONDE pour enregistrer un seul changement de stock. La même
 * fonction met 11 ms ici.
 *
 * Deux idées, l'une et l'autre indispensables. Une Map remplace le `find`,
 * ce qui fait tomber le carré. Et surtout, deux objets IDENTIQUES EN MÉMOIRE
 * ne peuvent pas différer : les mises à jour construisent le nouveau tableau
 * par `map`, en laissant intactes les lignes qu'elles ne touchent pas, si
 * bien qu'une seule ligne sur 22 637 mérite d'être sérialisée.
 */
export function diffArrays<T extends { id: string }>(prev: T[], next: T[]) {
  const avant = new Map<string, T>();
  for (const p of prev) avant.set(p.id, p);
  const apres = new Set<string>();
  for (const n of next) apres.add(n.id);

  const added: T[] = [];
  const updated: T[] = [];
  const removed: T[] = [];
  for (const i of next) {
    const p = avant.get(i.id);
    if (!p) { added.push(i); continue; }
    if (p === i) continue;                     // même objet : rien n'a bougé
    if (JSON.stringify(i) !== JSON.stringify(p)) updated.push(i);
  }
  for (const p of prev) if (!apres.has(p.id)) removed.push(p);
  return { added, removed, updated };
}

/**
 * Lit une table entière, par tranches.
 *
 * Supabase plafonne toute requête à 1 000 lignes. Tant que la base ne comptait
 * que 180 produits, personne ne s'en apercevait ; avec le catalogue Odoo
 * importé — plus de 22 000 références — l'application n'en voyait plus qu'un
 * vingtième, et une recherche « J11 » ne renvoyait rien.
 */
const TRANCHE = 1000;

/** Résultats de `lireTout` auxquels il manque des plages : jamais mis en cache. */
const lecturesIncompletes = new WeakSet<any[]>();

async function lireTout(
  table: string,
  /**
   * Reçoit, plus tard, les lignes des plages qui ont échoué au premier
   * passage. Sans lui, une plage abandonnée est perdue jusqu'au prochain
   * rechargement — et 700 articles d'un devis s'affichaient « — Libre — ».
   */
  rattrapage?: (lignes: any[]) => void,
) {
  /* Une première tranche, qui rapporte aussi le nombre total de lignes.
     Les suivantes partent alors TOUTES EN MÊME TEMPS : enchaînées une par une,
     les 23 tranches du catalogue produits coûtaient une vingtaine d'allers-
     retours en série, soit plusieurs secondes avant le premier affichage. */
  /* Le tri sur « id » n'est pas cosmétique : sans ordre explicite, PostgREST
     ne garantit pas la même séquence d'une requête à l'autre, et deux tranches
     lues en parallèle pourraient se recouvrir ou laisser un trou. */
  /* ⚠️ **`count: 'exact'` COÛTE UN PARCOURS COMPLET DE LA TABLE, et il tuait
     le chargement.** Mesuré le 11/09/2026 sur `produits` : la tranche de
     données prend 100 ms (parcours d'index sur la clé), le comptage exact
     1 450 ms — quatorze fois plus cher que ce qu'il sert à dimensionner — et
     entièrement DEPUIS LE CACHE. À froid, les 8 secondes du `statement_timeout`
     tombaient, `GET` et `HEAD` expiraient ensemble, et l'application démarrait
     sans catalogue : « canceling statement due to statement timeout », six fois
     dans la journée du 10 septembre.

     L'estimation du planificateur (`reltuples`) est instantanée et suffit ici :
     le total ne sert qu'à savoir COMBIEN de tranches lancer en parallèle. La
     fin réelle, elle, se reconnaît autrement — voir plus bas. */
  /* ⚠️ **LA PREMIÈRE TRANCHE SE REPREND, ET SON ÉCHEC SE DIT.** Une base au CPU
     bridé met parfois 7 s à servir mille articles (mesuré le 23/10 : 6,7 et
     7,5 s contre 4 ms une minute plus tard), contre 8 s de `statement_timeout`.
     Une seule tentative muette laissait l'application démarrer SANS catalogue,
     sans rien dire ni réessayer — alors que les plages suivantes, elles,
     étaient reprises deux fois. */
  let premiere = await supabase
    .from(table as any)
    .select('*', { count: 'estimated' })
    .order('id')
    .range(0, TRANCHE - 1);
  for (let essai = 1; premiere.error && essai <= 2; essai++) {
    console.warn(`Lecture de ${table} : première tranche refusée (${premiere.error.message}), reprise ${essai}/2.`);
    await new Promise(r => setTimeout(r, 1500 * essai));
    premiere = await supabase
      .from(table as any)
      .select('*', { count: 'estimated' })
      .order('id')
      .range(0, TRANCHE - 1);
  }

  if (premiere.error) {
    console.error(`Lecture de ${table} interrompue :`, premiere.error.message);
    toast.error(`« ${table} » n'a pas pu être lu (${premiere.error.message}). La base est surchargée : rechargez la page dans un instant.`, { duration: 12000 });
    const vide: any[] = [];
    lecturesIncompletes.add(vide);   // jamais mis en cache
    return vide;
  }
  const tout: any[] = premiere.data || [];
  /* Une page COURTE est la fin, et c'est le seul signal qui ne mente jamais :
     il ne dépend d'aucune statistique. */
  if (tout.length < TRANCHE) return tout;

  const estime = premiere.count ?? tout.length;

  /* ⚠️ **PAR PLAGES D'IDENTIFIANTS, JAMAIS PAR DÉCALAGE.**
   *
   * `range(22000, 22999)` fait relire à Postgres les 22 000 lignes qui
   * précèdent pour les jeter — et une ligne de produit pèse 2 Ko. Mesuré le
   * 17/09/2026 : 1 s en moyenne par tranche, jusqu'à 7,9 s, et les tranches
   * se bousculaient au démarrage au point de faire tomber tout le reste en
   * `statement timeout` — le compte de la page Produits, les écritures d'une
   * modification qu'on ne voyait plus qu'en rafraîchissant.
   *
   * Les identifiants sont des UUID, répartis uniformément : on découpe leur
   * espace en plages d'environ 700 lignes, et chacune se lit sur l'index de
   * la clé primaire — 33 ms. Une plage plus pleine que prévu se poursuit à
   * partir de son dernier identifiant (`gt`), si bien qu'aucune ligne ne peut
   * échapper à la lecture, quelle que soit la justesse de l'estimation. */
  const vus = new Set<string>(tout.map(r => r.id));
  const nbPlages = Math.min(256, Math.max(2, Math.ceil(estime / 700)));
  const bornes: (string | null)[] = [];
  for (let i = 0; i <= nbPlages; i++) {
    bornes.push(i === 0 || i === nbPlages ? null
      : Math.floor((i * 0x100000000) / nbPlages).toString(16).padStart(8, '0') + '-0000-0000-0000-000000000000');
  }

  /* UNE PLAGE QUI ÉCHOUE NE DOIT PAS DISPARAÎTRE EN SILENCE.
   *
   * Il suffisait qu'une seule tranche échoue — un incident réseau, une rafale
   * trop serrée — pour que mille articles manquent à l'appel, sans autre trace
   * qu'une ligne dans la console : la base en comptait 22 508, l'écran
   * 21 508. On réessaie donc deux fois, après un court répit, et si le compte
   * n'y est toujours pas, on le DIT. */
  let abandons = 0;
  const echouees: [string | null, string | null][] = [];
  const lireRequete = async (bas: string | null, haut: string | null, apres: string | null, essai = 0): Promise<any[] | null> => {
    let q = supabase.from(table as any).select('*');
    if (bas) q = q.gte('id', bas);
    if (haut) q = q.lt('id', haut);
    if (apres) q = q.gt('id', apres);
    const { data, error } = await q.order('id').limit(TRANCHE);
    if (error) {
      if (essai < 2) {
        await new Promise(r => setTimeout(r, 300 * (essai + 1)));
        return lireRequete(bas, haut, apres, essai + 1);
      }
      console.error(`Lecture de ${table} (${bas ?? 'début'}) abandonnée :`, error.message);
      return null;
    }
    return data || [];
  };
  const lirePlage = async (bas: string | null, haut: string | null): Promise<any[]> => {
    const lignes: any[] = [];
    let apres: string | null = null;
    for (;;) {
      const lot = await lireRequete(bas, haut, apres);
      /* Une plage à moitié lue est reprise en entier : les doublons sont
         écartés à la réception. */
      if (!lot) { abandons += TRANCHE; echouees.push([bas, haut]); return lignes; }
      lignes.push(...lot);
      if (lot.length < TRANCHE) break;
      apres = lot[lot.length - 1].id;
    }
    return lignes;
  };

  /* QUATRE PLAGES À LA FOIS, PAS TRENTE-TROIS.
   *
   * Lancées toutes ensemble, elles reviennent en même temps — et le décodage
   * de leur JSON occupe le fil d'exécution, celui-là même qui doit afficher
   * les lettres qu'on tape. Par paquets de quatre, avec une respiration entre
   * chaque, l'application reste utilisable pendant le chargement. */
  const CONCURRENCE = 4;
  const plages = bornes.slice(0, -1).map((b, i) => [b, bornes[i + 1]] as const);
  for (let i = 0; i < plages.length; i += CONCURRENCE) {
    // Une recherche en cours passe avant : voir prioriteLecture.ts.
    await cederLaMain();
    const lots = await Promise.all(plages.slice(i, i + CONCURRENCE).map(([b, h]) => lirePlage(b, h)));
    for (const lot of lots) {
      for (const ligne of lot) {
        if (vus.has(ligne.id)) continue;    // déjà dans la première tranche
        vus.add(ligne.id);
        tout.push(ligne);
      }
    }
    if (i + CONCURRENCE < plages.length) await new Promise(r => setTimeout(r, 0));
  }
  /* L'ordre par identifiant reste celui qu'on servait jusqu'ici. */
  tout.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));

  /* On ne DÉDUIT plus ce qui manque d'un total qui pourrait être faux : on
     compte ce qu'on a réellement abandonné après ses deux tentatives. */
  if (abandons) lecturesIncompletes.add(tout);
  if (abandons && rattrapage) {
    /* ⚠️ **ON NE DEMANDE PLUS DE RECHARGER.** Recharger relit les 22 700
       articles, sur une base qui vient justement de refuser d'en servir 700 :
       c'est ajouter de la charge à la charge. Les plages manquées sont
       relues seules, en arrière-plan, de plus en plus espacées. */
    console.warn(`Lecture de ${table} : ${echouees.length} plage(s) à reprendre.`);
    void (async () => {
      let restantes = echouees.splice(0);
      for (const attente of [5000, 20000, 60000, 180000]) {
        if (!restantes.length) return;
        await new Promise(r => setTimeout(r, attente));
        const encore: typeof restantes = [];
        for (const [bas, haut] of restantes) {
          const avant = echouees.length;
          const lignes = await lirePlage(bas, haut);
          if (lignes.length) rattrapage(lignes);
          if (echouees.length > avant) encore.push(...echouees.splice(avant));
        }
        restantes = encore;
      }
      if (restantes.length) {
        console.error(`Lecture de ${table} incomplète après quatre reprises.`);
        toast.error(
          `Catalogue incomplet : ${restantes.length} plage(s) de « ${table} » n'ont pas pu être lues. La base est surchargée.`,
          { duration: 12000 },
        );
      }
    })();
  } else if (abandons) {
    console.error(`Lecture de ${table} incomplète : ${abandons} ligne(s) abandonnée(s).`);
    toast.error(
      `Chargement incomplet : jusqu'à ${abandons} ligne(s) de « ${table} » manquent. Rechargez la page.`,
      { duration: 12000 },
    );
  }
  return tout;
}

export function useStore() {
  const [clients, setClients] = useState<Client[]>([]);
  const [fournisseurs, setFournisseurs] = useState<Fournisseur[]>([]);
  const [produits, setProduits] = useState<Produit[]>([]);
  const [devis, setDevis] = useState<Devis[]>([]);
  /* Numéros de devis libérés par une suppression (table `devis_numeros_liberes`) :
     le prochain devis reprend le plus petit (`prochainNumeroDevis`). Le serveur
     fait foi (`next_devis_numero`) ; ceci ne sert qu'au numéro AFFICHÉ avant
     l'enregistrement, pour qu'il soit le même. */
  const [numerosLiberes, setNumerosLiberes] = useState<string[]>([]);
  /** Quota Supabase : mesure du cycle et mode économie (voir quotaEgress.ts). */
  const [etatQuota, setEtatQuota] = useState<EtatQuota | null>(null);
  const lireNumerosLiberes = useCallback(async () => {
    const { data, error } = await supabase.from('devis_numeros_liberes' as any).select('numero');
    if (!error && data) setNumerosLiberes((data as unknown as { numero: string }[]).map(r => r.numero));
  }, []);
  const [produitFournisseurs, setProduitFournisseurs] = useState<ProduitFournisseur[]>([]);
  const [commandesFournisseur, setCommandesFournisseur] = useState<CommandeFournisseur[]>([]);
  const [commandesClient, setCommandesClient] = useState<CommandeClient[]>([]);
  const [facturesClient, setFacturesClient] = useState<FactureClient[]>([]);
  const [facturesFournisseur, setFacturesFournisseur] = useState<FactureFournisseur[]>([]);
  const [loading, setLoading] = useState(true);
  /* Le catalogue arrive après tout le reste : il pèse 22 634 articles, contre
     quelques centaines de lignes pour les autres tables. Les pages qui en
     dépendent peuvent afficher « chargement… » plutôt qu'une liste vide. */
  const [produitsCharges, setProduitsCharges] = useState(false);
  /* Le NOMBRE d'articles n'a pas à attendre les articles.
   *
   * La tuile « Produits » du tableau de bord affichait `produits.length` :
   * elle restait donc vide, puis fausse, tant que les vingt-trois tranches du
   * catalogue n'étaient pas toutes rentrées — plusieurs secondes. Compter se
   * demande à la base, qui répond sans rien transporter. */
  const [nbProduits, setNbProduits] = useState<number | null>(null);

  /**
   * Range en mémoire des articles lus hors du chargement principal.
   *
   * `setProduits` et non `updateProduits` : ces lignes viennent de la base,
   * les réécrire n'aurait aucun sens. Un article déjà présent n'est pas
   * remplacé — la version en mémoire peut porter une modification en cours
   * d'enregistrement.
   */
  const ajouterProduitsLus = useCallback((lignes: any[]) => {
    if (!lignes.length) return;
    setProduits(prev => {
      const connus = new Set(prev.map(p => p.id));
      const nouveaux = lignes.filter(r => r?.id && !connus.has(r.id)).map(dbToProduit);
      return nouveaux.length ? [...prev, ...nouveaux] : prev;
    });
  }, []);

  /**
   * Va chercher en base les articles cités qui manquent en mémoire.
   *
   * Un devis nomme ses articles par identifiant. Si le catalogue en mémoire
   * est incomplet — plage refusée par une base surchargée, chargement pas
   * encore fini — la ligne s'affichait « — Libre — » alors que son article
   * existe. On le lit alors directement, par identifiant : une requête de
   * quelques lignes, qui passe là où 22 700 ne passent pas.
   */
  const demandesProduits = useRef(new Set<string>());
  const assurerProduits = useCallback(async (ids: string[]) => {
    const aLire = [...new Set(ids.filter(Boolean))].filter(id => !demandesProduits.current.has(id));
    if (!aLire.length) return;
    aLire.forEach(id => demandesProduits.current.add(id));
    for (let i = 0; i < aLire.length; i += 100) {
      const paquet = aLire.slice(i, i + 100);
      const { data, error } = await supabase.from('produits').select('*').in('id', paquet);
      if (error) {
        console.warn('[produits] lecture ciblée impossible :', error.message);
        // On pourra réessayer au prochain affichage.
        paquet.forEach(id => demandesProduits.current.delete(id));
        continue;
      }
      ajouterProduitsLus(data || []);
    }
  }, [ajouterProduitsLus]);
  const userIdRef = useRef<string | null>(null);

  useEffect(() => {
    async function load() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      userIdRef.current = session.user.id;
      // Lu pendant que les autres tables arrivent.
      const cacheP = lireCacheCatalogue();

      const [cRes, fRes, dRes, pfRes, cfRes, ccRes, fcRes, ffRes] = await Promise.all([
        lireTout('clients'),
        lireTout('fournisseurs'),
        lireTout('devis'),
        lireTout('produit_fournisseurs'),
        lireTout('commandes_fournisseur'),
        lireTout('commandes_client'),
        lireTout('factures_client'),
        lireTout('factures_fournisseur'),
      ]);

      setClients(cRes.map(dbToClient));
      setFournisseurs(fRes.map(dbToFournisseur));
      // Migration one-shot : renomme DV-YYYY-NNN → DEV-YYYY-NNN en base
      const dvRows = dRes.filter(d => d.numero?.startsWith('DV-'));
      if (dvRows.length > 0) {
        await Promise.all(dvRows.map(d =>
          supabase.from('devis').update({ numero: (d.numero as string).replace(/^DV-/, 'DEV-') }).eq('id', d.id)
        ));
        dvRows.forEach(d => { d.numero = (d.numero as string).replace(/^DV-/, 'DEV-'); });
      }
      setDevis(dRes.map(dbToDevis));
      void lireNumerosLiberes();
      setProduitFournisseurs(pfRes.map(dbToProduitFournisseur));
      setCommandesFournisseur(cfRes.map(dbToCommandeFournisseur));
      setCommandesClient(ccRes.map(dbToCommandeClient));
      setFacturesClient(fcRes.map(dbToFactureClient));
      setFacturesFournisseur(ffRes.map(dbToFactureFournisseur));
      // L'application est utilisable ici : on ne fait plus attendre personne.
      setLoading(false);

      /* ⚠️ **CE COMPTEUR COÛTAIT UN PARCOURS COMPLET DE `produits`.** C'est le
         `HEAD /produits?select=id` qui expirait de pair avec la première
         tranche : 1 450 ms warm, davantage à froid, pour une STATISTIQUE de
         tableau de bord. L'estimation du planificateur s'en acquitte
         instantanément, et le chiffre exact arrive de toute façon quelques
         secondes plus tard avec le catalogue — `Dashboard` affiche déjà
         `nbProduits ?? produits.length`. */
      supabase.from('produits').select('id', { count: 'estimated', head: true })
        .then(({ count }) => { if (typeof count === 'number') setNbProduits(count); });

      /* Convertir 22 508 lignes d'un seul élan bloque le fil d'exécution
         une bonne fraction de seconde. On le fait par paquets, en rendant
         la main entre chacun. */
      const poserCatalogue = async (pRes: any[]) => {
        const sortie: Produit[] = [];
        for (let i = 0; i < pRes.length; i += 2000) {
          for (const r of pRes.slice(i, i + 2000)) sortie.push(dbToProduit(r));
          if (i + 2000 < pRes.length) await new Promise(r => setTimeout(r, 0));
        }
        /* On garde ce qu'une lecture ciblée a déjà apporté pendant le
           chargement : un devis ouvert tôt a pu aller chercher ses articles,
           et la plage qui les porte a pu échouer ici. */
        setProduits(prev => {
          if (!prev.length) return sortie;
          const lus = new Set(sortie.map(p => p.id));
          const enPlus = prev.filter(p => !lus.has(p.id));
          return enPlus.length ? [...sortie, ...enPlus] : sortie;
        });
        /* Le compte EXACT remplace l'estimation dès que le catalogue est là.
           Sans cela, le tableau de bord garderait à jamais le chiffre du
           planificateur — 22 723 au lieu de 22 634, une approximation qui n'a
           de sens que le temps du chargement. */
        setNbProduits(sortie.length);
        setProduitsCharges(true);
      };

      /* LE CATALOGUE VIENT DU NAVIGATEUR, PUIS DE CE QUI A CHANGÉ.
         Voir cacheCatalogue.ts : relire 22 700 articles à chaque démarrage
         coûtait 23 tranches sur une base au CPU bridé. Le cache s'affiche
         d'abord, la base ne fournit ensuite que la différence. */
      const cache = await cacheP;
      if (cache) {
        await poserCatalogue(cache.lignes);
        const delta = await lireDeltaCatalogue(cache.curseur);
        if (delta) {
          curseurCatalogue = delta.curseur;
          if (delta.modifies.length || delta.supprimes.length) {
            const lignes = appliquerDelta(cache.lignes, delta);
            await poserCatalogue(lignes);
            void ecrireCacheCatalogue(lignes, delta.curseur);
          }
          return;
        }
        // La différence est illisible : on retombe sur la relecture complète.
      }

      // Le catalogue continue d'arriver en arrière-plan.
      /* Les articles arrivés après coup — plages reprises, ou articles
         cités par un devis — s'ajoutent sans rien réécrire en base. */
      let pRes = await lireTout('produits', lignes => ajouterProduitsLus(lignes));
      /* Catalogue vide = la base a refusé jusqu'à la première tranche (voir
         `lireTout`) : on la laisse souffler et on redemande, au lieu d'afficher
         « 0 article » comme si c'était vrai. L'écran reste en chargement. */
      for (const attente of [5000, 20000, 60000]) {
        if (pRes.length) break;
        await new Promise(r => setTimeout(r, attente));
        pRes = await lireTout('produits', lignes => ajouterProduitsLus(lignes));
      }
      await poserCatalogue(pRes);
      curseurCatalogue = curseurDe(pRes);
      // Une lecture amputée de plages ne doit pas devenir le cache de demain.
      if (!lecturesIncompletes.has(pRes)) void ecrireCacheCatalogue(pRes, curseurCatalogue);
    }

    /** Plus récente `updated_at` vue : les rafales temps réel relisent à partir d'ici. */
    let curseurCatalogue: string | null = null;

    // ── Synchro temps réel (Supabase Realtime) ───────────────────────────────
    // Re-charge la table concernée à chaque INSERT/UPDATE/DELETE (debounce léger)
    // → les modifs faites sur un autre appareil/onglet apparaissent sans rafraîchir.
    const relectureProduits = { enCours: false, encore: false };
    const refetchers: Record<string, () => Promise<void>> = {
      clients: async () => { const { data } = await supabase.from('clients').select('*'); if (data) setClients(data.map(dbToClient)); },
      fournisseurs: async () => { const { data } = await supabase.from('fournisseurs').select('*'); if (data) setFournisseurs(data.map(dbToFournisseur)); },
      // select('*') seul s'arrête à 1 000 lignes : un simple changement de
      // produit aurait amputé le catalogue de 21 000 articles.
      /* Une seule relecture complète à la fois : pendant une synchro Odoo, les
         rafales se succèdent et chacune relançait 23 tranches par-dessus la
         précédente — c'est ce qui saturait la base. Une rafale arrivée en
         cours de route en demande UNE de plus, pas une par message. */
      produits: async () => {
        if (relectureProduits.enCours) { relectureProduits.encore = true; return; }
        relectureProduits.enCours = true;
        try {
          do {
            relectureProduits.encore = false;
            /* Par différence dès qu'on a un curseur : une rafale de la synchro
               Odoo ne touche que les articles qu'elle écrit, pas les 22 700. */
            const delta = curseurCatalogue ? await lireDeltaCatalogue(curseurCatalogue) : null;
            if (delta) {
              curseurCatalogue = delta.curseur;
              if (!delta.modifies.length && !delta.supprimes.length) continue;
              const supprimes = new Set(delta.supprimes);
              const modifies = new Map(delta.modifies.map(r => [r.id as string, dbToProduit(r)]));
              setProduits(prev => {
                const connus = new Set(prev.map(p => p.id));
                const n = prev
                  .filter(p => !supprimes.has(p.id) || modifies.has(p.id))
                  .map(p => modifies.get(p.id) ?? p);
                for (const [id, p] of modifies) if (!connus.has(id)) n.push(p);
                return n;
              });
              // Le cache suit, sans retenir le fil : il servira au prochain démarrage.
              void lireCacheCatalogue().then(c => {
                if (c) return ecrireCacheCatalogue(appliquerDelta(c.lignes, delta), delta.curseur);
              });
              continue;
            }
            const data = await lireTout('produits');
            setProduits(data.map(dbToProduit));
            curseurCatalogue = curseurDe(data);
            if (!lecturesIncompletes.has(data)) void ecrireCacheCatalogue(data, curseurCatalogue);
          } while (relectureProduits.encore);
        } finally { relectureProduits.enCours = false; }
      },   // repli : imports en masse
      devis: async () => {
        const { data } = await supabase.from('devis').select('*');
        if (data) setDevis(data.map(dbToDevis));
        void lireNumerosLiberes();   // une suppression libère un numéro, une création en reprend un
      },
      produit_fournisseurs: async () => { const { data } = await supabase.from('produit_fournisseurs').select('*'); if (data) setProduitFournisseurs(data.map(dbToProduitFournisseur)); },
      commandes_fournisseur: async () => { const { data } = await supabase.from('commandes_fournisseur').select('*'); if (data) setCommandesFournisseur(data.map(dbToCommandeFournisseur)); },
      commandes_client: async () => { const { data } = await supabase.from('commandes_client').select('*'); if (data) setCommandesClient(data.map(dbToCommandeClient)); },
      factures_client: async () => { const { data } = await supabase.from('factures_client').select('*'); if (data) setFacturesClient(data.map(dbToFactureClient)); },
      factures_fournisseur: async () => { const { data } = await supabase.from('factures_fournisseur').select('*'); if (data) setFacturesFournisseur(data.map(dbToFactureFournisseur)); },
    };
    const timers: Record<string, ReturnType<typeof setTimeout>> = {};

    /* ⚠️ **RELIRE UNE TABLE ENTIÈRE À CHAQUE MESSAGE A FAIT DÉPASSER LE QUOTA.**
       Chaque enregistrement d'un devis — sauvegardes automatiques comprises,
       et l'écho de nos propres écritures — faisait relire TOUS les devis
       (lignes jsonb comprises, ~2 Mo) à CHAQUE onglet ouvert. Septembre :
       5,93 Go d'egress pour 5 Go gratuits (règle du 17/10/2026).
       Désormais on ne relit que les lignes NOMMÉES par les messages, et une
       suppression se range sans rien relire. La relecture complète ne reste
       que pour une rafale (import en masse) ou un message sans identifiant. */
    const RAFALE_TABLE = 100;
    type Ligne = { id: string };
    type Brute = Record<string, unknown> & { id: string };
    interface Cible { poser: (lus: Map<string, Ligne>, sorties: Set<string>) => void; map: (r: Brute) => Ligne }
    /* Range les lignes relues à leur place, garde le tableau précédent si
       rien n'a changé (l'écho de notre propre écriture). */
    const cible = <T extends Ligne>(setter: React.Dispatch<React.SetStateAction<T[]>>, map: (r: Brute) => T): Cible => ({
      map,
      poser: (lus, sorties) => setter(prev => {
        let change = false;
        const connus = new Set<string>();
        const n = prev.flatMap(x => {
          connus.add(x.id);
          if (sorties.has(x.id)) { change = true; return []; }
          const neuf = lus.get(x.id) as T | undefined;
          if (!neuf) return [x];
          if (JSON.stringify(neuf) === JSON.stringify(x)) return [x];
          change = true;
          return [neuf];
        });
        for (const [id, v] of lus) if (!connus.has(id)) { n.push(v as T); change = true; }
        return change ? n : prev;
      }),
    });
    const lignesParTable: Record<string, Cible> = {
      clients: cible(setClients, dbToClient),
      fournisseurs: cible(setFournisseurs, dbToFournisseur),
      devis: cible(setDevis, dbToDevis),
      produit_fournisseurs: cible(setProduitFournisseurs, dbToProduitFournisseur),
      commandes_fournisseur: cible(setCommandesFournisseur, dbToCommandeFournisseur),
      commandes_client: cible(setCommandesClient, dbToCommandeClient),
      factures_client: cible(setFacturesClient, dbToFactureClient),
      factures_fournisseur: cible(setFacturesFournisseur, dbToFactureFournisseur),
    };
    const evenements: Record<string, { relire: Set<string>; effaces: Set<string>; complet: boolean; n: number }> = {};
    const relireLignes = async (table: string) => {
      const ev = evenements[table];
      delete evenements[table];
      const dest = lignesParTable[table];
      if (!ev || !dest) { await refetchers[table]?.(); return; }
      if (ev.complet || ev.n > RAFALE_TABLE) { await refetchers[table]?.(); return; }
      const ids = [...ev.relire].filter(id => !ev.effaces.has(id));
      const lus: Brute[] = [];
      for (let i = 0; i < ids.length; i += 100) {
        const { data, error } = await supabase.from(table as 'devis').select('*').in('id', ids.slice(i, i + 100));
        if (error) { await refetchers[table]?.(); return; }
        lus.push(...((data || []) as unknown as Brute[]));
      }
      const parId = new Map<string, Ligne>(lus.map(r => [r.id, dest.map(r)]));
      // Lue = visible ; nommée mais absente = sortie de notre vue (RLS, transfert).
      const sorties = new Set([...ev.effaces, ...ids.filter(id => !parId.has(id))]);
      dest.poser(parId, sorties);
      if (table === 'devis') void lireNumerosLiberes();
    };
    const scheduleRefetch = (table: string, payload?: { eventType?: string; type?: string; new?: { id?: string }; old?: { id?: string } }) => {
      const ev = evenements[table] ??= { relire: new Set(), effaces: new Set(), complet: false, n: 0 };
      ev.n++;
      const type = payload?.eventType || payload?.type;
      const id = (type === 'DELETE' ? payload?.old?.id : payload?.new?.id) as string | undefined;
      if (!id) ev.complet = true;
      else if (type === 'DELETE') ev.effaces.add(id);
      else ev.relire.add(id);
      clearTimeout(timers[table]);
      timers[table] = setTimeout(() => { void relireLignes(table); }, 400);
    };

    /**
     * Une ligne de catalogue qui change ne fait plus relire le catalogue.
     *
     * `produits` pèse 22 637 articles : le relire coûte 23 requêtes, autant
     * d'objets reconstruits, et invalide TOUT ce qui en dérive — l'index de
     * recherche, la liste du CRM, les kits, chaque `useMemo([produits])` de
     * l'application. Or nos PROPRES écritures nous reviennent par ce canal :
     * enregistrer un produit déclenchait ce rechargement complet juste après
     * l'avoir écrit, et c'est ce qui rendait l'enregistrement si long.
     *
     * Le message porte déjà la ligne entière. On la range à sa place. Et
     * quand elle est identique à celle qu'on a — l'écho de notre propre
     * écriture — on rend le tableau PRÉCÉDENT : React ne redessine rien.
     *
     * Les rafales gardent l'ancien chemin : au-delà de 200 messages dans la
     * fenêtre, c'est un import en masse, et une relecture complète coûte
     * moins cher que deux cents retouches.
     */
    const RAFALE = 200;
    let enAttente: any[] = [];
    const appliquerProduits = () => {
      const lot = enAttente;
      enAttente = [];
      if (lot.length > RAFALE) { refetchers.produits(); return; }
      setProduits(prev => {
        let n: Produit[] | null = null;
        const index = new Map<string, number>();
        prev.forEach((p, i) => index.set(p.id, i));
        for (const ev of lot) {
          const type = ev?.eventType || ev?.type;
          if (type === 'DELETE') {
            const id = ev?.old?.id;
            if (!id || !index.has(id)) continue;
            n = (n || prev.slice()).filter(x => x.id !== id);
            index.clear();
            n.forEach((p, i) => index.set(p.id, i));
            continue;
          }
          const row = ev?.new;
          if (!row?.id) { refetchers.produits(); return prev; }
          const p0 = dbToProduit(row);
          const i = index.get(p0.id);
          if (i === undefined) {
            n = n || prev.slice();
            index.set(p0.id, n.length);
            n.push(p0);
            continue;
          }
          const courant = (n || prev)[i];
          const p = fusionnerColonnesLourdes(courant, p0, row);
          if (JSON.stringify(courant) === JSON.stringify(p)) continue;  // notre écho
          n = n || prev.slice();
          n[i] = p;
        }
        return n || prev;
      });
    };

    let channel: ReturnType<typeof supabase.channel> | null = null;
    let charge = false;
    let economie = false;
    const abonner = () => {
      if (channel || economie) return;
      channel = supabase.channel('crm-realtime');
      /* ⚠️ `produits` n'est PLUS dans la publication `supabase_realtime`
         (migration 20261023120000) : le WAL de ses lignes de 4 Ko, réécrites par
         la synchro Odoo de nuit, saturait le CPU bridé de la base — la requête de
         lecture du Realtime est la première du classement, 22 000 s cumulées.
         S'y abonner quand même ferait refuser TOUT le canal. Le catalogue se met
         à jour par différence (`updated_at`) au chargement de la page. */
      for (const table of Object.keys(refetchers).filter(t => t !== 'produits')) {
        channel.on('postgres_changes' as any, { event: '*', schema: 'public', table }, (payload: any) => {
          if (table !== 'produits') { scheduleRefetch(table, payload); return; }
          enAttente.push(payload);
          clearTimeout(timers.produits);
          timers.produits = setTimeout(appliquerProduits, 400);
        });
      }
      channel.subscribe();
    };

    /* GARDE-FOU DU QUOTA (quotaEgress.ts) : ce que l'app a reçu part en base
       toutes les 2 minutes ; la réponse dit si le seuil du cycle est franchi.
       En mode économie, le temps réel est coupé — chaque message déclenchait
       une relecture. Les données restent à jour en actualisant la page. */
    const verifierQuota = async () => {
      const lot = prendreCompte();
      const { data, error } = await supabase.rpc('noter_egress' as never, { p_octets: Math.round(lot.octets), p_requetes: lot.requetes } as never);
      if (error) { rendreCompte(lot); return; }   // migration absente ou réseau : on réessaiera
      const etat = data as unknown as EtatQuota;
      setEtatQuota(etat);
      economie = !!etat?.economie;
      if (economie && channel) { supabase.removeChannel(channel); channel = null; }
      if (!economie && charge) abonner();
    };
    const intervalleQuota = setInterval(() => { void verifierQuota(); }, 120_000);
    const auMasquage = () => { if (document.visibilityState === 'hidden') void verifierQuota(); };
    document.addEventListener('visibilitychange', auMasquage);

    load().then(async () => {
      charge = true;
      await verifierQuota();
      abonner();
    });

    return () => {
      Object.values(timers).forEach(clearTimeout);
      clearInterval(intervalleQuota);
      document.removeEventListener('visibilitychange', auMasquage);
      if (channel) supabase.removeChannel(channel);
    };
  }, []);

  const updateClients = useCallback((fn: (prev: Client[]) => Client[]) => {
    setClients(prev => {
      const next = fn(prev);
      const userId = userIdRef.current;
      if (userId) {
        const { added, removed, updated } = diffArrays(prev, next);
        // upsert (insert ou update) pour éviter toute course insert/update
        // (ex. société créée à la volée puis modifiée aussitôt → la ligne peut
        //  ne pas encore exister au moment de l'update).
        if (added.length) supabase.from('clients').upsert(added.map(c => clientToDb(c, userId)) as any).then(({ error }) => { if (error) console.error('[clients insert]', error.message, error.details); });
        if (updated.length) {
          supabase.from('clients').upsert(updated.map(c => clientToDb(c, userId)) as any).then(({ error }) => { if (error) console.error('[clients update]', error.message, error.details); });
        }
        if (removed.length) supabase.from('clients').delete().in('id', removed.map(c => c.id)).then(({ error }) => { if (error) console.error('[clients delete]', error.message, error.details); });
      }
      return next;
    });
  }, []);

  const updateFournisseurs = useCallback((fn: (prev: Fournisseur[]) => Fournisseur[]) => {
    setFournisseurs(prev => {
      const next = fn(prev);
      const userId = userIdRef.current;
      if (userId) {
        const { added, removed, updated } = diffArrays(prev, next);
        if (added.length) supabase.from('fournisseurs').insert(added.map(f => fournisseurToDb(f, userId)) as any).then();
        if (updated.length) {
          updated.forEach(f => supabase.from('fournisseurs').update(fournisseurToDb(f, userId) as any).eq('id', f.id).then());
        }
        if (removed.length) supabase.from('fournisseurs').delete().in('id', removed.map(f => f.id)).then();
      }
      return next;
    });
  }, []);

  /**
   * Horodate les prix qui viennent de changer.
   *
   * Placé ICI, et nulle part ailleurs : tout ce qui écrit dans le catalogue
   * passe par `updateProduits` — la fiche article, l'import Excel, la reprise
   * depuis Odoo, les corrections en masse. Dater à chaque appelant, c'était
   * s'assurer qu'un chemin serait oublié, et la date d'un prix qui ne bouge
   * jamais ne vaut rien.
   *
   * Une date FOURNIE par l'appelant est respectée : la reprise Odoo pose la
   * date de la fiche Odoo, pas celle du jour, et c'est bien elle qui fait foi
   * pour les comparaisons suivantes.
   */
  function dater(avant: Produit[], apres: Produit[]): Produit[] {
    const parId = new Map(avant.map(p => [p.id, p]));
    const maintenant = new Date().toISOString();
    let change = false;
    const sortie = apres.map(p => {
      const a = parId.get(p.id);
      if (a === p) return p;
      const venteBouge = !a || Math.abs((a.prixHT || 0) - (p.prixHT || 0)) >= 0.005;
      const achatBouge = !a || Math.abs((a.prixAchat || 0) - (p.prixAchat || 0)) >= 0.005;
      /* Si l'appelant a lui-même changé la date, il sait ce qu'il fait. */
      const venteDatee = !a || a.prixVenteMaj !== p.prixVenteMaj;
      const achatDatee = !a || a.prixAchatMaj !== p.prixAchatMaj;
      if ((!venteBouge || venteDatee) && (!achatBouge || achatDatee)) return p;
      change = true;
      return {
        ...p,
        prixVenteMaj: venteBouge && !venteDatee ? maintenant : p.prixVenteMaj,
        prixAchatMaj: achatBouge && !achatDatee ? maintenant : p.prixAchatMaj,
      };
    });
    return change ? sortie : apres;
  }

  /* UNE ÉCRITURE QUI ÉCHOUE DOIT SE VOIR.
   *
   * Ces trois appels se terminaient par un `.then()` vide : la base pouvait
   * refuser l'enregistrement — référence en double, colonne inconnue, droit
   * manquant — sans que personne n'en sache rien. L'écran affichait « Produit
   * modifié », le prix revenait à sa valeur d'avant au rechargement suivant,
   * et le bouton passait pour cassé. Les devis, eux, signalaient déjà leurs
   * erreurs ; les produits non.
   *
   * `upsert` plutôt qu'`insert` pour la même raison : le catalogue arrive
   * après le reste de l'application. Un article modifié avant la fin de ce
   * chargement n'était pas trouvé en mémoire, donc traité comme nouveau,
   * donc INSÉRÉ — et l'insertion se heurtait à la référence déjà présente.
   * Silencieusement. L'`upsert` écrit dans les deux cas. */
  /** Dernière écriture partie pour chaque article, et QUAND elle est partie :
      la relire avant qu'elle n'arrive donnait une fausse alerte, et attendre
      « la dernière connue » pouvait attendre celle d'un enregistrement d'avant. */
  const ecrituresProduits = useRef(new Map<string, { quand: number; ecriture: PromiseLike<unknown> }>());

  /**
   * LE JUMEAU CHANGEAIT EN BASE, PAS À L'ÉCRAN.
   *
   * Un prix enregistré sur FLOWCOATPD passe, par le déclencheur
   * `synchroniser_jumeaux_odoo`, à FLOWCOATPARKDECK (même référence Odoo) —
   * dans la même transaction. Mais `produits` n'est plus dans le temps réel
   * (migration 20261023120000) : la liste gardait l'ancien prix du jumeau
   * jusqu'au rechargement de la page. On relit donc les jumeaux une fois
   * l'écriture faite, et on les range par `setProduits` — pas par
   * `updateProduits`, qui les réécrirait.
   *
   * Même chose pour les RÉGLAGES DE DEVIS (options, variantes, consos,
   * dosage selon l'épaisseur), que `synchroniser_jumeaux_reglages` recopie
   * (migration 20261102200000) : PROTOP1000223 réglé, PROTOP100022 suit.
   */
  const relireJumeaux = useCallback(async (id: string, referenceOdoo: string) => {
    const cle = referenceOdoo.trim();
    if (!cle) return;
    const { data, error } = await supabase.from('produits').select('*')
      .in('reference_odoo', [...new Set([cle, cle.toUpperCase()])])
      .neq('id', id);
    if (error) { console.error('[produits jumeaux]', error.message); return; }
    if (!data?.length) return;
    setProduits(prev => {
      const recus = new Map((data as Record<string, unknown>[]).map(r => [String(r.id), r]));
      let change = false;
      const next = prev.map(p => {
        const row = recus.get(p.id);
        if (!row) return p;
        const q = fusionnerColonnesLourdes(p, dbToProduit(row), row);
        if (JSON.stringify(q) === JSON.stringify(p)) return p;
        change = true;
        return q;
      });
      return change ? next : prev;
    });
  }, []);

  /**
   * UNE MODIFICATION REFUSÉE PAR LA BASE NE RESTE PAS À L'ÉCRAN.
   *
   * La liste gardait la valeur refusée (PROTOP1000223 renommé en
   * PROTOP100022, référence déjà prise) : chaque enregistrement suivant la
   * renvoyait, et la base refusait toute la ligne — la référence Odoo saisie
   * ensuite avec. On relit donc l'article tel qu'il est en base.
   */
  const relireProduit = useCallback(async (id: string) => {
    const { data, error } = await supabase.from('produits').select('*').eq('id', id).maybeSingle();
    if (error || !data) return;
    const row = data as Record<string, unknown>;
    setProduits(prev => prev.map(p => (p.id === id ? fusionnerColonnesLourdes(p, dbToProduit(row), row) : p)));
  }, []);

  const updateProduits = useCallback((fn: (prev: Produit[]) => Produit[]) => {
    setProduits(prev => {
      const next = dater(prev, fn(prev));
      const userId = userIdRef.current;
      if (userId) {
        const signaler = (quoi: string) => ({ error }: { error: { message: string } | null }) => {
          if (!error) return;
          console.error(`[produits ${quoi}]`, error.message);
          toast.error(error.message.includes('idx_produits_reference_unique')
            ? 'Enregistrement du produit refusé : cette référence est déjà utilisée par un autre article. La fiche revient à ce qui est enregistré.'
            : `Enregistrement du produit refusé : ${error.message}`, { duration: 15000 });
        };
        const { added, removed, updated } = diffArrays(prev, next);
        if (added.length) {
          supabase.from('produits')
            .upsert(added.map(p => produitToDb(p, userId)) as any, { onConflict: 'id' })
            .then(signaler('ajout'));
        }
        if (updated.length) {
          /* Les colonnes changées seulement : voir `colonnesModifiees`. */
          const avant = new Map(prev.map(p => [p.id, p]));
          updated.forEach(p => {
            const patch = colonnesModifiees(avant.get(p.id)!, p, userId);
            if (!Object.keys(patch).length) return;
            const ecriture = supabase.from('produits')
              .update(patch as any)
              .eq('id', p.id)
              .then(r => {
                signaler('modification')(r);
                if (r.error) void relireProduit(p.id);
              });
            ecrituresProduits.current.set(p.id, { quand: Date.now(), ecriture });
            const prixTouche = ['prix_achat', 'prix_achat_maj', 'prix_ht', 'prix_vente_maj', 'reference_odoo',
              'type_options', 'lignes_options', 'variantes', 'dosage_epaisseur', 'consommations', 'consommation', 'consommation_ml']
              .some(c => c in patch);
            if (prixTouche && p.referenceOdoo?.trim()) {
              void ecriture.then(() => relireJumeaux(p.id, p.referenceOdoo!));
            }
          });
        }
        if (removed.length) {
          supabase.from('produits').delete().in('id', removed.map(p => p.id))
            .then(signaler('suppression'));
        }
      }
      return next;
    });
  }, [relireJumeaux, relireProduit]);

  /**
   * CRÉE DES ARTICLES ET ATTEND LA BASE.
   *
   * `updateProduits` écrit en tâche de fond. C'est juste pour une fiche qu'on
   * modifie, faux pour un article qu'une autre table va désigner aussitôt :
   * le lien fournisseur (`produit_fournisseurs`) ou la ligne de devis
   * fournisseur arrivaient AVANT l'article et étaient refusés par leur clé
   * étrangère — et quand l'article lui-même était refusé (référence déjà
   * prise, index `idx_produits_reference_unique`), on ne l'apprenait qu'au
   * travers de cette seconde erreur. Ici l'écriture est attendue, son refus
   * rendu tel quel, et l'article n'entre en mémoire qu'une fois en base.
   */
  const creerProduits = useCallback(async (nouveaux: Produit[]): Promise<string | null> => {
    if (!nouveaux.length) return null;
    const userId = userIdRef.current;
    if (!userId) return 'session non ouverte';
    const { error } = await supabase.from('produits')
      .insert(nouveaux.map(p => produitToDb(p, userId)) as any);
    if (error) {
      console.error('[produits création]', error.message);
      return error.message;
    }
    setProduits(prev => {
      const connus = new Set(prev.map(p => p.id));
      return [...nouveaux.filter(p => !connus.has(p.id)), ...prev];
    });
    return null;
  }, []);

  const updateDevis = useCallback((fn: (prev: Devis[]) => Devis[]) => {
    setDevis(prev => {
      const next = fn(prev);
      const userId = userIdRef.current;
      if (userId) {
        const { added, removed, updated } = diffArrays(prev, next);
        if (added.length) supabase.from('devis').insert(added.map(d => devisToDb(d, userId)) as any).select('id, numero').then(({ data, error }) => {
          if (error) {
            console.error('[devis insert]', error.message, error.details);
            toast.error(`Erreur sauvegarde devis : ${error.message}`);
            return;
          }
          // Le numéro est attribué atomiquement côté serveur (trigger) → on relit la
          // valeur réelle et on remplace le numéro provisoire localement.
          const rows = (data as { id: string; numero: string }[] | null) || [];
          if (rows.length) {
            setDevis(cur => cur.map(d => {
              const m = rows.find(r => r.id === d.id);
              return m && m.numero && m.numero !== d.numero ? { ...d, numero: m.numero } : d;
            }));
          }
          // Un numéro libéré vient peut-être d'être repris : le suivant affiché doit le savoir.
          void lireNumerosLiberes();
        });
        if (updated.length) {
          updated.forEach(d => supabase.from('devis').update(devisToDb(d, userId) as any).eq('id', d.id).then(({ error }) => {
            if (error) {
              console.error('[devis update]', d.id, error.message, error.details);
              toast.error(`Erreur mise à jour devis ${d.numero} : ${error.message}`);
            }
          }));
        }
        if (removed.length) supabase.from('devis').delete().in('id', removed.map(d => d.id)).then(({ error }) => {
          if (error) { console.error('[devis delete]', error.message); return; }
          // Le numéro supprimé redevient disponible (trigger `devis_liberer_numero`).
          void lireNumerosLiberes();
        });
      }
      return next;
    });
  }, [lireNumerosLiberes]);

  const updateProduitFournisseurs = useCallback((fn: (prev: ProduitFournisseur[]) => ProduitFournisseur[]) => {
    setProduitFournisseurs(prev => {
      const next = fn(prev);
      const userId = userIdRef.current;
      if (userId) {
        const { added, removed, updated } = diffArrays(prev, next);
        if (added.length) supabase.from('produit_fournisseurs').insert(added.map(pf => produitFournisseurToDb(pf, userId)) as any).then();
        if (updated.length) {
          updated.forEach(pf => supabase.from('produit_fournisseurs').update(produitFournisseurToDb(pf, userId) as any).eq('id', pf.id).then());
        }
        if (removed.length) supabase.from('produit_fournisseurs').delete().in('id', removed.map(pf => pf.id)).then();
      }
      return next;
    });
  }, []);

  const updateCommandesFournisseur = useCallback((fn: (prev: CommandeFournisseur[]) => CommandeFournisseur[]) => {
    setCommandesFournisseur(prev => {
      const next = fn(prev);
      const userId = userIdRef.current;
      if (userId) {
        const { added, removed, updated } = diffArrays(prev, next);
        if (added.length) supabase.from('commandes_fournisseur').insert(added.map(cf => commandeFournisseurToDb(cf, userId)) as any).then();
        if (updated.length) {
          updated.forEach(cf => supabase.from('commandes_fournisseur').update(commandeFournisseurToDb(cf, userId) as any).eq('id', cf.id).then());
        }
        if (removed.length) supabase.from('commandes_fournisseur').delete().in('id', removed.map(cf => cf.id)).then();
      }
      return next;
    });
  }, []);

  const updateCommandesClient = useCallback((fn: (prev: CommandeClient[]) => CommandeClient[]) => {
    setCommandesClient(prev => {
      const next = fn(prev);
      const userId = userIdRef.current;
      if (userId) {
        const { added, removed, updated } = diffArrays(prev, next);
        if (added.length) supabase.from('commandes_client').insert(added.map(cc => commandeClientToDb(cc, userId)) as any).then();
        if (updated.length) {
          updated.forEach(cc => supabase.from('commandes_client').update(commandeClientToDb(cc, userId) as any).eq('id', cc.id).then());
        }
        if (removed.length) supabase.from('commandes_client').delete().in('id', removed.map(cc => cc.id)).then();
      }
      return next;
    });
  }, []);

  const updateFacturesClient = useCallback((fn: (prev: FactureClient[]) => FactureClient[]) => {
    setFacturesClient(prev => {
      const next = fn(prev);
      const userId = userIdRef.current;
      if (userId) {
        const { added, removed, updated } = diffArrays(prev, next);
        if (added.length) supabase.from('factures_client').insert(added.map(f => factureClientToDb(f, userId)) as any).then();
        if (updated.length) {
          updated.forEach(f => supabase.from('factures_client').update(factureClientToDb(f, userId) as any).eq('id', f.id).then());
        }
        if (removed.length) supabase.from('factures_client').delete().in('id', removed.map(f => f.id)).then();
      }
      return next;
    });
  }, []);

  const updateFacturesFournisseur = useCallback((fn: (prev: FactureFournisseur[]) => FactureFournisseur[]) => {
    setFacturesFournisseur(prev => {
      const next = fn(prev);
      const userId = userIdRef.current;
      if (userId) {
        const { added, removed, updated } = diffArrays(prev, next);
        if (added.length) supabase.from('factures_fournisseur').insert(added.map(f => factureFournisseurToDb(f, userId)) as any).then();
        if (updated.length) {
          updated.forEach(f => supabase.from('factures_fournisseur').update(factureFournisseurToDb(f, userId) as any).eq('id', f.id).then());
        }
        if (removed.length) supabase.from('factures_fournisseur').delete().in('id', removed.map(f => f.id)).then();
      }
      return next;
    });
  }, []);

  /**
   * Attend que la dernière écriture de cet article soit arrivée en base.
   * `updateProduits` écrit en tâche de fond : une relecture « une seconde plus
   * tard » pouvait passer AVANT l'écriture, et annoncer un prix refusé qui
   * s'enregistrait l'instant d'après.
   */
  /* ⚠️ SNLR5, 21/10 : « 8,14 € envoyé, 3,14 € en base ». La relecture partait
     300 ms après le clic et attendait la DERNIÈRE écriture connue — celle de
     l'enregistrement précédent, déjà arrivée, quand la nouvelle n'était pas
     encore partie (22 000 articles à recalculer avant). On attend donc une
     écriture partie DEPUIS le clic (`depuis`), jusqu'à 5 s ; rend `false` si
     aucune n'est partie — l'appelant sait alors qu'il doit écrire lui-même. */
  const attendreEcritureProduit = useCallback(async (id: string, depuis = 0): Promise<boolean> => {
    const limite = Date.now() + 5000;
    for (;;) {
      const e = ecrituresProduits.current.get(id);
      if (e && e.quand >= depuis) { await e.ecriture; return true; }
      if (Date.now() > limite) return false;
      await new Promise(r => setTimeout(r, 100));
    }
  }, []);

  return { clients, fournisseurs, produits, produitsCharges, nbProduits, assurerProduits, devis, numerosLiberes, produitFournisseurs, commandesFournisseur, commandesClient, facturesClient, facturesFournisseur, updateClients, updateFournisseurs, updateProduits, attendreEcritureProduit, relireJumeaux, creerProduits, updateDevis, updateProduitFournisseurs, updateCommandesFournisseur, updateCommandesClient, updateFacturesClient, updateFacturesFournisseur, loading, etatQuota };
}

// ── Entrepôts DB mapping ────────────────────────────────────────────────────

function dbToEntrepot(r: any): Entrepot {
  return {
    id: r.id,
    nom: r.nom,
    adresse: r.adresse || undefined,
    ville: r.ville || undefined,
    codePostal: r.code_postal || undefined,
    notes: r.notes || undefined,
    estDefaut: r.est_defaut ?? false,
    createdAt: r.created_at || '',
  };
}

function entrepotToDb(e: Entrepot, userId: string) {
  return {
    id: e.id,
    user_id: userId,
    nom: e.nom,
    adresse: e.adresse || null,
    ville: e.ville || null,
    code_postal: e.codePostal || null,
    notes: e.notes || null,
    est_defaut: e.estDefaut,
  };
}

function dbToStockEntrepot(r: any): StockEntrepot {
  return {
    produitId: r.produit_id,
    entrepotId: r.entrepot_id,
    stock: Number(r.stock) || 0,
  };
}

export function useEntrepots() {
  const [entrepots, setEntrepots] = useState<Entrepot[]>([]);
  const [stockEntrepots, setStockEntrepots] = useState<StockEntrepot[]>([]);
  const [loading, setLoading] = useState(true);
  const userIdRef = useRef<string | null>(null);

  useEffect(() => {
    async function load() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      userIdRef.current = session.user.id;
      const [eRes, sRes] = await Promise.all([
        supabase.from('entrepots').select('*').order('created_at', { ascending: true }),
        supabase.from('stock_entrepot').select('*'),
      ]);
      if (eRes.data) setEntrepots(eRes.data.map(dbToEntrepot));
      if (sRes.data) setStockEntrepots(sRes.data.map(dbToStockEntrepot));
      setLoading(false);
    }
    load();
  }, []);

  const addEntrepot = useCallback(async (e: Omit<Entrepot, 'id' | 'createdAt'>) => {
    const userId = userIdRef.current;
    if (!userId) return null;
    const newE: Entrepot = { ...e, id: crypto.randomUUID(), createdAt: new Date().toISOString() };
    const { error } = await supabase.from('entrepots').insert(entrepotToDb(newE, userId) as any);
    if (!error) setEntrepots(prev => [...prev, newE]);
    return error ? null : newE;
  }, []);

  const updateEntrepot = useCallback(async (e: Entrepot) => {
    const userId = userIdRef.current;
    if (!userId) return;
    const { error } = await supabase.from('entrepots').update(entrepotToDb(e, userId) as any).eq('id', e.id);
    if (!error) setEntrepots(prev => prev.map(x => x.id === e.id ? e : x));
    return error;
  }, []);

  const deleteEntrepot = useCallback(async (id: string) => {
    const { error } = await supabase.from('entrepots').delete().eq('id', id);
    if (!error) {
      setEntrepots(prev => prev.filter(e => e.id !== id));
      setStockEntrepots(prev => prev.filter(s => s.entrepotId !== id));
    }
    return error;
  }, []);

  const upsertStock = useCallback(async (produitId: string, entrepotId: string, stock: number) => {
    const { error } = await supabase.from('stock_entrepot').upsert(
      { produit_id: produitId, entrepot_id: entrepotId, stock },
      { onConflict: 'produit_id,entrepot_id' }
    );
    if (!error) {
      setStockEntrepots(prev => {
        const exists = prev.find(s => s.produitId === produitId && s.entrepotId === entrepotId);
        if (exists) return prev.map(s => s.produitId === produitId && s.entrepotId === entrepotId ? { ...s, stock } : s);
        return [...prev, { produitId, entrepotId, stock }];
      });
    }
    return error;
  }, []);

  return { entrepots, stockEntrepots, loading, addEntrepot, updateEntrepot, deleteEntrepot, upsertStock };
}

export function generateId() {
  return crypto.randomUUID();
}

export function calculerTotalLigne(ligne: LigneDevis) {
  // Arrondir le prix net unitaire à 2 décimales avant multiplication (cohérent avec l'affichage Net HT)
  const prixNetUnitaire = Math.round(ligne.prixUnitaireHT * (1 - ligne.remise / 100) * 100) / 100;
  const totalHT = Math.round(prixNetUnitaire * ligne.quantite * 100) / 100;
  const totalTVA = Math.round(totalHT * (ligne.tva / 100) * 100) / 100;
  return { totalHT, totalTVA, totalTTC: Math.round((totalHT + totalTVA) * 100) / 100 };
}

/** Ligne « Pour mémoire » : montant affiché, jamais compté (`LigneDevis.pourMemoire`). */
export function estPourMemoire(l: Pick<LigneDevis, 'type' | 'pourMemoire'>): boolean {
  return !!l.pourMemoire && (!l.type || l.type === 'ligne');
}

/** Montant HT des lignes « Pour mémoire », hors totaux — pour l'annoncer sous le total. */
export function totalPourMemoire(lignes: LigneDevis[]): number {
  return lignes.filter(estPourMemoire).reduce((s, l) => s + calculerTotalLigne(l).totalHT, 0);
}

export function calculerTotalDevis(lignes: LigneDevis[], fraisPortHT = 0, fraisPortTVA = 20) {
  const lignesTotal = lignes.reduce((acc, l) => {
    if (estPourMemoire(l)) return acc;
    const { totalHT, totalTVA, totalTTC } = calculerTotalLigne(l);
    return { totalHT: acc.totalHT + totalHT, totalTVA: acc.totalTVA + totalTVA, totalTTC: acc.totalTTC + totalTTC };
  }, { totalHT: 0, totalTVA: 0, totalTTC: 0 });
  const portTVA = fraisPortHT * (fraisPortTVA / 100);
  return {
    totalHT: lignesTotal.totalHT + fraisPortHT,
    totalTVA: lignesTotal.totalTVA + portTVA,
    totalTTC: lignesTotal.totalTTC + fraisPortHT + portTVA,
    fraisPortTTC: fraisPortHT + portTVA,
  };
}

export function formatMontant(n: number) {
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(n);
}

export function formatDate(d: string) {
  return new Date(d).toLocaleDateString('fr-FR');
}

/**
 * Formate une Date locale en "YYYY-MM-DD" sans décalage UTC.
 * Utiliser à la place de .toISOString().split('T')[0] pour éviter le bug J-1 en France (UTC+1/+2).
 */
export function formatDateISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Calcule la date d'échéance de paiement selon le délai de règlement fournisseur.
 * Formats acceptés : "Comptant", "30j", "30j net", "45j FDM", "60 jours", "30"
 * FDM = Fin Du Mois : on va au dernier jour du mois de la date de base, puis on ajoute les jours.
 */
export function calculerDateEcheance(dateBase: string, delaiReglement: string): Date {
  // Parse YYYY-MM-DD en LOCAL (pas UTC) pour éviter le décalage timezone
  const [y, mo, da] = dateBase.split('-').map(Number);
  const base = new Date(y, (mo || 1) - 1, da || 1);

  if (!delaiReglement || delaiReglement.toLowerCase() === 'comptant') return base;

  // Formats acceptés : "45j FDM", "30j net", "30j", "60 jours", "30", "45 FDM"
  const match = delaiReglement.match(/^(\d+)\s*(?:j(?:ours?)?)?\s*(FDM|net)?$/i)
              ?? delaiReglement.match(/^(\d+)\s*(FDM)/i);
  if (!match) return base;

  const jours = parseInt(match[1]);
  const fdm = (match[2] || '').toUpperCase() === 'FDM';

  if (fdm) {
    // Fin du mois courant + jours
    const finMois = new Date(base.getFullYear(), base.getMonth() + 1, 0); // dernier jour du mois
    finMois.setDate(finMois.getDate() + jours);
    return finMois;
  }
  const result = new Date(base);
  result.setDate(result.getDate() + jours);
  return result;
}

// ── Barème standard Isosign (conditions de vente) ────────────────────────────

export const LS_STANDARD_BAREME_KEY = 'crm_transport_standard';

export interface StandardTranche {
  min: number;
  max: number | null;  // null = illimité
  prix: number;
}

export interface StandardBareme {
  tranches: StandardTranche[];
  seuilFranco: number;
  hayon: number;
  relivraison: number;
}

export const DEFAULT_STANDARD_BAREME: StandardBareme = {
  tranches: [
    { min: 1,   max: 25,  prix: 51  },
    { min: 26,  max: 100, prix: 87  },
    { min: 101, max: 700, prix: 178 },
    { min: 701, max: null, prix: 235 },
  ],
  seuilFranco: 2700,
  hayon: 12,
  relivraison: 75,
};

export function getStandardBareme(): StandardBareme {
  try {
    const saved = localStorage.getItem(LS_STANDARD_BAREME_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as StandardBareme;
      if (parsed.tranches?.length > 0) return parsed;
    }
  } catch { /* ignore */ }
  return DEFAULT_STANDARD_BAREME;
}

export function saveStandardBareme(b: StandardBareme): void {
  localStorage.setItem(LS_STANDARD_BAREME_KEY, JSON.stringify(b));
}

export function calculerFraisPort(poidsKg: number, hasGranulat: boolean): number | null {
  if (poidsKg <= 0) return 0;
  if (poidsKg > 2000) {
    return hasGranulat ? null : 0;
  }
  const { tranches } = getStandardBareme();
  const tranche = tranches.find(t => t.max === null || poidsKg <= t.max);
  return tranche ? tranche.prix : null;
}

// ---- Barèmes transport par paliers de poids ----

export type TransporteurType = 'standard' | 'ups' | 'messagerie' | 'gls';

export interface BaremePalier {
  min: number;
  max: number;
  prix: number | null;
}

export const BAREME_UPS: BaremePalier[] = [
  { min: 0, max: 1, prix: 8.50 },
  { min: 1, max: 2, prix: 9.50 },
  { min: 2, max: 3, prix: 10.50 },
  { min: 3, max: 5, prix: 12.00 },
  { min: 5, max: 10, prix: 15.00 },
  { min: 10, max: 15, prix: 19.00 },
  { min: 15, max: 20, prix: 23.00 },
  { min: 20, max: 25, prix: 28.00 },
  { min: 25, max: 30, prix: 33.00 },
  { min: 30, max: 40, prix: 42.00 },
  { min: 40, max: 50, prix: 52.00 },
  { min: 50, max: 70, prix: 68.00 },
  { min: 70, max: 100, prix: 95.00 },
  { min: 100, max: 150, prix: 135.00 },
  { min: 150, max: 200, prix: 175.00 },
  { min: 200, max: 300, prix: 250.00 },
  { min: 300, max: 500, prix: 380.00 },
  { min: 500, max: 1000, prix: 650.00 },
  { min: 1000, max: Infinity, prix: null },
];

export const BAREME_MESSAGERIE: BaremePalier[] = [
  { min: 0, max: 1, prix: 7.00 },
  { min: 1, max: 2, prix: 8.00 },
  { min: 2, max: 3, prix: 9.00 },
  { min: 3, max: 5, prix: 10.50 },
  { min: 5, max: 10, prix: 13.00 },
  { min: 10, max: 15, prix: 16.50 },
  { min: 15, max: 20, prix: 20.00 },
  { min: 20, max: 25, prix: 24.00 },
  { min: 25, max: 30, prix: 28.50 },
  { min: 30, max: 40, prix: 36.00 },
  { min: 40, max: 50, prix: 45.00 },
  { min: 50, max: 70, prix: 58.00 },
  { min: 70, max: 100, prix: 82.00 },
  { min: 100, max: 150, prix: 115.00 },
  { min: 150, max: 200, prix: 150.00 },
  { min: 200, max: 300, prix: 215.00 },
  { min: 300, max: 500, prix: 330.00 },
  { min: 500, max: 1000, prix: 560.00 },
  { min: 1000, max: Infinity, prix: null },
];

export const BAREME_GLS: BaremePalier[] = [
  { min: 0, max: 1, prix: 9.00 },
  { min: 1, max: 2, prix: 10.00 },
  { min: 2, max: 3, prix: 11.00 },
  { min: 3, max: 5, prix: 13.00 },
  { min: 5, max: 10, prix: 16.00 },
  { min: 10, max: 15, prix: 20.00 },
  { min: 15, max: 20, prix: 24.50 },
  { min: 20, max: 25, prix: 29.50 },
  { min: 25, max: 30, prix: 35.00 },
  { min: 30, max: 40, prix: 44.00 },
  { min: 40, max: 50, prix: 55.00 },
  { min: 50, max: 70, prix: 72.00 },
  { min: 70, max: 100, prix: 100.00 },
  { min: 100, max: 150, prix: 142.00 },
  { min: 150, max: 200, prix: 185.00 },
  { min: 200, max: 300, prix: 265.00 },
  { min: 300, max: 500, prix: 400.00 },
  { min: 500, max: 1000, prix: 690.00 },
  { min: 1000, max: Infinity, prix: null },
];

export const BAREMES_TRANSPORT: Record<Exclude<TransporteurType, 'standard'>, { label: string; bareme: BaremePalier[]; coeffDefaut: number; coeffExpressDefaut: number }> = {
  ups: { label: 'UPS', bareme: BAREME_UPS, coeffDefaut: 1.4, coeffExpressDefaut: 1.8 },
  messagerie: { label: 'Messagerie', bareme: BAREME_MESSAGERIE, coeffDefaut: 1.4, coeffExpressDefaut: 1.6 },
  gls: { label: 'Affrètement GLS', bareme: BAREME_GLS, coeffDefaut: 1.4, coeffExpressDefaut: 1.7 },
};

export function calculerFraisPortBareme(bareme: BaremePalier[], poidsKg: number, nbColis: number = 1): { prix: number | null; palier: string } {
  if (poidsKg <= 0) return { prix: 0, palier: '0 kg' };
  
  const poidsBrut = nbColis > 1 ? poidsKg / nbColis : poidsKg;
  
  const palier = bareme.find(b => poidsBrut > b.min && poidsBrut <= b.max);
  if (!palier) return { prix: null, palier: `>${bareme[bareme.length - 2].max} kg` };
  
  if (palier.prix === null) return { prix: null, palier: `>${bareme[bareme.length - 2].max} kg` };
  
  const prixTotal = palier.prix * nbColis;
  return { prix: prixTotal, palier: `${palier.min}-${palier.max === Infinity ? '∞' : palier.max} kg` };
}

export function calculerFraisPortUPS(poidsKg: number, nbColis: number = 1) {
  return calculerFraisPortBareme(BAREME_UPS, poidsKg, nbColis);
}

/**
 * Calcule le fournisseur prioritaire pour un produit basé sur le coût global
 * (prix d'achat + transport ramené à la quantité commandée)
 */
export function calculerFournisseurPrioritaire(
  produitId: string,
  qteCommande: number,
  produitFournisseurs: ProduitFournisseur[],
  fournisseurs: Fournisseur[]
): ProduitFournisseur | null {
  const pfs = produitFournisseurs.filter(pf => pf.produitId === produitId);
  if (pfs.length === 0) return null;
  if (pfs.length === 1) return pfs[0];

  // Si un fournisseur est épinglé manuellement, il prime sur le calcul auto
  const pinned = pfs.find(pf => pf.estPrioritaire);
  if (pinned) return pinned;

  let best: ProduitFournisseur | null = null;
  let bestCost = Infinity;

  for (const pf of pfs) {
    const fourn = fournisseurs.find(f => f.id === pf.fournisseurId);
    if (!fourn) continue;

    const qte = Math.max(qteCommande, pf.conditionnementMin);
    const prixEffectif = getPfPrixPourQuantite(pf, qte);
    const totalAchat = prixEffectif * qte;
    // Transport : utilise les paliers port si définis, sinon franco/coût standard
    const transport = getPfTransportPourMontant(pf, fourn, totalAchat);
    const coutGlobal = totalAchat + transport;
    const coutUnitaire = coutGlobal / qte;

    if (coutUnitaire < bestCost) {
      bestCost = coutUnitaire;
      best = pf;
    }
  }

  return best;
}

/**
 * Retourne les prix (achat, revendeur, public) applicables à une quantité donnée,
 * en tenant compte des paliers définis sur le produit.
 * Si pas de palier, retourne les prix de base du produit.
 */
/** m² couverts par une unité de vente, pour un article dont la consommation se compte en m² (toile de verre…). `null` sinon. */
export function couvertureM2(p?: Pick<Produit, 'consoUnite' | 'surfaceUniteM2'> | null): number | null {
  return p?.consoUnite === 'm2' && p.surfaceUniteM2 && p.surfaceUniteM2 > 0 ? p.surfaceUniteM2 : null;
}

/**
 * Ce que mesure la surface d'un devis : des m² (sol, mur) ou des mètres
 * linéaires (joint, bande, solin). Au ml, la quantité d'une ligne se calcule
 * avec `Produit.consommationMl` (kg/ml) ; un article qui n'en porte pas n'est
 * pas calculé — on ne convertit jamais des kg/m² en kg/ml, il faudrait
 * deviner une largeur.
 */
export type UniteSurface = 'm2' | 'ml';

/** Unité d'une ligne : la sienne, sinon celle du devis. */
export function uniteDeLigne(l: Pick<LigneDevis, 'uniteSurface'>, uniteDevis?: UniteSurface): UniteSurface {
  return l.uniteSurface ?? uniteDevis ?? 'm2';
}

/**
 * Surface d'une ligne : la sienne, sinon la surface globale — mais seulement
 * si la ligne est dans l'unité du devis : des m² ne chiffrent pas un joint au ml.
 */
export function surfaceDeLigne(
  l: Pick<LigneDevis, 'surfaceM2' | 'uniteSurface'>,
  surfaceGlobale: number,
  uniteDevis?: UniteSurface,
): number {
  if (l.surfaceM2) return l.surfaceM2;
  return uniteDeLigne(l, uniteDevis) === (uniteDevis ?? 'm2') ? surfaceGlobale || 0 : 0;
}

/** Conso retouchée d'une ligne dans une unité donnée (kg/m² ou kg/ml), `undefined` = celle de la fiche. */
export function consoDeLigne(l: Pick<LigneDevis, 'consommation' | 'consommationMl'>, unite: UniteSurface): number | undefined {
  return unite === 'ml' ? l.consommationMl : l.consommation;
}

/**
 * Passe un devis en m² ou en ml. Les lignes qui ont leur propre unité ne
 * bougent pas. `garderValeurs` : l'utilisateur déclare que les consos
 * affichées étaient DÉJÀ dans la nouvelle unité (0,28 « kg/m² » qui sont en
 * fait des kg/ml) — elles sont reprises telles quelles, celle de la ligne ou à
 * défaut celle de la fiche, et les quantités ne changent pas. Sans lui, rien
 * n'est converti : la conso de la nouvelle unité s'applique (on ne devine
 * jamais une largeur pour passer des kg/m² aux kg/ml).
 */
export function changerUniteDevis(
  d: Devis,
  u: UniteSurface,
  garderValeurs: boolean,
  parId: (id: string) => Produit | undefined,
): Devis {
  const ancienne = d.uniteSurface ?? 'm2';
  if (u === ancienne) return d;
  const lignes = !garderValeurs ? d.lignes : d.lignes.map(l => {
    if (l.uniteSurface || (l.type && l.type !== 'ligne')) return l;
    const p = l.produitId ? parId(l.produitId) : undefined;
    const valeur = consoDeLigne(l, ancienne) ?? consoFiche(p, ancienne);
    if (valeur == null || consoDeLigne(l, u) != null) return l;
    return u === 'ml' ? { ...l, consommationMl: valeur } : { ...l, consommation: valeur };
  });
  return { ...d, uniteSurface: u, lignes };
}

/** « m² » ou « ml », pour les libellés. */
export function libelleSurface(u?: UniteSurface): string {
  return u === 'ml' ? 'ml' : 'm²';
}

/** Consommation de la fiche dans l'unité du devis : kg/m² (ou m²/m²), ou kg/ml. */
export function consoFiche(
  p: Pick<Produit, 'consommation' | 'consommationMl'> | null | undefined,
  unite?: UniteSurface,
): number | undefined {
  return unite === 'ml' ? p?.consommationMl : p?.consommation;
}

/**
 * Consommation à retenir pour chiffrer une ligne à la surface, ou `null` si
 * l'article ne s'y prête pas. En kg/m² il faut un poids et une conso ; en m²,
 * la couverture de l'unité suffit et une conso absente ou nulle vaut 1 m²/m².
 * Au ml (`unite` = 'ml') : un poids et une conso en kg/ml, la couverture en m²
 * n'a plus de sens.
 */
export function consoPourSurface(
  p: Pick<Produit, 'consoUnite' | 'surfaceUniteM2' | 'consommation' | 'consommationMl' | 'poids'> | null | undefined,
  consoLigne?: number,
  unite?: UniteSurface,
): number | null {
  if (!p) return null;
  if (unite === 'ml') {
    const cMl = consoLigne ?? p.consommationMl;
    return p.poids && p.poids > 0 && cMl != null && cMl > 0 ? cMl : null;
  }
  const c = consoLigne ?? p.consommation;
  if (couvertureM2(p)) return c && c > 0 ? c : 1;
  return p.poids && p.poids > 0 && c != null && c > 0 ? c : null;
}

/** Coût d'achat des composants « forfait par commande » d'un article (une fois par commande). */
export function forfaitAchatCommande(p: Pick<Produit, 'composants'>, parId: (id: string) => Produit | undefined): number {
  return (p.composants || []).reduce((s, c) => {
    if (!c.forfaitCommande) return s;
    if (c.prixAchatManuel != null) return s + c.prixAchatManuel;
    const cp = parId(c.produitId);
    return s + (cp ? cp.prixAchat * c.quantite : 0);
  }, 0);
}

/**
 * Forfait par commande à ajouter au coût d'achat d'UNE ligne de devis : porté par
 * la première ligne de l'article seulement (un article sur deux lignes ne facture
 * pas son forfait deux fois), et jamais quand le coût d'achat de la ligne a été
 * saisi à la main.
 */
export function forfaitCommandeLigne(
  l: Pick<LigneDevis, 'id' | 'produitId' | 'type' | 'prixAchatLigne'>,
  lignes: Pick<LigneDevis, 'id' | 'produitId' | 'type'>[],
  parId: (id: string) => Produit | undefined,
): number {
  if (!l.produitId || (l.type && l.type !== 'ligne') || l.prixAchatLigne != null) return 0;
  const premiere = lignes.find(x => x.produitId === l.produitId && (!x.type || x.type === 'ligne'));
  if (premiere?.id !== l.id) return 0;
  const p = parId(l.produitId);
  return p ? forfaitAchatCommande(p, parId) : 0;
}

export function getPrixPourQuantite(
  produit: Produit,
  quantite: number
): { prixAchat: number; prixRevendeur: number; prixHT: number } {
  if (!produit.paliersPrix || produit.paliersPrix.length === 0) {
    return { prixAchat: produit.prixAchat, prixRevendeur: produit.prixRevendeur, prixHT: produit.prixHT };
  }
  // Tri décroissant par qteMin, on prend le premier palier atteint
  const sorted = [...produit.paliersPrix].sort((a, b) => b.qteMin - a.qteMin);
  const palier = sorted.find(p => quantite >= p.qteMin);
  if (!palier) {
    // En-dessous de tous les paliers → prix de base
    return { prixAchat: produit.prixAchat, prixRevendeur: produit.prixRevendeur, prixHT: produit.prixHT };
  }
  return { prixAchat: palier.prixAchat, prixRevendeur: palier.prixRevendeur, prixHT: palier.prixHT };
}