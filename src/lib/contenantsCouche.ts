/**
 * LES CONTENANTS D'UNE COUCHE, POUR LA LECTURE (03/12).
 *
 * En « Qté chantier », la quantité d'une ligne est le besoin CUMULÉ de toutes
 * les lignes du même article, arrondi une seule fois au conditionnement et
 * porté par la première (`recalcChantier`, `Devis.tsx`) : le quartz du
 * primaire affiche 184 sacs, celui de la masse 0. C'est juste pour la
 * commande, illisible pour qui relit le devis couche par couche.
 *
 * On rend donc, à côté de la quantité, ce que la couche demanderait SEULE —
 * « (23 × 25 kg) » pour 575 kg de quartz — en gris, entre parenthèses, dans
 * l'éditeur comme dans le PDF. Une information : elle n'entre JAMAIS dans le
 * total de la ligne, qui reste celui de la quantité commandée.
 */

const fr = (n: number) => String(Math.round(n * 1000) / 1000).replace('.', ',');

/**
 * `null` hors « Qté chantier », sans besoin calculable, ou quand la couche
 * seule demande exactement la quantité de la ligne (rien à apprendre).
 *
 * @param besoin   le besoin de la couche : kg (surface × conso), ou m² pour
 *                 un article qui se compte à la couverture
 * @param parUnite ce que contient un conditionnement, dans la même unité
 */
export function contenantsCouche(
  ligne: { qteMode?: string; quantite?: number },
  besoin: number | null | undefined,
  parUnite: number | null | undefined,
  unite: 'kg' | 'm²' = 'kg',
): string | null {
  if (ligne.qteMode !== 'chantier') return null;
  if (besoin == null || !(besoin > 0) || !parUnite || !(parUnite > 0)) return null;
  const n = Math.ceil(besoin / parUnite - 1e-9);
  if (n === (ligne.quantite || 0)) return null;
  return `(${n} × ${fr(parUnite)} ${unite})`;
}

/** Le titre au survol, le même partout. */
export const TITRE_CONTENANTS_COUCHE =
  'Contenants que cette couche demande seule — information, non comptée : la quantité de la ligne est le besoin cumulé du chantier (« Qté chantier »).';
