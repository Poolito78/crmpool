/**
 * LES KITS À PRÉPARER, GROUPE PAR GROUPE — pour la Mise en œuvre (03/12).
 *
 * Le devis dit ce qu'on vend ; l'applicateur a besoin de ce qu'il mélange.
 * Sur 1 150 m² de Flowfast, on ne gâche pas 29 seaux d'un coup : on travaille
 * par zones d'environ 20 m², chacune avec sa dose de résine, de charge, de
 * pigment, de catalyseur. Un marquage (bande, hachures, logos) se fait en
 * petits mélanges, dont la taille est déjà écrite dans les notes de ses lignes
 * (« 20 kits de 2 m² × 0.5 kg/m² ») : on la reprend telle quelle.
 *
 * Pour chaque groupe du devis :
 * - les lignes à la surface du groupe sont COMMUNES à tous les kits ;
 * - les lignes à une surface plus petite dont la somme refait la surface du
 *   groupe (gris clair 700 m² + gris foncé 450 m² = 1 150 m² ; hachures
 *   jaune 26 m² + noir 13 m² = 39 m²) découpent le groupe en ZONES, chacune
 *   avec ses kits : communs + sa teinte ;
 * - sinon, une seule zone à la surface du groupe, et les lignes plus petites
 *   gardent leurs propres kits de même taille.
 *
 * Par kit : la dose de chaque article (surface du kit × conso), et le
 * contenant quand la dose tombe juste (« 1 × SNLC-1 de 0,504 kg »), sinon
 * « à peser ». En fin de groupe, ce qu'il faut sortir en tout. AUCUN PRIX :
 * c'est un document d'atelier.
 */
import type { LigneDevis, UniteSurface } from './store';
import { consoDeLigne, surfaceDeLigne, uniteDeLigne } from './store';

/** Ce que le résumé lit d'un article du catalogue. */
export interface ArticleMo {
  reference?: string;
  poids?: number;
}

export interface DoseKit {
  libelle: string;
  /** Dose d'un kit, en kg (ou dans l'unité de la conso). */
  dose: number;
  /** « 1 × SNLC-1 (0,504 kg) », ou « à peser dans PIGMENT2KG (2 kg) ». */
  contenant?: string;
}

export interface CoucheKit {
  /** « Couche 1 (0,5 kg/m²) ». */
  libelle: string;
  /** Le mélange d'un kit pour cette couche. */
  doses: DoseKit[];
}

export interface ZoneKits {
  /** Nom de la zone (« Peinture sol atelier »), quand le groupe en a plusieurs. */
  libelle?: string;
  surface: number;
  kits: number;
  surfaceKit: number;
  doses: DoseKit[];
  /**
   * UN MÉLANGE PAR COUCHE (03/12) : la même résine sur deux lignes (319 à
   * 0,5 puis 0,3 kg/m²) = deux couches, deux mélanges. Le reste du kit
   * (pigment, catalyseur) se répartit au poids de résine de chaque couche —
   * il y est dosé. Absent quand le groupe n'a qu'une couche.
   */
  couches?: CoucheKit[];
}

export interface ASortir {
  libelle: string;
  /** Besoin total en kg, quand une conso le donne. */
  totalKg?: number;
  /** « 29 × 20 kg », ou la quantité du devis pour une ligne sans conso. */
  contenants?: string;
}

export interface GroupeKits {
  titre: string;
  /** La ligne de texte qui précède le groupe (« Bandes de délimitation (jaune) : 40 m² »). */
  precision?: string;
  unite: string;
  zones: ZoneKits[];
  aSortir: ASortir[];
}

const fr = (n: number, d = 3) => {
  const p = 10 ** d;
  return String(Math.round(n * p) / p).replace('.', ',');
};

/** Taille de kit écrite dans les notes du groupe : « 20 kits de 2 m² », « 1 kit de 0,5 m² ». */
function kitEcrit(lignes: LigneDevis[]): number | undefined {
  for (const l of lignes) {
    const m = (l.note ?? '').match(/\d+\s+kits?\s+de\s+(\d+(?:[.,]\d+)?)\s*m²/i);
    if (m) {
      const v = parseFloat(m[1].replace(',', '.'));
      if (v > 0) return v;
    }
  }
  return undefined;
}

/** Le RAL choisi sur la ligne, s'il n'est pas déjà dans son libellé. */
function libelleDe(l: LigneDevis): string {
  const base = (l.description || '').trim() || 'Article';
  const ral = Object.values(l.variantesChoisies ?? {})
    .map(v => String(v).match(/RAL\s*\d{4}/i)?.[0])
    .find(Boolean);
  return ral && !base.toUpperCase().includes(ral.toUpperCase().replace(/\s+/, ' ')) ? `${base} (${ral})` : base;
}

/** Le nom de zone qu'une note de ligne porte : « pigment — Peinture sol atelier (…) : 0.08 kg/m² × 700 m² ». */
function zoneDeNote(l: LigneDevis): string | undefined {
  const m = (l.note ?? '').match(/ — ([^:\n]+?) :/);
  return m?.[1]?.trim() || undefined;
}

function contenantDeDose(dose: number, a: ArticleMo | undefined): string | undefined {
  if (!a?.poids || !(a.poids > 0) || !(dose > 0)) return undefined;
  const nom = a.reference ? `${a.reference} (${fr(a.poids)} kg)` : `contenant de ${fr(a.poids)} kg`;
  const n = Math.round(dose / a.poids);
  if (n >= 1 && Math.abs(dose / a.poids - n) <= 0.03 * n) return `${n} × ${nom}`;
  return `à peser dans ${nom}`;
}

interface LigneCalc {
  l: LigneDevis;
  surface: number;
  conso: number;
  article?: ArticleMo;
}

/**
 * Les couches d'un kit : un article présent sur plusieurs lignes (même
 * article, sinon même libellé) en fait autant de couches, dans l'ordre du
 * devis. Les autres articles du kit sont partagés au prorata de la conso de
 * chaque couche — 0,5 et 0,3 kg/m² de 319 prennent 5/8 et 3/8 du pigment et
 * du catalyseur. `undefined` s'il n'y a qu'une couche.
 */
function couchesDe(membres: LigneCalc[], surfaceKit: number): CoucheKit[] | undefined {
  const cle = (c: LigneCalc) => c.l.produitId || (c.l.description || '').trim().toUpperCase();
  const compte = new Map<string, number>();
  for (const c of membres) compte.set(cle(c), (compte.get(cle(c)) ?? 0) + 1);
  const repetee = [...compte.entries()].find(([, n]) => n >= 2)?.[0];
  if (!repetee) return undefined;
  const couches = membres.filter(c => cle(c) === repetee);
  const autres = membres.filter(c => cle(c) !== repetee);
  const total = couches.reduce((s, c) => s + c.conso, 0);
  if (!(total > 0)) return undefined;
  return couches.map((c, k) => {
    const part = c.conso / total;
    const d = (x: LigneCalc, facteur: number): DoseKit => {
      const v = x.conso * surfaceKit * facteur;
      return { libelle: libelleDe(x.l), dose: v, contenant: contenantDeDose(v, x.article) };
    };
    return {
      libelle: `Couche ${k + 1} (${fr(c.conso)} kg/m²)`,
      doses: [d(c, 1), ...autres.map(a => d(a, part))],
    };
  });
}

/**
 * Le résumé des kits, groupe par groupe. Un groupe sans ligne chiffrable à la
 * surface (signalisation verticale, port) n'y paraît pas.
 */
export function kitsParGroupe(
  lignes: LigneDevis[],
  opts: {
    surfaceGlobale?: number;
    uniteDevis?: UniteSurface;
    article: (id: string) => ArticleMo | undefined;
    /** Surface visée d'un kit quand le groupe n'en écrit pas : « environ 20 m² ». */
    kitCibleM2?: number;
  },
): GroupeKits[] {
  const cible = opts.kitCibleM2 ?? 20;
  /* Découpe en groupes : un en-tête, ses lignes, jusqu'au sous-total ou au groupe suivant. */
  const groupes: { titre: string; precision?: string; lignes: LigneDevis[] }[] = [];
  let courant: { titre: string; precision?: string; lignes: LigneDevis[] } | null = null;
  let texteAvant: string | undefined;
  for (const l of lignes) {
    if (l.type === 'groupe') {
      courant = { titre: (l.description || 'Groupe').trim(), precision: texteAvant, lignes: [] };
      groupes.push(courant);
      texteAvant = undefined;
    } else if (l.type === 'soustotal') {
      courant = null;
    } else if (l.type === 'texte') {
      texteAvant = (l.description || '').trim() || undefined;
    } else {
      if (!courant) { courant = { titre: 'Sans groupe', lignes: [] }; groupes.push(courant); }
      courant.lignes.push(l);
    }
  }

  const out: GroupeKits[] = [];
  for (const g of groupes) {
    const unite = uniteDeLigne(g.lignes[0] ?? {}, opts.uniteDevis);
    const calc: LigneCalc[] = [];
    const sansConso: LigneDevis[] = [];
    for (const l of g.lignes) {
      const u = uniteDeLigne(l, opts.uniteDevis);
      const surface = surfaceDeLigne(l, opts.surfaceGlobale ?? 0, opts.uniteDevis);
      const conso = consoDeLigne(l, u);
      if (surface > 0 && conso != null && conso > 0) {
        calc.push({ l, surface, conso, article: l.produitId ? opts.article(l.produitId) : undefined });
      } else if (l.quantite > 0) {
        sansConso.push(l);
      }
    }
    if (!calc.length) continue;

    const kit = kitEcrit(g.lignes) ?? cible;
    const sMax = Math.max(...calc.map(c => c.surface));
    const communes = calc.filter(c => c.surface >= sMax * 0.999);
    const petites = calc.filter(c => c.surface < sMax * 0.999);
    const somme = petites.reduce((s, c) => s + c.surface, 0);
    const partition = petites.length > 0 && Math.abs(somme - sMax) <= sMax * 0.01;

    const dose = (c: LigneCalc, surfaceKit: number): DoseKit => {
      const d = c.conso * surfaceKit;
      return { libelle: libelleDe(c.l), dose: d, contenant: contenantDeDose(d, c.article) };
    };
    const zone = (surface: number, membres: LigneCalc[], libelle?: string): ZoneKits => {
      const kits = Math.max(1, Math.round(surface / kit));
      const surfaceKit = surface / kits;
      const doses = membres.map(c => dose(c, surfaceKit));
      const couches = couchesDe(membres, surfaceKit);
      return { libelle, surface, kits, surfaceKit, doses, ...(couches ? { couches } : {}) };
    };

    const zones: ZoneKits[] = partition
      ? petites.map(p => zone(p.surface, [...communes, p], zoneDeNote(p.l) ?? libelleDe(p.l)))
      : [zone(sMax, communes), ...petites.map(p => zone(p.surface, [p], zoneDeNote(p.l) ?? libelleDe(p.l)))];

    /* Ce qu'il faut sortir pour tout le groupe, article par article. */
    const aSortir: ASortir[] = calc.map(c => {
      const totalKg = c.conso * c.surface;
      const p = c.article?.poids;
      return {
        libelle: libelleDe(c.l),
        totalKg,
        ...(p && p > 0 ? { contenants: `${Math.ceil(totalKg / p - 1e-9)} × ${c.article?.reference ? `${c.article.reference} ` : ''}(${fr(p)} kg)` } : {}),
      };
    });
    for (const l of sansConso) {
      aSortir.push({ libelle: libelleDe(l), contenants: `${fr(l.quantite)} ${(l.unite || '').trim()}`.trim() });
    }

    out.push({ titre: g.titre, precision: g.precision, unite: unite === 'ml' ? 'ml' : 'm²', zones, aSortir });
  }
  return out;
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Le résumé en HTML, pour l'éditeur de la Mise en œuvre. Vide quand il n'y a rien à préparer. */
export function kitsEnHtml(groupes: GroupeKits[]): string {
  if (!groupes.length) return '';
  const parts: string[] = ['<h2 style="color:#dc2626">Kits à préparer</h2>'];
  for (const g of groupes) {
    parts.push(`<h3>${esc(g.titre)}</h3>`);
    if (g.precision) parts.push(`<p><em>${esc(g.precision)}</em></p>`);
    for (const z of g.zones) {
      const nom = z.libelle ? `${esc(z.libelle)} — ` : '';
      parts.push(`<p><strong>${nom}${fr(z.surface, 2)} ${g.unite} : ${z.kits} kit${z.kits > 1 ? 's' : ''} de ${fr(z.surfaceKit, 2)} ${g.unite}</strong></p>`);
      const li = (d: DoseKit) =>
        `<li>${esc(d.libelle)} : <strong>${fr(d.dose)} kg</strong>${d.contenant ? ` — ${esc(d.contenant)}` : ''}</li>`;
      if (z.couches) {
        for (const c of z.couches) {
          const poids = c.doses.reduce((s, d) => s + d.dose, 0);
          parts.push(`<p>Mélange ${esc(c.libelle.replace(/^Couche/, 'couche'))} — par kit, ${fr(poids, 2)} kg :</p>`);
          parts.push('<ul>' + c.doses.map(li).join('') + '</ul>');
        }
      } else {
        parts.push(`<p>Mélange par kit — ${fr(z.doses.reduce((s, d) => s + d.dose, 0), 2)} kg :</p>`);
        parts.push('<ul>' + z.doses.map(li).join('') + '</ul>');
      }
    }
    parts.push('<p><u>À sortir pour ce groupe</u></p>');
    parts.push('<ul>' + g.aSortir.map(a =>
      `<li>${esc(a.libelle)} : ${a.totalKg != null ? `${fr(a.totalKg, 2)} kg` : ''}${a.totalKg != null && a.contenants ? ' — ' : ''}${a.contenants ? esc(a.contenants) : ''}</li>`).join('') + '</ul>');
  }
  return parts.join('\n');
}
