import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { LigneAnalysee, TypeDocument } from './analyseDocument';

/**
 * Mini-GED fournisseurs : les pièces glissées dans l'Analyse (PDF, courriel
 * .eml/.msg, Excel) se rangent sur la fiche du fournisseur.
 *
 * LE FICHIER ORIGINAL EST CONSERVÉ TEL QUEL — un .msg reste un .msg, avec ses
 * pièces jointes : on ne garde pas le texte extrait, qui ne vaut pas la pièce.
 *
 * STOCKAGE : bucket privé `ged-fournisseurs`, un dossier par utilisateur
 * (`{user_id}/{fournisseur_id}/{horodatage}-{nom}`), 25 Mo par fichier. Le
 * forfait Supabase est le gratuit (1 Go) : le plafond par fichier protège le
 * quota, et la suppression d'une ligne supprime aussi le fichier.

 * La table et le bucket viennent de la migration 20261009100000.
 */

export type GenreDocFournisseur = 'devis' | 'commande' | 'bon_livraison' | 'facture' | 'fiche_produit' | 'autre';

export const GENRES_DOC_FOURNISSEUR: GenreDocFournisseur[] =
  ['devis', 'commande', 'bon_livraison', 'facture', 'fiche_produit', 'autre'];

export const LIBELLE_GENRE_FOURNISSEUR: Record<GenreDocFournisseur, string> = {
  devis: 'Devis',
  commande: 'Commande',
  bon_livraison: 'Bon de livraison',
  facture: 'Facture',
  fiche_produit: 'Fiche produit',
  autre: 'Autre',
};

export interface DocumentFournisseur {
  id: string;
  fournisseurId: string;
  genre: GenreDocFournisseur;
  libelle: string;
  /** Note libre saisie à la main, affichée sous le nom du fichier (migration 20261029120000). */
  annotation: string;
  numero: string;
  dateDocument: string;
  montantHT?: number;
  fichierNom: string;
  fichierPath: string;
  fichierTaille: number;
  fichierMime: string;
  createdAt: string;
  /**
   * Lignes produits lues sur le document (migration 20261130120000) : c'est
   * sur elles que porte la recherche « prix à date » de l'onglet Documents.
   * `null` = jamais lues (document classé avant, ou ajouté à la main).
   */
  lignes: LigneDocFournisseur[] | null;
}

/** Une ligne d'article d'un document fournisseur, telle que lue par l'analyse. */
export interface LigneDocFournisseur {
  reference: string;
  description: string;
  quantite?: number;
  unite?: string;
  /** Prix unitaire HT NET (remise déduite), celui qu'on paie. */
  prixUnitaireHT?: number;
  /** Prix brut / conseillé, avant remise, quand le document l'écrit. */
  prixConseille?: number;
  remise?: number;
}

/** Genres dont les lignes portent des prix d'achat : ce sont eux qu'on fait lire. */
export const GENRES_A_LIGNES: GenreDocFournisseur[] = ['devis', 'commande', 'bon_livraison', 'facture'];

/**
 * Une unité, pas un code : sur le devis Tremco 20172594 l'IA rangeait le code
 * article « A1APL603165 » dans l'unité. Lettres seules (U, KG, BID, FUT, ml),
 * au plus un 2/3 final (m2, m3). Fonction PURE.
 */
export function uniteValable(u: string): boolean {
  return /^[a-zA-Zµ²³]{1,6}[23]?$/.test(u.replace(/[.\s]/g, ''));
}

/** Lignes de l'analyse réduites à ce que la recherche affiche (sans les lignes vides). */
export function lignesDepuisAnalyse(lignes: LigneAnalysee[] | undefined): LigneDocFournisseur[] {
  return (lignes ?? [])
    .filter(l => (l.reference ?? '').trim() || (l.description ?? '').trim())
    .map(l => ({
      reference: (l.reference ?? '').trim(),
      description: (l.description ?? '').trim(),
      ...(l.quantite != null && Number.isFinite(l.quantite) ? { quantite: l.quantite } : {}),
      ...(l.unite && uniteValable(l.unite) ? { unite: l.unite.trim() } : {}),
      ...(l.prixUnitaireHT != null ? { prixUnitaireHT: l.prixUnitaireHT } : {}),
      ...(l.prixConseille != null ? { prixConseille: l.prixConseille } : {}),
      ...(l.remise ? { remise: l.remise } : {}),
    }));
}

/** Texte comparable : minuscules, sans accents, le point et le tiret valent l'espace. */
export function texteRecherche(s: string): string {
  return ` ${s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z0-9,]+/g, ' ').trim()} `;
}

/**
 * La ligne répond-elle à la recherche ? Mot à mot : chaque mot tapé doit se
 * trouver dans la référence ou la désignation (« flowfast 319 » trouve
 * « FLOWFAST 319 Unpigmented 20 kg »). Fonction PURE.
 */
export function ligneCorrespond(l: LigneDocFournisseur, recherche: string): boolean {
  const mots = texteRecherche(recherche).trim().split(' ').filter(Boolean);
  if (mots.length === 0) return false;
  const cible = texteRecherche(`${l.reference} ${l.description}`);
  return mots.every(m => cible.includes(m));
}

export const TAILLE_MAX_GED = 25 * 1024 * 1024;

/** Un nom de fichier qui annonce une fiche technique (FP_Flowfast_215_fr.pdf, fiche-technique…). */
export const NOM_FICHE_PRODUIT = /(^|[\s_.-])(fp|ft|fds|tds|fiche|datasheet)([\s_.-]|$)/i;

/** Genre proposé d'après le type que l'analyse a reconnu (et le nom du fichier si le type ne dit rien). */
export function genreDepuisType(t?: TypeDocument, nomFichier = ''): GenreDocFournisseur {
  switch (t) {
    case 'devis_fournisseur': return 'devis';
    case 'commande_fournisseur': return 'commande';
    case 'bon_livraison': return 'bon_livraison';
    case 'facture_fournisseur': return 'facture';
    default: return NOM_FICHE_PRODUIT.test(nomFichier) ? 'fiche_produit' : 'autre';
  }
}

export function formatTaille(octets: number): string {
  if (octets >= 1024 * 1024) return `${(octets / 1024 / 1024).toFixed(1)} Mo`;
  return `${Math.max(1, Math.round(octets / 1024))} Ko`;
}

const BUCKET = 'ged-fournisseurs';
const table = () => supabase.from('documents_fournisseur');

/* Un document classé depuis l'Analyse ne paraissait pas dans une liste déjà
   lue (fiche fournisseur ouverte, fenêtre Documents) : elle ne se relisait qu'à
   l'ouverture. Chaque ajout / suppression le signale, les listes se relisent. */
const EVT_GED = 'ged-fournisseur-change';
const signalerChangement = () => window.dispatchEvent(new Event(EVT_GED));

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function depuisLigne(r: any): DocumentFournisseur {
  return {
    id: r.id,
    fournisseurId: r.fournisseur_id,
    genre: r.genre,
    libelle: r.libelle ?? '',
    annotation: r.annotation ?? '',
    numero: r.numero ?? '',
    dateDocument: r.date_document ?? '',
    montantHT: r.montant_ht != null ? Number(r.montant_ht) : undefined,
    fichierNom: r.fichier_nom,
    fichierPath: r.fichier_path,
    fichierTaille: Number(r.fichier_taille ?? 0),
    fichierMime: r.fichier_mime ?? '',
    createdAt: r.created_at,
    lignes: Array.isArray(r.lignes) ? r.lignes : null,
  };
}

/** Nom sûr pour une clé de stockage (accents et caractères spéciaux retirés). */
function nomSur(nom: string): string {
  return nom.normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '_').slice(-120) || 'document';
}

export interface EntreeGed {
  fournisseurId: string;
  genre: GenreDocFournisseur;
  libelle?: string;
  numero?: string;
  dateDocument?: string;
  montantHT?: number;
  /** Lignes lues par l'analyse ; absentes = document à faire lire plus tard. */
  lignes?: LigneDocFournisseur[];
}

/** Range un fichier : téléverse l'original puis écrit la ligne. */
export async function ajouterDocumentFournisseur(file: File, e: EntreeGed): Promise<DocumentFournisseur> {
  if (file.size > TAILLE_MAX_GED) {
    throw new Error(`${file.name} dépasse ${formatTaille(TAILLE_MAX_GED)} (${formatTaille(file.size)}).`);
  }
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Session expirée — reconnectez-vous.');

  const path = `${user.id}/${e.fournisseurId}/${Date.now()}-${nomSur(file.name)}`;
  const { error: upErr } = await supabase.storage.from(BUCKET)
    .upload(path, file, { upsert: false, contentType: file.type || undefined });
  if (upErr) throw new Error(`Téléversement impossible : ${upErr.message}`);

  const { data, error } = await table().insert({
    user_id: user.id,
    fournisseur_id: e.fournisseurId,
    genre: e.genre,
    libelle: e.libelle || null,
    numero: e.numero || null,
    date_document: e.dateDocument || null,
    montant_ht: e.montantHT ?? null,
    fichier_nom: file.name,
    fichier_path: path,
    fichier_taille: file.size,
    fichier_mime: file.type || null,
    ...(e.lignes ? { lignes: e.lignes } : {}),
  } as never).select().single();
  if (error) {
    // Pas de fichier orphelin si la ligne n'a pas pu s'écrire.
    await supabase.storage.from(BUCKET).remove([path]);
    throw new Error(`Enregistrement impossible : ${error.message}`);
  }
  signalerChangement();
  return depuisLigne(data);
}

/** Écrit (ou efface, chaîne vide) l'annotation d'un document. */
export async function annoterDocumentFournisseur(id: string, annotation: string): Promise<void> {
  // `annotation` n'est pas encore dans types.ts (non régénéré) : écriture en `as never`.
  const { error } = await table().update({ annotation: annotation.trim() || null } as never).eq('id', id);
  if (error) throw new Error(`Annotation non enregistrée : ${error.message}`);
  signalerChangement();
}

/** Enregistre les lignes lues après coup sur un document déjà rangé. */
export async function enregistrerLignesDocumentFournisseur(
  id: string, lignes: LigneDocFournisseur[], entete?: { numero?: string; dateDocument?: string; montantHT?: number },
): Promise<void> {
  // `lignes` n'est pas encore dans types.ts (non régénéré) : écriture en `as never`.
  const maj: Record<string, unknown> = { lignes };
  // L'en-tête lu ne complète que ce qui manquait : une saisie n'est jamais écrasée.
  if (entete?.numero) maj.numero = entete.numero;
  if (entete?.dateDocument) maj.date_document = entete.dateDocument;
  if (entete?.montantHT != null) maj.montant_ht = entete.montantHT;
  const { error } = await table().update(maj as never).eq('id', id);
  if (error) throw new Error(`Lignes non enregistrées : ${error.message}`);
  signalerChangement();
}

/** Range des documents déjà classés sous un autre genre (devis, facture…). */
export async function reclasserDocumentsFournisseur(ids: string[], genre: GenreDocFournisseur): Promise<void> {
  if (ids.length === 0) return;
  const { error } = await table().update({ genre }).in('id', ids);
  if (error) throw new Error(`Reclassement impossible : ${error.message}`);
  signalerChangement();
}

export async function supprimerDocumentFournisseur(d: DocumentFournisseur): Promise<void> {
  const { error } = await table().delete().eq('id', d.id);
  if (error) throw new Error(error.message);
  await supabase.storage.from(BUCKET).remove([d.fichierPath]);
  signalerChangement();
}

/** Lien signé (10 min) vers le fichier. */
export async function lienDocumentFournisseur(d: DocumentFournisseur): Promise<string> {
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(d.fichierPath, 600);
  if (error || !data) throw new Error(error?.message ?? 'Lien indisponible');
  return data.signedUrl;
}

/** Documents d'un fournisseur, du plus récent au plus ancien. */
export function useDocumentsFournisseur(fournisseurId: string | undefined) {
  const [documents, setDocuments] = useState<DocumentFournisseur[]>([]);
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState('');

  const recharger = useCallback(async () => {
    if (!fournisseurId) { setDocuments([]); return; }
    setChargement(true);
    const { data, error } = await table().select('*')
      .eq('fournisseur_id', fournisseurId).order('created_at', { ascending: false });
    setChargement(false);
    if (error) { setErreur(error.message); setDocuments([]); return; }
    setErreur('');
    setDocuments((data ?? []).map(depuisLigne));
  }, [fournisseurId]);

  useEffect(() => {
    void recharger();
    const relire = () => { void recharger(); };
    window.addEventListener(EVT_GED, relire);
    return () => window.removeEventListener(EVT_GED, relire);
  }, [recharger]);

  return { documents, chargement, erreur, recharger };
}

/** Nombre de documents rangés par fournisseur (pastille de la liste). */
export function useNombreDocumentsFournisseur() {
  const [nombres, setNombres] = useState<Record<string, number>>({});

  const recharger = useCallback(async () => {
    const { data, error } = await table().select('fournisseur_id');
    if (error || !data) return;
    const n: Record<string, number> = {};
    for (const r of data) n[r.fournisseur_id] = (n[r.fournisseur_id] ?? 0) + 1;
    setNombres(n);
  }, []);

  useEffect(() => {
    void recharger();
    const relire = () => { void recharger(); };
    window.addEventListener(EVT_GED, relire);
    return () => window.removeEventListener(EVT_GED, relire);
  }, [recharger]);

  return { nombres, recharger };
}

/** Tous les documents de tous les fournisseurs, du plus récent au plus ancien. */
export async function listerDocumentsFournisseur(): Promise<DocumentFournisseur[]> {
  const { data, error } = await table().select('*').order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map(depuisLigne);
}

/** Récupère le fichier d'un document (pour le recopier ailleurs). */
export async function telechargerDocumentFournisseur(d: DocumentFournisseur): Promise<File> {
  const { data, error } = await supabase.storage.from(BUCKET).download(d.fichierPath);
  if (error || !data) throw new Error(error?.message ?? 'Téléchargement impossible');
  /* Sans type enregistré (un .msg glissé depuis Outlook n'en a pas), le type
     se déduit de l'extension : « application/pdf » par défaut faisait passer
     un courriel pour un PDF. */
  return new File([data], d.fichierNom, { type: d.fichierMime || mimeDepuisNom(d.fichierNom) });
}

function mimeDepuisNom(nom: string): string {
  const ext = nom.toLowerCase().split('.').pop() ?? '';
  return ({
    pdf: 'application/pdf', msg: 'application/vnd.ms-outlook', eml: 'message/rfc822',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', xls: 'application/vnd.ms-excel',
    csv: 'text/csv',
  } as Record<string, string>)[ext] ?? 'application/octet-stream';
}
