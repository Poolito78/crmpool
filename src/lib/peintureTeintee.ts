/**
 * peintureTeintee.ts — LA PEINTURE NEUTRE ISOMARK, TEINTÉE AU PIGMENT.
 *
 * « Il faut 220 m² de peinture neutre rouge RAL 3016 et 2 seaux de peinture
 * blanche » (D2Z, Hombleux, 29/11) : ISOMARK ne vend pas une peinture rouge,
 * il vend un seau de NEUTRE de 25 kg et le PIGMENT de 2,5 kg qui le teinte.
 * L'analyse cherchait « peinture rouge » chez Odoo et ne trouvait rien de juste.
 * Le devis attendu :
 *   ISOMARK.NEUTRE.25KG.12SEAUX × 9   (7 pour le rouge + 2 pour le blanc)
 *   PIGMENT2,5KG.L3016          × 7
 *   PIGMENT2,5KG.L9010          × 2
 *   port SH au poids.
 *
 * Règles (chargé d'affaires, 29/11) :
 *  - neutre à **0,75 kg/m²**, arrondi au seau de 25 kg SUPÉRIEUR ; un nombre
 *    de seaux écrit par le client est pris tel quel ;
 *  - pigment à **10 % du poids de peinture** — un pigment de 2,5 kg par seau —
 *    **20 % pour un jaune**, soit deux par seau ;
 *  - l'arrondi se fait PAR TEINTE : un seau se teinte d'une seule couleur,
 *    7 rouges et 2 blancs font 9 seaux, jamais un total de kilos arrondi une
 *    fois (c'est pourquoi ce n'est pas un `systeme` : `chiffrerZones`
 *    additionne les kilos des zones avant d'arrondir).
 *
 * Ne se déclenche que si le document parle de peinture NEUTRE : « 2 seaux de
 * peinture blanche » seuls peuvent désigner une peinture routière prête à
 * l'emploi, qui a ses propres articles.
 *
 * ⚠️ **On ne devine rien.** Une couleur sans RAL n'en reçoit un que s'il est
 * établi : blanc = RAL 9010 (règle du 29/11), jaune = RAL 1023 (jaune
 * signalisation, règle du calculateur Flowfast). Toute autre couleur garde sa
 * ligne de pigment SANS référence, « RAL à préciser ». Une peinture sans
 * surface ni nombre de seaux lisible reste telle quelle, « à préciser ».
 *
 * Les lignes produites portent le CODE ODOO exact (`referenceImposee`) : la
 * fiche est lue par référence chez Odoo, retenue d'office avec son prix, et
 * aucun voisin du catalogue local (PIGMENT2KG pour un pigment de 2,5 kg) ne
 * vient s'y substituer.
 */

import type { LigneAnalysee } from './analyseDocument';
import { libelleTeinte } from './ralColors';

export const REF_NEUTRE = 'ISOMARK.NEUTRE.25KG.12SEAUX';
export const POIDS_SEAU_NEUTRE = 25;
export const CONSO_NEUTRE_KG_M2 = 0.75;
export const POIDS_PIGMENT = 2.5;
export const refPigment = (ral: string) => `PIGMENT2,5KG.L${ral}`;

/**
 * Les couleurs dont le RAL est établi par une règle — et elles seules. Lues par
 * le DÉBUT du mot : le client écrit « BLANCHECHE ».
 */
const RAL_DE_COULEUR: [RegExp, string][] = [
  [/\bblanc/i, '9010'],
  [/\bjaune/i, '1023'],
];
/** Les couleurs qu'on reconnaît sans leur connaître de RAL : à préciser. */
const AUTRES_COULEURS = /\b(rouges?|bleue?s?|verte?s?|noire?s?|grise?s?|orange|marron|beige|violette?s?|rose)\b/i;

export interface TeintePeinture {
  /** Le RAL retenu, absent = à préciser. */
  ral?: string;
  /** Le mot du client (« rouge », « blanche »), pour l'écran. */
  couleur?: string;
}

/** Le RAL écrit, sinon celui que la couleur établit, sinon la couleur seule. */
export function teinteDePeinture(texte: string): TeintePeinture | undefined {
  /* « RAL 3016 », ou un code à quatre chiffres juste après la couleur (« blanc
     9010 ») — jamais un nombre seul : « 1000 m² » n'est pas le RAL 1000. Le
     code n'est retenu que si la table des RAL le connaît. */
  const apresCouleur = String(texte).match(/\b(?:blanc|jaune|rouge|bleu|vert|noir|gris|orange|marron|beige|violet|rose)\w*\s+(\d{4})\b(?!\s*(?:m²|m2|ml|kg|l\b|litres?|seaux?))/i)?.[1];
  const ral = String(texte).match(/\bRAL\s*[:.]?\s*(\d{4})\b/i)?.[1]
    ?? (apresCouleur && libelleTeinte(`RAL ${apresCouleur}`) ? apresCouleur : undefined);
  const couleur = String(texte).match(/\b(blanc\w*|jaune\w*|rouges?|bleue?s?|verte?s?|noire?s?|grise?s?|orange|marron|beige|violette?s?|rose)\b/i)?.[1]?.toLowerCase();
  if (ral) return { ral, couleur };
  for (const [re, r] of RAL_DE_COULEUR) if (re.test(texte)) return { ral: r, couleur };
  if (AUTRES_COULEURS.test(texte)) return { couleur };
  return undefined;
}

/** Jaune = 20 % de pigment : le mot, ou un RAL que la table nomme « Jaune… ». */
export function estJaune(t: TeintePeinture | undefined): boolean {
  if (!t) return false;
  if (t.couleur && /^jaune/.test(t.couleur)) return true;
  return !!t.ral && /\bjaune\b/i.test(libelleTeinte(`RAL ${t.ral}`) ?? '');
}

/** Pigments de 2,5 kg pour un nombre de seaux : 10 % du poids, 20 % en jaune. */
export function pigmentsPour(seaux: number, jaune: boolean): number {
  const kg = seaux * POIDS_SEAU_NEUTRE * (jaune ? 0.2 : 0.1);
  return Math.ceil(kg / POIDS_PIGMENT - 1e-9);
}

/** Seaux de neutre pour une surface : 0,75 kg/m², arrondi au seau supérieur. */
export function seauxPourSurface(m2: number): number {
  return Math.ceil((m2 * CONSO_NEUTRE_KG_M2) / POIDS_SEAU_NEUTRE - 1e-9);
}

const nombre = (s: string) => Number(s.replace(/\s/g, '').replace(',', '.'));

/** Ce que la ligne demande : des seaux écrits, ou une surface à couvrir. */
export function quantiteDePeinture(l: Pick<LigneAnalysee, 'description' | 'reference' | 'quantite' | 'unite'>):
  { seaux: number; explication: string } | undefined {
  const texte = `${l.reference || ''} ${l.description || ''}`;
  const unite = String(l.unite || '').toLowerCase();
  const seauxEcrits = texte.match(/(\d+(?:[.,]\d+)?)\s*seaux?\b/i);
  if (seauxEcrits) {
    const n = Math.ceil(nombre(seauxEcrits[1]) - 1e-9);
    return n > 0 ? { seaux: n, explication: `${n} seau${n > 1 ? 'x' : ''} demandé${n > 1 ? 's' : ''}` } : undefined;
  }
  if (/seau/.test(unite) && l.quantite > 0) {
    const n = Math.ceil(l.quantite - 1e-9);
    return { seaux: n, explication: `${n} seau${n > 1 ? 'x' : ''} demandé${n > 1 ? 's' : ''}` };
  }
  const m2Ecrits = texte.match(/(\d[\d\s]*(?:[.,]\d+)?)\s*m(?:²|2)(?![a-z0-9])/i);
  const m2 = m2Ecrits ? nombre(m2Ecrits[1]) : /m(²|2)/.test(unite) ? l.quantite : NaN;
  if (m2 > 0) {
    const n = seauxPourSurface(m2);
    const kg = Math.round(m2 * CONSO_NEUTRE_KG_M2 * 100) / 100;
    return { seaux: n, explication: `${m2} m² × ${String(CONSO_NEUTRE_KG_M2).replace('.', ',')} kg/m² = ${String(kg).replace('.', ',')} kg → ${n} seau${n > 1 ? 'x' : ''} de 25 kg` };
  }
  if (/^kg$/.test(unite) && l.quantite > 0) {
    const n = Math.ceil(l.quantite / POIDS_SEAU_NEUTRE - 1e-9);
    return { seaux: n, explication: `${l.quantite} kg → ${n} seau${n > 1 ? 'x' : ''} de 25 kg` };
  }
  return undefined;
}

/** Le document parle-t-il de peinture ? (condition d'entrée, avec « neutre ») */
const EST_PEINTURE = /\bpeintures?\b/i;

/**
 * La ligne demande-t-elle de la peinture (et pas un pigment, un diluant…) ?
 * Le mot « peinture » ne suffit pas à la reconnaître : « 2 seau de blanc 9010
 * en peinture neutre isomark » (D2Z, 29/11) devient sous la lecture une ligne
 * « Blanc 9010 — 2 seaux », sans le mot. Dans un document qui parle de
 * peinture neutre, une ligne en SEAUX qui nomme une teinte, ou qui dit
 * « neutre », en est aussi.
 */
function estLignePeinture(l: Pick<LigneAnalysee, 'description' | 'reference' | 'unite'>): boolean {
  const texte = `${l.reference || ''} ${l.description || ''}`;
  if (/\b(pigments?|diluants?|billes?|solvants?|durcisseurs?|catalys\w*)\b/i.test(texte)) return false;
  if (EST_PEINTURE.test(texte) || /\bneutres?\b/i.test(texte)) return true;
  const enSeaux = /\bseaux?\b/i.test(texte) || /seau/i.test(String(l.unite || ''));
  return enSeaux && !!teinteDePeinture(texte);
}

export interface PeintureTeintee {
  lignes: LigneAnalysee[];
  /** Le calcul, une phrase par demande, pour les notes de l'analyse. */
  explications: string[];
  /** Ce qui n'a pas pu être chiffré sans deviner. */
  aPreciser: string[];
}

/**
 * Les lignes de peinture d'une demande, remplacées par le neutre et ses
 * pigments. `null` quand le document ne parle pas de peinture neutre ou
 * qu'aucune ligne n'a pu être convertie : l'analyse reste alors intacte.
 */
export function convertirPeintureTeintee(lignes: LigneAnalysee[], texteSource = ''): PeintureTeintee | null {
  const toutLeTexte = [texteSource, ...lignes.map(l => `${l.reference || ''} ${l.description || ''}`)].join('\n');
  if (!/\bneutres?\b/i.test(toutLeTexte) || !EST_PEINTURE.test(toutLeTexte)) return null;

  let seauxTotal = 0;
  const pigments = new Map<string, { teinte: TeintePeinture; n: number; seaux: number }>();
  const explications: string[] = [];
  const aPreciser: string[] = [];
  let premiere = -1;
  const gardees: { i: number; l: LigneAnalysee }[] = [];

  lignes.forEach((l, i) => {
    const texte = `${l.reference || ''} ${l.description || ''}`;
    if (!estLignePeinture(l)) { gardees.push({ i, l }); return; }
    const q = quantiteDePeinture(l);
    if (!q) {
      aPreciser.push(`« ${l.description || l.reference} » : ni surface ni nombre de seaux lisible — ligne laissée telle quelle.`);
      gardees.push({ i, l });
      return;
    }
    if (premiere < 0) premiere = i;
    seauxTotal += q.seaux;
    const teinte = teinteDePeinture(texte);
    let detail = `${(l.description || l.reference).trim()} : ${q.explication}`;
    if (teinte) {
      const jaune = estJaune(teinte);
      const n = pigmentsPour(q.seaux, jaune);
      const cle = teinte.ral ?? `?${teinte.couleur}`;
      const prec = pigments.get(cle);
      if (prec) { prec.n += n; prec.seaux += q.seaux; } else pigments.set(cle, { teinte, n, seaux: q.seaux });
      detail += `, ${n} pigment${n > 1 ? 's' : ''} de 2,5 kg (${jaune ? '20' : '10'} %)`
        + (teinte.ral ? ` RAL ${teinte.ral}` : ` — teinte « ${teinte.couleur} », RAL à préciser`);
      if (!teinte.ral) aPreciser.push(`Peinture ${teinte.couleur} : aucun RAL écrit ni établi — pigment sans référence, RAL à préciser.`);
    } else {
      detail += ', sans teinte (neutre seul)';
    }
    explications.push(detail);
  });

  if (premiere < 0) return aPreciser.length ? { lignes, explications, aPreciser } : null;

  const neutre: LigneAnalysee = {
    reference: REF_NEUTRE,
    description: 'ISOMARK NEUTRE 25 KG',
    quantite: seauxTotal,
    unite: 'u',
    referenceImposee: true,
  };
  const lignesPigment: LigneAnalysee[] = [...pigments.values()].map(({ teinte, n }) => {
    const nom = teinte.ral ? libelleTeinte(`RAL ${teinte.ral}`) : undefined;
    return {
      reference: teinte.ral ? refPigment(teinte.ral) : '',
      description: teinte.ral
        ? `PIGMENT (2,5KG) ${nom ?? `RAL ${teinte.ral}`}`
        : `PIGMENT (2,5KG) — teinte ${teinte.couleur}, RAL à préciser`,
      quantite: n,
      unite: 'u',
      referenceImposee: true,
    };
  });

  /* Le neutre et ses pigments prennent la place de la première peinture ;
     les autres lignes gardent leur ordre. */
  const avant = gardees.filter(g => g.i < premiere).map(g => g.l);
  const apres = gardees.filter(g => g.i > premiere).map(g => g.l);
  return { lignes: [...avant, neutre, ...lignesPigment, ...apres], explications, aPreciser };
}
