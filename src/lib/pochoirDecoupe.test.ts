import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { resolve } from 'node:path';
import { calculerPochoir } from './pochoirAlu';
import { decouperSelonMotif, masqueDepuisRGBA, noteDecoupe, type MasqueMotif } from './pochoirDecoupe';

/** Décodeur PNG minimal (8 bits, non entrelacé, palette / RGB / RGBA) → RGBA. */
function lirePng(chemin: string): { d: Uint8Array; w: number; h: number } {
  const b = readFileSync(chemin);
  let o = 8, w = 0, h = 0, type = 0;
  let plte: Buffer | null = null, trns: Buffer | null = null;
  const idat: Buffer[] = [];
  while (o < b.length) {
    const n = b.readUInt32BE(o), t = b.toString('ascii', o + 4, o + 8), c = b.subarray(o + 8, o + 8 + n);
    if (t === 'IHDR') { w = c.readUInt32BE(0); h = c.readUInt32BE(4); type = c[9]; }
    else if (t === 'PLTE') plte = c;
    else if (t === 'tRNS') trns = c;
    else if (t === 'IDAT') idat.push(c);
    o += 12 + n;
  }
  const bpp = type === 3 ? 1 : type === 2 ? 3 : 4;
  const brut = inflateSync(Buffer.concat(idat));
  const ligne = w * bpp;
  const px = new Uint8Array(ligne * h);
  for (let y = 0; y < h; y++) {
    const f = brut[y * (ligne + 1)];
    for (let x = 0; x < ligne; x++) {
      const v = brut[y * (ligne + 1) + 1 + x];
      const a = x >= bpp ? px[y * ligne + x - bpp] : 0;
      const u = y > 0 ? px[(y - 1) * ligne + x] : 0;
      const ul = y > 0 && x >= bpp ? px[(y - 1) * ligne + x - bpp] : 0;
      let r = v;
      if (f === 1) r = v + a;
      else if (f === 2) r = v + u;
      else if (f === 3) r = v + ((a + u) >> 1);
      else if (f === 4) {
        const p = a + u - ul, pa = Math.abs(p - a), pb = Math.abs(p - u), pc = Math.abs(p - ul);
        r = v + (pa <= pb && pa <= pc ? a : pb <= pc ? u : ul);
      }
      px[y * ligne + x] = r & 255;
    }
  }
  const d = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    if (type === 3) {
      const k = px[i];
      d[i * 4] = plte![k * 3]; d[i * 4 + 1] = plte![k * 3 + 1]; d[i * 4 + 2] = plte![k * 3 + 2];
      d[i * 4 + 3] = trns && k < trns.length ? trns[k] : 255;
    } else {
      d[i * 4] = px[i * bpp]; d[i * 4 + 1] = px[i * bpp + 1]; d[i * 4 + 2] = px[i * bpp + 2];
      d[i * 4 + 3] = bpp === 4 ? px[i * bpp + 3] : 255;
    }
  }
  return { d, w, h };
}

const masqueDe = (nom: string): MasqueMotif => {
  const { d, w, h } = lirePng(resolve(__dirname, '../../public/pochoirs', nom));
  const m = masqueDepuisRGBA(d, w, h);
  if (!m) throw new Error(`pas de plaque dans ${nom}`);
  return m;
};

/** Masque synthétique : rectangles d'ouverture dans une plaque qui remplit l'image. */
function masqueSynthetique(w: number, h: number, trous: [number, number, number, number][]): MasqueMotif {
  const ajoure = new Uint8Array(w * h);
  for (const [x0, y0, x1, y1] of trous) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) ajoure[y * w + x] = 1;
  return { w, h, ajoure };
}

describe('masqueDepuisRGBA', () => {
  it('lit les ouvertures du cycliste dans la plaque noire, pas le fond blanc de l\'image', () => {
    const m = masqueDe('Pochoir-Cycliste.png');
    const n = m.ajoure.reduce((s, v) => s + v, 0);
    expect(n / (m.w * m.h)).toBeGreaterThan(0.05);
    expect(n / (m.w * m.h)).toBeLessThan(0.4);
    expect(m.ajoure[0]).toBe(0); // coin de l'image : fond, pas ouverture
  });

  it('rend null sans plaque sombre', () => {
    const d = new Uint8Array(10 * 10 * 4).fill(255);
    expect(masqueDepuisRGBA(d, 10, 10)).toBeNull();
  });
});

describe('decouperSelonMotif', () => {
  it('ne découpe pas un pochoir qui passe en messagerie', () => {
    const p = calculerPochoir({ id: 'a', designation: 'x', largeur: 50, hauteur: 50, quantite: 1 });
    expect(decouperSelonMotif(p, 10, null)).toBeNull();
  });

  it('sans dessin : coupe droite, tenons dans le fond tournant', () => {
    const p = calculerPochoir({ id: 'a', designation: 'x', largeur: 100, hauteur: 120, quantite: 1 });
    const d = decouperSelonMotif(p, 10, null)!;
    expect(d.suitMotif).toBe(false);
    expect(d.coupes).toEqual([[{ x: 0, y: 70 }, { x: 120, y: 70 }]]);
    expect(d.tenons.map(t => [t.x, t.y, t.sens])).toEqual([[5, 70, 'bas'], [115, 70, 'bas']]);
    expect(d.texte).toMatch(/Sans dessin du motif/);
  });

  it('passe entre deux éléments au lieu de couper au milieu', () => {
    /* Motif 100 × 120 : un élément en haut (5-72 px), un en bas (90-118 px),
       hors de la bande de messagerie (60-80 cm du hors-tout) → la coupe tombe dans le blanc entre les deux, pas à 50 %. */
    const m = masqueSynthetique(100, 120, [[10, 5, 90, 72], [10, 90, 90, 118]]);
    const p = calculerPochoir({ id: 'a', designation: 'x', largeur: 100, hauteur: 120, quantite: 1, image: 'x' });
    const d = decouperSelonMotif(p, 10, m, 'motif')!;
    expect(d.suitMotif).toBe(true);
    expect(d.traverseMotif).toBe(false);
    const ys = d.coupes[0].filter(pt => pt.x >= 25 && pt.x <= 95).map(pt => pt.y);
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(83); // sous l'élément du haut (72 + 10 de fond)
    expect(Math.max(...ys)).toBeLessThanOrEqual(99);    // au-dessus de celui du bas (90 + 10)
    expect(d.horsMessagerie).toBe(true);                // pièce du haut > 80 de haut : signalé
    expect(d.texte).toMatch(/SUIVANT LE MOTIF/);
    expect(d.texte).toMatch(/transport à confirmer/);
  });

  it('reste dans la bande de messagerie quand le dessin le permet', () => {
    const m = masqueSynthetique(100, 120, [[10, 5, 90, 55], [10, 66, 90, 118]]);
    const p = calculerPochoir({ id: 'a', designation: 'x', largeur: 100, hauteur: 120, quantite: 1, image: 'x' });
    const d = decouperSelonMotif(p, 10, m, 'motif')!;
    expect(d.traverseMotif).toBe(false);
    expect(d.horsMessagerie).toBe(false);
    for (const x of d.pieces) expect(x.h).toBeLessThanOrEqual(80);
  });

  it('cycliste 100 × 120 : la coupe ne tranche pas le dessin, roues et cycliste séparés', () => {
    const m = masqueDe('Pochoir-Cycliste.png');
    const p = calculerPochoir({ id: 'c', designation: 'Pochoir cycliste', largeur: 100, hauteur: 120, quantite: 1, image: 'x' });
    const d = decouperSelonMotif(p, 10, m, 'motif')!;
    expect(d.suitMotif).toBe(true);
    expect(d.traverseMotif).toBe(false);
    expect(d.pieces).toHaveLength(2);
    expect(d.tenons.length).toBeGreaterThanOrEqual(2);
    expect(noteDecoupe(d)).toMatch(/entre les éléments du dessin/);
  });

  it('par défaut : coupe droite haut / bas, à la hauteur qui touche le moins le dessin', () => {
    /* Gap entre les éléments à 64-70 cm du hors-tout (54-60 du motif + 10) :
       la coupe droite s'y place, dans la bande 60-80. */
    const m = masqueSynthetique(100, 120, [[10, 5, 90, 54], [10, 60, 90, 118]]);
    const p = calculerPochoir({ id: 'a', designation: 'x', largeur: 100, hauteur: 120, quantite: 1, image: 'x' });
    const d = decouperSelonMotif(p, 10, m)!;
    expect(d.suitMotif).toBe(false);
    expect(d.coupes).toHaveLength(1);
    const [a, b] = d.coupes[0];
    expect(a.y).toBe(b.y);
    expect(a.y).toBeGreaterThanOrEqual(65);
    expect(a.y).toBeLessThanOrEqual(69);
    expect(d.traverseMotif).toBe(false);
    expect(d.horsMessagerie).toBe(false);
    expect(d.pieces.map(x => x.h).reduce((s, h) => s + h, 0)).toBe(140);
  });

  it('cycliste 80 × 128 en coupe droite : deux pièces en messagerie', () => {
    const m = masqueDe('Pochoir-Cycliste.png');
    const p = calculerPochoir({ id: 'c', designation: 'Pochoir cycliste', largeur: 80, hauteur: 128, quantite: 1, image: 'x' });
    const d = decouperSelonMotif(p, 10, m)!;
    expect(d.coupes[0][0].y).toBe(d.coupes[0][1].y);
    expect(d.horsMessagerie).toBe(false);
    expect(d.tenons.length).toBeGreaterThanOrEqual(2);
  });
});
