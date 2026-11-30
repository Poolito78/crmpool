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
 *
 * Au devis, les pochoirs se vendent À L'UNITÉ (règle du 30/11/2026) : le prix
 * au m² × la surface hors-tout de chacun (`lignesDevisPochoirs`). Une demande
 * de client analysée en donne les pochoirs (`pochoirsDepuisLignes`) et ouvre
 * la page Pochoirs alu déjà remplie.
 */
import {
  forfaitAchatCommande, getPrixPourQuantite,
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
  /** Tracé de la découpe en pièces (`pochoirDecoupe.ts`) : droite par défaut. */
  coupe?: 'droite' | 'motif';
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
  /** L'alerte de découpe en pièces, que la découpe suivant le motif remplace (`pochoirDecoupe.ts`). */
  alerteDecoupe?: string;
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
  let alerteDecoupe: string | undefined;

  if (!(largeur > 0) || !(hauteur > 0)) alertes.push('Dimensions du motif à saisir.');
  if (!messagerie) {
    if (decouper) alerteDecoupe = `Hors-tout ${htL} × ${htH} cm au-delà de 80 × 120 : découpé en ${decoupe.nx * decoupe.ny} pièces de ${decoupe.l} × ${decoupe.h} cm (raccords entre pièces à valider avec AFC).`;
    alertes.push(alerteDecoupe
      ?? `Hors-tout ${htL} × ${htH} cm au-delà de 80 × 120 d'un seul tenant : transport hors messagerie, plus coûteux et jamais testé — à faire confirmer par AFC.`);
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
    ...(alerteDecoupe ? { alerteDecoupe } : {}),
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
export function placerSurPlaques(
  pochoirs: PochoirCalcule[],
  /** Pièces réelles d'un pochoir découpé suivant son motif (tailles inégales). */
  piecesParPochoir?: Map<string, { l: number; h: number }[]>,
): Plaque[] {
  const W = PLAQUE_CM.l, H = PLAQUE_CM.h;
  type P = { pochoirId: string; libelle: string; l: number; h: number };
  const pieces: P[] = [];
  for (const p of pochoirs) {
    if (!(p.decoupe.l > 0) || !(p.decoupe.h > 0)) continue;
    const tailles = piecesParPochoir?.get(p.id)
      ?? Array.from({ length: p.decoupe.nx * p.decoupe.ny }, () => ({ l: p.decoupe.l, h: p.decoupe.h }));
    const n = tailles.length;
    for (let q = 0; q < p.quantite; q++) {
      tailles.forEach((t, i) => {
        pieces.push({ pochoirId: p.id, libelle: n > 1 ? `${p.designation} (${i + 1}/${n})` : p.designation, l: t.l, h: t.h });
      });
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
  /**
   * Le prix À L'UNITÉ de chaque pochoir : le prix au m² × sa surface
   * hors-tout, le minimum d'AFC et le FT répartis au prorata des surfaces.
   */
  unitaires: PrixUnitairePochoir[];
}

export interface PrixUnitairePochoir {
  id: string;
  /** m² facturés pour UN pochoir (minimum d'AFC réparti). */
  m2: number;
  coutU: number;
  revendeurU: number;
  publicU: number;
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
  /* Surfaces brutes (non arrondies) : la part de chaque pochoir. */
  const m2Brut = pochoirs.reduce((s, p) => s + p.m2Ligne, 0);
  const unitaires: PrixUnitairePochoir[] = m2Brut > 0
    ? pochoirs.filter(p => p.quantite > 0 && p.m2Unitaire > 0).map(p => {
        const part = p.m2Unitaire / m2Brut;
        const coutU = r2((coutMatiere + ft) * part);
        const revendeurU = r2(revendeurM2 * m2Facture * part);
        return { id: p.id, m2: m2Facture * part, coutU, revendeurU, publicU: versPublic(revendeurU) };
      })
    : [];
  /* Les totaux de vente sont ceux du devis : la somme des prix unitaires
     arrondis, pas le prix au m² × la surface (quelques centimes d'écart). */
  const somme = (cle: 'revendeurU' | 'publicU') => r2(unitaires.reduce((s, u) => {
    const p = pochoirs.find(x => x.id === u.id)!;
    return s + u[cle] * p.quantite;
  }, 0));
  const revendeurU = unitaires.length ? somme('revendeurU') : revendeurPochoirs;
  const publicU = unitaires.length ? somme('publicU') : publicPochoirs;
  return {
    pochoirs, m2Total, m2Facture, achatM2, coutMatiere, ft, maquette,
    coutAfc: r2(coutAfc + portAchat),
    revendeurM2, publicM2, revendeurPochoirs: revendeurU, publicPochoirs: publicU,
    revendeurMaquette, publicMaquette, portAchat, portVente,
    revendeurTotal: r2(revendeurU + revendeurMaquette + portVente),
    publicTotal: r2(publicU + publicMaquette + portVente),
    unitaires,
  };
}

/* ── Le devis ────────────────────────────────────────────────────────────── */

const nf = (n: number) => n.toLocaleString('fr-FR', { maximumFractionDigits: 2 });

/** Le libellé d'un pochoir au devis : ce qu'il représente et ses cotes. */
export function libellePochoir(p: PochoirCalcule): string {
  return `Pochoir alu brut 1,5 mm — ${p.designation.trim() || 'pochoir'}`
    + ` (motif ${nf(p.largeur)} × ${nf(p.hauteur)} cm, hors-tout ${nf(p.htL)} × ${nf(p.htH)} cm)`;
}

/**
 * Les lignes du devis : UNE LIGNE PAR POCHOIR, à l'unité (règle du
 * 30/11/2026) — le prix au m² × la surface hors-tout du pochoir, le minimum
 * d'AFC et le FT répartis au prorata des surfaces. Prix du client : prix
 * convenu sur la fiche POCHOIRALU (au m², ramené au pochoir), sinon revendeur
 * s'il l'est, sinon public. Le coût AFC de chaque pochoir est son prix
 * d'achat (`prixAchatLigne`) : la marge du devis est juste sans relire la
 * fiche. Puis la maquette, et une ligne de texte sur la fabrication.
 */
export function lignesDevisPochoirs(
  c: ChiffragePochoirs,
  fiche: Produit,
  client: Client | null | undefined,
  genererId: () => string,
  fondTournantMm = FOND_TOURNANT_MM,
  /** Note de découpe par pochoir (`noteDecoupe`), à la place des pièces égales. */
  notesDecoupe?: Map<string, string>,
): LigneDevis[] {
  if (!(c.m2Facture > 0)) return [];
  const convenu = prixClientDeProduit(client?.id, fiche);
  const revendeur = !!client?.estRevendeur;
  const tva = fiche.tva ?? 20;
  const lignes: LigneDevis[] = [];
  for (const u of c.unitaires) {
    const p = c.pochoirs.find(x => x.id === u.id);
    if (!p) continue;
    const pieces = p.decoupe.nx * p.decoupe.ny;
    lignes.push({
      id: genererId(),
      description: libellePochoir(p),
      quantite: p.quantite,
      unite: 'u',
      prixUnitaireHT: convenu ? r2(convenu.prix * u.m2) : revendeur ? u.revendeurU : u.publicU,
      prixAchatLigne: u.coutU,
      tva,
      remise: 0,
      ...(notesDecoupe?.get(p.id)
        ? { note: notesDecoupe.get(p.id) }
        : pieces > 1 ? { note: `Livré en ${pieces} pièces de ${nf(p.decoupe.l)} × ${nf(p.decoupe.h)} cm.` } : {}),
    });
  }
  if (c.maquette > 0) {
    lignes.push({
      id: genererId(),
      description: 'Maquette pochoirs (forfait par dossier)',
      quantite: 1,
      unite: 'u',
      prixUnitaireHT: revendeur ? c.revendeurMaquette : c.publicMaquette,
      prixAchatLigne: c.maquette,
      tva,
      remise: 0,
    });
  }
  lignes.push({
    id: genererId(),
    type: 'texte',
    description: `Pochoirs alu brut 1,5 mm découpés à la CNC, pattes de raccord et fond tournant de ${nf(fondTournantMm / 10)} cm compris.`
      + (c.m2Facture > c.m2Total ? ` Minimum de fabrication de ${nf(c.m2Facture)} m² réparti sur les pochoirs.` : ''),
    quantite: 0, unite: '', prixUnitaireHT: 0, tva, remise: 0,
  });
  return lignes;
}

/* ── Les pochoirs d'une demande analysée ─────────────────────────────────── */

export interface PochoirsDemande {
  pochoirs: PochoirSaisi[];
  /** Ce que la lecture n'a pas pu établir : à vérifier sur la page. */
  aPreciser: string[];
}

const COTES = /(\d+(?:[.,]\d+)?)\s*(mm|cm|m)?\s*[x×*]\s*(\d+(?:[.,]\d+)?)\s*(mm|cm|m)?\b/gi;
const enCm = (v: number, u: string) => (u === 'mm' ? v / 10 : u === 'm' ? v * 100 : v);

/**
 * Les pochoirs d'une demande de devis : chaque ligne qui parle de pochoir
 * (ou qui porte des cotes dans un document qui en parle), ses cotes lues
 * comme celles du MOTIF, sa quantité. « 500x500 + 700x700 » donne deux
 * éléments. Une cote sans unité est supposée en cm jusqu'à 300, en mm
 * au-delà — et l'écran le dit. Rien quand le document ne parle pas de pochoir.
 */
export function pochoirsDepuisLignes(
  lignes: { description?: string; reference?: string; quantite?: number }[],
  texteSource = '',
  genererId: () => string = () => Math.random().toString(36).slice(2),
): PochoirsDemande | null {
  const toutLeTexte = [texteSource, ...lignes.map(l => `${l.reference || ''} ${l.description || ''}`)].join('\n');
  if (!/pochoirs?/i.test(toutLeTexte)) return null;
  const pochoirs: PochoirSaisi[] = [];
  const aPreciser: string[] = [];
  for (const l of lignes) {
    const texte = `${l.description || ''}`.trim();
    const cotes = [...texte.matchAll(COTES)];
    if (!/pochoir/i.test(`${l.reference || ''} ${texte}`) && !cotes.length) continue;
    const quantite = l.quantite && l.quantite > 0 ? Math.round(l.quantite) : 1;
    const designation = texte
      .replace(COTES, ' ')
      .replace(/\b\d+\s*(?:ex\.?|exemplaires?)\b/gi, ' ')
      .replace(/\bpochoirs?\s*(?:en\s+)?(?:alu(?:minium)?)?\b/gi, ' ')
      .replace(/\b(?:alu(?:minium)?\s*)?(?:brut\s*)?1[.,]5\s*mm\b/gi, ' ')
      .replace(/\s+/g, ' ').replace(/^[\s:,;–—-]+|[\s:,;–—+-]+$/g, '').trim() || 'Pochoir';
    if (!cotes.length) {
      aPreciser.push(`« ${texte} » : cotes du motif à saisir.`);
      pochoirs.push({ id: genererId(), designation, largeur: 0, hauteur: 0, quantite, decouper: true });
      continue;
    }
    cotes.forEach((m, i) => {
      const a = parseFloat(m[1].replace(',', '.'));
      const b = parseFloat(m[3].replace(',', '.'));
      let unite = (m[4] || m[2] || '').toLowerCase();
      if (!unite) {
        unite = Math.max(a, b) > 300 ? 'mm' : 'cm';
        aPreciser.push(`« ${texte} » : ${m[0].trim()} sans unité, lu en ${unite}.`);
      }
      pochoirs.push({
        id: genererId(),
        designation: cotes.length > 1 ? `${designation} (élément ${i + 1}/${cotes.length})` : designation,
        largeur: r2(enCm(a, unite)),
        hauteur: r2(enCm(b, unite)),
        quantite,
        decouper: true,
      });
    });
  }
  return pochoirs.length ? { pochoirs, aPreciser } : null;
}
