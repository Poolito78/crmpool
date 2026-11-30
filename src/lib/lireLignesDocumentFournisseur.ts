import {
  analyserDocument, extrairePagesPDF, redresserMilliers, type DocumentAnalysis, type TypeDocument,
} from './analyseDocument';
import {
  lignesDepuisAnalyse, telechargerDocumentFournisseur,
  type DocumentFournisseur, type GenreDocFournisseur, type LigneDocFournisseur,
} from './gedFournisseur';
import { choisirPdfPrincipal } from './pdfPrincipal';

/**
 * Lecture APRÈS COUP des lignes d'un document déjà rangé dans la mini-GED
 * fournisseurs — ceux classés avant que les lignes ne soient gardées
 * (30/11/2026), ou ajoutés à la main dans l'onglet Documents.
 *
 * Même lecture que l'Analyse, en plus court : l'original est retéléchargé
 * (PDF, .msg, .eml, Excel), son texte et son PDF PRINCIPAL (`choisirPdfPrincipal`
 * — des CGV jointes ne sont pas le devis) partent à `analyserDocument` avec
 * le type IMPOSÉ par le genre sous lequel le document est rangé.
 *
 * Rien n'est deviné : une pièce illisible rend une erreur, jamais des lignes
 * inventées, et un document lu sans ligne enregistre une liste vide.
 */

const TYPE_PAR_GENRE: Partial<Record<GenreDocFournisseur, TypeDocument>> = {
  devis: 'devis_fournisseur',
  commande: 'commande_fournisseur',
  bon_livraison: 'bon_livraison',
  facture: 'facture_fournisseur',
};

export interface LectureLignes {
  lignes: LigneDocFournisseur[];
  numero?: string;
  dateDocument?: string;
  montantHT?: number;
}

const estPdf = (nom: string, mime = '') => /\.pdf$/i.test(nom) || mime === 'application/pdf';
const estExcel = (nom: string) => /\.(xlsx|xlsm|xls|csv|ods)$/i.test(nom);

export async function lireLignesDocumentFournisseur(d: DocumentFournisseur): Promise<LectureLignes> {
  const apiKey = import.meta.env.VITE_GROQ_API_KEY as string | undefined;
  const openrouterKey = import.meta.env.VITE_OPENROUTER_API_KEY as string | undefined;
  if (!apiKey) throw new Error('Clé IA absente (VITE_GROQ_API_KEY) : lecture impossible.');

  const file = await telechargerDocumentFournisseur(d);
  const nom = file.name.toLowerCase();
  const type = TYPE_PAR_GENRE[d.genre];

  let texte = '';
  const pdfs: { name: string; buffer: ArrayBuffer }[] = [];

  /* L'EXTENSION décide avant le type MIME : un .msg rangé sans type revenait
     du stockage étiqueté « application/pdf » (défaut du téléchargement), et
     partait chez pdf.js — « Invalid PDF structure » sur 5 tarifs Tremco. */
  if (nom.endsWith('.eml')) {
    const { parseEml } = await import('./parseEml');
    const eml = await parseEml(file);
    texte = eml.texte;
    pdfs.push(...eml.pdfBuffers);
  } else if (nom.endsWith('.msg')) {
    const { extraireTexteDeMsg, extrairePJsDeMsg } = await import('./parseMsgPdf');
    texte = await extraireTexteDeMsg(file);
    const pjs = await extrairePJsDeMsg(file);
    pdfs.push(...pjs.filter(p => p.type === 'pdf'));
    // Pas de PDF mais un tableur joint : c'est lui qui porte les prix.
    if (pdfs.length === 0) {
      const { parseExcel } = await import('./parseExcel');
      for (const x of pjs.filter(p => p.type === 'xlsx')) {
        const xl = await parseExcel(new File([x.buffer], x.name));
        if (xl.texte) texte = [texte, xl.texte].filter(Boolean).join('\n\n');
      }
    }
  } else if (estExcel(nom)) {
    const { parseExcel } = await import('./parseExcel');
    texte = (await parseExcel(file)).texte;
  } else if (estPdf(nom, file.type)) {
    pdfs.push({ name: file.name, buffer: await file.arrayBuffer() });
  } else {
    throw new Error(`${file.name} : format non lu (PDF, .msg, .eml ou Excel).`);
  }

  if (texte) {
    const { coupeSignatures } = await import('./chiffrage');
    texte = coupeSignatures(texte);
  }

  /* Un PDF illisible est ÉCARTÉ, pas fatal. Les .msg « RE_ … » portent le
     mail d'origine en pièce jointe : la lecture structurée ne le voit pas, le
     balayage de secours y trouve un PDF éparpillé dans les secteurs du
     conteneur et le recolle tronqué — pdf.js répond « Invalid PDF structure »
     (4 tarifs Tremco le 30/11). Le texte du mail reste alors lu. */
  const lisibles: { name: string; buffer: ArrayBuffer; pages: string[] }[] = [];
  for (const p of pdfs) {
    try {
      lisibles.push({ ...p, pages: await extrairePagesPDF(p.buffer.slice(0)) });
    } catch (err) {
      console.warn(`[lecture lignes] ${p.name} écarté (PDF illisible) :`, err);
    }
  }

  let analyse: DocumentAnalysis | null = null;
  let source = texte;
  if (lisibles.length > 0) {
    const i = Math.max(0, choisirPdfPrincipal(lisibles));
    try {
      analyse = await analyserDocument(
        { type: 'pdf', buffer: lisibles[i].buffer.slice(0), texteSupplementaire: texte || undefined },
        apiKey, openrouterKey, type);
      source = [texte, ...lisibles[i].pages].join('\n');
    } catch (err) {
      // Le PDF s'ouvrait mais ne se lit pas : le texte du mail prend le relais, s'il y en a.
      if (!texte.trim()) throw err;
      console.warn(`[lecture lignes] ${lisibles[i].name} non lu, repli sur le texte du mail :`, err);
    }
  }
  if (!analyse) {
    if (!texte.trim()) {
      throw new Error(pdfs.length > lisibles.length
        ? 'pièce jointe PDF illisible et mail sans texte.'
        : 'aucun texte lisible.');
    }
    analyse = await analyserDocument({ type: 'text', texte }, apiKey, openrouterKey, type);
  }
  // « 1 160,57 € » lu 160,57 : le texte source rend le montant entier.
  redresserMilliers(analyse, source);

  return {
    lignes: lignesDepuisAnalyse(analyse.lignes),
    numero: analyse.numeroDocument || undefined,
    dateDocument: analyse.dateDocument || undefined,
    montantHT: analyse.totalHT ?? undefined,
  };
}
