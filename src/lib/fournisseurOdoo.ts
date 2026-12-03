/**
 * LE FICHIER PARTENAIRES D'ODOO, LU POUR CRÉER UN FOURNISSEUR — EN LECTURE.
 *
 * Odoo ne sépare pas clients et fournisseurs : la même fiche sert aux deux
 * sens. La recherche passe par `odoo-prix` (`rechercheClient`), sur la raison
 * sociale, la ville, le courriel ou la TVA ; rien n'est écrit chez Odoo.
 *
 * La fiche retenue est recopiée dans MonCRM, avec « partenaire #id » dans les
 * notes (`odooIdDuFournisseur` le relit pour `odoo-achat`). Un fournisseur
 * déjà présent — même courriel, ou même raison sociale — est réutilisé, pas
 * doublé. Franco, transport et délai de règlement ne se lisent pas sur une
 * fiche partenaire : ils restent à zéro, à compléter, jamais inventés.
 *
 * Servi par l'analyse de document et par l'onglet Fournisseurs de la fiche
 * article (« Nouveau fournisseur » → Chercher dans Odoo).
 */
import { supabase } from '@/integrations/supabase/client';
import type { Client, Fournisseur } from './store';

/** Une fiche du fichier partenaires d'Odoo, telle que la renvoie `odoo-prix`. */
export interface PartenaireOdoo {
  id: number;
  nom: string;
  email: string;
  ville: string;
  codePostal: string;
  adresse: string;
  telephone: string;
  mobile: string;
  tva: string;
  estSociete: boolean;
  societeMere: string;
  contrat: string;
  /** `type` Odoo : contact, invoice, delivery, other (fonction redéployée). */
  type?: string;
  /** Fonction d'une personne (fonction redéployée). */
  fonction?: string;
}

export async function chercherPartenairesOdoo(terme: string): Promise<PartenaireOdoo[]> {
  return (await chercherPartenairesOdooParMots(terme)).partenaires;
}

async function interrogerOdoo(terme: string): Promise<PartenaireOdoo[]> {
  const { data, error } = await supabase.functions.invoke('odoo-prix', {
    body: { rechercheClient: terme.trim() },
  });
  if (error) throw new Error(error.message || 'Odoo injoignable');
  if (data?.erreur) throw new Error(data.erreur);
  return data?.partenaires ?? [];
}

/**
 * Les mots d'une raison sociale qui désignent la société : ni forme
 * juridique, ni métier commun à cent fiches (« SIGNALISATION »).
 */
const MOTS_GENERIQUES = new Set([
  'sarl', 'sas', 'sasu', 'sa', 'eurl', 'sci', 'snc', 'ets', 'etablissements', 'societe',
  'ste', 'groupe', 'group', 'france', 'services', 'service', 'industrie', 'industries',
  'signalisation', 'signalisations', 'signaletique', 'marquage', 'marquages', 'routiere',
  'route', 'routes', 'travaux', 'publics', 'agence', 'entreprise', 'compagnie', 'cie',
  'les', 'des', 'de', 'du', 'la', 'le', 'et',
]);

/** Minuscules sans accents : la clé de comparaison d'un mot. */
export const cleMot = (mot: string): string =>
  mot.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/**
 * Les mots d'une raison sociale, accents gardés (Odoo compare en `ilike`,
 * sans retirer les accents) ; apostrophes et ponctuation deviennent des
 * blancs. Un courriel reste entier.
 */
export const motsDeRaisonSociale = (texte: string): string[] =>
  texte
    .replace(/[^\p{L}\p{N}@.\-_]+/gu, ' ')
    .replace(/\.(?=\s|$)/g, ' ')
    .split(/\s+/)
    .filter(m => m.length >= 2);

export const motsDistinctifs = (texte: string): string[] => {
  const vus = new Set<string>();
  return motsDeRaisonSociale(texte).filter(m => {
    const cle = cleMot(m);
    if (cle.length < 3 || MOTS_GENERIQUES.has(cle) || vus.has(cle)) return false;
    vus.add(cle);
    return true;
  });
};

/**
 * La recherche Odoo, tolérante à la façon d'écrire le nom.
 *
 * « REFLEX' SIGNALISATION » ne trouvait rien : `odoo-prix` cherche chaque
 * mot tel quel, et « REFLEX' » — apostrophe comprise — n'est dans aucune
 * fiche. La ponctuation est donc retirée d'abord. Si le nom entier ne rend
 * toujours rien, chaque mot DISTINCTIF est cherché seul (« REFLEX »), et
 * `motsRetenus` le dit : ce sont des fiches approchantes, à choisir, jamais
 * retenues d'office.
 */
export async function chercherPartenairesOdooParMots(
  terme: string,
): Promise<{ partenaires: PartenaireOdoo[]; motsRetenus?: string[] }> {
  const brut = terme.trim();
  const nettoye = motsDeRaisonSociale(brut).join(' ');
  const premier = await interrogerOdoo(nettoye.length >= 3 ? nettoye : brut);
  if (premier.length) return { partenaires: premier };

  const mots = motsDistinctifs(brut);
  /* Un seul mot distinctif, et c'est déjà ce qu'on a cherché. */
  if (!mots.length || (mots.length === 1 && cleMot(mots[0]) === cleMot(nettoye))) return { partenaires: [] };
  const vus = new Set<number>();
  const partenaires: PartenaireOdoo[] = [];
  const motsRetenus: string[] = [];
  for (const mot of mots.slice(0, 3)) {
    const trouves = await interrogerOdoo(mot);
    if (trouves.length) motsRetenus.push(mot);
    for (const p of trouves) {
      if (!vus.has(p.id)) { vus.add(p.id); partenaires.push(p); }
    }
  }
  return { partenaires: partenaires.slice(0, 30), motsRetenus };
}

/** La société d'une fiche : un contact rattaché désigne sa société mère. */
export const societePartenaire = (p: PartenaireOdoo) => (p.estSociete ? p.nom : (p.societeMere || p.nom));

/**
 * Le fournisseur MonCRM d'une fiche Odoo : celui qui existe déjà (courriel,
 * sinon raison sociale exacte), ou une fiche neuve à ajouter.
 */
export function fournisseurDepuisPartenaire(
  p: PartenaireOdoo,
  fournisseurs: Fournisseur[],
  nouvelId: () => string,
): { fournisseur: Fournisseur; existant: boolean } {
  const societe = societePartenaire(p);
  const email = (p.email || '').trim().toLowerCase();
  const existant = fournisseurs.find(f =>
    (email && (f.email || '').trim().toLowerCase() === email)
    || (f.societe || f.nom || '').trim().toLowerCase() === societe.trim().toLowerCase());
  if (existant) return { fournisseur: existant, existant: true };
  return {
    existant: false,
    fournisseur: {
      id: nouvelId(),
      /* Le nom de la personne quand la fiche Odoo en est une ; sinon vide —
         une raison sociale n'est pas un nom de contact. */
      nom: p.estSociete ? '' : p.nom,
      societe,
      email: p.email || '',
      telephone: p.telephone || p.mobile || '',
      telephoneMobile: p.mobile || undefined,
      adresse: p.adresse || '',
      ville: p.ville || '',
      codePostal: p.codePostal || '',
      notes: `Fiche reprise du fichier Odoo (partenaire #${p.id}).`,
      francoPort: 0,
      coutTransport: 0,
      delaiReglement: '',
      dateCreation: new Date().toISOString().split('T')[0],
    },
  };
}

/* ── Un CLIENT MonCRM qui devient aussi fournisseur ─────────────────────────
 *
 * REFLEX' SIGNALISATION nous achète des panneaux ET nous envoie ses offres :
 * la société est déjà au fichier clients, avec ses coordonnées. Les ressaisir
 * dans une fiche fournisseur, ou partir d'une fiche nue, serait perdre ce
 * qu'on sait déjà. Les clients qui portent un mot DISTINCTIF du nom lu sont
 * donc proposés ; un clic recopie leurs coordonnées dans un fournisseur
 * (réutilisé s'il existe déjà : même courriel ou même raison sociale). Rien
 * n'est retenu d'office — un mot commun ne prouve pas que c'est la même
 * société. */

export interface ClientCandidatFournisseur {
  client: Client;
  /** Les mots du nom lu retrouvés sur la fiche client. */
  mots: string[];
}

const motsDuClient = (c: Client): Set<string> => {
  const domaine = (c.email || '').split('@')[1]?.split('.')[0] ?? '';
  return new Set(
    [...motsDeRaisonSociale(`${c.societe || ''} ${c.nom || ''}`), domaine]
      .map(cleMot)
      .filter(m => m.length >= 3),
  );
};

/** Les clients que désigne le nom d'un fournisseur lu sur un document. */
export function clientsPourFournisseur(
  nom: string,
  clients: Client[],
  max = 5,
): ClientCandidatFournisseur[] {
  const cles = motsDistinctifs(nom).map(cleMot);
  if (!cles.length) return [];
  return clients
    .map(client => {
      const siens = motsDuClient(client);
      return { client, mots: cles.filter(m => siens.has(m)) };
    })
    .filter(c => c.mots.length > 0)
    .sort((a, b) => b.mots.length - a.mots.length
      || (a.client.societe || a.client.nom).localeCompare(b.client.societe || b.client.nom))
    .slice(0, max);
}

/** Le fournisseur tiré d'une fiche client : l'existant, ou une fiche neuve. */
export function fournisseurDepuisClient(
  client: Client,
  fournisseurs: Fournisseur[],
  nouvelId: () => string,
): { fournisseur: Fournisseur; existant: boolean } {
  const societe = (client.societe || client.nom || '').trim();
  const email = (client.email || '').trim().toLowerCase();
  const existant = fournisseurs.find(f =>
    (email && (f.email || '').trim().toLowerCase() === email)
    || cleMot((f.societe || f.nom || '').trim()) === cleMot(societe));
  if (existant) return { fournisseur: existant, existant: true };

  const identite = [
    client.tvaIntra ? `TVA ${client.tvaIntra}` : '',
    client.siret ? `SIRET ${client.siret}` : '',
  ].filter(Boolean).join(' · ');
  return {
    existant: false,
    fournisseur: {
      id: nouvelId(),
      /* Le nom d'une personne quand la fiche client en porte un distinct de
         la société ; sinon vide, comme une fiche reprise d'Odoo. */
      nom: client.nom && cleMot(client.nom) !== cleMot(societe) ? client.nom : '',
      societe,
      email: client.email || '',
      telephone: client.telephone || client.telephoneMobile || '',
      telephoneMobile: client.telephoneMobile || undefined,
      adresse: client.adresse || '',
      ville: client.ville || '',
      codePostal: client.codePostal || '',
      notes: `Fiche reprise du client MonCRM « ${societe} » (également client).`
        + (identite ? ` ${identite}.` : ''),
      francoPort: 0,
      coutTransport: 0,
      delaiReglement: '',
      dateCreation: new Date().toISOString().split('T')[0],
    },
  };
}
