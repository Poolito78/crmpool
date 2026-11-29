/**
 * LES SUIVIS DE MARCHÉ, CLASSÉS DANS LEUR DOSSIER OUTLOOK « ISO AO ».
 *
 * « AO MC MDT Ville de Calais », « AO MC MDT CA Hénin Carvin » (26/11) : des
 * mails internes de suivi d'appel d'offres, que l'utilisateur range à la main
 * dans Outlook sous `ISO AO \ 62 - Calais`, un dossier par collectivité.
 * L'Agent mail propose ce classement d'un clic.
 *
 * MonCRM ne voit pas Outlook : la macro (`ExporterMailsNonLus`,
 * `EcrireDossiersOutlook`) écrit à chaque passage la liste des dossiers sous
 * ISO AO dans `dossiers-outlook.txt` ; le clic dépose l'ordre
 * `DEPLACER|ISO AO\62 - Calais` dans `commandes-outlook.txt`, que
 * `DrapeauxAgentMail` applique (dossier absent sous ISO AO : il est créé).
 *
 * ⚠️ **On ne devine pas le dossier.** Il n'est proposé que si un mot propre à
 * son nom (« CALAIS ») est dans l'objet ou le chantier, et qu'aucun autre
 * dossier n'en a autant. Sinon : à choisir, ou un nouveau dossier au nom du
 * chantier — sans numéro de département inventé.
 */

export const RACINE_AO = 'ISO AO';

/** « AO » en mot (casse respectée : « Ao » d'un prénom n'en est pas), « appel d'offres ». */
export function estSuiviMarche(sujet: string): boolean {
  const s = String(sujet || '');
  return /(^|[^A-Za-z0-9])AO([^A-Za-z0-9]|$)/.test(s) || /\bappels? d['’ ]offres?\b/i.test(s);
}

const norme = (s: string) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();

/* Ce qui ne désigne pas une collectivité : « Ville de », « CA », « Com Agglo ». */
const GENERIQUES = new Set([
  'VILLE', 'AGGLO', 'COM', 'COMMUNAUTE', 'COMMUNE', 'METROPOLE', 'DEPARTEMENT', 'CONSEIL', 'REGION', 'MAIRIE',
  'MDT', 'MARCHE', 'MARCHES', 'CLIENTS', 'SAINT', 'SAINTE', 'SUR', 'LES', 'DES', 'LA', 'LE', 'DE', 'DU', 'ET', 'SS',
]);

const motsPropres = (s: string) =>
  norme(s).split(/[^A-Z]+/).filter(m => m.length >= 3 && !GENERIQUES.has(m));

/** Le nom affiché d'un dossier : « 62 - Calais » → « Calais ». */
export function libelleDossier(chemin: string): string {
  const dernier = chemin.split('\\').pop() || chemin;
  return dernier.replace(/^\s*\d+\s*-\s*/, '').trim();
}

/** Les dossiers sous ISO AO (lus dans `dossiers-outlook.txt`), sans la racine. */
export function dossiersAO(chemins: string[]): string[] {
  const prefixe = `${RACINE_AO}\\`.toUpperCase();
  return chemins.filter(c => c.toUpperCase().startsWith(prefixe));
}

/**
 * Le dossier où classer ce mail, ou `undefined` : celui dont le plus de mots
 * propres se lisent dans l'objet et le chantier, s'il est seul en tête.
 */
export function dossierAOPropose(texte: string, chemins: string[]): string | undefined {
  const lus = new Set(motsPropres(texte));
  let meilleur: string | undefined;
  let score = 0;
  let egalite = false;
  for (const c of dossiersAO(chemins)) {
    const n = motsPropres(libelleDossier(c)).filter(m => lus.has(m)).length;
    if (n > score) { meilleur = c; score = n; egalite = false; }
    else if (n === score && n > 0) egalite = true;
  }
  return score > 0 && !egalite ? meilleur : undefined;
}

/** Un nom de dossier tapé → un nom valide pour Outlook (ni « \ » ni caractères de contrôle). */
export function nomDossierValide(nom: string): string {
  return [...String(nom || '')].map(c => (c.charCodeAt(0) < 32 || '\\/:*?"<>|'.includes(c) ? ' ' : c)).join('')
    .replace(/\s+/g, ' ').trim().slice(0, 80);
}
