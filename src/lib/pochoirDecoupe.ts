/**
 * Découpe d'un pochoir alu en pièces SUIVANT LE MOTIF, avec tenons de calage
 * (règle du 30/11/2026).
 *
 * Un pochoir au-delà de 80 × 120 cm se livre en pièces (`decouperPieces`,
 * `pochoirAlu.ts`). Une coupe droite au milieu tranchait le dessin : le
 * cycliste coupé à la taille, deux demi-ouvertures à raccorder à la peinture.
 * Pièces posées l'une contre l'autre et calées par des TENONS (languette
 * d'une pièce dans l'encoche de l'autre) pour qu'on les aligne sans mesurer.
 *
 * Deux modes (`ModeCoupe`) :
 *  - `droite` (défaut — règle du 30/11/2026, « revenir à la solution haut /
 *    bas ») : coupe droite, placée au cm dans la bande de messagerie à la
 *    hauteur qui tranche le moins le dessin ;
 *  - `motif` : la coupe contourne les éléments du dessin (cycliste d'un
 *    côté, roues de l'autre) — pièces imbriquées, souvent hors messagerie.
 *    Essayé le 30/11, jugé moins pratique ; gardé en option.
 *
 * En mode `motif`, la coupe se cherche sur la vignette du catalogue (`public/pochoirs/*.png` :
 * plaque noire, ouvertures blanches), ramenée au centimètre du hors-tout. Un
 * plus court chemin d'un bord à l'autre passe par l'alu (`ajoure` = 0), loin
 * des ouvertures — 2 cm au moins pour que le bord de pièce tienne —, dans la
 * bande où chaque pièce reste en messagerie (80 × 120). Ordre de préférence :
 *   1. une coupe hors du motif DANS la bande ;
 *   2. une coupe hors du motif qui en sort : pièces plus grandes, à faire
 *      confirmer par AFC (transport) — préférée à trancher le dessin ;
 *   3. sinon la coupe de la bande qui traverse le moins d'ouvertures, signalée.
 * Sans vignette (pochoir saisi à la main), la coupe reste droite.
 *
 * Tenons : un à chaque bout de la coupe, dans le FOND TOURNANT (jamais de
 * motif là), plus un au milieu d'une longue coupe s'il y trouve de l'alu.
 * Coins arrondis à 2 mm comme toute découpe AFC.
 *
 * ⚠️ La vignette est un dessin du catalogue Virages, pas le fichier de
 * découpe : la coupe est une PROPOSITION à faire valider par AFC, qui
 * redessine (« mise aux normes pochoir »). La surface facturée reste le
 * hors-tout du pochoir.
 */
import { MAX_MESSAGERIE_CM, passeMessagerie, type PochoirCalcule } from './pochoirAlu';

/** Ouvertures du dessin, dans le repère de l'image entière. */
export interface MasqueMotif {
  w: number;
  h: number;
  /** 1 = ouverture (zone peinte), 0 = alu ou hors plaque. */
  ajoure: Uint8Array;
}

export interface PointCm { x: number; y: number }

export interface Tenon {
  /** Centre du tenon, sur la coupe, en cm. */
  x: number;
  y: number;
  /** La languette entre dans la pièce du dessous (coupe horizontale) ou de droite (coupe verticale). */
  sens: 'bas' | 'droite';
  /** Largeur et saillie de la languette, en cm. */
  largeur: number;
  saillie: number;
}

export type ModeCoupe = 'droite' | 'motif';

export interface PieceDecoupee { x: number; y: number; l: number; h: number }

export interface DecoupeMotif {
  /** Tracés de coupe (polylignes en cm, d'un bord du hors-tout à l'autre). */
  coupes: PointCm[][];
  /** Encombrement de chaque pièce (rectangle englobant), en cm. */
  pieces: PieceDecoupee[];
  tenons: Tenon[];
  /** La coupe a été cherchée sur le dessin (sinon : droite). */
  suitMotif: boolean;
  /** La coupe tranche au moins une ouverture du dessin. */
  traverseMotif: boolean;
  /** Une pièce dépasse 80 × 120 parce que la coupe contourne le dessin. */
  horsMessagerie: boolean;
  /** Phrase qui remplace l'alerte de découpe droite. */
  texte: string;
}

/* ── La vignette → masque des ouvertures ─────────────────────────────────── */

/**
 * Pixels RGBA d'une vignette → ses ouvertures. La plaque est le rectangle
 * englobant des pixels sombres ; dedans, un pixel clair est une ouverture.
 * Hors de la plaque, le blanc est le fond de l'image, pas une ouverture.
 * `null` quand l'image n'a pas de plaque sombre lisible.
 */
export function masqueDepuisRGBA(d: ArrayLike<number>, w: number, h: number): MasqueMotif | null {
  const lum = (i: number) => (d[i + 3] < 128 ? 255 : 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
  let x0 = w, y0 = h, x1 = -1, y1 = -1, n = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (lum((y * w + x) * 4) < 90) {
      n++;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
  }
  if (n < 0.05 * w * h || x1 < 0) return null;
  const ajoure = new Uint8Array(w * h);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if (lum((y * w + x) * 4) > 160) ajoure[y * w + x] = 1;
  }
  return { w, h, ajoure };
}

/* ── Le hors-tout au centimètre ──────────────────────────────────────────── */

interface Grille {
  W: number;
  H: number;
  /** 1 = la cellule touche une ouverture. */
  trou: Uint8Array;
  /** Distance (en cellules, 8-voisins) à l'ouverture la plus proche, plafonnée. */
  dist: Uint8Array;
}

/** Côté d'une cellule de la recherche, en cm : un passage de 2,5 cm entre une
 *  roue et une jambe doit s'y voir. */
const PAS = 0.5;
const DIST_MAX = 16;

/** Le dessin posé dans la zone du motif comme l'affiche le schéma (`meet`, centré). */
function grilleDuPochoir(p: PochoirCalcule, fondCm: number, m: MasqueMotif | null | undefined): Grille {
  const W = Math.max(1, Math.round(p.htL / PAS));
  const H = Math.max(1, Math.round(p.htH / PAS));
  const trou = new Uint8Array(W * H);
  if (m && p.largeur > 0 && p.hauteur > 0) {
    const s = Math.min(p.largeur / m.w, p.hauteur / m.h); // cm par pixel
    const ox = fondCm + (p.largeur - m.w * s) / 2;
    const oy = fondCm + (p.hauteur - m.h * s) / 2;
    const ech = [0.15, 0.5, 0.85];
    for (let cy = 0; cy < H; cy++) for (let cx = 0; cx < W; cx++) {
      let t = 0;
      for (const fy of ech) {
        for (const fx of ech) {
          const px = Math.floor(((cx + fx) * PAS - ox) / s);
          const py = Math.floor(((cy + fy) * PAS - oy) / s);
          if (px >= 0 && py >= 0 && px < m.w && py < m.h && m.ajoure[py * m.w + px]) { t = 1; break; }
        }
        if (t) break;
      }
      trou[cy * W + cx] = t;
    }
  }
  /* Distance aux ouvertures : parcours en largeur depuis toutes à la fois. */
  const dist = new Uint8Array(W * H).fill(DIST_MAX);
  const file: number[] = [];
  for (let i = 0; i < W * H; i++) if (trou[i]) { dist[i] = 0; file.push(i); }
  for (let k = 0; k < file.length; k++) {
    const i = file[k], x = i % W, y = (i - x) / W, d = dist[i] + 1;
    if (d >= DIST_MAX) continue;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const j = ny * W + nx;
      if (dist[j] > d) { dist[j] = d; file.push(j); }
    }
  }
  return { W, H, trou, dist };
}

/* ── Le tracé d'une coupe ────────────────────────────────────────────────── */

/**
 * Coût d'un cm de coupe selon sa distance (en cellules) à l'ouverture la plus
 * proche : prohibitif dedans, cher à moins d'1 cm (bord de pièce trop fin —
 * pattes de 10 mm minimum chez AFC), nul au-delà de 2 cm.
 */
const coutCellule = (d: number) => {
  const cm = d * PAS;
  return d === 0 ? 1000 : cm <= 0.5 ? 200 : cm <= 1 ? 20 : cm <= 1.5 ? 3 : cm <= 2 ? 1 : 0;
};

interface Trace { cellules: [number, number][]; traverse: number }

/**
 * Plus court chemin du bord gauche au bord droit (coupe horizontale) entre
 * les rangées `min` et `max`. Les pas verticaux sont interdits contre les
 * bords (une lanière de 2 cm le long du bord ne tiendrait pas). Les grilles
 * d'une coupe verticale sont transposées par l'appelant.
 */
function tracer(W: number, H: number, dist: (x: number, y: number) => number, nominal: number, min: number, max: number): Trace | null {
  const bord = Math.round(2 / PAS); // pas de coupe à moins de 2 cm d'un bord
  const lo = Math.max(bord, Math.floor(min));
  const hi = Math.min(H - 1 - bord, Math.ceil(max));
  if (hi < lo || W < 2) return null;
  const N = W * H;
  const cout = new Float64Array(N).fill(Infinity);
  const prec = new Int32Array(N).fill(-1);
  const fait = new Uint8Array(N);
  const c = (x: number, y: number) => (coutCellule(dist(x, y)) + 0.15 * Math.abs(y - nominal) * PAS) * PAS;
  /* Tas binaire minimal. */
  const tas: number[] = [];
  const cle: number[] = [];
  const pousser = (i: number, k: number) => {
    tas.push(i); cle.push(k);
    let j = tas.length - 1;
    while (j > 0) {
      const p = (j - 1) >> 1;
      if (cle[p] <= cle[j]) break;
      [tas[p], tas[j]] = [tas[j], tas[p]]; [cle[p], cle[j]] = [cle[j], cle[p]];
      j = p;
    }
  };
  const retirer = (): number => {
    const top = tas[0];
    const li = tas.pop()!, lk = cle.pop()!;
    if (tas.length) {
      tas[0] = li; cle[0] = lk;
      let j = 0;
      for (;;) {
        const a = 2 * j + 1, b = a + 1;
        let m = j;
        if (a < tas.length && cle[a] < cle[m]) m = a;
        if (b < tas.length && cle[b] < cle[m]) m = b;
        if (m === j) break;
        [tas[m], tas[j]] = [tas[j], tas[m]]; [cle[m], cle[j]] = [cle[j], cle[m]];
        j = m;
      }
    }
    return top;
  };
  for (let y = lo; y <= hi; y++) {
    const i = y * W;
    cout[i] = c(0, y);
    pousser(i, cout[i]);
  }
  let fin = -1;
  while (tas.length) {
    const i = retirer();
    if (fait[i]) continue;
    fait[i] = 1;
    const x = i % W, y = (i - x) / W;
    if (x === W - 1) { fin = i; break; }
    const voisins: [number, number, number][] = [[x + 1, y, PAS], [x + 1, y - 1, Math.SQRT2 * PAS], [x + 1, y + 1, Math.SQRT2 * PAS]];
    if (x >= 3 / PAS && x <= W - 1 - 3 / PAS) voisins.push([x, y - 1, PAS], [x, y + 1, PAS]);
    for (const [nx, ny, pas] of voisins) {
      if (ny < lo || ny > hi) continue;
      const j = ny * W + nx;
      if (fait[j]) continue;
      const k = cout[i] + pas + c(nx, ny);
      if (k < cout[j]) { cout[j] = k; prec[j] = i; pousser(j, k); }
    }
  }
  if (fin < 0) return null;
  const cellules: [number, number][] = [];
  let traverse = 0;
  for (let i = fin; i >= 0; i = prec[i]) {
    const x = i % W, y = (i - x) / W;
    cellules.push([x, y]);
    if (dist(x, y) === 0) traverse++;
  }
  cellules.reverse();
  return { cellules, traverse };
}

/** Polyligne en cm (centres de cellules, bouts prolongés aux bords), points alignés retirés. */
function polyligne(t: Trace, longueur: number): PointCm[] {
  const pts: PointCm[] = t.cellules.map(([x, y]) => ({ x: (x + 0.5) * PAS, y: (y + 0.5) * PAS }));
  pts[0] = { x: 0, y: pts[0].y };
  pts[pts.length - 1] = { x: longueur, y: pts[pts.length - 1].y };
  const out: PointCm[] = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const a = out[out.length - 1], b = pts[i], c = pts[i + 1];
    if ((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) !== 0) out.push(b);
  }
  out.push(pts[pts.length - 1]);
  return out;
}

/* ── La découpe d'un pochoir ─────────────────────────────────────────────── */

const nf = (n: number) => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 });

/**
 * Hauteur maximale d'une pièce de largeur `l` pour passer en messagerie
 * (80 × 120 dans un sens ou dans l'autre).
 */
function limitePour(l: number): number {
  const { grand, petit } = MAX_MESSAGERIE_CM;
  return l <= petit ? grand : l <= grand ? petit : 0;
}

/**
 * La découpe proposée d'un pochoir trop grand pour la messagerie. `null`
 * quand le pochoir part d'un seul tenant.
 */
export function decouperSelonMotif(
  p: PochoirCalcule,
  fondCm: number,
  masque?: MasqueMotif | null,
  /** `droite` (défaut, règle du 30/11/2026) : coupe droite haut / bas, à la
   *  hauteur qui tranche le moins le dessin ; `motif` : la coupe contourne
   *  les éléments du dessin. */
  mode: ModeCoupe = 'droite',
): DecoupeMotif | null {
  const { nx, ny } = p.decoupe;
  if (nx * ny <= 1 || !(p.htL > 0) || !(p.htH > 0)) return null;
  const grille = grilleDuPochoir(p, fondCm, masque);
  const surDessin = !!masque && grille.trou.some(v => v === 1);

  /* Une seule direction de coupe : on travaille en « coupes horizontales »,
     transposant la grille pour des coupes verticales. */
  const vertical = ny === 1;
  const unSens = nx === 1 || ny === 1;
  const n = vertical ? nx : ny;
  const L = vertical ? p.htH : p.htL; // longueur d'une coupe
  const H = vertical ? p.htL : p.htH; // dimension coupée en n
  const GW = vertical ? grille.H : grille.W;
  const GH = vertical ? grille.W : grille.H;
  const dist = vertical
    ? (x: number, y: number) => grille.dist[x * grille.W + y]
    : (x: number, y: number) => grille.dist[y * grille.W + x];

  const traces: Trace[] = [];
  /* Coupes droites : position en cm de chaque coupe (abscisse ou ordonnée). */
  const droites: number[] = [];
  let horsMessagerie = false;
  const limite = limitePour(L);
  const jeu = n === 2 ? limite - H / 2 : (limite - H / n) / 2;
  if (unSens && surDessin && mode === 'droite') {
    /* La hauteur de coupe, au cm, dans la bande de messagerie, qui tranche le
       moins le dessin (puis la plus proche du milieu). */
    for (let k = 1; k < n; k++) {
      const nominal = (k * H) / n;
      let meilleur = nominal, cout = Infinity;
      const a = Math.ceil(nominal - Math.max(jeu, 0)), b = Math.floor(nominal + Math.max(jeu, 0));
      for (let y = a; y <= b; y++) {
        const row = Math.min(GH - 1, Math.max(0, Math.round(y / PAS)));
        let c = 0;
        for (let x = 0; x < GW; x++) c += coutCellule(Math.min(dist(x, row), dist(x, Math.max(0, row - 1))));
        c += 0.01 * Math.abs(y - nominal);
        if (c < cout) { cout = c; meilleur = y; }
      }
      droites.push(meilleur);
      const row = Math.min(GH - 1, Math.round(meilleur / PAS));
      const cellules: [number, number][] = Array.from({ length: GW }, (_, x) => [x, row] as [number, number]);
      traces.push({ cellules, traverse: cellules.filter(([x, y]) => dist(x, y) === 0).length });
    }
  } else if (unSens && surDessin) {
    for (let k = 1; k < n; k++) {
      const nominal = (k * H) / n / PAS - 0.5;
      const dansBande = jeu >= 0 ? tracer(GW, GH, dist, nominal, nominal - jeu / PAS, nominal + jeu / PAS) : null;
      let t = dansBande;
      if (n === 2 && (!t || t.traverse > 0)) {
        /* Hors de la bande : la plus PETITE grande pièce dont la coupe ne
           tranche rien. La bande [GH − S, S] s'élargit jusqu'à ce qu'une coupe
           propre y passe (recherche dichotomique, la faisabilité croît avec S).
           Sans plafond, la coupe ferait le tour du dessin par le fond
           tournant : une pièce vide, l'autre entière. */
        const propre = (S: number) => {
          const r = tracer(GW, GH, dist, nominal, GH - S, S - 1);
          return r && r.traverse === 0 ? r : null;
        };
        const plafond = GH - Math.ceil((fondCm + 2) / PAS);
        let bas = Math.ceil(GH / 2), haut = plafond;
        let libre = haut >= bas ? propre(haut) : null;
        if (libre) {
          while (bas < haut) {
            const m = (bas + haut) >> 1;
            const r = propre(m);
            if (r) { libre = r; haut = m; } else bas = m + 1;
          }
          t = libre;
        }
      }
      if (!t) t = tracer(GW, GH, dist, nominal, 0, GH);
      if (t) traces.push(t);
    }
  }
  const suitMotif = mode === 'motif' && traces.length === n - 1 && unSens && surDessin;

  /* Coupes en cm (repère du pochoir). */
  const toCm = (pt: PointCm): PointCm => (vertical ? { x: pt.y, y: pt.x } : pt);
  let coupes: PointCm[][];
  if (suitMotif) {
    coupes = traces.map(t => polyligne(t, L).map(toCm));
  } else if (droites.length) {
    coupes = droites.map(v => (vertical ? [{ x: v, y: 0 }, { x: v, y: p.htH }] : [{ x: 0, y: v }, { x: p.htL, y: v }]));
  } else {
    coupes = [];
    for (let i = 1; i < nx; i++) coupes.push([{ x: i * p.decoupe.l, y: 0 }, { x: i * p.decoupe.l, y: p.htH }]);
    for (let j = 1; j < ny; j++) coupes.push([{ x: 0, y: j * p.decoupe.h }, { x: p.htL, y: j * p.decoupe.h }]);
  }

  /* Encombrement des pièces. */
  let pieces: PieceDecoupee[];
  if (suitMotif) {
    pieces = [];
    for (let k = 0; k < n; k++) {
      const avant = k > 0 ? traces[k - 1].cellules : null;
      const apres = k < n - 1 ? traces[k].cellules : null;
      const debut = avant ? Math.min(...avant.map(c => c[1])) * PAS : 0;
      const fin = apres ? (Math.max(...apres.map(c => c[1])) + 1) * PAS : H;
      const finC = Math.min(fin, H);
      pieces.push(vertical
        ? { x: debut, y: 0, l: finC - debut, h: p.htH }
        : { x: 0, y: debut, l: p.htL, h: finC - debut });
    }
    horsMessagerie = pieces.some(x => !passeMessagerie(x.l, x.h));
  } else if (droites.length) {
    const bornes = [0, ...droites, H];
    pieces = bornes.slice(1).map((fin, k) => (vertical
      ? { x: bornes[k], y: 0, l: fin - bornes[k], h: p.htH }
      : { x: 0, y: bornes[k], l: p.htL, h: fin - bornes[k] }));
    horsMessagerie = pieces.some(x => !passeMessagerie(x.l, x.h));
  } else {
    pieces = [];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      pieces.push({ x: i * p.decoupe.l, y: j * p.decoupe.h, l: p.decoupe.l, h: p.decoupe.h });
    }
  }
  const traverse = suitMotif || droites.length ? traces.reduce((s, t) => s + t.traverse, 0) : (surDessin ? coupes.some(c => croiseOuverture(c, grille)) ? 1 : 0 : 0);

  /* Tenons : aux deux bouts de chaque coupe, dans le fond tournant ; un de
     plus au milieu d'une longue coupe, sur un palier d'alu. */
  const tenons: Tenon[] = [];
  const largeurT = Math.max(2, Math.min(4, fondCm * 0.8));
  const saillieT = Math.max(1.5, Math.min(3, fondCm * 0.6));
  coupes.forEach((c, k) => {
    const horiz = Math.abs(c[c.length - 1].x - c[0].x) >= Math.abs(c[c.length - 1].y - c[0].y);
    const sens: Tenon['sens'] = horiz ? 'bas' : 'droite';
    const long = horiz ? p.htL : p.htH;
    const bout = Math.max(fondCm / 2, largeurT / 2 + 0.5);
    for (const t of [bout, long - bout]) {
      const pt = pointSur(c, t, horiz);
      if (pt) tenons.push({ ...pt, sens, largeur: largeurT, saillie: saillieT });
    }
    if (long > 80 && traces[k]) {
      const cells = traces[k].cellules;
      const milieu = cells.length / 2;
      let meilleur = -1, ecart = Infinity;
      for (let i = 0; i < cells.length; i++) {
        const [x, y] = cells[i];
        const k4 = Math.round(2 / PAS);
        if (i < k4 || i >= cells.length - k4) continue;
        const plat = cells[i - k4][1] === y && cells[i + k4][1] === y && cells[i - k4][0] === x - k4 && cells[i + k4][0] === x + k4;
        if (!plat || dist(x, y) * PAS < 5) continue;
        if (Math.abs(i - milieu) < ecart) { ecart = Math.abs(i - milieu); meilleur = i; }
      }
      if (meilleur >= 0) {
        const [x, y] = cells[meilleur];
        tenons.push({ ...toCm({ x: (x + 0.5) * PAS, y: (y + 0.5) * PAS }), sens, largeur: largeurT, saillie: saillieT });
      }
    }
  });

  const nb = pieces.length;
  const formats = Array.from(new Set(pieces.map(x => `${nf(x.l)} × ${nf(x.h)}`))).join(', ');
  let texte: string;
  if (suitMotif && traverse === 0) {
    texte = `Hors-tout ${nf(p.htL)} × ${nf(p.htH)} cm au-delà de 80 × 120 : découpé en ${nb} pièces SUIVANT LE MOTIF (la coupe passe entre les éléments du dessin), pièces de ${formats} cm posées côte à côte, ${tenons.length} tenons de calage.`
      + (horsMessagerie ? ' ⚠️ Pour ne pas couper le dessin, une pièce dépasse 80 × 120 : transport à confirmer par AFC.' : '')
      + ' Coupe à valider avec AFC.';
  } else if (suitMotif) {
    texte = `Hors-tout ${nf(p.htL)} × ${nf(p.htH)} cm au-delà de 80 × 120 : découpé en ${nb} pièces de ${formats} cm, ${tenons.length} tenons de calage. ⚠️ Aucune coupe ne passe entre les éléments du dessin : elle traverse le motif au plus court — raccord à valider avec AFC.`;
  } else if (droites.length) {
    texte = `Hors-tout ${nf(p.htL)} × ${nf(p.htH)} cm au-delà de 80 × 120 : découpé en ${nb} pièces de ${formats} cm (coupe droite à la hauteur qui touche le moins le dessin), ${tenons.length} tenons de calage.`
      + (traverse > 0 ? ' La coupe traverse le motif : raccord à valider avec AFC.' : ' La coupe ne touche pas le dessin.');
  } else {
    texte = `Hors-tout ${nf(p.htL)} × ${nf(p.htH)} cm au-delà de 80 × 120 : découpé en ${nb} pièces de ${formats} cm, ${tenons.length} tenons de calage dans le fond tournant.`
      + (masque === undefined || !surDessin ? ' Sans dessin du motif, coupe droite : la faire passer entre les éléments du dessin avec AFC.' : ' Coupe droite : la faire passer entre les éléments du dessin avec AFC.');
  }
  return { coupes, pieces, tenons, suitMotif, traverseMotif: traverse > 0, horsMessagerie, texte };
}

/** Point de la polyligne à l'abscisse (coupe horizontale) ou l'ordonnée (verticale) `t`. */
function pointSur(c: PointCm[], t: number, horiz: boolean): PointCm | null {
  for (let i = 0; i < c.length - 1; i++) {
    const a = c[i], b = c[i + 1];
    const ta = horiz ? a.x : a.y, tb = horiz ? b.x : b.y;
    if ((t - ta) * (t - tb) <= 0 && ta !== tb) {
      const f = (t - ta) / (tb - ta);
      return { x: a.x + f * (b.x - a.x), y: a.y + f * (b.y - a.y) };
    }
  }
  return null;
}

/** Une coupe droite tranche-t-elle une ouverture ? */
function croiseOuverture(c: PointCm[], g: Grille): boolean {
  const [a, b] = [c[0], c[c.length - 1]];
  const pas = Math.max(1, Math.ceil(Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y)) / PAS));
  for (let s = 0; s <= pas; s++) {
    const x = Math.min(g.W - 1, Math.floor((a.x + ((b.x - a.x) * s) / pas) / PAS));
    const y = Math.min(g.H - 1, Math.floor((a.y + ((b.y - a.y) * s) / pas) / PAS));
    if (g.trou[y * g.W + x]) return true;
  }
  return false;
}

/** Note de la ligne de devis d'un pochoir livré en pièces. */
export function noteDecoupe(d: DecoupeMotif): string {
  const formats = Array.from(new Set(d.pieces.map(x => `${nf(x.l)} × ${nf(x.h)}`))).join(', ');
  return d.suitMotif && !d.traverseMotif
    ? `Livré en ${d.pieces.length} pièces découpées entre les éléments du dessin (${formats} cm), posées côte à côte et calées par ${d.tenons.length} tenons.`
    : `Livré en ${d.pieces.length} pièces de ${formats} cm, calées par ${d.tenons.length} tenons.`;
}

/* ── Chargement de la vignette (navigateur) ──────────────────────────────── */

const masques = new Map<string, Promise<MasqueMotif | null>>();

/**
 * Masque d'une vignette du catalogue, lu une fois par URL. La vignette est
 * servie par l'application (même origine) : le canvas peut la relire.
 * `null` si l'image ne se charge pas ou n'a pas de plaque lisible.
 */
export function chargerMasque(url: string): Promise<MasqueMotif | null> {
  const connu = masques.get(url);
  if (connu) return connu;
  const p = new Promise<MasqueMotif | null>(ok => {
    const img = new Image();
    img.onload = () => {
      try {
        const c = document.createElement('canvas');
        c.width = img.naturalWidth;
        c.height = img.naturalHeight;
        const ctx = c.getContext('2d');
        if (!ctx || !c.width || !c.height) { ok(null); return; }
        ctx.drawImage(img, 0, 0);
        const d = ctx.getImageData(0, 0, c.width, c.height).data;
        ok(masqueDepuisRGBA(d, c.width, c.height));
      } catch {
        ok(null);
      }
    };
    img.onerror = () => ok(null);
    img.src = url;
  });
  masques.set(url, p);
  return p;
}
