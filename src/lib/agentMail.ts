/**
 * L'Agent mail : trier les mails non lus, repérer les demandes de devis.
 *
 * Deux sources, sans rien demander à Azure pour la première :
 *  - les mails EXPORTÉS PAR OUTLOOK : la macro `outlook_macro/
 *    ExporterMailsNonLus.bas` enregistre les non lus en .msg dans un dossier
 *    OneDrive (`dossierMails.ts`) puis ouvre MonCRM sur `?agentMail=1` ; on
 *    peut aussi glisser des mails d'Outlook dans la fenêtre ;
 *  - les mails TRANSFÉRÉS depuis le mobile à l'adresse MonCRM (Postmark
 *    Inbound → fonction `agent-mail-depot` → table `mails_agent`,
 *    `mailsTransferes.ts`) : `mailTransfere` retrouve sous « De : … Objet : … »
 *    l'expéditeur d'origine, sans quoi le client serait… le commercial ;
 *  - en option, la connexion directe Microsoft 365 (`microsoftGraph.ts`), qui
 *    exige une inscription d'application dans Entra ID.
 *
 * Ici, ce qui se teste sans réseau — en-têtes d'un .eml, texte envoyé au
 * modèle, lecture de sa réponse, rapprochement de l'expéditeur avec le
 * fichier clients.
 *
 * ⚠️ **L'AGENT NE CHIFFRE RIEN.** Il résume et classe ; « Proposer un devis »
 * télécharge le mail entier (.eml, pièces jointes comprises) et le confie à
 * l'analyse de document, qui fait déjà tout le travail — client, articles,
 * prix Odoo, systèmes. Un second chiffrage ici finirait par contredire le
 * premier.
 *
 * ⚠️ **Le client se retrouve par l'ADRESSE, jamais par ce que dit le modèle.**
 * Adresse exacte (fiche ou contact), puis même personne sous une autre adresse
 * (`clientsParPersonne`), puis domaine — et seulement si la réponse est
 * unique. Un domaine grand public (gmail, orange…) ou le nôtre ne désigne
 * personne (`societeDepuisEmail` rend alors une chaîne vide). La société citée
 * par le modèle ne sert qu'à l'affichage.
 */

import type { CorpsGemini } from './modelesIA';
import { clientsParPersonne, type ClientAvecContacts } from './rapprochementClient';
import { coupeSignature, decouperFil, societeDepuisEmail } from './chiffrage';

export type CategorieMail = 'demande_devis' | 'suite_devis' | 'devis_fournisseur' | 'commande' | 'commande_achat' | 'autre';

export const CATEGORIE_MAIL: Record<CategorieMail, { label: string; couleur: string }> = {
  demande_devis: { label: 'Demande de devis', couleur: 'bg-primary/10 text-primary' },
  suite_devis:   { label: 'Suite de devis',   couleur: 'bg-warning/15 text-warning' },
  devis_fournisseur: { label: 'Devis fournisseur', couleur: 'bg-violet-500/15 text-violet-700 dark:text-violet-300' },
  commande:      { label: 'Commande client',  couleur: 'bg-success/15 text-success' },
  commande_achat: { label: 'Commande achat',  couleur: 'bg-sky-500/15 text-sky-700 dark:text-sky-300' },
  autre:         { label: 'Autre',            couleur: 'bg-muted text-muted-foreground' },
};

export interface TriMail {
  id: string;
  categorie: CategorieMail;
  /** 0-100 : certitude du modèle que le classement est juste. */
  confiance: number;
  resume: string;
  societe?: string;
  chantier?: string;
  /** Ce qui est demandé, une entrée par article ou prestation. */
  demandes: string[];
  delai?: string;
}

/** Un mail tel que l'agent le montre, quelle que soit sa source. */
export interface MailAgent {
  id: string;
  sujet: string;
  deNom: string;
  deEmail: string;
  /** ISO 8601. */
  recuLe: string;
  corps: string;
  piecesJointes: string[];
  source: 'outlook' | 'fichier' | 'transfert';
  /** Lien Outlook web (source `outlook`). */
  lienWeb?: string;
  /** Le .msg / .eml lui-même (source `fichier`). */
  fichier?: File;
  /** Lu dans le dossier d'export : peut y être rangé dans « Traites ». */
  duDossier?: boolean;
  /** EntryID Outlook (index de la macro) : lien `outlook:` vers le mail. */
  entryId?: string;
  /** Ligne de `mails_agent` (source `transfert`). */
  ligneId?: string;
}

export function estFichierMail(nom: string): boolean {
  return /\.(msg|eml)$/i.test(nom);
}

/** Pièces jointes qui n'en sont pas : les images d'une signature Outlook. */
export function pieceJointeUtile(nom: string): boolean {
  return !/^(image|outlook-)\w*\.(png|jpe?g|gif|bmp)$/i.test(nom.trim());
}

/**
 * La date de réception portée par le nom du fichier — la macro nomme
 * « 20261013-0942 - Objet.msg » : la date du fichier, elle, est celle de
 * l'export.
 */
export function dateDuNom(nom: string): string | undefined {
  const m = /^(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})/.exec(nom);
  if (!m) return undefined;
  const d = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
  return isNaN(d.getTime()) ? undefined : d.toISOString();
}

/** Décode les mots encodés RFC 2047 (« =?utf-8?B?…?= », « =?iso-8859-1?Q?…?= »). */
export function decoderMotsEncodes(v: string): string {
  return v
    .replace(/(=\?[^?]+\?[BQ]\?[^?]*\?=)\s+(?==\?)/gi, '$1')
    .replace(/=\?([^?]+)\?([BQ])\?([^?]*)\?=/gi, (tout, jeu: string, enc: string, txt: string) => {
      try {
        let octets: Uint8Array;
        if (enc.toUpperCase() === 'B') {
          octets = Uint8Array.from(atob(txt), c => c.charCodeAt(0));
        } else {
          const t = txt.replace(/_/g, ' ');
          const res: number[] = [];
          for (let i = 0; i < t.length; i++) {
            if (t[i] === '=' && /^[0-9A-F]{2}$/i.test(t.slice(i + 1, i + 3))) { res.push(parseInt(t.slice(i + 1, i + 3), 16)); i += 2; }
            else res.push(t.charCodeAt(i));
          }
          octets = Uint8Array.from(res);
        }
        return new TextDecoder(jeu.toLowerCase()).decode(octets);
      } catch { return tout; }
    });
}

/** Objet, expéditeur et date d'un .eml brut. */
export function enteteEml(brut: string): { sujet: string; deNom: string; deEmail: string; date?: string } {
  const fin = brut.search(/\r?\n\r?\n/);
  const entete = (fin > 0 ? brut.slice(0, fin) : brut).replace(/\r?\n[ \t]+/g, ' ');
  const champ = (nom: string) => {
    const m = new RegExp(`^${nom}:[ \t]*(.*)$`, 'mi').exec(entete);
    return m ? decoderMotsEncodes(m[1].trim()) : '';
  };
  const de = champ('From');
  const email = (/<([^>]+@[^>]+)>/.exec(de)?.[1] || /[\w.+-]+@[\w.-]+/.exec(de)?.[0] || '').trim().toLowerCase();
  const deNom = de.replace(/<[^>]*>/, '').replace(/^["'\s]+|["'\s]+$/g, '').trim();
  const d = new Date(champ('Date'));
  return {
    sujet: champ('Subject'),
    deNom: deNom && deNom.toLowerCase() !== email ? deNom : '',
    deEmail: email,
    date: isNaN(d.getTime()) ? undefined : d.toISOString(),
  };
}

export interface MailATrier {
  id: string;
  sujet: string;
  deNom: string;
  deEmail: string;
  corps: string;
  piecesJointes: string[];
}

/**
 * Le corps sans l'historique cité : seul le dernier message compte pour
 * classer, et l'historique d'un fil de dix échanges noierait le modèle.
 */
export function corpsUtile(corps: string, max = 2500): string {
  const lignes = String(corps || '').replace(/\r/g, '').split('\n');
  const coupe = lignes.findIndex(l =>
    /^\s*(De|From)\s*:\s*\S/i.test(l)
    || /^-{2,}\s*(Message d'origine|Original Message)/i.test(l)
    || /^Le .{6,80}a écrit\s*:\s*$/i.test(l)
    || /^On .{6,80}wrote\s*:\s*$/i.test(l));
  const garde = (coupe > 0 ? lignes.slice(0, coupe) : lignes).filter(l => !/^\s*>/.test(l));
  return garde.join('\n').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, max);
}

const CONSIGNE = `Tu tries la boîte de réception d'un commercial de signalisation routière et de résines de sol (ISOSIGN / ISOFLOOR / ISOMARK).
Pour CHAQUE mail fourni, rends un objet JSON :
- "id" : l'identifiant reçu, recopié tel quel ;
- "categorie" : "demande_devis" (un client ou prospect NOUS demande un prix, un chiffrage, une offre, une cotation, un tarif pour des articles ou un chantier),
  "suite_devis" (question, relance, modification ou réponse sur un devis que nous avons envoyé),
  "devis_fournisseur" (un FOURNISSEUR nous envoie SON devis, son offre de prix, sa proforma ou son tarif — adressé à ISOSIGN / ISOFLOOR / ISOMARK, ex. « Devis DV5308 pour ISOSIGN » : c'est un achat, jamais une demande de devis),
  "commande" (un CLIENT nous passe commande, accord, commande ferme, accusé de réception d'une commande client AF…),
  "commande_achat" (une commande que NOUS passons à un fournisseur : bon de commande d'achat, numéro P suivi de 5 chiffres, ex. « Commande (Ref P30217) » ; ET la confirmation ou l'accusé de réception qu'un FOURNISSEUR nous envoie pour notre commande, ex. « Tremco CPG France-Confirmation commande 0700545165 »),
  "autre" (tout le reste : publicité, newsletter, interne, facture fournisseur, notification automatique…) ;
- "confiance" : 0 à 100 ;
- "resume" : 1 à 2 phrases en français, factuelles ;
- "societe" : la société qui écrit, si elle est claire (sinon omis) ;
- "chantier" : le chantier ou la ville des travaux s'ils sont cités ;
- "demandes" : liste courte de ce qui est demandé, avec quantités et dimensions telles qu'écrites (ex. "12 panneaux AB4 700", "350 m² Flowfast 319") — vide si rien ;
- "delai" : date ou délai souhaité s'il est cité.
Un mail peut porter sous « Échanges précédents » le fil qui l'a précédé (mail transféré, réponse « voir ci-dessous ») : c'est souvent là que le client liste les produits et les quantités. Relève-les dans "demandes" et tiens-en compte dans le résumé et la catégorie ; le dernier message reste celui qui dit ce qu'on attend (chiffrer, relancer, commander).
N'invente rien : une information absente du mail est omise. Les noms de pièces jointes (plan, DCE, bordereau, DPGF…) comptent comme indices de demande de devis.
Réponds UNIQUEMENT par un tableau JSON, un objet par mail, dans l'ordre reçu.`;

/**
 * Le dernier message, puis le fil qui le précède — sans les signatures, dont
 * les numéros passent pour des quantités. Le fil n'était pas envoyé : sur une
 * demande transférée « à chiffrer, voir ci-dessous », le résumé ne voyait
 * que cette phrase et jamais les produits.
 */
export function corpsEtFil(corps: string, maxDernier = 2500, maxFil = 4000): string[] {
  const [dernier = '', ...precedents] = decouperFil(corps);
  const res = [coupeSignature(dernier).replace(/\n{3,}/g, '\n\n').trim().slice(0, maxDernier)];
  let fil = '';
  for (const p of precedents) {
    const net = coupeSignature(p).replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
    if (!net) continue;
    const reste = maxFil - fil.length;
    if (reste <= 0) break;
    fil += (fil ? '\n---\n' : '') + net.slice(0, reste);
  }
  if (fil) res.push('', 'Échanges précédents :', fil);
  return res;
}

export function invitationTri(mails: MailATrier[]): CorpsGemini {
  const texte = mails.map(m => [
    `### id: ${m.id}`,
    `De : ${m.deNom} <${m.deEmail}>`,
    `Objet : ${m.sujet}`,
    m.piecesJointes.length ? `Pièces jointes : ${m.piecesJointes.join(', ')}` : '',
    '',
    ...corpsEtFil(m.corps),
  ].filter(l => l !== '').join('\n')).join('\n\n');
  return {
    systemInstruction: { parts: [{ text: CONSIGNE }] },
    contents: [{ role: 'user', parts: [{ text: texte }] }],
    generationConfig: { responseMimeType: 'application/json', temperature: 0 },
  };
}

/**
 * Un robot n'attend pas de devis : classé sans le modèle. Le quota gratuit de
 * Gemini tient en quelques requêtes et sert aussi à l'analyse de document —
 * 709 mails à trier l'avaient épuisé (7/11).
 */
export function triSansModele(m: Pick<MailATrier, 'id' | 'deEmail'>): TriMail | null {
  if (!/^(no[-_.]?reply|do[-_.]?not[-_.]?reply|ne[-_.]?pas[-_.]?repondre|notifications?|mailer-daemon|postmaster)\b/i.test(m.deEmail.trim())) return null;
  return { id: m.id, categorie: 'autre', confiance: 100, resume: 'Message automatique.', demandes: [] };
}

const CATEGORIES = new Set<CategorieMail>(['demande_devis', 'suite_devis', 'devis_fournisseur', 'commande', 'commande_achat', 'autre']);

/* Les numéros Odoo d'ISOSIGN (`numerosOdoo.ts`) : AF + 6 chiffres = devis /
   commande client, P + 5 chiffres = commande d'achat. */
const NUMERO_ACHAT = /(?<![A-Z0-9])P[\s-]?\d{5}(?![0-9])/i;
const NUMERO_VENTE = /(?<![A-Z0-9])AF[\s-]?\d{6}(?![0-9])/i;
/* « ACHAT P29317 », « achat n° P29317 » : le mot achat juste devant le P…. */
const ACHAT_NOMME = /\bachats?\b[^\n]{0,15}(?<![A-Z0-9])P[\s-]?\d{5}(?![0-9])/i;
/* L'objet de l'accusé de commande d'Odoo : « ISOSIGN SAS (MS) Commande (Ref AF041081) ». */
const ACCUSE_ODOO = /\bcommande\s*\(\s*ref\.?\s*AF[\s-]?\d{6}(?![0-9])/i;

/**
 * « ISOSIGN SAS (MS) Commande (Ref AF041081) CDF 02111492 (Chantier …) »
 * (12/11) sortait en « Autre » : c'est l'accusé de réception qu'Odoo envoie
 * au client pour SA commande. L'objet suffit, sans le modèle — hors demande
 * de devis et hors commande d'achat (déjà tranchée avant).
 */
function estAccuseCommandeClient(t: Pick<TriMail, 'categorie'>, m: { sujet: string; corps?: string; deEmail?: string }): boolean {
  if (t.categorie === 'commande' || t.categorie === 'commande_achat' || t.categorie === 'demande_devis') return false;
  const sujet = String(m.sujet || '');
  if (ACCUSE_ODOO.test(sujet)) return true;
  /* « (Ref AF041868) » + « Veuillez trouver ci-joint votre accusé de réception
     de commande », envoyé par une assistante ou un assistant d'ISOSIGN au
     client : notre adresse, notre numéro de vente ET la formule de l'accusé.
     L'accusé d'un fournisseur ne part jamais de chez nous. */
  return EXPEDITEUR_MAISON.test(String(m.deEmail || ''))
    && NUMERO_VENTE.test(sujet) && ACCUSE_TEXTE.test(String(m.corps || ''));
}

const ACCUSE_TEXTE = /accus[ée] de r[ée]ception de (votre |la |notre )?commande/i;
const EXPEDITEUR_MAISON = /@(isofloor|isosign|so-signal|sti-fr)\./i;

/* « ISOSIGN SAS (MS) (Ref AF041868) (Chantier …) » : sans le mot Commande. */
const REF_ODOO = /\(\s*ref\.?\s*(AF[\s-]?\d{6})(?![0-9])/i;

/**
 * « ISOSIGN SAS (MS) (Ref AF041868) » (12/11, AR avec BAT) : l'objet ne dit
 * pas « Commande », et Odoo envoie AUSSI ses devis sous ce nom — l'objet seul
 * ne tranche pas. C'est l'état de la pièce chez Odoo (`odoo-devis-mails`,
 * mode clients) qui le fait : commande confirmée (`sale`, `done`) = commande
 * client ; devis (`draft`, `sent`) ou état inconnu = rien ne change.
 */
export function commandeSelonOdoo(
  t: TriMail | undefined,
  sujet: string,
  etatOdoo: (numero: string) => string | undefined,
): TriMail | undefined {
  if (!t || (t.categorie !== 'autre' && t.categorie !== 'suite_devis')) return t;
  const ref = String(sujet || '').match(REF_ODOO);
  if (!ref) return t;
  const etat = etatOdoo(ref[1].replace(/[\s-]/g, '').toUpperCase());
  return etat === 'sale' || etat === 'done' ? { ...t, categorie: 'commande' } : t;
}

/**
 * Le montant écrit juste sous le numéro dans le mail d'Odoo (« AF042909 /
 * 226,48 € » : le TOTAL TTC de la commande). Secours quand Odoo ne répond
 * pas : seul un montant en € qui SUIT le numéro, à moins de 40 caractères,
 * est retenu — jamais le premier montant venu du mail.
 */
export function montantDuMail(corps: string, numero: string): number | undefined {
  const t = String(corps || '');
  const i = t.toUpperCase().indexOf(numero.toUpperCase());
  if (i < 0) return undefined;
  const apres = t.slice(i + numero.length, i + numero.length + 40);
  const m = apres.match(/^[^\d€]*?(\d{1,3}(?:[   .]\d{3})*,\d{2})\s*€/);
  if (!m) return undefined;
  const v = Number(m[1].replace(/[   .]/g, '').replace(',', '.'));
  return v > 0 ? v : undefined;
}

/**
 * « ISOSIGN SAS (MS) Commande (Ref P30217) » : la commande d'achat qu'une
 * collègue passe à un fournisseur, en copie, passait en « Commande » au
 * milieu des commandes clients (27/11). Un numéro P… sans AF… dans l'objet
 * — ou dans le mail d'une « commande » — en fait une commande d'achat.
 * « Re: ACHAT P29317- AF041510 » cite les deux, mais le mot « ACHAT » devant
 * le P… tranche : c'est le retour du fournisseur sur notre commande (QRM,
 * 06/11), l'AF… n'est que la vente qu'elle sert. Hors demande de devis.
 */
export function estCommandeAchat(t: Pick<TriMail, 'categorie'>, m: { sujet: string; corps?: string }): boolean {
  const sujet = String(m.sujet || '');
  if (t.categorie !== 'demande_devis' && t.categorie !== 'commande_achat' && ACHAT_NOMME.test(sujet)) return true;
  if (t.categorie !== 'commande' && t.categorie !== 'autre') return false;
  if (NUMERO_ACHAT.test(sujet) && !NUMERO_VENTE.test(sujet)) return true;
  if (t.categorie !== 'commande') return false;
  const tout = `${sujet}\n${m.corps || ''}`;
  return NUMERO_ACHAT.test(tout) && !NUMERO_VENTE.test(tout);
}

/** « Devis DV5308 pour ISOSIGN » : un devis qui NOUS est adressé, donc venu d'un fournisseur. */
const DEVIS_POUR_NOUS = /\b(devis|offre|proforma|pro forma|cotation|chiffrage)\b.{0,60}\bpour\s+(?:la\s+soci[ée]t[ée]\s+)?(isosign|isofloor|isomark)\b/i;

/**
 * Le tri du modèle, corrigé sans lui quand l'expéditeur est un FOURNISSEUR :
 * AFC Communication « Devis DV5308 pour ISOSIGN » passait en demande de devis
 * (26/11), et « Proposer un devis » l'aurait chiffré comme une demande client.
 * Deux preuves, chacune suffisante :
 *  - l'objet annonce un devis « pour ISOSIGN / ISOFLOOR / ISOMARK » (sauf « demande ») ;
 *  - l'adresse, ou son domaine, est celle d'une fiche FOURNISSEUR et d'aucun client.
 * Appliqué à l'affichage : un tri gardé d'avant la règle se corrige aussi.
 * Seules une demande de devis et la catégorie « autre » sont reprises.
 * Avant tout : une commande d'achat (`estCommandeAchat`) sort des commandes.
 *
 * ⚠️ Un mail TRANSFÉRÉ par un collègue (« TR: AFC Communication - Devis DV5261
 * pour Emmanuelle DIEVAL », 04/11) se juge sur l'expéditeur D'ORIGINE, lu
 * sous « De : » (`mailTransfere`) : l'adresse du collègue ne dit rien.
 */
export function corrigerTriFournisseur(
  t: TriMail | undefined,
  m: Pick<MailATrier, 'sujet' | 'deEmail'> & { corps?: string },
  fournisseurs: { email?: string }[],
  clients: ClientAvecContacts[],
): TriMail | undefined {
  if (t && estCommandeAchat(t, m)) return { ...t, categorie: 'commande_achat' };
  if (t && estAccuseCommandeClient(t, m)) return { ...t, categorie: 'commande' };
  const origine = { ...m, deEmail: expediteurDOrigine(m) };
  if (t && confirmationFournisseur(t, origine, fournisseurs, clients)) return { ...t, categorie: 'commande_achat' };
  if (!t || (t.categorie !== 'demande_devis' && t.categorie !== 'autre')) return t;
  const parObjet = DEVIS_POUR_NOUS.test(m.sujet) && !/\bdemande\b/i.test(m.sujet);
  if (parObjet || estAdresseFournisseur(origine.deEmail, fournisseurs, clients)) {
    return { ...t, categorie: 'devis_fournisseur' };
  }
  return t;
}

/** L'adresse qui a écrit : celle du mail, ou — transfert d'un collègue — celle d'origine. */
function expediteurDOrigine(m: { sujet: string; deEmail: string; corps?: string }): string {
  if (!EXPEDITEUR_MAISON.test(m.deEmail || '')) return m.deEmail;
  const origine = mailTransfere(m.corps || '', m.sujet).deEmail;
  return origine && !EXPEDITEUR_MAISON.test(origine) ? origine : m.deEmail;
}

/* « Confirmation commande », « Accusé de réception de commande », « ARC »,
   « Order confirmation » : ce qu'un fournisseur renvoie sur NOTRE commande. */
const CONFIRMATION_COMMANDE = /\b(confirmation|accus[ée] de r[ée]ception|AR)\b[^\n]{0,30}\bcommande\b|\border (confirmation|acknowledg(e)?ment)\b|\bARC\b/i;

/**
 * « Tremco CPG France-Confirmation commande 0700545165 » (18/11) passait en
 * « Commande client » : c'est l'accusé d'un FOURNISSEUR sur notre achat.
 * Commande d'achat quand :
 *  - le tri dit « commande » et l'expéditeur est une fiche FOURNISSEUR
 *    (adresse ou domaine, et d'aucun client) ;
 *  - ou l'objet annonce une confirmation / un accusé de commande, venu d'une
 *    fiche fournisseur, quel que soit le tri (« autre », « devis fournisseur »).
 * Notre propre accusé (« ISOSIGN SAS (MS) Commande (Ref AF…) », envoyé par une
 * assistante) part d'ISOSIGN, jamais d'une fiche fournisseur : il reste client.
 */
function confirmationFournisseur(
  t: TriMail,
  m: Pick<MailATrier, 'sujet' | 'deEmail'>,
  fournisseurs: { email?: string }[],
  clients: ClientAvecContacts[],
): boolean {
  if (t.categorie === 'commande_achat' || t.categorie === 'demande_devis' || t.categorie === 'suite_devis') return false;
  if (!estAdresseFournisseur(m.deEmail, fournisseurs, clients)) return false;
  return t.categorie === 'commande' || CONFIRMATION_COMMANDE.test(m.sujet);
}

/** L'adresse (sinon son domaine, s'il désigne une société) d'une fiche fournisseur, et d'aucun client. */
export function estAdresseFournisseur(
  email: string,
  fournisseurs: { email?: string }[],
  clients: ClientAvecContacts[],
): boolean {
  const e = email.trim().toLowerCase();
  if (!e.includes('@')) return false;
  const adressesClients = clients.flatMap(c => [c.email, ...(c.contacts || []).map(ct => ct.email)]);
  if (fournisseurs.some(f => f.email?.trim().toLowerCase() === e)) {
    return !adressesClients.some(a => a?.trim().toLowerCase() === e);
  }
  if (!societeDepuisEmail(e)) return false;
  const d = domaine(e);
  return fournisseurs.some(f => domaine(f.email) === d) && !adressesClients.some(a => domaine(a) === d);
}

const chaine = (v: unknown): string | undefined =>
  typeof v === 'string' && v.trim() ? v.trim() : undefined;

/**
 * La réponse du modèle, rangée par identifiant. Un mail que le modèle a sauté
 * ou mal rendu n'est PAS deviné : il reste absent, et l'écran le dit.
 */
export function lireTri(texte: string, ids: string[]): Map<string, TriMail> {
  const res = new Map<string, TriMail>();
  const json = String(texte || '').match(/\[[\s\S]*\]/);
  if (!json) return res;
  let brut: unknown;
  try { brut = JSON.parse(json[0]); } catch { return res; }
  if (!Array.isArray(brut)) return res;
  const connus = new Set(ids);
  for (const o of brut as Record<string, unknown>[]) {
    const id = chaine(o?.id);
    if (!id || !connus.has(id) || res.has(id)) continue;
    const cat = chaine(o.categorie) as CategorieMail | undefined;
    res.set(id, {
      id,
      categorie: cat && CATEGORIES.has(cat) ? cat : 'autre',
      confiance: Math.max(0, Math.min(100, Math.round(Number(o.confiance) || 0))),
      resume: chaine(o.resume) || '',
      societe: chaine(o.societe),
      chantier: chaine(o.chantier),
      demandes: Array.isArray(o.demandes) ? o.demandes.map(chaine).filter((d): d is string => !!d) : [],
      delai: chaine(o.delai),
    });
  }
  return res;
}

/* ── La recherche dans la liste ───────────────────────────────────────────── */

const sansAccent = (s: string): string =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/**
 * La saisie, mot à mot : « blondel meaulte » trouve le mail qui porte les deux,
 * dans n'importe quel ordre et à n'importe quel endroit — l'objet peut nommer
 * le client et le corps le chantier.
 */
export const motsCherches = (saisie: string): string[] =>
  sansAccent(saisie).split(/[^a-z0-9]+/).filter(Boolean);

/** Les mots distincts de tout ce qu'une carte de mail montre ou contient. */
export const texteCherchable = (parties: (string | null | undefined)[]): string[] =>
  [...new Set(sansAccent(parties.filter(Boolean).join('\n')).split(/[^a-z0-9]+/).filter(Boolean))];

/**
 * Un mot se compare au DÉBUT des mots du mail, jamais à leur milieu : « top »
 * trouvait « Christophe », et tous ses mails sortaient pour TOP SIGNALISATION.
 * Deux exceptions : un code se cherche partout (« 040974 » dans AF040974), et un
 * mot du mail peut abréger celui qu'on cherche (« TOP SIGNA » pour « top
 * signalisation », quatre lettres au moins).
 */
function motTrouve(motsDuMail: string[], m: string): boolean {
  const estUnCode = /\d/.test(m);
  return motsDuMail.some(t => (estUnCode ? t.includes(m) : t.startsWith(m) || (t.length >= 4 && m.startsWith(t))));
}

/** Deux mots cherchés peuvent être collés dans le mail : contact@topsignalisation.fr. */
export function contientTousLesMots(motsDuMail: string[], mots: string[]): boolean {
  /* Pas d'abréviation ici : « blondel lille » collés commencent par « blondel ». */
  const colle = (i: number) => i >= 0 && i + 1 < mots.length && motsDuMail.some(t => t.startsWith(mots[i] + mots[i + 1]));
  return mots.every((m, i) => motTrouve(motsDuMail, m) || colle(i) || colle(i - 1));
}

export interface OptionFiltre { cle: string; label: string; nombre: number }

/** « Méaulte » et « MEAULTE » sont le même chantier : une seule entrée dans la liste. */
export const cleDeFiltre = (v?: string): string => sansAccent(v ?? '').trim();

/** Les entrées d'une liste déroulante (client, chantier…), une valeur absente n'en donne pas. */
export function optionsDeFiltre(valeurs: (string | undefined)[]): OptionFiltre[] {
  const parCle = new Map<string, OptionFiltre>();
  for (const v of valeurs) {
    const cle = cleDeFiltre(v);
    if (!cle) continue;
    const o = parCle.get(cle);
    if (o) o.nombre++;
    else parCle.set(cle, { cle, label: v!.trim(), nombre: 1 });
  }
  return [...parCle.values()].sort((a, b) => a.label.localeCompare(b.label, 'fr', { sensitivity: 'base' }));
}

export interface ClientDuMail<C> {
  client?: C;
  /** Comment la fiche a été trouvée — ou pourquoi aucune n'est retenue. */
  comment: 'adresse' | 'personne' | 'domaine' | 'commande' | 'plusieurs' | 'inconnu';
  candidats: C[];
}

const domaine = (e?: string) => String(e || '').trim().toLowerCase().split('@')[1] || '';

export function clientDuMail<C extends ClientAvecContacts>(
  email: string,
  texte: string,
  clients: C[],
): ClientDuMail<C> {
  const e = email.trim().toLowerCase();
  if (e) {
    const exacts = clients.filter(c =>
      c.email?.trim().toLowerCase() === e
      || (c.contacts || []).some(ct => ct.email?.trim().toLowerCase() === e));
    if (exacts.length === 1) return { client: exacts[0], comment: 'adresse', candidats: exacts };
    if (exacts.length > 1) return { comment: 'plusieurs', candidats: exacts };
  }

  const personnes = clientsParPersonne(texte, e ? [e] : [], clients);
  if (personnes.length === 1) return { client: personnes[0], comment: 'personne', candidats: personnes };
  if (personnes.length > 1) return { comment: 'plusieurs', candidats: personnes };

  if (e && societeDepuisEmail(e)) {
    const d = domaine(e);
    const parDomaine = clients.filter(c =>
      domaine(c.email) === d || (c.contacts || []).some(ct => domaine(ct.email) === d));
    if (parDomaine.length === 1) return { client: parDomaine[0], comment: 'domaine', candidats: parDomaine };
    if (parDomaine.length > 1) return { comment: 'plusieurs', candidats: parDomaine };
  }
  return { comment: 'inconnu', candidats: [] };
}

/**
 * Les numéros de devis MonCRM cités dans l'objet ou le corps
 * (« DEV-2026-112 ») — une suite de devis s'ouvre alors sur le bon.
 */
export function numerosDevisCites(texte: string): string[] {
  const vus = new Set<string>();
  for (const m of String(texte || '').matchAll(/\bDEV[-\s]?(\d{4})[-\s]?(\d{1,5})\b/gi)) {
    vus.add(`DEV-${m[1]}-${m[2]}`);
  }
  return [...vus];
}

/* ── Le mail transféré ────────────────────────────────────────────────────── */

const MOIS: [string, number][] = [
  ['janv', 0], ['fevr', 1], ['mars', 2], ['avr', 3], ['mai', 4], ['juin', 5],
  ['juil', 6], ['aout', 7], ['sep', 8], ['oct', 9], ['nov', 10], ['dec', 11],
];

/** « vendredi 9 octobre 2026 11:14 », « ven. 9 oct. 2026 à 11:14 », ou une date anglaise. */
export function dateEnFrancais(v: string): string | undefined {
  const t = v.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const m = /(\d{1,2})\s+([a-z]+)\.?\s+(\d{4})(?:\D+(\d{1,2})[:h](\d{2}))?/.exec(t);
  const mois = m && MOIS.find(([p]) => m[2].startsWith(p));
  if (m && mois) {
    const d = new Date(+m[3], mois[1], +m[1], m[4] ? +m[4] : 0, m[5] ? +m[5] : 0);
    if (!isNaN(d.getTime())) return d.toISOString();
  }
  const d = new Date(v.replace(/\s+à\s+/, ' '));
  return isNaN(d.getTime()) ? undefined : d.toISOString();
}

/** « Yahia ARBANE <yarbane@applic-sol.fr> », « X [mailto:x@y.fr] », « x@y.fr ». */
export function lireAdresse(v: string): { nom: string; email: string } {
  const email = (/[<[](?:mailto:)?([^>\]\s]+@[^>\]\s]+)[>\]]/i.exec(v)?.[1]
    || /[\w.+-]+@[\w-]+(\.[\w-]+)+/.exec(v)?.[0] || '').toLowerCase();
  const nom = v.replace(/[<[][^>\]]*[>\]]/g, '').replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '')
    .replace(/^["'\s*]+|["'\s*]+$/g, '').trim();
  return { nom, email };
}

/** Lignes de transfert que le mobile ajoute, sans valeur pour l'analyse. */
const BRUIT_TRANSFERT = /^(_{5,}|-{5,}.*|[- ]*(forwarded message|message (d'origine|transféré)|original message)[- ]*|(obtenir|get) outlook (pour|for) .*|envoy[ée] de mon .*|sent from my .*)$/i;

export interface MailTransfereLu {
  deNom: string;
  deEmail: string;
  sujet: string;
  date?: string;
  /** Ce que le commercial a écrit au-dessus du transfert. */
  note: string;
  /** Le message d'origine, sans son en-tête. */
  corps: string;
  /** Faux quand aucun en-tête de transfert n'a été reconnu. */
  transfere: boolean;
}

const champTransfert = (l: string, noms: string) =>
  new RegExp(`^\\s*\\*?(${noms})\\s*\\*?\\s*:\\s*\\*?\\s*(.*)$`, 'i').exec(l);

/**
 * Démêle un mail transféré : l'en-tête « De : … Envoyé : … Objet : … »
 * (Outlook, mobile ou bureau, français ou anglais ; « From: … Date: …
 * Subject: … » de Gmail) donne l'expéditeur, la date et l'objet D'ORIGINE.
 * Sans en-tête reconnu, rien n'est deviné : le mail reste celui reçu.
 */
export function mailTransfere(texte: string, sujetRecu: string): MailTransfereLu {
  const lignes = String(texte || '').replace(/\r/g, '').split('\n');
  const sujetNet = String(sujetRecu || '').replace(/^\s*((tr|fwd?|fw|re|wg)\s*:\s*)+/i, '').trim();

  for (let i = 0; i < lignes.length; i++) {
    const de = champTransfert(lignes[i], 'de|from|von');
    if (!de) continue;
    /* Un en-tête, et pas une phrase qui commence par « De : » : l'objet ou
       la date suivent à quelques lignes. */
    let j = i + 1;
    let sujet = '';
    let date: string | undefined;
    for (; j < Math.min(lignes.length, i + 9); j++) {
      if (!lignes[j].trim()) break;
      const o = champTransfert(lignes[j], 'objet|subject|betreff');
      if (o) sujet = o[2].trim();
      const d = champTransfert(lignes[j], 'envoy[ée]|sent|date|gesendet');
      if (d) date = dateEnFrancais(d[2]);
    }
    if (!sujet && !date) continue;
    const { nom, email } = lireAdresse(de[2]);
    const note = lignes.slice(0, i).filter(l => !BRUIT_TRANSFERT.test(l.trim())).join('\n').trim();
    return {
      deNom: nom, deEmail: email, sujet: sujet || sujetNet, date, note,
      corps: lignes.slice(j).join('\n').trim(),
      transfere: true,
    };
  }
  return { deNom: '', deEmail: '', sujet: sujetNet, note: '', corps: String(texte || '').trim(), transfere: false };
}

/* ── Un .eml pour l'analyse de document ───────────────────────────────────── */

function base64Octets(octets: Uint8Array): string {
  let s = '';
  for (let i = 0; i < octets.length; i += 0x8000) s += String.fromCharCode(...octets.subarray(i, i + 0x8000));
  return btoa(s).replace(/.{76}/g, '$&\r\n');
}

/**
 * Un .eml reconstruit à partir d'un mail reçu en morceaux (texte + pièces).
 * L'analyse de document sait tout faire d'un .eml — texte, PDF joints,
 * signature — : on lui en donne un plutôt que de lui apprendre un format.
 * L'expéditeur et l'objet d'origine sont AUSSI écrits en tête du texte, où
 * l'analyse cherche le client.
 */
export function emlSynthetique(m: {
  deNom: string; deEmail: string; sujet: string; date?: string; texte: string;
  pieces: { nom: string; type: string; octets: Uint8Array }[];
}): string {
  const frontiere = `----=_MonCRM_${Math.random().toString(36).slice(2)}`;
  const de = m.deEmail ? (m.deNom ? `"${m.deNom.replace(/"/g, '')}" <${m.deEmail}>` : m.deEmail) : m.deNom;
  const entete = [de && `De : ${de}`, m.sujet && `Objet : ${m.sujet}`].filter(Boolean).join('\n');
  const texte = [entete, m.texte].filter(Boolean).join('\n\n');
  const date = m.date ? new Date(m.date) : new Date();
  const parties = [
    `--${frontiere}\r\nContent-Type: text/plain; charset=utf-8\r\nContent-Transfer-Encoding: base64\r\n\r\n${base64Octets(new TextEncoder().encode(texte))}`,
    ...m.pieces.map(p => {
      const nom = p.nom.replace(/["\r\n]/g, '');
      return `--${frontiere}\r\nContent-Type: ${p.type || 'application/octet-stream'}; name="${nom}"\r\n`
        + `Content-Disposition: attachment; filename="${nom}"\r\nContent-Transfer-Encoding: base64\r\n\r\n${base64Octets(p.octets)}`;
    }),
  ];
  return [
    `From: ${de || 'inconnu'}`,
    `Subject: ${m.sujet.replace(/[\r\n]+/g, ' ')}`,
    `Date: ${(isNaN(date.getTime()) ? new Date() : date).toUTCString()}`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/mixed; boundary="${frontiere}"`,
    '',
    ...parties,
    `--${frontiere}--`,
    '',
  ].join('\r\n');
}
