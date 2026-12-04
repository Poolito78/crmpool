/**
 * LA RECHERCHE D'UN SYSTÈME À LA FRAPPE (04/12).
 *
 * La liste « Chiffrer en système » compte des dizaines de noms — fiches
 * Flowcrete et devis modèles mêlés, en capitales ou non. On la filtre comme
 * la recherche d'article : MOT À MOT, dans n'importe quel ordre, sans casse
 * ni accents, le point et le tiret valant l'espace. « sf41 marq » trouve
 * « Marquage sur existant Flowcoat SF41 filmogène » ; « bc uni » trouve les
 * trois Flowshield / Flowfast BC Uni.
 *
 * Ordre : le nom qui COMMENCE par la saisie d'abord, puis celui dont un mot
 * commence par le premier mot tapé, puis le reste ; alphabétique à égalité.
 */

export function normaliserRecherche(s: string): string {
  return s
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[.\-_/+()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function filtrerSystemes(noms: string[], saisie: string): string[] {
  const q = normaliserRecherche(saisie);
  if (!q) return noms;
  const mots = q.split(' ');
  const rang = (nom: string): number => {
    const n = normaliserRecherche(nom);
    if (n.startsWith(q)) return 0;
    if (n.split(' ').some(m => m.startsWith(mots[0]))) return 1;
    return 2;
  };
  return noms
    .filter(nom => {
      const n = normaliserRecherche(nom);
      return mots.every(m => n.includes(m));
    })
    .map(nom => ({ nom, r: rang(nom) }))
    .sort((a, b) => a.r - b.r || a.nom.localeCompare(b.nom, 'fr', { sensitivity: 'base', numeric: true }))
    .map(x => x.nom);
}
