/**
 * Pochoirs ALU BRUT 1,5 mm découpés par AFC COMMUNICATION (tarif du 30/11/2026).
 *
 * Une demande de pochoirs se chiffre au m² HORS-TOUT, fond tournant compris,
 * sur le m² TOTAL de la commande — et la commande n'est faisable que si le
 * dessin respecte la découpe d'AFC. Ce module dit, pochoir par pochoir, le
 * format à fabriquer, ce qui coince et comment l'arranger, puis le coût AFC et
 * le prix de vente. Il ne dessine pas le motif : il en donne le cadre coté.
 *
 * Règles AFC (mail du 30/11/2026) :
 *  - fraisage Ø 4 mm → rayon minimal de 2 mm aux angles intérieurs ; pattes de
 *    raccord de 10 mm minimum ; les motifs trop fins ne sont pas réalisables ;
 *  - plaques brutes de 300 × 200 cm : hors-tout multiples de 100 cm plutôt que
 *    105 ou 110 cm, ou pochoirs regroupés ;
 *  - messagerie jusqu'à 80 × 120 cm d'un seul tenant ; au-delà, solution plus
 *    coûteuse jamais testée → la pièce se découpe, ou AFC confirme.
 * Fond tournant : 100 mm autour du motif (règle du 30/11/2026), modifiable.
 *
 * ⚠️ **LE TARIF SE LIT SUR LA FICHE POCHOIRALU**, jamais ici : paliers d'achat
 * au m² (`paliersPrix`) et forfait FT par commande (composant
 * `forfaitCommande`, FTPOCHOIRAFC). Un tarif recopié dans le code divergerait
 * de la fiche au premier changement de prix.
 *
 * Vente (règle du 30/11/2026) : coût de revient = achat AFC + FT (+ maquette)
 * ; prix revendeur = coût de revient × 1,67 ; prix public = revendeur ÷
 * (1 − remise revendeur de la fiche, 30 %).
 * Port (même règle) : 50 € d'achat en Île-de-France, 90 € ailleurs, revendu
 * × 1,34 — en frais de port du devis, coût d'achat saisi (`portAchatManuel`).
 */
import {
  designationProduit, forfaitAchatCommande, getPrixPourQuantite,
  type Client, type LigneDevis, type Produit,
} from './store';
import { prixClientDeProduit } from './memoirePrix';

export const REF_POCHOIR_ALU = 'POCHOIRALU';
/** Bordure autour du motif, en mm (règle du 30/11/2026). */
export const FOND_TOURNANT_MM = 100;
/** Plaque brute AFC, en cm. */
export const PLAQUE_CM = { l: 300, h: 200 } as const;
/** Plus grande pièce d'un seul tenant en messagerie, en cm. */
export const MAX_MESSAGERIE_CM = { grand: 120, petit: 80 } as const;
/** Forfait maquette AFC par dossier, si nécessaire. */
export const MAQUETTE_AFC = 50;
/** Prix revendeur = coût de revient × 1,67 (règle du 30/11/2026). */
export const COEF_REVENDEUR_POCHOIR = 1.67;
/** Surface minimale facturée par AFC (MOQ). */
export const MOQ_M2 = 1;

/**
 * Port d'une commande AFC, à l'ACHAT (règle du 30/11/2026) : 50 € en
 * Île-de-France, 90 € ailleurs en France. Revendu × 1,34.
 */
export type ZonePort = 'idf' | 'france';
export const PORT_AFC: Record<ZonePort, number> = { idf: 50, france: 90 };
export const COEF_VENTE_PORT = 1.34;
const DEPARTEMENTS_IDF = new Set(['75', '77', '78', '91', '92', '93', '94', '95']);

/** Zone de port d'un code postal ; rien quand il n'est pas lisible. */
export function zonePortDe(codePostal?: string | null): ZonePort | undefined {
  const cp = (codePostal || '').replace(/\s+/g, '');
  if (!/^\d{5}$/.test(cp)) return undefined;
  return DEPARTEMENTS_IDF.has(cp.slice(0, 2)) ? 'idf' : 'france';
}

/** Les contraintes de découpe à rappeler sur chaque dessin. */
export const CONTRAINTES_DECOUPE = [
  'Angles intérieurs : rayon de 2 mm minimum (fraise Ø 4 mm)',
  'Pattes de raccord : 10 mm minimum',
  'Pas de détail plus fin que la fraise (traits, lettres, pointes < 4 mm)',
] as const;

const r2 = (n: number) => Math.round(n * 100) / 100;

export interface PochoirSaisi {
  id: string;
  designation: string;
  /** Dimensions du MOTIF (dessin à découper), en cm. */
  largeur: number;
  hauteur: number;
  quantite: number;
  /** Vignette du motif, quand il vient du catalogue de pochoirs. */
  image?: string;
  /** Découper en pièces transportables quand le hors-tout dépasse 80 × 120. */
  decouper?: boolean;
}

export interface Decoupe {
  /** Pièces en largeur × en hauteur. */
  nx: number;
  ny: number;
  /** Dimensions d'une pièce, en cm. */
  l: number;
  h: number;
}

export interface PochoirCalcule extends PochoirSaisi {
  /** Format hors-tout (fond tournant compris), en cm. */
  htL: number;
  htH: number;
  /** m² hors-tout d'un pochoir, et de la ligne. */
  m2Unitaire: number;
  m2Ligne: number;
  /** Le hors-tout passe en messagerie d'un seul tenant. */
  messagerie: boolean;
  /** Découpe retenue (1 × 1 si la pièce passe telle quelle). */
  decoupe: Decoupe;
  /** Motif à proposer pour tomber sur un hors-tout multiple de 100 cm. */
  motifConseille?: { largeur: number; hauteur: number };
  alertes: string[];
}

/** Tient en messagerie d'un seul tenant, dans un sens ou dans l'autre. */
export function passeMessagerie(l: number, h: number): boolean {
  const { grand, petit } = MAX_MESSAGERIE_CM;
  return (l <= grand && h <= petit) || (l <= petit && h <= grand);
}

/**
 * La découpe d'un hors-tout en pièces de 80 × 120 cm au plus : le moins de
 * pièces, pièces égales. 1 × 1 si le format passe déjà.
 */
export function decouperPieces(l: number, h: number): Decoupe {
  if (passeMessagerie(l, h)) return { nx: 1, ny: 1, l, h };
  const { grand, petit } = MAX_MESSAGERIE_CM;
  const a = { nx: Math.ceil(l / grand), ny: Math.ceil(h / petit) };
  const b = { nx: Math.ceil(l / petit), ny: Math.ceil(h / grand) };
  const c = a.nx * a.ny <= b.nx * b.ny ? a : b;
  return { ...c, l: r2(l / c.nx), h: r2(h / c.ny) };
}

/**
 * Une cote hors-tout qui dépasse de peu un multiple de 100 cm (105, 110) gâche
 * une bande de plaque : on propose la cote ronde du dessous. Rien sous 100 cm.
 */
export function coteConseillee(cote: number): number | undefined {
  if (!(cote > 100)) return undefined;
  const rond = Math.floor(cote / 100) * 100;
  const exces = cote - rond;
  return exces > 0 && exces <= 10 ? rond : undefined;
}

/** Le pochoir tel qu'il sera fabriqué, avec ce qui coince. */
export function calculerPochoir(p: PochoirSaisi, fondTournantMm = FOND_TOURNANT_MM): PochoirCalcule {
  const bord = (2 * Math.max(fondTournantMm, 0)) / 10;
  const largeur = Math.max(p.largeur || 0, 0);
  const hauteur = Math.max(p.hauteur || 0, 0);
  const quantite = Math.max(Math.round(p.quantite || 0), 0);
  const htL = r2(largeur + bord);
  const htH = r2(hauteur + bord);
  const m2Unitaire = (htL * htH) / 10000;
  const messagerie = passeMessagerie(htL, htH);
  const decouper = p.decouper ?? true;
  const decoupe = !messagerie && decouper ? decouperPieces(htL, htH) : { nx: 1, ny: 1, l: htL, h: htH };
  const alertes: string[] = [];

  if (!(largeur > 0) || !(hauteur > 0)) alertes.push('Dimensions du motif à saisir.');
  if (!messagerie) {
    alertes.push(decouper
      ? `Hors-tout ${htL} × ${htH} cm au-delà de 80 × 120 : découpé en ${decoupe.nx * decoupe.ny} pièces de ${decoupe.l} × ${decoupe.h} cm (raccords entre pièces à valider avec AFC).`
      : `Hors-tout ${htL} × ${htH} cm au-delà de 80 × 120 d'un seul tenant : transport hors messagerie, plus coûteux et jamais testé — à faire confirmer par AFC.`);
  }
  const { l: W, h: H } = PLAQUE_CM;
  if (!((decoupe.l <= W && decoupe.h <= H) || (decoupe.l <= H && decoupe.h <= W))) {
    alertes.push(`Plus grand que la plaque brute de ${W} × ${H} cm : à découper.`);
  }

  const cL = coteConseillee(htL);
  const cH = coteConseillee(htH);
  let motifConseille: PochoirCalcule['motifConseille'];
  if (cL !== undefined || cH !== undefined) {
    motifConseille = {
      largeur: cL !== undefined ? r2(cL - bord) : largeur,
      hauteur: cH !== undefined ? r2(cH - bord) : hauteur,
    };
    alertes.push(`Hors-tout ${htL} × ${htH} cm : AFC préfère des multiples de 100 cm — motif de ${motifConseille.largeur} × ${motifConseille.hauteur} cm pour un hors-tout de ${cL ?? htL} × ${cH ?? htH} cm.`);
  }

  return {
    ...p, largeur, hauteur, quantite, decouper,
    htL, htH, m2Unitaire, m2Ligne: m2Unitaire * quantite,
    messagerie, decoupe, motifConseille, alertes,
  };
}

/* ── Placement sur les plaques ───────────────────────────────────────────── */

export interface PiecePlacee {
  /** Pochoir d'origine et numéro de la pièce (1 à n). */
  pochoirId: string;
  libelle: string;
  x: number;
  y: number;
  l: number;
  h: number;
  tournee: boolean;
}

export interface Plaque {
  pieces: PiecePlacee[];
  /** Part de la plaque occupée (0–1). */
  remplissage: number;
}

/**
 * Placement INDICATIF des pièces sur des plaques de 300 × 200 cm, par rangées
 * (la plus haute d'abord, chaque pièce tournée si cela l'aide). AFC fait son
 * propre calepinage : ceci montre seulement si la commande perd de la matière.
 */
export function placerSurPlaques(pochoirs: PochoirCalcule[]): Plaque[] {
  const W = PLAQUE_CM.l, H = PLAQUE_CM.h;
  type P = { pochoirId: string; libelle: string; l: number; h: number };
  const pieces: P[] = [];
  for (const p of pochoirs) {
    if (!(p.decoupe.l > 0) || !(p.decoupe.h > 0)) continue;
    const n = p.decoupe.nx * p.decoupe.ny;
    for (let q = 0; q < p.quantite; q++) {
      for (let i = 0; i < n; i++) {
        pieces.push({ pochoirId: p.id, libelle: n > 1 ? `${p.designation} (${i + 1}/${n})` : p.designation, l: p.decoupe.l, h: p.decoupe.h });
      }
    }
  }
  /* À plat (le grand côté en largeur), les plus hautes d'abord. */
  const aPlat = pieces.map(p => (p.l >= p.h ? { ...p, tournee: false } : { ...p, l: p.h, h: p.l, tournee: true }))
    .sort((a, b) => b.h - a.h || b.l - a.l);

  type Rangee = { y: number; h: number; x: number };
  type Pl = { pieces: PiecePlacee[]; rangees: Rangee[]; bas: number };
  const plaques: Pl[] = [];
  for (const p of aPlat) {
    let pose = false;
    const essais = [{ l: p.l, h: p.h, t: p.tournee }, { l: p.h, h: p.l, t: !p.tournee }];
    for (const pl of plaques) {
      for (const r of pl.rangees) {
        const e = essais.find(e => e.h <= r.h + 1e-9 && r.x + e.l <= W + 1e-9);
        if (e) {
          pl.pieces.push({ pochoirId: p.pochoirId, libelle: p.libelle, x: r.x, y: r.y, l: e.l, h: e.h, tournee: e.t });
          r.x += e.l;
          pose = true;
          break;
        }
      }
      if (pose) break;
      const e = essais.find(e => pl.bas + e.h <= H + 1e-9 && e.l <= W + 1e-9);
      if (e) {
        pl.rangees.push({ y: pl.bas, h: e.h, x: e.l });
        pl.pieces.push({ pochoirId: p.pochoirId, libelle: p.libelle, x: 0, y: pl.bas, l: e.l, h: e.h, tournee: e.t });
        pl.bas += e.h;
        pose = true;
        break;
      }
    }
    if (!pose) {
      const e = essais.find(e => e.l <= W + 1e-9 && e.h <= H + 1e-9);
      if (!e) continue; // plus grand que la plaque : signalé par `calculerPochoir`
      plaques.push({
        pieces: [{ pochoirId: p.pochoirId, libelle: p.libelle, x: 0, y: 0, l: e.l, h: e.h, tournee: e.t }],
        rangees: [{ y: 0, h: e.h, x: e.l }],
        bas: e.h,
      });
    }
  }
  return plaques.map(pl => ({
    pieces: pl.pieces,
    remplissage: pl.pieces.reduce((s, x) => s + x.l * x.h, 0) / (W * H),
  }));
}

/* ── Le chiffrage ────────────────────────────────────────────────────────── */

export interface TarifPochoir {
  /** Prix d'achat AFC au m² pour une surface facturée donnée. */
  achatM2: (m2: number) => number;
  /** Forfait FT par commande. */
  ft: number;
  /** Remise revendeur de la fiche (%) : public = revendeur ÷ (1 − remise). */
  remise: number;
}

/** Le tarif de la fiche POCHOIRALU : paliers d'achat et forfait par commande. */
export function tarifDepuisFiche(fiche: Produit, produits: Produit[]): TarifPochoir {
  return {
    achatM2: m2 => getPrixPourQuantite(fiche, m2).prixAchat,
    ft: forfaitAchatCommande(fiche, id => produits.find(p => p.id === id)),
    remise: Number.isFinite(fiche.remiseRevendeur) ? fiche.remiseRevendeur : 30,
  };
}

export interface ChiffragePochoirs {
  pochoirs: PochoirCalcule[];
  m2Total: number;
  /** Surface facturée : le total, au moins le minimum d'AFC. */
  m2Facture: number;
  achatM2: number;
  /** Coûts AFC. */
  coutMatiere: number;
  ft: number;
  maquette: number;
  coutAfc: number;
  /** Prix de vente des pochoirs (sans la maquette), au m² et au total. */
  revendeurM2: number;
  publicM2: number;
  revendeurPochoirs: number;
  publicPochoirs: number;
  /** Prix de vente de la maquette. */
  revendeurMaquette: number;
  publicMaquette: number;
  /** Port : achat AFC selon la zone, vente × 1,34 (le même pour tous les clients). */
  portAchat: number;
  portVente: number;
  revendeurTotal: number;
  publicTotal: number;
}

export function chiffrerPochoirs(
  saisis: PochoirSaisi[],
  tarif: TarifPochoir,
  opts: { fondTournantMm?: number; maquette?: boolean; zonePort?: ZonePort | null } = {},
): ChiffragePochoirs {
  const pochoirs = saisis.map(p => calculerPochoir(p, opts.fondTournantMm ?? FOND_TOURNANT_MM));
  const m2Total = r2(pochoirs.reduce((s, p) => s + p.m2Ligne, 0));
  const m2Facture = m2Total > 0 ? Math.max(MOQ_M2, m2Total) : 0;
  const achatM2 = m2Facture > 0 ? tarif.achatM2(m2Facture) : 0;
  const coutMatiere = r2(achatM2 * m2Facture);
  const ft = m2Facture > 0 ? tarif.ft : 0;
  const maquette = opts.maquette && m2Facture > 0 ? MAQUETTE_AFC : 0;
  const coutAfc = r2(coutMatiere + ft + maquette);
  const versPublic = (x: number) => (tarif.remise < 100 ? r2(x / (1 - tarif.remise / 100)) : x);
  const revendeurM2 = m2Facture > 0 ? r2((coutMatiere + ft) * COEF_REVENDEUR_POCHOIR / m2Facture) : 0;
  const publicM2 = versPublic(revendeurM2);
  const revendeurPochoirs = r2(revendeurM2 * m2Facture);
  const publicPochoirs = r2(publicM2 * m2Facture);
  const revendeurMaquette = r2(maquette * COEF_REVENDEUR_POCHOIR);
  const publicMaquette = versPublic(revendeurMaquette);
  const portAchat = opts.zonePort && m2Facture > 0 ? PORT_AFC[opts.zonePort] : 0;
  const portVente = r2(portAchat * COEF_VENTE_PORT);
  return {
    pochoirs, m2Total, m2Facture, achatM2, coutMatiere, ft, maquette,
    coutAfc: r2(coutAfc + portAchat),
    revendeurM2, publicM2, revendeurPochoirs, publicPochoirs,
    revendeurMaquette, publicMaquette, portAchat, portVente,
    revendeurTotal: r2(revendeurPochoirs + revendeurMaquette + portVente),
    publicTotal: r2(publicPochoirs + publicMaquette + portVente),
  };
}

/* ── Le devis ────────────────────────────────────────────────────────────── */

const nf = (n: number) => n.toLocaleString('fr-FR', { maximumFractionDigits: 2 });

/** Le détail des pochoirs, imprimé sous la ligne du devis. */
export function notePochoirs(c: ChiffragePochoirs, fondTournantMm = FOND_TOURNANT_MM): string {
  const l = c.pochoirs.filter(p => p.quantite > 0 && p.m2Unitaire > 0).map(p => {
    const pieces = p.decoupe.nx * p.decoupe.ny;
    return `• ${p.quantite} × ${p.designation} : motif ${nf(p.largeur)} × ${nf(p.hauteur)} cm, hors-tout ${nf(p.htL)} × ${nf(p.htH)} cm`
      + (pieces > 1 ? ` en ${pieces} pièces de ${nf(p.decoupe.l)} × ${nf(p.decoupe.h)} cm` : '')
      + ` (${nf(p.m2Ligne)} m²)`;
  });
  l.push(`Pochoirs alu brut 1,5 mm, fond tournant de ${nf(fondTournantMm / 10)} cm compris. Surface hors-tout : ${nf(c.m2Total)} m²`
    + (c.m2Facture > c.m2Total ? ` — minimum facturé ${nf(c.m2Facture)} m²` : '') + '.');
  return l.join('\n');
}

/**
 * Les lignes du devis : POCHOIRALU au m² facturé, au prix du client — prix
 * convenu sur sa fiche, sinon revendeur s'il l'est, sinon public — et la
 * maquette en ligne libre, son coût AFC en prix d'achat. Le coût du devis
 * compte l'achat au palier et le FT par le forfait de la fiche.
 */
export function lignesDevisPochoirs(
  c: ChiffragePochoirs,
  fiche: Produit,
  client: Client | null | undefined,
  genererId: () => string,
  fondTournantMm = FOND_TOURNANT_MM,
): LigneDevis[] {
  if (!(c.m2Facture > 0)) return [];
  const convenu = prixClientDeProduit(client?.id, fiche);
  const revendeur = !!client?.estRevendeur;
  const lignes: LigneDevis[] = [{
    id: genererId(),
    produitId: fiche.id,
    description: designationProduit(fiche),
    quantite: c.m2Facture,
    unite: fiche.unite || 'm²',
    prixUnitaireHT: convenu ? convenu.prix : revendeur ? c.revendeurM2 : c.publicM2,
    tva: fiche.tva ?? 20,
    remise: 0,
    note: notePochoirs(c, fondTournantMm),
  }];
  if (c.maquette > 0) {
    lignes.push({
      id: genererId(),
      description: 'Maquette pochoirs (forfait par dossier)',
      quantite: 1,
      unite: 'u',
      prixUnitaireHT: revendeur ? c.revendeurMaquette : c.publicMaquette,
      prixAchatLigne: c.maquette,
      tva: fiche.tva ?? 20,
      remise: 0,
    });
  }
  return lignes;
}
