import { prochainNumero, prochainNumeroDevis } from '@/lib/numeroDevis';
import { useSocietes } from '@/hooks/useSocietes';
import { useState, useRef, useCallback, useEffect, useMemo, Fragment } from 'react';
import { useNavigate } from 'react-router-dom';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { InputNombre } from '@/components/InputNombre';
import { Select, SelectContent, SelectItem, SelectSeparator, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScanText, Upload, Loader2, CheckCircle2, AlertTriangle, FileText, X, PlusCircle, Package, Receipt, Mail, Users, Truck, Sparkles, Eye, EyeOff, ExternalLink, ChevronRight, Check, Trash2, RotateCcw } from 'lucide-react';
import VoiceButton from '@/components/ui/VoiceButton';
import { toast } from 'sonner';
import { SelecteurSysteme } from '@/components/SelecteurSysteme';
import { lireBonsPourExecution, pagesEnImages, ensemblesBpe, estTasmanPal, type BonPourExecution } from '@/lib/bonPourExecution';
import { analyserDocument, extraireItemsPDF, extrairePagesPDF, recollerSignaletique, redresserMilliers, type DocumentAnalysis, type LigneAnalysee, type TypeDocument, TYPE_LABELS } from '@/lib/analyseDocument';
import { convertirPeintureTeintee } from '@/lib/peintureTeintee';
import { pochoirsDepuisLignes } from '@/lib/pochoirAlu';
import type { PochoirsDepuisAnalyse } from '@/pages/PochoirsAlu';
import {
  estPlanKadri, lirePlanDirectionnel, aLireSurImage, avecPanneauxLus, lignesDuPlan, bilanPlan, titreEnsemble, codificationPal,
  TAUX_PAL_REFERENCE,
  type EnsemblePlan, type GammeDirectionnelle, type RegroupementPlan,
} from '@/lib/planDirectionnel';
import PlanDirectionnelEncart from '@/components/PlanDirectionnelEncart';
import ClasserDocumentFournisseur from '@/components/ClasserDocumentFournisseur';
import FicheTechniqueArticle from '@/components/FicheTechniqueArticle';
import ComparaisonCommandePanel from '@/components/ComparaisonCommandePanel';
import { comparerCommande, kitsDuCatalogue, type KitCompare } from '@/lib/comparaisonCommande';
import PortDocumentPanel, { type PortSaisi } from '@/components/PortDocumentPanel';
import TransportFournisseurDialog from '@/components/TransportFournisseurDialog';
import {
  LIBELLE_ORIGINE_POIDS, estLignePort, lireCodePostalLivraison, lirePoidsEcrit, texteEnLignes, type PoidsEcrit,
} from '@/lib/portDuDocument';
import { fusionnerPaliers, normaliserDept } from '@/lib/transportFournisseur';
import GrilleAffretementTable from '@/components/GrilleAffretementTable';
import GrilleMessagerieTable from '@/components/GrilleMessagerieTable';
import { fournisseurNomme, lireGrilleAffretement, ressembleTarifTransport } from '@/lib/grilleAffretement';
import { lireGrilleMessagerie } from '@/lib/grilleMessagerie';
import type { GrilleAffretement, GrilleMessagerie } from '@/lib/store';

/** Grille de transport lue : messagerie (colis) ou affrètement (palettes), jamais l'une pour l'autre. */
type GrilleLue =
  | { mode: 'messagerie'; grille: GrilleMessagerie }
  | { mode: 'affretement'; grille: GrilleAffretement };
import { parseEml, type EmlContent } from '@/lib/parseEml';
import {
  coupeSignatures, extraireIndices, societeDepuisEmail, adresseGenerique,
  adresseInterne,
} from '@/lib/chiffrage';
import ProduitCombobox from '@/components/ProduitCombobox';
import { useReglesAccompagnement } from '@/hooks/useReglesAccompagnement';
import { appliquerAccompagnements, type LigneChiffrage } from '@/lib/chiffrage';
import { produitParId, produitParReference } from '@/lib/indexProduits';
import { rattacherContact, type ContactSource } from '@/lib/contactAffaire';
import { prendreFichierChiffrage, joindreAuDevis } from '@/lib/depotChiffrage';
import { figerChiffrage } from '@/lib/correctionsDevis';
import { cleAppelOdoo, type CorpsAppelOdoo } from '@/lib/appelOdoo';
import { extraireImages, lireSignature, type ContactSignature } from '@/lib/lireSignature';
import {
  codeDansTexte, normaliserCodes, estCodeChantier, prixPanneau, panonceauPour, panonceauDansTexte,
  supportPour, hauteurDeDimension,
  formeDeCode, niveauDepuisContrat, estPoseBasse, POSE, SECTIONS_SUPPORT, LIBELLE_SECTION,
  FORME_PANONCEAU, type Taille, type SectionSupport, type Chiffre, type Support,
} from '@/lib/tarifPanneaux';
import {
  typeAgglomeration, nomAgglomerationDansTexte, dimensionnerAgglomerationAuto,
  HC_AGGLO_DEFAUT,
} from '@/lib/compositionPanneau';
import { rapprocherArticle, memeFamille } from '@/lib/rapprochementArticle';
import { variantesParDefaut, varianteSelonDemande } from '@/lib/variantFunnel';
import { chantierDansTexte } from '@/lib/chantierDemande';
import { compterBrides, fixationsPour, fixationDeSection, fixationsP50, type Fixations } from '@/lib/bridesDevis';
import { Checkbox } from '@/components/ui/checkbox';
import { tagACandidat, ajouterTag, oublierTag, useProduitTags, vocabulaireCatalogue } from '@/lib/produitTags';
import { lireAnnotationsDesPages } from '@/lib/planImage';
import {
  estPlanDePanneauxEnImage, detecterPanneauxSurPlan, avecPanneauxDuPlan, panneauxAnnonces,
  estPanneauAVerifier, libellePanneauPlan, type PanneauDetecte,
} from '@/lib/panneauxSurPlan';
import { PanneauxPlanEncart } from '@/components/PanneauxPlanEncart';
import { lireDevisOdoo } from '@/lib/devisOdooPdf';
import { ralDeCouleur } from '@/lib/demandeTeintes';
import { getRalInfo, libelleTeinte } from '@/lib/ralColors';
import { prixAppris, useMemoirePrix } from '@/lib/memoirePrix';
import { useMemoireArticles, produitDeMemoire, retenirArticle, oublierDemande, souvenirDe, estDemandeRetiree, IGNORER_DEMANDE, type MemoireArticle } from '@/lib/memoireArticles';
import ComparaisonDevisRealise from '@/components/ComparaisonDevisRealise';
import {
  useSystemes, declinerSysteme, kitsPour, chiffrerZones, libelleUnite, composantsPourTeinte, teinteDuComposant, zonesDeHachure, phasesDuSysteme, lignesDeHachure, taillesDeMelange, sachetsParMelange, estPigment, kitsParDefautHachure, conditionnementsPossibles, imposerConditionnement,
  type ModeHachure, type SystemeComposant,
  type Systeme, type LigneSysteme, type ZoneSysteme, type LigneChiffreeSysteme,
} from '@/lib/systemes';
import { ressembleASysteme } from '@/lib/fichesSysteme';
import { ralsNommes, teinteDemandee } from '@/lib/referenceTeinte';
import { joindreFichesRecap } from '@/lib/recapSysteme';
import { contactDuSignataire, contactNommeDansTexte } from '@/lib/contactAffaire';
import { mailOrigineDeMsg, retenirMailOrigine, type MailOrigine } from '@/lib/mailOrigine';
import SystemeIntrouvable from '@/components/SystemeIntrouvable';
import { fusionnerSystemes, noteDeComposant, systemesDeDevis } from '@/lib/systemesDevis';
import {
  rapprocherSysteme, nomsCandidats, systemeImpose, composantDemande, precisionDemande, surfaceDeDemande, zoneDeDemande,
  lineaireDeDemande, surfaceDepuisLineaire, estDemandeDeBande, surfaceDeBande, couleurDansTexte, couleursDansTexte,
  signaletiqueDansTexte, separerSignaletique, TAILLES_FLECHE_M, TAILLES_PIETON_M,
  type RapprochementSysteme, type ZoneDemande, type GenreSignaletique, type ElementSignaletique,
} from '@/lib/rapprochementSysteme';
import {
  articlePlastique, chiffrerTransport, departement,
} from '@/lib/transportPlastique';
import { chiffrerPortIsosign } from '@/lib/transportIsosign';
import { poidsDepuisLibelle } from '@/lib/transportGammes';
import { portGammes, type LigneGamme } from '@/lib/transportGammes';
import { prixApplicateur, prixRevendeur, prixGamme, publicPourQuantite, niveauGamme, estGamme, type PrixGamme } from '@/lib/remiseGammes';
import { prixAuNiveau, prixDansGrille, estNiveauTarif, type NiveauTarif, type GrilleTarif } from '@/lib/grilleTarif';
import { chargerGrille } from '@/lib/grilleTarif.charger';
import {
  rapprocherFournisseur, proposerPrix, articleDepuisLigne, referenceLibre,
  appliquerPrix, prixVenteArticle, categorieDuFournisseur, referencePrise,
  estFraisAnnexe, uniteArticle, coefficientsDeVente, venteDepuisCoefficients, noteAchat,
  prixVenteParCoef, prixAuKg, COEF_REVENDEUR_DEFAUT, prixConditionnement,
  publicDepuisRevendeur, categorieParGamme, remiseRevendeurCategorie, articlesComparables,
  type PropositionPrix, type CibleEcriture,
} from '@/lib/prixAchatFournisseur';
import { choisirPdfPrincipal } from '@/lib/pdfPrincipal';
import {
  cleLigneAchat, composantsDuKit, memeIntitule, noteKit, separerKit, type ComposantLu,
} from '@/lib/kitFournisseur';
import {
  signaturesEmetteur, souvenirDocument, retenirDocument, emetteurDuTexte, typeDansLeSens, sensDuType,
  type MemoireDocument,
} from '@/lib/memoireDocuments';
import {
  chercherArticlesOdooAchat, odooIdDuFournisseur, codesOdooDe,
  type ArticleOdooAchat, type RechercheAchatOdoo,
} from '@/lib/odooAchat';
import { useDevisFournisseur, type DevisFournisseur } from '@/lib/devisFournisseur';
import { useConcurrents } from '@/lib/concurrents';
import { concurrentDuDocument } from '@/lib/concurrentDuDocument';
import { classerDocumentConcurrent } from '@/lib/concurrentDocuments';
import { indexEquivalences, equivalentsPour, applicateurPour, uniteComparable, ecartPrix } from '@/lib/equivalencesConcurrents';
import {
  rapprocherClient, clientsParPersonne, motsFrequentsDuCatalogue, type CandidatClient,
} from '@/lib/rapprochementClient';
import { extrairePDFsDeMsg, extrairePJsDeMsg } from '@/lib/parseMsgPdf';
import { parseExcel } from '@/lib/parseExcel';
import { useCRM } from '@/lib/StoreContext';
import {
  type Client, type Fournisseur, type CommandeFournisseur, type LigneReception, type CommandeClient, type Devis, type LigneDevis,
  type Produit,
  designationProduit, generateId, calculerDateEcheance, departementDeCodePostal, formatDateISO, formatMontant, portFournisseur,
} from '@/lib/store';
import ReceptionCommandeDialog from '@/components/ReceptionCommandeDialog';
import { supabase } from '@/integrations/supabase/client';
import { chercherPartenairesOdooParMots, clientsPourFournisseur, fournisseurDepuisClient, fournisseurDepuisPartenaire, societePartenaire, type ClientCandidatFournisseur, type PartenaireOdoo } from '@/lib/fournisseurOdoo';
import { chargerListeNoire } from '@/lib/produitsSupprimes';
import { type ExtractedContact } from '@/components/EmailToContactDialog';

/**
 * En dessous, le prix catalogue n'est pas un prix.
 *
 * Chez ISOSIGN le prix de vente ne vit pas sur la fiche Odoo mais dans les
 * listes de prix : la fiche affiche 1 €. L'import a recopié cette valeur, d'où
 * les 1,00 €, 1,43 € et 1,44 € qui parsèment le catalogue — 7 670 articles
 * vendables sous 2 €, et 4 657 à zéro. Un article réellement vendu moins de
 * deux euros existe, mais il est bien plus rare qu'une fiche non tarifée.
 */
const SEUIL_PRIX_FACTICE = 2;

/**
 * La désignation d'un article, qui ouvre sa fiche dans un NOUVEL ONGLET.
 *
 * Pas dans celui-ci : l'analyse est un dialogue posé sur la page, et y
 * naviguer laisserait la fiche derrière lui — ou ferait perdre l'analyse en
 * cours. La page Produits ouvre l'article que désigne `highlight`.
 */
function LienFiche({ produit }: { produit: Produit }) {
  return (
    <a
      href={`/produits?highlight=${produit.id}&search=${encodeURIComponent(produit.reference || '')}`}
      target="_blank"
      rel="noopener noreferrer"
      title={`Ouvrir la fiche ${produit.reference} dans un nouvel onglet`}
      className="hover:text-primary hover:underline"
      onClick={e => e.stopPropagation()}
    >
      {designationProduit(produit)}
    </a>
  );
}

/**
 * LA COULEUR D'UN PIGMENT ET SON RAL, À PRÉCISER (02/12) : pastille, couleur,
 * et le RAL proposé (jaune 1023, noir 9005 — ceux des devis réalisés),
 * modifiable. Vide = « RAL ? », la ligne partira sans teinte.
 *
 * ⚠️ LA SAISIE EN COURS S'AFFICHE TELLE QU'ELLE EST (04/12) : `ral` n'est
 * rendu qu'à 4 chiffres, et le champ l'affichait — la 1re touche (« 7 »)
 * le vidait, on ne pouvait jamais taper un RAL. Le brouillon vit le temps
 * de la saisie ; incomplet en quittant le champ, il retombe à « ? ».
 */
function ChampRalTeinte({ couleur, ral, onChange, zone }: {
  couleur: string; ral?: string; onChange: (v: string) => void;
  /** Le nom de la zone, quand deux zones ont la même couleur (gris clair, gris foncé). */
  zone?: string;
}) {
  const [brouillon, setBrouillon] = useState<string | null>(null);
  const info = ral ? getRalInfo(`RAL ${ral}`) : undefined;
  return (
    <span className="flex shrink-0 items-center gap-1 rounded bg-primary/10 px-1 text-primary"
      title={[zone, ral ? libelleTeinte(`RAL ${ral}`) ?? `RAL ${ral}` : 'RAL à préciser'].filter(Boolean).join(' — ')}>
      <span className="h-3 w-3 rounded-full border border-border" style={{ background: info?.hex ?? 'transparent' }} />
      {zone ? <span className="max-w-[9rem] truncate">{zone}</span> : couleur} · RAL
      <input
        value={brouillon ?? ral ?? ''}
        placeholder="?"
        inputMode="numeric"
        maxLength={4}
        onFocus={e => e.target.select()}
        onChange={e => {
          const v = e.target.value.replace(/\D/g, '');
          setBrouillon(v);
          onChange(v);
        }}
        onBlur={() => setBrouillon(null)}
        className={`h-5 w-11 rounded border bg-background px-1 text-[11px] ${ral ? 'text-foreground' : 'border-warning'}`}
      />
    </span>
  );
}

/**
 * LA TAILLE DES FLÈCHES ET DES PIÉTONS COMPTÉS SANS COTE (03/12) : 1 m par
 * défaut, une autre taille au choix — la surface suit au carré.
 */
function ChampsSignaletique({ elements, onChange }: {
  elements: ElementSignaletique[];
  onChange: (genre: GenreSignaletique, tailleM: number) => void;
}) {
  const fr = (n: number) => String(n).replace('.', ',');
  return (
    <>
      {elements.map(e => {
        const tailles: readonly number[] = e.genre === 'fleche' ? TAILLES_FLECHE_M : TAILLES_PIETON_M;
        const options = tailles.includes(e.tailleM) ? tailles : [...tailles, e.tailleM].sort((a, b) => a - b);
        return (
          <span key={e.genre} className="flex items-center gap-1">
            <span className="text-muted-foreground">
              {e.nombre} {e.genre === 'fleche' ? 'flèche' : 'piéton'}{e.nombre > 1 ? 's' : ''} {e.genre === 'fleche' ? 'de' : 'hauts de'}
            </span>
            <Select value={String(e.tailleM)} onValueChange={v => onChange(e.genre, Number(v))}>
              <SelectTrigger className={`h-7 w-auto min-w-[6.5rem] text-[11px] ${e.defaut ? 'border-warning' : ''}`}
                title={e.defaut ? 'Taille par défaut : aucune cote dans la demande' : undefined}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {options.map(t => (
                  <SelectItem key={t} value={String(t)} className="text-xs">
                    {fr(t)} m{t === 1 ? ' (défaut)' : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <span className="text-muted-foreground">
              × {fr(e.unitaireM2)} m²/u = <strong className="font-medium text-foreground">{fr(e.surfaceM2)} m²</strong>
            </span>
          </span>
        );
      })}
    </>
  );
}

/**
 * Un champ d'une ligne lue, corrigé à la main. Il n'est remis à l'analyse
 * qu'en quittant le champ : chaque frappe relancerait le rapprochement sur
 * tout le catalogue.
 */
function ChampLigne({ valeur, onValider, className, placeholder, nombre, ajuste }: {
  valeur: string; onValider: (v: string) => void;
  className?: string; placeholder?: string; nombre?: boolean;
  /** La largeur suit le contenu : « 1180,57 » ne doit pas s'afficher « 1180,5 ». */
  ajuste?: boolean;
}) {
  const [brouillon, setBrouillon] = useState(valeur);
  useEffect(() => { setBrouillon(valeur); }, [valeur]);
  const valider = () => { if (brouillon !== valeur) onValider(brouillon); };
  return (
    <Input
      style={ajuste ? { width: `${Math.max(6, brouillon.length + 3)}ch` } : undefined}
      className={`h-7 text-xs ${className ?? ''}`}
      placeholder={placeholder}
      inputMode={nombre ? 'decimal' : undefined}
      value={brouillon}
      onChange={e => setBrouillon(e.target.value)}
      onBlur={valider}
      onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); valider(); } }}
    />
  );
}

/**
 * Le poids d'UNE unité vendue, en kg : la fiche article d'abord (pour des
 * pavés au m², le poids d'un m²), le conditionnement écrit dans la
 * désignation ensuite (« FUT DE 25KG »). `null` quand rien ne le dit.
 */
function poidsUnitaireDe(p: Produit): number | null {
  if (p.poids && p.poids > 0) return p.poids;
  return poidsDepuisLibelle(designationProduit(p));
}

/** `systemeManuel` : la ligne se chiffre en article, système reconnu ou non. */
const SANS_SYSTEME = '__sans_systeme__';
/** Une zone de marquage gardée dans le système du document, comptée dans sa surface. */
const DANS_DOCUMENT = '__document__';

/** Un interlocuteur rattaché à la société cliente, chez Odoo. */
interface ContactOdoo {
  id: number;
  nom: string;
  fonction: string;
  email: string;
  telephone: string;
  mobile: string;
}

/** Un article du catalogue Odoo, tarifé pour le client de l'affaire. */
interface TrouvailleOdoo {
  reference: string;
  designation: string;
  categorie: string;
  unite: string;
  /** Prix de la liste du client. `null` = article hors barème. */
  contrat: number | null;
  fiche: number;
  cout: number;
  /** Part des mots de la demande que l'article porte (0 à 1). */
  certitude?: number;
  /** Classe de film portée par la référence — C1, C2, C3, C3FJ, 3430. */
  classe?: string;
  /** Classe que la demande réclamait, quand elle en nomme une. */
  classeDemandee?: string;
  /** D'où vient le prix. Trois sources bien distinctes, et l'écran doit les
   *  distinguer : `contrat` = le bordereau négocié du client ; `grille` = la
   *  grille générale de SON niveau (R1-R4), qui cote ce que le bordereau ne
   *  dit pas — le bouchon, les fourreaux platine ; `liste` = un prix
   *  reconstruit depuis la liste de prix Odoo, le moins sûr des trois. */
  source?: 'contrat' | 'grille' | 'liste' | 'aucun';
  /** Le niveau dont la grille a coté, quand `source` vaut `grille`. */
  niveauGrille?: string;
  /** Codification de grille qui a tarifé l'article, quand le contrat l'a couvert. */
  gabarit?: string | null;
  /** Dernière modification de la fiche Odoo, en ISO. Arbitre des prix. */
  maj?: string;
  /** Stock constaté chez Odoo. */
  stockDispo?: number;
  /** Stock prévisionnel Odoo : constaté + attendu − réservé. */
  stockPrevu?: number;
}

/* En dessous de ce seuil, l'article est bien retenu — la ligne ne reste
   jamais vide — mais l'appli demande qu'on le vérifie plutôt que de laisser
   croire qu'elle a tranché. */
const CERTITUDE_ACQUISE = 0.6;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Fichiers pré-chargés depuis le drag-and-drop du tableau de bord */
  initialFiles?: File[];
  /** Texte pré-chargé (email glissé-déposé) */
  initialText?: string;
  /** Type de document imposé pour ce texte (le Chiffrage ISOSIGN envoie une demande de devis). */
  initialType?: TypeDocument;
  /** Devis fournisseur enregistré : l'Agent mail, s'il a ouvert l'analyse, reprend la main. */
  onDevisFournisseurEnregistre?: (info: { numero?: string; fournisseur?: string; resume: string }) => void;
}

const today = () => new Date().toISOString().split('T')[0];
const nextYear = () => new Date(Date.now() + 30 * 864e5).toISOString().split('T')[0];

/** Types d'analyse dont la pièce vient d'un CLIENT : jamais classée chez un fournisseur. */
const TYPES_SANS_CLASSEMENT_FOURNISSEUR: ReadonlySet<TypeDocument | undefined> = new Set<TypeDocument>([
  'demande_devis', 'devis_client', 'commande_client', 'facture_client', 'offre_prix', 'devis_concurrent',
]);

export default function AnalyseDocumentDialog({ open, onOpenChange, initialFiles, initialText, initialType, onDevisFournisseurEnregistre }: Props) {
  const {
    commandesFournisseur, commandesClient, fournisseurs, produits, produitsCharges, clients, devis,
    numerosLiberes, produitFournisseurs,
    updateCommandesFournisseur, updateCommandesClient, updateClients, updateFournisseurs, updateDevis,
    updateProduits, updateProduitFournisseurs, creerProduits,
  } = useCRM();
  const { serieDe } = useSocietes();

  /* Les mots du client déjà retenus sur un article : on n'apprend pas deux
     fois le même, et la recherche d'article les voit. */
  const { tagsDe, parProduit: tagsParProduit } = useProduitTags();
  /* Les corrections d'article déjà faites sur la même demande : elles se
     rappellent avant le rapprochement automatique. Voir `memoireArticles.ts`. */
  const { souvenir } = useMemoireArticles();
  /* Prix pratiqués appris des offres comparées (`memoirePrix.ts`) : la version
     relance les calculs de prix quand on en apprend de nouveaux. */
  const versionPrixAppris = useMemoirePrix();


  /* ── état analyse ── */
  const [texte, setTexte] = useState('');
  const [fichier, setFichier] = useState<File | null>(null);
  /* Pièces telles que déposées (PDF, .eml, .msg, Excel) : ce sont elles que la
     mini-GED range, pas le texte extrait. */
  const [fichiersOrigine, setFichiersOrigine] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<DocumentAnalysis | null>(null);
  const navigate = useNavigate();
  const [dragging, setDragging] = useState(false);
  const [emlPdfs, setEmlPdfs] = useState<{ name: string; buffer: ArrayBuffer }[]>([]);
  /* ── aperçu du document PDF (pour vérifier pendant la correction) ── */
  const [apercu, setApercu] = useState<{ name: string; url: string } | null>(null);
  /* ── état extraction contact inline ── */
  const [extractingContact, setExtractingContact] = useState(false);
  const emlContactRef = useRef<EmlContent['contact'] | undefined>(undefined);
  /* Coordonnées lues dans l'image de signature, quand il y en a une.
     En état et non en ref : la lecture de l'image est plus lente que
     l'analyse du texte, et arrive donc après. Un ref serait lu avant d'être
     rempli, et la signature ne servirait à rien une fois sur deux. */
  const [signature, setSignature] = useState<ContactSignature | null>(null);
  /* Ce qu'Odoo propose pour les demandes qu'aucun article MonCRM ne satisfait,
     indexé par le texte cherché. */
  const [trouvaillesOdoo, setTrouvaillesOdoo] = useState<Record<string, TrouvailleOdoo[]>>({});
  /* Fiche Odoo des références EXPLICITEMENT demandées, par référence.
     Ces articles-là ne sont pas « cherchés » : ils sont lus par leur code,
     donc trouvés à coup sûr. Ils n'apparaissaient pourtant nulle part dans
     le panneau Odoo, qui ne montrait que le résultat de la recherche par
     mots — d'où un AK5.1000.C2.BTR.IS.BRUT tarifé mais invisible, à côté
     d'un ARCEAU sorti d'une recherche approximative. */
  const [fichesOdoo, setFichesOdoo] = useState<Record<string, TrouvailleOdoo>>({});
  /* Article Odoo retenu pour une ligne, par indice de ligne.
     Ces articles n'existent pas dans MonCRM — c'est précisément pourquoi on
     est allé les chercher. Ils ne peuvent donc pas passer par `choixProduit`,
     qui ne sait manipuler que des identifiants du catalogue local. La ligne
     partira au devis comme ligne libre : référence et désignation dans le
     libellé, prix du bordereau client. */
  const [choixOdoo, setChoixOdoo] = useState<Record<number, TrouvailleOdoo>>({});
  /** Articles Odoo retenus EN PLUS du choix principal d'une demande (« panneaux K8 + kit flash ») :
      chacun part au devis en ligne propre, à la quantité de la demande. */
  const [choixOdooPlus, setChoixOdooPlus] = useState<Record<number, TrouvailleOdoo[]>>({});
  /* Lignes dont l'utilisateur a RETIRÉ la proposition Odoo retenue d'office.
     Sans cette mémoire, l'effet de sélection automatique la remettrait au
     rechargement suivant et le retrait paraîtrait « revenir en arrière ». */
  const [refusOdoo, setRefusOdoo] = useState<Set<number>>(new Set());
  /* Département de LIVRAISON retenu pour les frais de transport. Vide tant
     que l'utilisateur n'a rien saisi : la valeur affichée est alors celle
     déduite du document ou du client. */
  const [dptLivraison, setDptLivraison] = useState<string>('');
  /* Niveau de remise FORCÉ à la main — R1 à R4.
     Le niveau se lit normalement dans l'intitulé du contrat cadre, mais tous
     ne le portent pas, et un chargé d'affaires peut avoir à en imposer un
     autre : le contrat CCI10019 lui-même a été forcé sur ce devis. Vide =
     on s'en remet au contrat. */
  const [niveauForce, setNiveauForce] = useState<'' | NiveauTarif>('');
  /* MÊME PRINCIPE QUE LE DEVIS : un niveau forcé tarifie par `prixAuNiveau`
     (grille du niveau pour ISOSIGN, R4 ÷ 0,65 pour la police en R0, plastique
     STI au public − 30 %), et seul ce que ce calcul ne couvre pas retombe sur
     la réponse d'Odoo. Deux calculs différents pour un même « R2 »
     finiraient par annoncer deux prix. */
  const [grillesNiveau, setGrillesNiveau] = useState<Partial<Record<NiveauTarif, GrilleTarif>>>({});
  /* ── PLAN DE SIGNALISATION DIRECTIONNELLE (Kadri) ─────────────────────
     Un carnet de plans se lit sans IA (`planDirectionnel.ts`) : chaque
     panneau à fabriquer devient une ligne de demande sous sa référence de
     grille, et le reste suit le chemin commun — article Odoo par code
     exact, prix du contrat. `grille` (R4) ne sert qu'à dire si une
     référence existe : une cote absente reste « à vérifier ». */
  /* `fichier` : le PDF du carnet, pour l'ouvrir à la page d'un ensemble. */
  const [planKadri, setPlanKadri] = useState<{ ensembles: EnsemblePlan[]; grille?: GrilleTarif; fichier?: File } | null>(null);
  /* Un plan de voirie en IMAGE (PDF sans texte ni calque, « Plan Panneau pour
     CD28.pdf ») : ses panneaux de police sont lus sur le dessin
     (`panneauxSurPlan.ts`, reconnaissance des pictogrammes du Chiffrage
     ISOSIGN). `premier` = indice de la ligne du premier panneau. */
  const [panneauxPlan, setPanneauxPlan] = useState<{ panneaux: PanneauDetecte[]; premier: number; annonce: number | null } | null>(null);
  const [gammesKadri, setGammesKadri] = useState<Record<string, GammeDirectionnelle>>({});
  /* Ensemble par ensemble par défaut : le devis se relit sous les noms du
     plan (« HARF-06 »). */
  const [regroupementPlan, setRegroupementPlan] = useState<RegroupementPlan>('ensemble');
  /* Classe imposée à tout le carnet quand le plan Kadri se trompe ; `null`
     = celle du plan. */
  const [classePlan, setClassePlan] = useState<number | null>(null);
  /* Ensembles dont le mât existant est remplacé par un mât neuf, à la
     demande du chargé d'affaires (`avecMatNeuf`). */
  const [matsNeufsPlan, setMatsNeufsPlan] = useState<string[]>([]);
  /* La ligne de la demande vers laquelle un clic « à vérifier » a mené. */
  const [ligneEnVue, setLigneEnVue] = useState<number | null>(null);
  /* Taux PAL au m² saisi à l'écran ; `null` = référence (140 € en C2), puis
     contrat cadre. Le prix Odoo du modèle IS D3 n'est pas le bon. */
  const [tauxPal, setTauxPal] = useState<number | null>(null);
  useEffect(() => {
    if (!open || !niveauForce) return;
    const aCharger: NiveauTarif[] = niveauForce === 'R0' ? ['R0', 'R4'] : [niveauForce];
    for (const n of aCharger) {
      if (grillesNiveau[n]) continue;
      chargerGrille(n)
        .then(g => setGrillesNiveau(prev => (prev[n] ? prev : { ...prev, [n]: g })))
        .catch(e => toast.error(`Grille ${n} illisible : ${(e as Error).message}`));
    }
  }, [open, niveauForce, grillesNiveau]);
  /* Synchronisation des grilles R1-R4 depuis Odoo vers la copie Supabase.
     `null` tant qu'on n'a pas regardé, sinon la date de la dernière réussie. */
  const [grilleMaj, setGrilleMaj] = useState<string | null>(null);
  const [grilleEnCours, setGrilleEnCours] = useState(false);
  /** Pourquoi Odoo n'a pas été interrogé, quand c'est le cas. */
  const [odooMuet, setOdooMuet] = useState<'sans-client' | null>(null);
  /* Interlocuteurs de la société chez Odoo, et celui retenu pour l'affaire.
     Une demande transmise par une assistante ne désigne pas le contact du
     dossier : c'est un choix, pas une déduction. */
  const [contactsOdoo, setContactsOdoo] = useState<ContactOdoo[]>([]);
  const [contactRetenu, setContactRetenu] = useState<string>('');
  /* La dernière demande RÉELLEMENT posée à Odoo, et ses réponses.
     L'effet se rejoue à chaque correction d'article et à chaque écriture dans
     `clients` ; la demande, elle, est presque toujours la même. On compare ce
     qu'on s'apprête à envoyer plutôt que ce qui a bougé dans React. */
  const cleOdooRef = useRef<string>('');
  /** Lignes dont la proposition Odoo a été retenue D'OFFICE, pas cliquée : elles
      suivent la classe et la gamme de l'écran quand on en change. */
  const odooDOfficeRef = useRef<Set<number>>(new Set());
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const cacheOdooRef = useRef<Map<string, any>>(new Map());
  /* La demande actuellement en vol, avec de quoi l'abandonner. */
  const demandeOdooRef = useRef<{ cle: string; controleur: AbortController } | null>(null);
  /* Gamme et classe demandées, communes à l'analyse : un client commande
     rarement du B14 en petite et du C18 en normale sur la même affaire. */
  const [gammePanneau, setGammePanneau] = useState<Taille>('P');
  const [classePanneau, setClassePanneau] = useState<number>(2);
  /* SECTION DU SUPPORT, COMMUNE À L'AFFAIRE — et elle décide de la fixation.
     Un chantier se pose sur une section, pas sur six ; et changer la section
     sans changer la fixation ferait facturer des colliers Ø60 sur du 80×80. */
  const [sectionSupport, setSectionSupport] = useState<SectionSupport>('Ø60');
  /* CE QUI PART AU DEVIS, LIGNE PAR LIGNE.
     Clés `d3:pano`, `d3:support`, `d3:fixations`. Support et fixations ne
     sont pas cochés d'office : l'encart chiffre ce qui accompagne le
     panneau, il ne le vend pas à la place du chargé d'affaires.
     `d3:pano` n'existe que pour le panonceau DEMANDÉ SUR LA LIGNE du panneau
     (« AB3a+M9c ») : clé absente = coché, puisque le client le demande. On
     n'en propose jamais un qu'il n'a pas demandé. */
  const [optionsEnsemble, setOptionsEnsemble] = useState<Record<string, boolean>>({});
  /* Hauteur libre sous panneau imposée à la main, par ligne. Absente = la
     règle s'applique : 2,10 m, ou la hauteur du panneau en pose basse. */
  const [hauteurSousPanneau, setHauteurSousPanneau] = useState<Record<string, number>>({});
  const analyseTexteRef = useRef<string>(''); // texte utilisé lors de la dernière analyse
  /** Le mail AVEC sa signature, retirée de `analyseTexteRef` : c'est là que le signataire se nomme. */
  const texteMailCompletRef = useRef<string>('');
  /** Le mail déposé : le devis qui en naît lui répondra (`mailOrigine.ts`). */
  const mailOrigineRef = useRef<MailOrigine | null>(null);
  /* Signatures de l'émetteur du dernier document (SIREN, domaine) et ce que
     la mémoire en sait : c'est sous elles qu'une correction s'apprend. */
  const signaturesRef = useRef<string[]>([]);
  const souvenirRef = useRef<MemoireDocument | undefined>(undefined);
  const texteSourceRef = useRef('');

  /**
   * CELUI QUI ÉCRIT, prêt à être inscrit au fichier client.
   *
   * ⚠️ **UN NOM ET UNE ADRESSE, OU RIEN.** Un contact sans adresse ne servirait
   * à rien ici — c'est l'adresse qui retrouvera la société à la demande
   * suivante ; et un contact sans nom est un enregistrement technique, pas une
   * personne (`rattacherContact` le refuse d'ailleurs). On n'invente ni l'un ni
   * l'autre : sans les deux, on n'inscrit personne.
   *
   * La signature lue prime — elle porte la fonction et les téléphones, que
   * l'en-tête du message n'a pas. À défaut, la ligne « De : » et la première
   * adresse du texte, ce qui suffit au cas courant : « De : ALLART Cyprien » +
   * « callart@agilis.net ».
   */
  const contactExpediteur = useMemo<ContactSource | null>(() => {
    const indices = extraireIndices(analyseTexteRef.current || '');
    const nom = String(signature?.nom || indices.expediteur || '').trim();
    const email = String(signature?.email || indices.emails[0] || '').trim();
    if (!nom || !email) return null;
    return {
      nom,
      email,
      fonction: signature?.fonction,
      telephone: signature?.telephone,
      mobile: signature?.mobile,
    };
  }, [signature, result]);
  const [contactToSave, setContactToSave] = useState<ExtractedContact | null>(null);
  const [contactSaveType, setContactSaveType] = useState<'client' | 'fournisseur'>('client');
  /* LE NOUVEAU CLIENT D'UNE DEMANDE DE DEVIS. L'import du contact ne servait
     qu'aux documents « autre » et fermait la fenêtre une fois le client créé :
     sur une demande d'un client inconnu, il fallait perdre le devis préparé
     pour créer la fiche. Renseigné, le formulaire s'affiche sous le sélecteur
     de client du devis (ou de la commande) et la fiche créée y est retenue. */
  const [contactCible, setContactCible] = useState<'devis' | 'commande' | null>(null);

  const fileRef = useRef<HTMLInputElement>(null);
  const zoneRef = useRef<HTMLDivElement>(null);

  /* ── état commande fournisseur ── */
  const [matchedCF, setMatchedCF] = useState<CommandeFournisseur | null>(null);
  const [receptionOpen, setReceptionOpen] = useState(false);
  const [showCreerCF, setShowCreerCF] = useState(false);
  const [creerCFFournisseurId, setCreerCFFournisseurId] = useState('');
  const [creerCFNumero, setCreerCFNumero] = useState('');
  const [creerCFDateReception, setCreerCFDateReception] = useState('');
  const [creerCFDateLivraison, setCreerCFDateLivraison] = useState('');
  const [creerCFNotes, setCreerCFNotes] = useState('');
  const [creerCFMemoPort, setCreerCFMemoPort] = useState(true);
  const [creerCFMajPrix, setCreerCFMajPrix] = useState(true);
  /* ── frais de transport du document (`PortDocumentPanel`) ── */
  /** Poids et code postal relus à la position des cellules (`portDuDocument.ts`). */
  const [portEcrit, setPortEcrit] = useState<{ poids?: PoidsEcrit; codePostal?: string } | null>(null);
  /** Ce que l'utilisateur a corrigé ; absent = valeur lue sur le document. */
  const [portModifs, setPortModifs] = useState<Partial<PortSaisi>>({});
  const [portIntegre, setPortIntegre] = useState(false);
  const [ficheTransportId, setFicheTransportId] = useState<string | null>(null);

  /* ── état commande client ── */
  const [showCreerCC, setShowCreerCC] = useState(false);
  const [creerCCClientId, setCreerCCClientId] = useState('');
  const [creerCCNumero, setCreerCCNumero] = useState('');
  const [creerCCDate, setCreerCCDate] = useState('');
  const [creerCCDateLivraison, setCreerCCDateLivraison] = useState('');
  const [creerCCNotes, setCreerCCNotes] = useState('');

  /* ── état devis ── */
  const [showCreerDevis, setShowCreerDevis] = useState(false);
  /** Article du catalogue retenu pour chaque ligne, par indice de ligne. */
  const [choixProduit, setChoixProduit] = useState<Record<number, string>>({});
  /* Corrections à la main. Clé : « d<indice> » pour une ligne demandée,
     « a<id de règle> » pour un accompagnement — l'indice d'un accompagnement
     change quand une quantité bouge, pas son identifiant de règle. */
  const [quantiteManuelle, setQuantiteManuelle] = useState<Record<string, number>>({});
  const [prixManuel, setPrixManuel] = useState<Record<string, number>>({});
  /* Nom porté par un panneau d'agglomération, saisi ou corrigé à la main.
     Sa longueur commande le format, or le client l'écrit rarement dans sa
     demande — « EB10 2 UNITES » sur le devis de référence. Clé « d<indice> ». */
  /* ── Recherche d'un client dans le fichier Odoo ──────────────────────────
     MonCRM ne connaît que les clients qu'on y a saisis. Quand la demande
     vient d'un client jamais ressaisi, aucune liste déroulante ne le propose
     et le devis ne peut pas être créé. On ouvre donc une recherche sur le
     fichier Odoo, et la fiche retenue est recopiée dans MonCRM.
     `odooCible` retient LEQUEL des deux formulaires a demandé la recherche —
     le devis ou la commande client — pour y reporter le client créé. */
  const [odooCible, setOdooCible] = useState<'devis' | 'commande' | 'fournisseur' | null>(null);
  const [odooTerme, setOdooTerme] = useState('');
  const [odooEnCours, setOdooEnCours] = useState(false);
  /**
   * Odoo cherche-t-il en ce moment les articles et leurs prix ?
   *
   * ⚠️ **SANS CE TÉMOIN, UNE RECHERCHE EN COURS EST INDISCERNABLE D'UNE
   * RECHERCHE BREDOUILLE.** Les lignes affichent « Aucun candidat ne
   * correspond assez » et « — Libre — » exactement comme si Odoo avait
   * répondu et n'avait rien trouvé : on croit le travail fini, on corrige à
   * la main ce qui allait arriver seul, ou on chiffre une ligne restée vide.
   * `odooEnCours` existait déjà mais ne couvre que la recherche d'un
   * partenaire au clic — pas cette tarification-ci, qui part toute seule et
   * peut demander une dizaine de secondes.
   */
  const [tarificationEnCours, setTarificationEnCours] = useState(false);

  /**
   * La zone de saisie, et la hauteur qu'on lui a donnee.
   *
   * ⚠️ **ELLE SE REFERMAIT À 60 px DÈS L'ANALYSE FAITE** — c'est-à-dire au
   * moment précis où l'on veut ajouter une précision et relancer. Trois
   * lignes visibles pour un mail de dix : on relisait par le trou d'une
   * serrure, et une demande mal complétée donne une analyse mal faite.
   *
   * La poignée de redimensionnement suffit (`resize-y`), mais la refaire à
   * chaque ouverture serait une corvée : la hauteur choisie est retenue dans
   * le navigateur et réappliquée. Elle est écrite EN DIRECT sur l'élément, et
   * non gardée dans un état React — un état relancerait un rendu à chaque
   * pixel tiré, ce rendu réappliquerait la hauteur, qui relancerait
   * l'observateur.
   */
  const zoneTexteRef = useRef<HTMLTextAreaElement>(null);
  const [odooResultats, setOdooResultats] = useState<PartenaireOdoo[] | null>(null);
  /** Le nom entier n'a rien rendu : les mots seuls qui ont trouvé ces fiches. */
  const [odooMotsRetenus, setOdooMotsRetenus] = useState<string[] | null>(null);

  /**
   * Interroge le fichier PARTENAIRES d'Odoo — clients et fournisseurs y
   * cohabitent — sur la raison sociale, la ville, le courriel ou la TVA.
   */
  const chercherPartenaireOdoo = useCallback(async (termeImpose?: string) => {
    const terme = (termeImpose ?? odooTerme).trim();
    if (terme.length < 3) {
      toast.error('Trois caractères au minimum pour chercher.');
      return;
    }
    setOdooEnCours(true);
    try {
      /* Ponctuation retirée (« REFLEX' »), puis mot distinctif par mot
         distinctif si le nom entier ne rend rien (`fournisseurOdoo.ts`). */
      const { partenaires: trouves, motsRetenus } = await chercherPartenairesOdooParMots(terme);
      setOdooResultats(trouves);
      setOdooMotsRetenus(motsRetenus?.length ? motsRetenus : null);
      if (!trouves.length) toast.info(`Aucune fiche Odoo pour « ${terme} ».`);
    } catch (e) {
      /* Odoo injoignable ou identifiants expirés : on le dit, plutôt que de
         laisser une liste vide faire croire à une absence de client. */
      setOdooResultats(null);
      toast.error(`Recherche Odoo impossible : ${(e as Error).message}`);
    } finally {
      setOdooEnCours(false);
    }
  }, [odooTerme]);

  /** Recopie une fiche Odoo dans MonCRM et la désigne sur le formulaire. */
  const importerClientOdoo = useCallback((p: PartenaireOdoo) => {
    /* Déjà présent ? On le réutilise au lieu d'en créer un doublon : le
       rapprochement se fait sur le courriel, seul identifiant fiable, sinon
       sur la raison sociale exacte. */
    const existant = clients.find(c =>
      (p.email && c.email && c.email.toLowerCase() === p.email.toLowerCase())
      || (c.societe || c.nom || '').toLowerCase() === p.nom.toLowerCase());

    /* Un contact rattaché porte le nom de la personne ; c'est sa société qui
       doit figurer sur le devis. */
    const societe = p.estSociete ? p.nom : (p.societeMere || p.nom);
    const client: Client = existant ?? {
      id: generateId(),
      nom: p.nom,
      societe,
      email: p.email,
      telephone: p.telephone || p.mobile,
      telephoneMobile: p.mobile,
      adresse: p.adresse,
      ville: p.ville,
      codePostal: p.codePostal,
      tvaIntra: p.tva,
      notes: `Fiche reprise du fichier Odoo (partenaire #${p.id}).`,
      dateCreation: new Date().toISOString().split('T')[0],
      adressesLivraison: [],
    };
    /* UNE FICHE ODOO RATTACHÉE EST UNE PERSONNE, PAS UNE SOCIÉTÉ.
     *
     * `societe` prenait déjà la société mère — c'est elle qui doit figurer sur
     * le devis — mais la personne, elle, disparaissait : elle ne servait qu'à
     * remplir le champ `nom` du client, où aucune liste de contacts ne va la
     * chercher. On l'inscrit donc aussi comme contact, seul endroit d'où le
     * devis sait la reprendre. */
    const source: ContactSource | null = p.estSociete ? null : {
      nom: p.nom,
      email: p.email,
      telephone: p.telephone,
      mobile: p.mobile,
    };
    const rattachement = rattacherContact(client.contacts, source, generateId);
    const clientFinal: Client = rattachement.modifie
      ? { ...client, contacts: rattachement.contacts }
      : client;

    if (!existant) updateClients(prev => [...prev, clientFinal]);
    else if (rattachement.modifie) {
      updateClients(prev => prev.map(c => (c.id === clientFinal.id ? clientFinal : c)));
    }

    if (odooCible === 'commande') setCreerCCClientId(client.id);
    else setCreerDevisClientId(client.id);

    setOdooCible(null);
    setOdooResultats(null);
    setOdooTerme('');
    toast.success(existant
      ? `${societe} était déjà dans MonCRM : client rattaché.`
      : `${societe} repris d'Odoo et ajouté à MonCRM.`);
  }, [clients, updateClients, odooCible]);

  /**
   * Recopie une fiche Odoo dans la liste des FOURNISSEURS.
   *
   * Le fichier partenaires d'Odoo ne sépare pas clients et fournisseurs : la
   * même fiche AFC COMMUNICATION y sert aux deux sens. C'est pourquoi la
   * recherche est commune et seule la destination change.
   *
   * Les conditions commerciales — franco de port, coût de transport, délai de
   * règlement — ne se lisent pas sur une fiche partenaire. Elles restent donc
   * à zéro, à compléter dans la fiche fournisseur : les inventer fausserait
   * les comparatifs d'achat sans que personne ne s'en aperçoive.
   */
  const importerFournisseurOdoo = useCallback((p: PartenaireOdoo) => {
    const societe = societePartenaire(p);
    /* Déjà présent ? On le réutilise plutôt que d'en créer un doublon. */
    const { fournisseur, existant } = fournisseurDepuisPartenaire(p, fournisseurs, generateId);
    if (!existant) updateFournisseurs(prev => [...prev, fournisseur]);

    setDfFournisseurId(fournisseur.id);
    setOdooCible(null);
    setOdooResultats(null);
    setOdooTerme('');
    toast.success(existant
      ? `${societe} était déjà dans MonCRM : fournisseur rattaché.`
      : `${societe} repris d'Odoo et ajouté aux fournisseurs.`);
  }, [fournisseurs, updateFournisseurs]);

  /**
   * Crée le fournisseur avec le seul nom lu sur le document.
   *
   * Le repli quand Odoo ne connaît pas la société — ou ne répond pas. La
   * fiche est volontairement nue : mieux vaut un fournisseur sans
   * coordonnées, qu'on complétera, qu'un devis bloqué faute de pouvoir
   * rattacher ses prix à quelqu'un.
   */
  const creerFournisseurDepuisClient = useCallback((c: Client) => {
    /* Un client peut aussi nous vendre : ses coordonnées sont déjà au
       fichier, on les recopie plutôt que de partir d'une fiche nue. */
    const { fournisseur, existant } = fournisseurDepuisClient(c, fournisseurs, generateId);
    if (!existant) updateFournisseurs(prev => [...prev, fournisseur]);
    setDfFournisseurId(fournisseur.id);
    setOdooCible(null);
    setOdooResultats(null);
    setOdooMotsRetenus(null);
    setOdooTerme('');
    const nom = fournisseur.societe || fournisseur.nom;
    toast.success(existant
      ? `${nom} était déjà dans vos fournisseurs : fournisseur rattaché.`
      : `${nom} ajouté aux fournisseurs avec les coordonnées de sa fiche client.`);
  }, [fournisseurs, updateFournisseurs]);

  const creerFournisseurDepuisDocument = useCallback((nom: string) => {
    const fournisseur: Fournisseur = {
      id: generateId(),
      nom,
      societe: nom,
      email: '', telephone: '', adresse: '', ville: '', codePostal: '',
      notes: "Créé depuis l'analyse d'un devis fournisseur — coordonnées à compléter.",
      francoPort: 0,
      coutTransport: 0,
      delaiReglement: '',
      dateCreation: new Date().toISOString().split('T')[0],
    };
    updateFournisseurs(prev => [...prev, fournisseur]);
    setDfFournisseurId(fournisseur.id);
    toast.success(`${nom} ajouté aux fournisseurs — pensez à compléter sa fiche.`);
  }, [updateFournisseurs]);

  /**
   * Les clients que le texte pourrait désigner, quand aucun ne s'impose.
   *
   * Cinq sociétés portent « AGILIS » : le rapprochement s'abstient, à juste
   * titre. Mais s'abstenir en silence oblige à parcourir une liste de
   * cinquante clients pour retrouver ceux-là mêmes qu'on venait d'écarter.
   */
  const suggestionsClient = (choisir: (id: string) => void) => (
    clientsProposes.length > 0 ? (
      <div className="col-span-2 rounded border border-primary/30 bg-primary/5 p-1.5">
        <p className="text-[11px] text-muted-foreground mb-1">
          Le texte ne désigne pas un client avec certitude. Peut-être :
        </p>
        <div className="flex flex-wrap gap-1">
          {clientsProposes.map(({ client, mots }) => (
            <button
              key={client.id}
              type="button"
              title={`retrouvé sur « ${mots.join(' ')} »`}
              className="px-1.5 py-0.5 rounded bg-background border text-[11px] hover:bg-primary/10"
              onClick={() => { choisir(client.id); setClientsProposes([]); }}
            >
              {client.societe || client.nom}
            </button>
          ))}
        </div>
      </div>
    ) : null
  );

  /** Le bloc de recherche, partagé par les trois formulaires. */
  const rechercheOdoo = (cible: 'devis' | 'commande' | 'fournisseur', termeInitial?: string) => (
    <div className="col-span-2 space-y-1">
      {odooCible !== cible ? (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
          <button
            type="button"
            className="text-[11px] text-primary underline underline-offset-2"
            onClick={() => {
              setOdooCible(cible); setOdooResultats(null); setOdooMotsRetenus(null);
              /* Le nom lu sur le document : la recherche part d'elle-même. */
              if (termeInitial && termeInitial.trim().length >= 3) {
                setOdooTerme(termeInitial);
                chercherPartenaireOdoo(termeInitial);
              }
            }}
          >
            {cible === 'fournisseur'
              ? 'Le fournisseur n’est pas dans la liste ? Chercher dans Odoo'
              : 'Le client n’est pas dans la liste ? Chercher dans Odoo'}
          </button>
          {cible !== 'fournisseur' && contactCible !== cible && (
            <button
              type="button"
              className="text-[11px] text-primary underline underline-offset-2 disabled:opacity-50"
              disabled={extractingContact}
              onClick={() => handleExtractContact('client', cible)}
            >
              Nouveau client ? Le créer depuis le mail
            </button>
          )}
        </div>
      ) : (
        <div className="rounded border border-primary/30 bg-primary/5 p-1.5 space-y-1.5">
          <div className="flex items-center gap-1.5">
            <Input
              autoFocus
              className="h-7 flex-1 text-[11px]"
              placeholder="Raison sociale, ville, courriel ou n° TVA…"
              value={odooTerme}
              onChange={e => setOdooTerme(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); chercherPartenaireOdoo(); } }}
            />
            <Button
              type="button" size="sm" className="h-7 text-[11px]"
              disabled={odooEnCours} onClick={() => chercherPartenaireOdoo()}
            >
              {odooEnCours ? <Loader2 className="h-3 w-3 animate-spin" /> : 'Chercher'}
            </Button>
            <Button
              type="button" size="sm" variant="ghost" className="h-7 text-[11px]"
              onClick={() => { setOdooCible(null); setOdooResultats(null); setOdooMotsRetenus(null); }}
            >
              Annuler
            </Button>
          </div>

          {odooResultats?.length && odooMotsRetenus ? (
            <p className="text-[11px] text-warning">
              Rien pour le nom entier — fiches qui portent « {odooMotsRetenus.join(' » ou « ')} » :
              à vérifier avant de retenir.
            </p>
          ) : null}
          {odooResultats?.length ? (
            <div className="max-h-48 space-y-0.5 overflow-y-auto">
              {odooResultats.map(p => (
                <button
                  type="button"
                  key={p.id}
                  className="flex w-full flex-col items-start rounded px-1.5 py-1 text-left text-[11px] hover:bg-primary/10"
                  onClick={() => cible === 'fournisseur'
                    ? importerFournisseurOdoo(p)
                    : importerClientOdoo(p)}
                >
                  <span className="font-medium">
                    {p.nom}
                    {!p.estSociete && p.societeMere && (
                      <span className="font-normal text-muted-foreground"> — {p.societeMere}</span>
                    )}
                  </span>
                  <span className="text-muted-foreground">
                    {[p.codePostal, p.ville, p.email].filter(Boolean).join(' · ') || 'aucune coordonnée'}
                  </span>
                  {p.contrat && (
                    <span className="text-primary">Contrat cadre : {p.contrat}</span>
                  )}
                </button>
              ))}
            </div>
          ) : odooResultats ? (
            <p className="text-[11px] text-muted-foreground">Aucune fiche trouvée.</p>
          ) : (
            <p className="text-[11px] text-muted-foreground">
              La fiche retenue sera recopiée dans MonCRM.
            </p>
          )}
        </div>
      )}

      {cible !== 'fournisseur' && contactCible === cible && (
        extractingContact ? (
          <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <Loader2 className="h-3 w-3 animate-spin text-primary" />
            Lecture des coordonnées du client dans le mail…
          </p>
        ) : contactToSave ? (
          <div className="rounded border border-primary/30 bg-primary/5 p-1.5 space-y-1.5">
            <p className="text-[11px] font-medium text-primary">
              Nouveau client lu dans le mail — vérifiez avant de créer
            </p>
            {champsContact()}
            <div className="flex gap-1.5">
              <Button
                type="button" size="sm" variant="ghost" className="h-7 text-[11px]"
                onClick={() => { setContactToSave(null); setContactCible(null); }}
              >
                Annuler
              </Button>
              <Button
                type="button" size="sm" className="h-7 flex-1 text-[11px]"
                disabled={!contactToSave.societe.trim() && !contactToSave.nom.trim()}
                onClick={() => creerClientDepuisMail(contactToSave, cible)}
              >
                Créer le client et le retenir
              </Button>
            </div>
          </div>
        ) : null
      )}
    </div>
  );

  /** Les coordonnées lues dans le mail, corrigeables avant la création. */
  const champsContact = () => contactToSave && (
    <div className="grid grid-cols-2 gap-2">
      {([
        { key: 'societe', label: 'Société' },
        { key: 'nom', label: 'Nom contact' },
        { key: 'email', label: 'Email', type: 'email' },
        { key: 'telephone', label: 'Tél. fixe', type: 'tel' },
        { key: 'telephoneMobile', label: 'Tél. mobile', type: 'tel' },
        { key: 'adresse', label: 'Adresse' },
        { key: 'ville', label: 'Ville' },
        { key: 'codePostal', label: 'Code postal' },
      ] as { key: keyof ExtractedContact; label: string; type?: string }[]).map(f => (
        <div key={f.key} className={f.key === 'adresse' || f.key === 'email' ? 'col-span-2' : ''}>
          <Label className="text-[10px] text-muted-foreground uppercase tracking-wider">{f.label}</Label>
          <Input
            type={f.type || 'text'}
            className="h-8 text-xs"
            value={contactToSave[f.key] || ''}
            onChange={e => setContactToSave(prev => prev ? { ...prev, [f.key]: e.target.value } : prev)}
          />
        </div>
      ))}
    </div>
  );

  const [nomAgglo, setNomAgglo] = useState<Record<string, string>>({});
  /* Hauteur de composition du panneau d'agglomération : 100 mm jusqu'à
     70 km/h, 125 mm à 80. Le client ne donne jamais la vitesse, donc on part
     du cas défavorable et on laisse corriger. Clé « d<indice> ». */
  const [hcAgglo, setHcAgglo] = useState<Record<string, number>>({});
  /* Mention de commune portée sous le nom, quand la commune diffère de
     l'agglomération : « MOULIGNON » puis « c°ne de QUINCY-VOISINS ». */
  const [mentionAgglo, setMentionAgglo] = useState<Record<string, string>>({});
  /* Nombre de supports d'un panneau d'agglomération : ses colliers P50 se
     comptent par rail ET par support. 1 tant qu'on ne dit rien. */
  const [supportsAgglo, setSupportsAgglo] = useState<Record<string, number>>({});
  /* ── état des lignes reconnues comme SYSTÈME ──────────────────────────────
     Une demande de résine nomme une mise en œuvre, pas un article : « SYSTEME
     FLOWSHIELD COMFORT 3MM · 30 ». Aucun article ne porte ce nom, et le
     rapprochement par le libellé retenait un SYSTÈME D'ACCROCHE à 0,70 €.
     Ces trois états portent ce que l'utilisateur peut corriger : la variante
     quand l'épaisseur ne suffit pas à trancher, la surface, et les composants
     facultatifs — un primaire au choix, une finition en option. */
  /* LE LIBELLÉ DE LA DEMANDE, CORRIGÉ À LA MAIN.
   *
   * « système Flowshield confort 100 m² » : une lettre de trop et le système
   * n'est pas reconnu ; une épaisseur oubliée et la variante reste à choisir.
   * Le texte du client n'est pas toujours celui qu'il fallait écrire, et
   * refaire l'analyse pour un mot est cher. On le rend donc modifiable, et
   * tout ce qui en dépend suit : reconnaissance du système, rapprochement
   * d'article, recherche Odoo, et le libellé porté au devis. */
  const [libelleManuel, setLibelleManuel] = useState<Record<number, string>>({});
  /**
   * LIGNES RETIRÉES DE LA DEMANDE (29/11), par rang : `true` = retirée à
   * l'écran, `false` = rétablie alors que la mémoire la retirait. Absente :
   * la mémoire décide (`IGNORER_DEMANDE`). Une ligne retirée reste visible,
   * grisée, et sort du total comme du devis — rien ne disparaît en silence.
   */
  const [retraitLigne, setRetraitLigne] = useState<Record<number, boolean>>({});
  /** Identifiant de la variante retenue à la main. Clé : indice de ligne. */
  const [varianteSysteme, setVarianteSysteme] = useState<Record<number, string>>({});
  /** Surface corrigée à la main, en m². Clé : indice de ligne. */
  const [surfaceSysteme, setSurfaceSysteme] = useState<Record<number, number>>({});
  /**
   * LARGEUR D'UNE BANDE, SAISIE, en mètres (02/12). Clé : indice de ligne.
   * « Bandes de délimitation (jaune) · 400 » : 400 ml, largeur à définir —
   * 400 × 0,08 = 32 m², et pas 400 m². Jamais supposée.
   */
  const [largeurBande, setLargeurBande] = useState<Record<number, number>>({});
  /**
   * TAILLE D'UNE FLÈCHE / D'UN PIÉTON compté sans cote, en mètres (03/12).
   * Clé : « <indice de ligne>:<fleche|pieton> ». Absente : 1 m par défaut.
   */
  const [tailleSignaletique, setTailleSignaletique] = useState<Record<string, number>>({});
  /** Teinte choisie pour une zone de flèches / pictogrammes (blanc par défaut). */
  const [couleurZone, setCouleurZone] = useState<Record<number, string>>({});
  /**
   * « 2 flèches + 10 piétons » coupée en deux lignes (au choix) : la ligne
   * d'origine garde les flèches, sa jumelle (ajoutée en fin de demande, pour
   * ne pas décaler les réglages des autres lignes) les piétons.
   */
  const [paireSignaletique, setPaireSignaletique] = useState<Record<number, { jumelle: number; origine: string }>>({});
  const taillesDeLigne = useCallback((i: number): Partial<Record<GenreSignaletique, number>> => ({
    fleche: tailleSignaletique[`${i}:fleche`], pieton: tailleSignaletique[`${i}:pieton`],
  }), [tailleSignaletique]);
  /** Taille d'un petit mélange choisie, en m² (2, 1, 0,5). Absente : celle de la fiche. */
  const [tailleMelange, setTailleMelange] = useState<Record<number, number>>({});
  /**
   * Composants d'une ligne système retirés à la main (× sur la ligne) :
   * `${ligne}:${composant}` → libellé, pour pouvoir les rétablir. Un rateau ou
   * un manchon de la fiche n'a pas à partir sur chaque devis.
   */
  const [composantsRetires, setComposantsRetires] = useState<Record<string, string>>({});
  /**
   * Le conditionnement choisi pour un composant (03/12) : un autre sachet du
   * catalogue, ou un gros contenant pesé sur place (`imposerConditionnement`).
   * Clé : `{i}:{composant.id}` (ligne système) ou `doc:{cle}` (système du document).
   */
  const [conditionnementChoisi, setConditionnementChoisi] = useState<Record<string, string>>({});
  /** Chiffrage au kilo (grand mélange) choisi au lieu des kits, par ligne. */
  const [auKilo, setAuKilo] = useState<Record<number, boolean>>({});
  /**
   * NOMBRE DE KITS PAR TEINTE (03/12) : la surface de chaque teinte en kits
   * égaux. Par défaut sur des hachures (`kitsParDefautHachure`), au choix
   * ailleurs (`kitsAuChoix`). Clé : « <indice>:<zone> » (zone `h`, `h:2`, ou
   * vide pour une ligne d'une seule teinte).
   */
  const [kitsZone, setKitsZone] = useState<Record<string, number>>({});
  const [kitsAuChoix, setKitsAuChoix] = useState<Record<number, boolean>>({});
  /** RAL d'un pigment saisi à l'écran. Clé : « <rang ou doc>:<couleur> ». Vide = à préciser. */
  const [ralTeinte, setRalTeinte] = useState<Record<string, string>>({});
  /** Composants facultatifs cochés. Clé : « <indice>:<id du composant> ». */
  const [optionsSysteme, setOptionsSysteme] = useState<Record<string, boolean>>({});
  /** Variante choisie pour le système nommé une fois pour tout le document. */
  const [varianteDocument, setVarianteDocument] = useState('');
  /**
   * LE SYSTÈME DU DOCUMENT CHOISI À LA MAIN (02/12) : nom du système, vide =
   * celui que nomme la demande. Des hachures sur un sol déjà revêtu se
   * chiffrent en « Marquage sur existant Flowfast 319 Concrete ».
   */
  const [systemeDocumentManuel, setSystemeDocumentManuel] = useState('');
  /** Pose des hachures à deux teintes, par ligne. Absente : superposée. */
  const [modeHachure, setModeHachure] = useState<Record<number, ModeHachure>>({});
  /**
   * LE SYSTÈME CHOISI À LA MAIN, APRÈS L'ANALYSE. Clé : indice de ligne ;
   * valeur : le nom du système, ou `SANS_SYSTEME` pour chiffrer la ligne en
   * article alors qu'un système a été reconnu. « Pavé rustique jaune » ne
   * nomme aucun système — le chargé d'affaires sait, lui, que c'est un pavé
   * à coller.
   */
  const [systemeManuel, setSystemeManuel] = useState<Record<number, string>>({});
  /**
   * La note posée sous ce qu'on pose (les pavés), corrigée à la main. Clé :
   * indice de ligne. Absente = celle que la demande dicte (`precisionDemande`).
   */
  const [noteSysteme, setNoteSysteme] = useState<Record<number, string>>({});

  /* ── Devis fournisseur : reprise des prix d'achat ──────────────────────── */
  /** Fournisseur auquel rattacher l'offre. */
  const [dfFournisseurId, setDfFournisseurId] = useState('');
  /** Prix d'achat corrigé à la main. Clé : indice de ligne. */
  const [dfPrix, setDfPrix] = useState<Record<number, number>>({});
  /** Lignes dont le prix ira sur la FICHE FOURNISSEUR du produit. */
  const [dfVersLien, setDfVersLien] = useState<Record<number, boolean>>({});
  /** Lignes dont le prix ira aussi sur le PRIX D'ACHAT de la fiche article. */
  const [dfVersArticle, setDfVersArticle] = useState<Record<number, boolean>>({});
  /**
   * Lignes dont le PRIX CONSEILLÉ du fournisseur (prix brut avant remise)
   * devient le prix public de l'article existant. Décoché d'office : c'est le
   * prix que voient les clients. Un article créé le prend, lui, par sa fiche.
   */
  const [dfVersPublic, setDfVersPublic] = useState<Record<number, boolean>>({});
  /** Article EXISTANT : coefficient revendeur saisi (× 1,67 par défaut)… */
  const [dfCoefRev, setDfCoefRev] = useState<Record<number, string>>({});
  /** …et lignes dont le prix revendeur = achat × ce coefficient est appliqué. */
  const [dfVersRevendeur, setDfVersRevendeur] = useState<Record<number, boolean>>({});
  /** Lignes hors catalogue dont on veut créer l'article. */
  const [dfCreer, setDfCreer] = useState<Record<number, boolean>>({});
  /** Kit : l'article choisi pour un composant (`null` = le créer), par `cleCompo`. */
  const [dfCompoChoix, setDfCompoChoix] = useState<Record<string, string | null>>({});
  const [dfEnCours, setDfEnCours] = useState(false);
  /**
   * La fiche de l'article à CRÉER, retouchée à la main. Clé : indice de ligne.
   * Un champ absent = la valeur proposée (règles de la catégorie, voir
   * `ficheProposee`). Les nombres restent en texte pendant la saisie.
   */
  const [dfFiche, setDfFiche] = useState<Record<number, {
    reference?: string; designation?: string; categorie?: string; prixHT?: string;
    /** Coefficient revendeur sur l'achat (× 1,67 par défaut). */
    coefRevendeur?: string;
    /** Remise revendeur qui pose le public (celle de la catégorie par défaut). */
    remise?: string;
    referenceFournisseur?: string; unite?: string; tva?: string; poids?: string;
    /** Intitulé d'ACHAT (celui du fournisseur) ; `designation` est celui de VENTE. */
    designationAchat?: string;
  }>>({});
  /** Ce qu'Odoo connaît des lignes du devis (`odoo-achat`, lecture seule). */
  const [dfOdoo, setDfOdoo] = useState<RechercheAchatOdoo | null>(null);
  /** '' = rien en cours, 'enCours', ou le message d'erreur. */
  const [dfOdooEtat, setDfOdooEtat] = useState('');
  /**
   * Article Odoo retenu pour une ligne. `null` = retiré à la main (la
   * correspondance exacte ne revient pas) ; absent = l'exacte s'il y en a une.
   */
  const [dfOdooChoix, setDfOdooChoix] = useState<Record<number, ArticleOdooAchat | null>>({});
  /** Fiche Odoo du fournisseur choisie parmi des homonymes. */
  const [dfOdooPartenaire, setDfOdooPartenaire] = useState<number | undefined>(undefined);
  /**
   * Le type choisi AVANT l'analyse. Vide = détection par l'IA. Un devis reçu
   * adressé à « ISOSIGN SAS » se faisait classer en devis client : le choisir
   * d'avance épargne la correction, et l'extraction suit les règles du bon
   * type (prix nets d'achat, code du fournisseur).
   */
  const [typeImpose, setTypeImpose] = useState<'' | TypeDocument>('');
  /* Grille de transport lue (type « tarif_transport ») : à enregistrer sur
     la fiche du fournisseur retenu — celui que nomme la consigne, le fichier
     ou le document, sinon à choisir. */
  const [grilleTransport, setGrilleTransport] = useState<(GrilleLue & { fournisseurId: string; enregistree?: boolean }) | null>(null);
  const typeImposeRef = useRef<'' | TypeDocument>('');
  typeImposeRef.current = typeImpose;
  /* Le vocabulaire du catalogue sert de contre-épreuve au rapprochement du
     client : 22 508 désignations à parcourir, une seule fois. */
  const motsMetier = useMemo(
    () => (produitsCharges ? motsFrequentsDuCatalogue(produits) : new Set<string>()),
    [produits, produitsCharges]);
  /** Clients proposés quand le texte n'en désigne pas un seul avec certitude. */
  const [clientsProposes, setClientsProposes] = useState<CandidatClient<Client>[]>([]);
  /** Nom déjà cherché chez Odoo : l'effet se rejoue, pas la requête. */
  const chercheFaitePour = useRef<string | null>(null);
  const { enregistrer: enregistrerDevisFournisseur } = useDevisFournisseur();

  /* Devis d'un concurrent : les prix relevés vont à la veille concurrence. */
  const { concurrents: concurrentsVeille, addConcurrent, addProduit: addProduitConcurrent } = useConcurrents();
  /** Concurrent choisi ; '' = à choisir, '__nouveau' = créé sous le nom du document. */
  const [dcConcurrentId, setDcConcurrentId] = useState('');
  /* Lus par l'analyse (useCallback) : toujours la liste du moment. */
  const concurrentsRef = useRef(concurrentsVeille);
  concurrentsRef.current = concurrentsVeille;
  const fournisseursRef = useRef(fournisseurs);
  fournisseursRef.current = fournisseurs;
  /**
   * Un devis ou un tarif glissé AILLEURS que sur la carte Veille concurrence :
   * son émetteur est-il un concurrent suivi ? Alors il part à la veille
   * (`concurrentDuDocument` : nom lu, sinon en-tête ; jamais un fournisseur).
   */
  const concurrentReconnu = (texte: string, nom?: string) =>
    concurrentDuDocument(texte, nom, concurrentsRef.current, fournisseursRef.current);
  const [dcNom, setDcNom] = useState('');
  /** Lignes décochées (rang) ; prix corrigés à la main (rang → texte). */
  const [dcExclues, setDcExclues] = useState<Record<number, boolean>>({});
  const [dcPrix, setDcPrix] = useState<Record<number, string>>({});
  const [dcEnCours, setDcEnCours] = useState(false);
  /** Classer le document analysé sur la fiche du concurrent (coché par défaut). */
  const [dcJoindre, setDcJoindre] = useState(true);
  /** Déjà classé pour cette analyse : un second enregistrement ne le double pas. */
  const [dcDocClasse, setDcDocClasse] = useState(false);
  /** Le client chez qui ce prix concurrent a été rencontré (facultatif). */
  const [dcClientId, setDcClientId] = useState('');
  /** Création d'un client sans quitter le panneau : formulaire replié par défaut. */
  const [dcNouveauClient, setDcNouveauClient] = useState(false);
  const [dcNouveauSociete, setDcNouveauSociete] = useState('');
  const [dcNouveauEmail, setDcNouveauEmail] = useState('');

  const { systemes: systemesFiches, recharger: rechargerSystemes } = useSystemes();
  /* Les fiches Flowcrete de la table, puis les combinaisons que portent les
     devis modèles (« Flowfast 107 + 319 Road »), sans doublon de composition. */
  const systemes = useMemo(
    () => fusionnerSystemes(systemesFiches, systemesDeDevis(devis)),
    [systemesFiches, devis]);
  /**
   * Ajoute une ligne vide à la demande, puis place le curseur dans son
   * libellé. Elle prend le rang suivant : les réglages des autres lignes,
   * indexés sur leur rang, ne bougent pas.
   */
  const ajouterLigneDemande = useCallback(() => {
    const rang = result?.lignes.length ?? 0;
    setResult(prev => prev
      ? { ...prev, lignes: [...prev.lignes, { reference: '', description: '', quantite: 1 }] }
      : prev);
    window.setTimeout(() => {
      const bloc = document.getElementById(`ligne-demande-${rang}`);
      bloc?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      bloc?.querySelector<HTMLInputElement>('input')?.focus();
    }, 50);
  }, [result]);
  /** Sépare flèches et piétons en deux lignes : chacune sa taille de kit. */
  const separerFlechesPietons = useCallback((i: number) => {
    const l = result?.lignes?.[i];
    if (!l) return;
    const origine = libelleManuel[i] ?? [l.reference, l.description].filter(Boolean).join(' ').trim();
    const parts = separerSignaletique(origine);
    if (!parts) return;
    const rang = result!.lignes.length;
    setResult(prev => prev ? {
      ...prev,
      lignes: [
        ...prev.lignes.map((m, j) => (j === i ? { ...m, reference: '', description: parts.fleche, quantite: 1 } : m)),
        { reference: '', description: parts.pieton, quantite: 1 },
      ],
    } : prev);
    setLibelleManuel(pr => { const n = { ...pr }; delete n[i]; return n; });
    /* Une surface tapée valait pour les deux : chaque ligne recalcule la sienne. */
    setSurfaceSysteme(pr => { const n = { ...pr }; delete n[i]; return n; });
    /* La jumelle reprend le système, la variante, la taille et la teinte. */
    if (systemeManuel[i] !== undefined) setSystemeManuel(pr => ({ ...pr, [rang]: systemeManuel[i] }));
    if (varianteSysteme[i] !== undefined) setVarianteSysteme(pr => ({ ...pr, [rang]: varianteSysteme[i] }));
    if (couleurZone[i] !== undefined) setCouleurZone(pr => ({ ...pr, [rang]: couleurZone[i] }));
    setTailleSignaletique(pr => {
      const n = { ...pr };
      if (pr[`${i}:pieton`] != null) { n[`${rang}:pieton`] = pr[`${i}:pieton`]; delete n[`${i}:pieton`]; }
      return n;
    });
    setRalTeinte(pr => {
      const n = { ...pr };
      for (const [k, v] of Object.entries(pr)) if (k.startsWith(`${i}:`)) n[`${rang}:${k.slice(String(i).length + 1)}`] = v;
      return n;
    });
    setPaireSignaletique(pr => ({ ...pr, [i]: { jumelle: rang, origine } }));
  }, [result, libelleManuel, systemeManuel, varianteSysteme, couleurZone]);

  /** Regroupe : la ligne d'origine reprend son texte, la jumelle s'en va. */
  const regrouperFlechesPietons = useCallback((i: number) => {
    const paire = paireSignaletique[i];
    if (!paire || !result) return;
    const { jumelle, origine } = paire;
    const derniere = jumelle === result.lignes.length - 1;
    setResult(prev => prev ? {
      ...prev,
      lignes: prev.lignes
        .map((m, j) => (j === i ? { ...m, description: origine } : m))
        /* Dernière ligne : retirée. Sinon (des lignes ont été ajoutées après),
           mise de côté comme une ligne retirée, sans rien décaler. */
        .filter((_, j) => !(derniere && j === jumelle)),
    } : prev);
    setSurfaceSysteme(pr => { const n = { ...pr }; delete n[i]; return n; });
    const taillePieton = tailleSignaletique[`${jumelle}:pieton`];
    if (taillePieton != null) setTailleSignaletique(pr => ({ ...pr, [`${i}:pieton`]: taillePieton }));
    if (derniere) {
      const sans = <T,>(pr: Record<number, T>) => { const n = { ...pr }; delete n[jumelle]; return n; };
      setSystemeManuel(sans); setVarianteSysteme(sans); setCouleurZone(sans); setLibelleManuel(sans);
      setSurfaceSysteme(sans); setRetraitLigne(sans);
    } else {
      setRetraitLigne(pr => ({ ...pr, [jumelle]: true }));
    }
    setPaireSignaletique(pr => { const n = { ...pr }; delete n[i]; return n; });
  }, [paireSignaletique, result, tailleSignaletique]);

  /** Le lien « séparer » / « regrouper » d'une ligne de flèches et piétons. */
  const lienPaireSignaletique = (i: number, deuxSortes: boolean) => (
    paireSignaletique[i] ? (
      <button type="button" className="text-[11px] text-primary underline-offset-2 hover:underline"
        onClick={() => regrouperFlechesPietons(i)}>
        regrouper flèches et piétons sur une ligne
      </button>
    ) : deuxSortes ? (
      <button type="button" className="text-[11px] text-primary underline-offset-2 hover:underline"
        title="Une ligne pour les flèches, une pour les piétons : chacune choisit sa taille de kit"
        onClick={() => separerFlechesPietons(i)}>
        séparer flèches et piétons (2 lignes)
      </button>
    ) : null
  );

  /** Les noms de système, une fois chacun — le sélecteur de ligne les offre. */
  /* Par ordre alphabétique (règle du 04/12) : la table puis les devis
     modèles arrivaient dans leur ordre de lecture, introuvables à l'œil. */
  const nomsSystemes = useMemo(
    () => [...new Set(systemes.map(s => s.nom))]
      .sort((a, b) => a.localeCompare(b, 'fr', { sensitivity: 'base', numeric: true })),
    [systemes],
  );
  const { regles } = useReglesAccompagnement();
  /** Contrat cadre Odoo du client retenu, la société qui le porte, et ses prix. */
const [contratOdoo, setContratOdoo] = useState<
    { contrat: string; societe: string; prix: Record<string, number>;
      /** Tarif catalogue ISOMARK, quand la fonction sait le lire. */
      isomark?: Record<string, number>;
      /** `societe` ci-dessus est en fait le nom d'un simple contact Odoo
       *  (souvent une adresse de livraison mal rattachée) : à vérifier/corriger
       *  dans Odoo plutôt qu'à prendre pour une vraie société cliente. */
      societeIncertaine?: boolean;
      /** Intitulé du CONTRAT-CADRE Odoo — « CCI10019 TARIF R4 … ». À ne pas
       *  confondre avec `contrat` ci-dessus, qui est la LISTE DE PRIX. */
      cadre?: string;
      /** Un contrat-cadre exploitable a-t-il été trouvé pour ce client ? */
      cadreActif?: boolean;
      /** Ce contrat a-t-il RÉELLEMENT tarifé, ou n'a-t-il servi que de
       *  filet ? Distinct de `cadreActif` : une grille peut être chargée
       *  sans rien tarifer. C'est ce booléen qui décide de ce que l'écran
       *  annonce, et du libellé du choix par défaut au sélecteur. */
      cadreTarife?: boolean;
      /** Niveau dont la grille a réellement tarifé — R1 à R4. */
      niveauApplique?: string;
      /** Ce niveau a-t-il servi de repli, faute de contrat rattaché ? */
      niveauParDefaut?: boolean } | null
  >(null);
  /* Client trouvé dans Odoo alors qu'il n'existe pas encore dans MonCRM.
     Le Chiffrage crée la fiche à la volée : ressaisir des coordonnées qu'Odoo
     détient déjà est une perte de temps, et une source d'écarts entre les deux
     bases. */
  const [clientOdoo, setClientOdoo] = useState<{
    nom: string; email: string; telephone: string;
    adresse: string; codePostal: string; ville: string; societe: string;
  } | null>(null);
  const [creerDevisClientId, setCreerDevisClientId] = useState('');
  const [creerDevisNumero, setCreerDevisNumero] = useState('');
  const [creerDevisDate, setCreerDevisDate] = useState('');
  const [creerDevisValidite, setCreerDevisValidite] = useState('');
  const [creerDevisRefAffaire, setCreerDevisRefAffaire] = useState('');
  /* Le chantier, au sens d'Odoo — « PANTIN ». Distinct de la référence
     d'affaire : voir `Devis.chantier` dans `store.ts`. */
  const [creerDevisChantier, setCreerDevisChantier] = useState('');
  const [creerDevisNotes, setCreerDevisNotes] = useState('');

  const apiKey = import.meta.env.VITE_GROQ_API_KEY as string | undefined;
  const openrouterKey = import.meta.env.VITE_OPENROUTER_API_KEY as string | undefined;

  /* ── helpers ── */
  const isFournisseurDoc = (t?: TypeDocument) =>
    t === 'commande_fournisseur' || t === 'bon_livraison' || t === 'facture_fournisseur';
  /* Un devis fournisseur ne se réceptionne pas : il n'y a pas de marchandise.
     Il vaut par ses PRIX, et suit donc son propre chemin. */
  const isDevisFourn = (t?: TypeDocument) => t === 'devis_fournisseur';

  /**
   * Le nom du fournisseur lu sur un devis fournisseur.
   *
   * NOTRE PROPRE SOCIÉTÉ N'EST JAMAIS LE FOURNISSEUR. Sur un devis reçu,
   * ISOSIGN figure en destinataire, souvent en gros et plusieurs fois ; il
   * arrive que l'extraction la retienne comme partenaire. La proposer
   * ensuite comme fournisseur enverrait chercher ISOSIGN dans Odoo, et
   * finirait par créer un fournisseur « ISOSIGN » dans notre propre liste.
   */
  const nomDuFournisseur = (r: DocumentAnalysis): string | undefined => {
    const nom = (r.nomPartenaire || '').trim();
    if (!nom || /\bisosign\b/i.test(nom)) return undefined;
    return nom;
  };
  const isClientDoc = (t?: TypeDocument) =>
    t === 'commande_client' || t === 'devis_client' || t === 'facture_client'
    // Une demande de devis reçue par courriel mène au même endroit : un devis.
    || t === 'demande_devis';

  /* ── pré-remplissage formulaire CF ── */
  useEffect(() => {
    const el = zoneTexteRef.current;
    if (!open || !el) return;
    try {
      const v = Number(localStorage.getItem('crm_analyse_hauteur'));
      if (v > 0) el.style.height = `${v}px`;
    } catch { /* navigateur sans stockage : la taille par défaut fera l'affaire */ }

    if (typeof ResizeObserver === 'undefined') return;
    let minuteur: number | undefined;
    const obs = new ResizeObserver(() => {
      /* On n'écrit qu'une fois le geste fini : un glisser produit des dizaines
         d'événements, et autant d'écritures dans le stockage. */
      window.clearTimeout(minuteur);
      minuteur = window.setTimeout(() => {
        const h = Math.round(el.getBoundingClientRect().height);
        if (h > 0) {
          try { localStorage.setItem('crm_analyse_hauteur', String(h)); } catch { /* ignoré */ }
        }
      }, 300);
    });
    obs.observe(el);
    return () => { window.clearTimeout(minuteur); obs.disconnect(); };
    /* `result` en dépendance : l'analyse faite change la hauteur minimale du
       champ, il faut alors lui rendre la sienne. */
  }, [open, result]);

  useEffect(() => {
    if (!result || matchedCF || !isFournisseurDoc(result.typeDocument)) return;
    const year = new Date().getFullYear();
    // Même précaution que côté client : une raison sociale vide ne doit pas
    // se retrouver rapprochée de n'importe quel document.
    const assezLongF = (v?: string) => !!v && v.trim().length >= 4;
    const foundFourn = result.nomPartenaire && assezLongF(result.nomPartenaire)
      ? fournisseurs.find(f =>
          (assezLongF(f.societe) && f.societe!.toLowerCase().includes(result.nomPartenaire!.toLowerCase())) ||
          (assezLongF(f.societe) && result.nomPartenaire!.toLowerCase().includes(f.societe!.toLowerCase())))
      : undefined;
    setCreerCFFournisseurId(foundFourn?.id ?? '');
    setCreerCFNumero(result.numeroDocument || prochainNumero(commandesFournisseur, serieDe('CF', undefined, Number(year))));
    setCreerCFDateReception(result.dateDocument || today());
    setCreerCFDateLivraison(result.dateLivraisonPrevue || '');
    setCreerCFNotes(result.referencePartenaire ? `Réf. fournisseur : ${result.referencePartenaire}` : '');
  }, [result, matchedCF]);

  /* ── pré-remplissage devis fournisseur ──────────────────────────────────
   *
   * Les cases sont cochées d'office là où l'intention ne fait pas de doute :
   * la fiche fournisseur, qui n'est que le prix de CE fournisseur pour CET
   * article. La fiche article, elle, commande toutes les marges de
   * l'application — elle reste décochée, à cocher en connaissance de cause. */
  useEffect(() => {
    if (!result || !isDevisFourn(result.typeDocument)) return;
    const nom = nomDuFournisseur(result);
    /* Le fournisseur retenu pour cet émetteur la dernière fois passe avant
       la ressemblance des noms. */
    const memorise = souvenirRef.current?.fournisseurId
      ? fournisseurs.find(f => f.id === souvenirRef.current!.fournisseurId) : undefined;
    const trouve = memorise ?? rapprocherFournisseur(nom, fournisseurs);
    setDfFournisseurId(prev => prev || trouve?.id || '');
    /* PAS RECONNU : ON VA VOIR CHEZ ODOO, SANS ATTENDRE QU'ON LE DEMANDE.
       Le fichier partenaires en sait plus que notre liste de fournisseurs —
       AFC COMMUNICATION peut n'avoir jamais été saisie ici tout en y ayant
       sa fiche. Une recherche par analyse, au moment précis où elle sert. */
    if (!trouve && nom && chercheFaitePour.current !== nom) {
      chercheFaitePour.current = nom;
      setOdooTerme(nom);
      setOdooCible('fournisseur');
      void chercherPartenaireOdoo(nom);
    }
  }, [result, fournisseurs, chercherPartenaireOdoo]);

  /* ── pré-remplissage formulaire CC / Devis ── */
  useEffect(() => {
    if (!result || !isClientDoc(result.typeDocument)) return;
    const year = new Date().getFullYear();
    /* Rapprochement du client.
     *
     * L'adresse de l'expéditeur d'abord : elle désigne une personne et une
     * agence, sans ambiguïté. Le nom ensuite, mais seulement s'il est
     * suffisamment long — « contient » sur une chaîne vide est TOUJOURS vrai,
     * et un client dont le champ « nom » est vide raflait toutes les analyses.
     * C'est ainsi que REFLEX SIGNALISATION s'est retrouvé sur un devis AGILIS,
     * avec son contrat cadre et ses prix.
     */
    const indicesTexte = extraireIndices(analyseTexteRef.current || '');
    const assezLong = (v?: string) => !!v && v.trim().length >= 4;
    const contient = (a?: string, b?: string) =>
      assezLong(a) && assezLong(b) && a!.toLowerCase().includes(b!.toLowerCase());

    /* Le domaine de l'expéditeur désigne la société bien plus sûrement que ce
       que le modèle retient du corps du message : sur une demande signée
       « Manue », c'est ce prénom qui ressortait comme nom de client. On essaie
       donc, dans l'ordre : l'adresse exacte, puis le domaine, et seulement
       ensuite le nom deviné. */
    const sig = signature;
    // La signature en image, quand elle a été lue, prime sur tout : elle porte
    // la raison sociale écrite par le client lui-même.
    const societeMail = sig?.societe
      || societeDepuisEmail(sig?.email || indicesTexte.emails[0]);
    const domainesTexte = [sig?.email, ...indicesTexte.emails]
      .filter(Boolean)
      .map(e => e!.toLowerCase().split('@')[1])
      .filter(Boolean);

    const rapprochementTexte = rapprocherClient(
      analyseTexteRef.current || '', result.nomPartenaire, clients, motsMetier);

    /* ⚠️ **PLUSIEURS FICHES PEUVENT RÉPONDRE, ET L'ORDRE DU TABLEAU N'EST
       PAS UNE RÈGLE.** On prenait la PREMIÈRE fiche dont l'adresse figure dans
       le document — `clients.find` — sans regarder s'il y en avait d'autres.

       Mesuré le 10/09/2026 sur la commande AGILIS/Roissy : le document porte
       DEUX adresses connues du fichier, `bduflo@agilis.net` (M. Benjamin
       DUFLO, société « AGILIS (27) », BEUZEVILLE) et `facture-agilis@nge.fr`
       (« AGILIS IDF ROISSY CDG », LE THOR 84250, l'adresse de facturation de
       la commande). Le devis se créait sur AGILIS (27), au hasard du rang. */
    /* ⚠️ **L'ADRESSE D'UN CONTACT DÉSIGNE SA SOCIÉTÉ.** On ne comparait que
       `client.email`, l'adresse de la FICHE — souvent une boîte générique de
       facturation. Or les demandes viennent des personnes : `callart@agilis.net`
       n'était nulle part, et rien ne pouvait mener à « AGILIS IDF ROISSY CDG »,
       dont la fiche porte `facture-agilis@nge.fr`. Les contacts inscrits sur le
       client (colonne JSON `contacts`) sont donc interrogés eux aussi — c'est
       ce qui rend utile l'enregistrement du contact à l'import. */
    const adresseConnue = (c: typeof clients[number]) =>
      (assezLong(c.email) && indicesTexte.emails.includes(c.email!.toLowerCase()))
      || (c.contacts || []).some(ct => assezLong(ct.email)
        && indicesTexte.emails.includes(ct.email!.trim().toLowerCase()));

    const parEmail = clients.filter(adresseConnue);

    /* Ce que le document NOMME tranche : une fiche dont la raison sociale est
       écrite dans le texte l'emporte sur une fiche qui n'y figure que par son
       adresse — une boîte de facturation ou un expéditeur de passage.

       ⚠️ **LA RAISON SOCIALE D'ABORD, LE NOM DE LA FICHE SEULEMENT À DÉFAUT.**
       Tester les deux ensemble donnait la victoire à l'expéditeur : son nom
       est TOUJOURS dans le document, il le signe. « M. Benjamin DUFLO »
       l'emportait donc sur « AGILIS IDF ROISSY CDG » alors que c'est la
       seconde qui désigne le client de l'affaire. Une fiche de personne ne
       porte pas la société dans `nom` ; une fiche de société, si — d'où le
       repli, qui ne sert qu'à celles-là.

       La ponctuation ne compte pas : le fichier écrit « AGILIS (27) » et le
       client écrit « AGILIS 27 ». Même raison que dans `nomsProches`. */
    const sansPonctuation = (v: string) =>
      v.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
        .replace(/[^a-z0-9]+/g, ' ').trim();
    const texteClient = sansPonctuation(analyseTexteRef.current || '');
    const citee = (v?: string) =>
      assezLong(v) && texteClient.includes(sansPonctuation(v!));

    let clientParEmail: typeof clients[number] | undefined;
    let pourquoiClient = '';
    if (parEmail.length === 1) {
      clientParEmail = parEmail[0];
    } else if (parEmail.length > 1) {
      const parSociete = parEmail.filter(c => citee(c.societe));
      const parNom = parEmail.filter(c => citee(c.nom));
      if (parSociete.length === 1) {
        clientParEmail = parSociete[0];
        pourquoiClient = `raison sociale « ${clientParEmail.societe} » citée`;
      } else if (parSociete.length === 0 && parNom.length === 1) {
        clientParEmail = parNom[0];
        pourquoiClient = `fiche « ${clientParEmail.nom} » citée`;
      } else {
        pourquoiClient = 'aucune ne se détache dans le document : on ne tranche pas';
      }
      console.log('[client] %d fiches répondent par adresse : %s — %s',
        parEmail.length,
        parEmail.map(c => `${c.nom} (${c.societe || '-'})`).join(' | '),
        pourquoiClient);
    }

    /* ⚠️ **UNE AMBIGUÏTÉ AU NIVEAU LE PLUS SÛR NE SE TRANCHE PAS PLUS BAS.**
       Deux adresses exactes qui désignent deux fiches, c'est une question à
       poser. Laisser courir jusqu'au domaine, puis au nom deviné, rendrait la
       main à un `find` encore plus flou — les deux fiches partagent le groupe
       AGILIS — et on retomberait sur un choix arbitraire en croyant l'avoir
       déduit. */
    const emailAmbigu = parEmail.length > 1 && !clientParEmail;

    /* LA PERSONNE CONNUE SOUS UNE AUTRE ADRESSE. Martial MARLIÈRE écrit de
       `martialmarliere@gorez.fr` ; sa fiche porte l'adresse
       `@empreintesignalisation.fr`. Ni l'adresse exacte ni le domaine ne
       pouvaient la retrouver. La même partie personnelle d'adresse, ou le
       prénom et le nom d'un contact écrits dans le mail, la désignent
       (`clientsParPersonne`). Plus sûr que le domaine — qui dit la société,
       pas la personne — mais seulement quand une seule fiche répond. */
    const parPersonne = clientParEmail || emailAmbigu ? []
      : clientsParPersonne(analyseTexteRef.current || '', indicesTexte.emails, clients);
    const clientParPersonne = parPersonne.length === 1 ? parPersonne[0] : undefined;
    if (parPersonne.length) {
      console.log('[client] la personne est connue sous une autre adresse : %s',
        parPersonne.map(c => `${c.nom} (${c.societe || '-'})`).join(' | '));
    }

    /* ⚠️ **LE DOMAINE DÉSIGNE LA SOCIÉTÉ, PAS L'AGENCE.** Même défaut que
       ci-dessus, et c'est celui-là qui mordait pour de bon : `clients.find`
       rendait la PREMIÈRE fiche du domaine.

       Mesuré le 11/09/2026 sur la demande AGILIS/Roissy. Le message est de
       Cyprien ALLART, `callart@agilis.net`, dont la signature dit « AGILIS
       AIRPORT — Aéroport Roissy CDG, 77990 Le Mesnil-Amelot ». Cette adresse
       n'est PAS au fichier client : la correspondance exacte échoue, on passe
       au domaine, et quatre fiches portent `@agilis.net` — DUFLO, BRUGEL,
       DE MELO, BLOTIAU. Le devis se créait sur « AGILIS (27) », à Beuzeville,
       parce qu'elle sortait la première du tableau.

       Le texte doit donc départager, et `rapprocherClient` sait le faire : il
       pèse chaque mot par sa rareté dans le fichier — « AGILIS » ne désigne
       personne, « ROISSY » désigne quelqu'un — écarte le vocabulaire du
       catalogue, et **s'abstient** quand plusieurs répondent aussi bien. On lui
       passe la main plutôt que de refaire un classement à côté du sien. */
    const parDomaine = clients.filter(c => assezLong(c.email)
      && domainesTexte.includes(c.email!.toLowerCase().split('@')[1]));

    let clientParDomaine: typeof clients[number] | undefined;
    if (parDomaine.length === 1) {
      clientParDomaine = parDomaine[0];
    } else if (parDomaine.length > 1) {
      const duDomaine = new Set(parDomaine.map(c => c.id));
      if (rapprochementTexte.retenu && duDomaine.has(rapprochementTexte.retenu.id)) {
        clientParDomaine = rapprochementTexte.retenu;
      }
      console.log('[client] %d fiches partagent le domaine : %s — %s',
        parDomaine.length,
        parDomaine.map(c => `${c.nom} (${c.societe || '-'})`).join(' | '),
        clientParDomaine
          ? `le texte retient « ${clientParDomaine.societe || clientParDomaine.nom} » (${rapprochementTexte.pourquoi})`
          : `le texte ne tranche pas : ${rapprochementTexte.pourquoi}`);
    }

    /* Domaine partagé par plusieurs fiches ET texte muet : on propose au lieu
       de choisir. Descendre plus bas — raison sociale devinée, puis premier
       venu — c'est retomber sur l'arbitraire en croyant l'avoir déduit. */
    const domaineAmbigu = parDomaine.length > 1 && !clientParDomaine
      && !rapprochementTexte.retenu;

    /* ⚠️ **UNE AMBIGUÏTÉ AU NIVEAU FAIBLE N'ANNULE PAS UNE CERTITUDE AU NIVEAU
       FORT.** Cette ligne écrivait `(emailAmbigu || domaineAmbigu) ? undefined`,
       si bien que `domaineAmbigu` effaçait `clientParEmail` — une décision prise
       sur l'ADRESSE EXACTE, le signal le plus sûr dont on dispose.

       Symptôme, le 11/09/2026 : une seule fiche portait `callart@agilis.net`
       (celle d'AGILIS IDF ROISSY CDG, via son contact), mais six fiches
       partagent `@agilis.net` et le texte ne les départage pas. Le domaine
       était donc « ambigu », et le client s'affichait en pastilles — proposé,
       jamais sélectionné — alors qu'il était identifié sans le moindre doute.

       Chaque niveau ne répond donc que de LUI-MÊME : l'ambiguïté du domaine ne
       pèse que si l'adresse exacte n'a rien tranché. */
    const foundClient = emailAmbigu ? undefined :
      clientParEmail
      || clientParPersonne
      || (domaineAmbigu ? undefined : clientParDomaine)
      || (societeMail
        ? clients.find(c => contient(c.societe, societeMail)
                         || contient(c.nom, societeMail))
        : undefined)
      /* DERNIER RECOURS, ET LE SEUL QUI SERVE SUR UN TEXTE TAPÉ. Sans adresse
         e-mail, il ne reste que les mots. `rapprocherClient` fouille le texte
         ENTIER — pas seulement le nom que le modèle a bien voulu extraire —
         pèse chaque mot par sa rareté dans le fichier client, écarte le
         vocabulaire du catalogue, et s'abstient quand plusieurs sociétés
         répondent aussi bien. L'ancienne inclusion de chaîne faisait le
         contraire : elle retenait le premier client venu dont la raison
         sociale contenait le mot cherché. */
      || rapprochementTexte.retenu;

    /* Une proposition ne doit jamais écraser une décision.
     *
     * Cet effet se rejoue quand la lecture de la signature arrive, plusieurs
     * secondes après l'analyse du texte. Il remettait alors le client déduit,
     * effaçant celui qu'on venait de désigner à la main. On ne renseigne donc
     * que ce qui est encore vide. */
    const garder = (actuel: string, propose?: string) => actuel || propose || '';

    /* Rien de sûr : plutôt que le silence, on rend la liste. Cinq sociétés
       portent « AGILIS » — c'est une question à poser, pas à trancher. */
    /* Les fiches qui se disputent l'affaire passent devant les candidats du
       rapprochement par le texte : elles sont désignées par une adresse
       exacte, ce qui est bien plus sûr que des mots pesés. */
    /* Les fiches en lice prennent la forme des candidats du rapprochement,
       pour que les pastilles les rendent sans cas particulier. L'adresse tient
       lieu de « mots » : l'infobulle dit sur quoi la fiche a été retrouvée,
       ce qu'on veut justement lire pour choisir entre quatre AGILIS. */
    const enLice = (l: typeof clients) =>
      l.map(c => ({ client: c, score: 100, mots: [c.email || ''] }));

    /* ⚠️ **LA BONNE FICHE N'EST PAS FORCÉMENT SUR LE DOMAINE.** Ne proposer
       que les fiches du domaine laissait l'utilisateur devant cinq mauvaises
       réponses : la demande AGILIS/Roissy du 11/09/2026 met en lice DUFLO,
       BLOTIAU, DE MELO, BRUGEL et LIMOGES — tous en `@agilis.net` — alors que
       la fiche cherchée, « AGILIS IDF ROISSY CDG », porte
       `facture-agilis@nge.fr`. Le domaine ne pouvait PAS l'atteindre.

       On réunit donc les deux origines : les fiches du domaine et ce que le
       texte propose. S'abstenir n'a de sens que si la réponse figure parmi ce
       qu'on montre. */
    const dedoublonne = <T extends { client: typeof clients[number] }>(l: T[]): T[] => {
      const vus = new Set<string>();
      return l.filter(x => !vus.has(x.client.id) && vus.add(x.client.id));
    };

    /* ⚠️ **LE DOMAINE DIT LE GROUPE, MÊME QUAND IL NE DIT PAS L'AGENCE.**
       Sur la demande AGILIS/Roissy, le texte analysé s'arrête à « Bonne
       réception, » : la signature est une image, et rien dans ce qui reste ne
       nomme une agence. La bonne fiche — « AGILIS IDF ROISSY CDG »,
       `facture-agilis@nge.fr` — n'est donc ni sur le domaine ni dans le texte.
       Proposer les seules fiches `@agilis.net` la rendait INTROUVABLE.

       Or `societeDepuisEmail('callart@agilis.net')` rend « agilis » : le GROUPE
       est connu, même quand l'agence ne l'est pas. On élargit donc les
       propositions à toutes les fiches du groupe, quel que soit le domaine de
       leur adresse. C'est le seul moyen d'atteindre une agence facturée par
       la maison mère — ici NGE. */
    const duGroupe = societeMail
      ? clients.filter(c => contient(c.societe, societeMail)
                         || contient(c.nom, societeMail))
      : [];

    setClientsProposes(
      /* Ne rien proposer quand l'adresse exacte a tranché : une pastille est
         une question, et la question ne se pose plus. */
      clientParEmail || clientParPersonne ? []
      : domaineAmbigu
        ? dedoublonne([...enLice(parDomaine), ...enLice(duGroupe),
                       ...rapprochementTexte.candidats]).slice(0, 8)
      : emailAmbigu
        ? dedoublonne([...enLice(parEmail), ...enLice(duGroupe),
                       ...rapprochementTexte.candidats]).slice(0, 8)
      : foundClient || rapprochementTexte.retenu ? []
      : dedoublonne([...enLice(parPersonne), ...rapprochementTexte.candidats]).slice(0, 5));

    if (result.typeDocument === 'devis_client' || result.typeDocument === 'demande_devis') {
      setCreerDevisClientId(prev => garder(prev, foundClient?.id));
      setCreerDevisNumero(result.numeroDocument || prochainNumeroDevis(devis, Number(year), numerosLiberes, serieDe('DEV', undefined, false)));
      setCreerDevisDate(result.dateDocument || today());
      setCreerDevisValidite(result.dateLivraisonPrevue || '');
      setCreerDevisRefAffaire(result.referencePartenaire || '');
      /* Le chantier ne fait partie d'aucun champ extrait : le client l'écrit
         dans l'objet de son mail. On le PROPOSE — et rien du tout plutôt que
         n'importe quoi, voir `chantierDansTexte`. */
      setCreerDevisChantier(chantierDansTexte(texte, motsMetier) || '');
      setCreerDevisNotes(result.notes || '');
    } else {
      setCreerCCClientId(prev => garder(prev, foundClient?.id));
      setCreerCCNumero(result.numeroDocument || prochainNumero(commandesClient, serieDe('CC', undefined, Number(year))));
      setCreerCCDate(result.dateDocument || today());
      setCreerCCDateLivraison(result.dateLivraisonPrevue || '');
      setCreerCCNotes(result.notes || result.referencePartenaire || '');
    }
    // `signature` en dépendance : la lecture de l'image arrive après l'analyse
    // du texte, et doit pouvoir corriger le client déjà choisi. `motsMetier`
    // aussi : le catalogue finit de charger en arrière-plan, et le
    // rapprochement devient alors plus sûr.
  }, [result, signature, clients, motsMetier]);

  /* L'URL du carnet PDF, créée une fois par plan et libérée quand il change :
     un clic sur un ensemble l'ouvre à sa page (« #page=26 »). */
  const urlPlan = useMemo(
    () => (planKadri?.fichier ? URL.createObjectURL(planKadri.fichier) : null),
    [planKadri?.fichier]);
  useEffect(() => () => { if (urlPlan) URL.revokeObjectURL(urlPlan); }, [urlPlan]);

  /** Les lignes du carnet, pour un choix de gammes donné. */
  const lignesPlan = useMemo(() => {
    if (!planKadri) return [];
    const g = planKadri.grille;
    return lignesDuPlan(planKadri.ensembles, gammesKadri,
      g?.size ? (c: string) => g.has(c.toUpperCase()) : undefined, regroupementPlan, classePlan, matsNeufsPlan);
  }, [planKadri, gammesKadri, regroupementPlan, classePlan, matsNeufsPlan]);

  /** Le carnet en demande de devis : un document que l'IA n'a pas touché. */
  const documentDuPlan = useCallback((
    ensembles: EnsemblePlan[],
    lignes: ReturnType<typeof lignesDuPlan>,
  ): DocumentAnalysis => {
    const b = bilanPlan(ensembles);
    const sections = [...new Set(ensembles.map(e => e.section).filter(Boolean))];
    return {
      typeDocument: 'demande_devis',
      /* Une référence qu'une offre envoyée a remplacée (D3…ST.IS.BRUT → D3…IS.BRUT,
         AF039468) part sous la référence de l'offre : `substitutionsApprises`. */
      lignes: lignes.map(l => {
        const memo = l.reference ? souvenirDe(l.reference) : undefined;
        const reference = memo?.origine === 'devis_realise' ? memo.reference : l.reference;
        return { reference, description: l.description, quantite: l.quantite };
      }),
      notes: `Plan de signalisation directionnelle (Kadri) — ${b.ensembles} ensembles, `
        + `${b.panneaux.neuf + b.panneaux.remplace} panneaux à fabriquer`
        + (sections.length ? ` · ${sections.join(', ')}` : ''),
    };
  }, []);

  /* Une autre gamme, ou un autre regroupement : les lignes changent.
     Tout ce qui s'attachait au RANG d'une ligne est oublié — un choix fait
     sur la ligne 3 désignerait sinon un autre panneau. */
  const reconstruirePlan = useCallback((
    gammes: Record<string, GammeDirectionnelle>,
    regroupement: RegroupementPlan,
    classe: number | null,
    matsNeufs: string[] = matsNeufsPlan,
  ) => {
    if (!planKadri) return;
    const g = planKadri.grille;
    const lignes = lignesDuPlan(planKadri.ensembles, gammes,
      g?.size ? (c: string) => g.has(c.toUpperCase()) : undefined, regroupement, classe, matsNeufs);
    setGammesKadri(gammes);
    setRegroupementPlan(regroupement);
    setClassePlan(classe);
    setMatsNeufsPlan(matsNeufs);
    setChoixProduit({}); setChoixOdoo({}); setChoixOdooPlus({}); setRefusOdoo(new Set()); setDcClientId(''); setDcExclues({}); setDcPrix({}); setDcDocClasse(false);
    odooDOfficeRef.current = new Set();
    setQuantiteManuelle({}); setPrixManuel({}); setLibelleManuel({}); setRetraitLigne({});
    setResult(prev => prev ? { ...prev, lignes: documentDuPlan(planKadri.ensembles, lignes).lignes } : prev);
  }, [planKadri, documentDuPlan, matsNeufsPlan]);
  const choisirGammeKadri = useCallback((produit: string, gamme: GammeDirectionnelle) =>
    reconstruirePlan({ ...gammesKadri, [produit]: gamme }, regroupementPlan, classePlan),
  [reconstruirePlan, gammesKadri, regroupementPlan, classePlan]);

  /**
   * Les pages d'un plan Kadri dont le dessin est une IMAGE : leurs panneaux
   * sont recopiés par Gemini (`planImage.ts`) puis contrôlés par la cote et la
   * surface. Rend les ensembles complétés ; une page non lue reste sans
   * panneau, et l'encart propose de la relire.
   */
  const lirePagesEnImage = useCallback(async (ensembles: EnsemblePlan[], fichier: Blob) => {
    const surImage = ensembles.filter(aLireSurImage).map(e => e.page);
    if (!surImage.length) return ensembles;
    const attente = toast.loading(`Plan en image : lecture des panneaux de ${surImage.length} page(s)…`);
    const lus = await lireAnnotationsDesPages(await fichier.arrayBuffer(), surImage,
      (faites, total, pause) => toast.loading(pause
        ? `Plan en image : ${faites}/${total} page(s) lue(s) — quota Gemini atteint, reprise dans ${pause} s…`
        : `Plan en image : ${faites}/${total} page(s) lue(s)…`, { id: attente }));
    toast.dismiss(attente);
    const nonLues = surImage.length - lus.size;
    if (nonLues) toast.warning(`${nonLues} page(s) du plan non lues : « Relire » dans l'encart du plan`);
    else toast.success(`Plan en image : ${surImage.length} page(s) lue(s)`);
    return ensembles.map(e => (lus.has(e.page) ? avecPanneauxLus(e, lus.get(e.page)!) : e));
  }, []);

  /** Relit les pages restées sans panneau (quota, réseau) et refait les lignes du plan. */
  const [relecturePlan, setRelecturePlan] = useState(false);
  const relirePlanImage = useCallback(async () => {
    if (!planKadri?.fichier) return;
    setRelecturePlan(true);
    try {
      const ensembles = await lirePagesEnImage(planKadri.ensembles, planKadri.fichier);
      const g = planKadri.grille;
      const lignes = lignesDuPlan(ensembles, gammesKadri,
        g?.size ? (c: string) => g.has(c.toUpperCase()) : undefined, regroupementPlan, classePlan, matsNeufsPlan);
      setPlanKadri({ ...planKadri, ensembles });
      setChoixProduit({}); setChoixOdoo({}); setChoixOdooPlus({}); setRefusOdoo(new Set());
      odooDOfficeRef.current = new Set();
      setQuantiteManuelle({}); setPrixManuel({}); setLibelleManuel({}); setRetraitLigne({});
      setResult(prev => (prev ? { ...documentDuPlan(ensembles, lignes), typeDocument: prev.typeDocument } : prev));
    } finally {
      setRelecturePlan(false);
    }
  }, [planKadri, lirePagesEnImage, gammesKadri, regroupementPlan, classePlan, matsNeufsPlan, documentDuPlan]);

  /**
   * Ce que la mémoire sait de l'émetteur du document, lu par ses signatures
   * (SIREN, domaine). Rend l'indice à donner au modèle ; garde signatures et
   * souvenir pour corriger la réponse puis apprendre des corrections.
   */
  async function rappelerEmetteur(texteSource: string): Promise<string | undefined> {
    const signatures = signaturesEmetteur(texteSource);
    signaturesRef.current = signatures;
    texteSourceRef.current = texteSource;
    const souvenir = await souvenirDocument(signatures).catch(() => undefined);
    souvenirRef.current = souvenir;
    if (!souvenir) return undefined;
    const qui = souvenir.nom ? ` (« ${souvenir.nom} »)` : '';
    return souvenir.sens === 'fournisseur'
      ? `MÉMOIRE DES CORRECTIONS : l'émetteur de ce document${qui} est un FOURNISSEUR d'ISOSIGN — `
        + `il nous vend, ses prix sont des prix d'ACHAT, et « nomPartenaire » est ce fournisseur.`
      : `MÉMOIRE DES CORRECTIONS : l'émetteur de ce document${qui} est un CLIENT d'ISOSIGN — il nous achète.`;
  }

  /**
   * La réponse du modèle remise d'aplomb par la mémoire et l'en-tête :
   *  - un émetteur connu comme fournisseur ne fait pas un « devis client »
   *    (`typeDansLeSens`) — sauf type choisi à la main, qui fait foi ;
   *  - ISOSIGN n'est jamais le partenaire d'un document fournisseur : le nom
   *    retenu en mémoire, sinon la raison sociale de l'en-tête.
   */
  function redresserAnalyse(a: DocumentAnalysis, impose?: TypeDocument): DocumentAnalysis {
    const souvenir = souvenirRef.current;
    let typeDocument = a.typeDocument;
    if (!impose && souvenir) {
      const redresse = typeDansLeSens(typeDocument, souvenir.sens);
      if (redresse !== typeDocument) {
        toast.info(`${TYPE_LABELS[redresse].label} : retenu d'après vos corrections précédentes`
          + (souvenir.nom ? ` (${souvenir.nom})` : ''));
        typeDocument = redresse;
      }
    }
    let nomPartenaire = a.nomPartenaire;
    if (sensDuType(typeDocument) === 'fournisseur' && (!nomPartenaire?.trim() || /\bisosign\b/i.test(nomPartenaire))) {
      nomPartenaire = souvenir?.nom || emetteurDuTexte(texteSourceRef.current) || undefined;
    }
    return { ...a, typeDocument, nomPartenaire };
  }

  /* ── cœur de l'analyse (données en paramètre pour appel immédiat après drop) ── */
  const lancerAnalyse = useCallback(async (
    pdfFile: File | null,
    texteCtx: string,
    pdfsCtx: { name: string; buffer: ArrayBuffer }[]
  ) => {
    if (!apiKey) { toast.error('Clé API Groq manquante (VITE_GROQ_API_KEY)'); return; }
    setLoading(true); setResult(null); setMatchedCF(null); setShowCreerCF(false); setShowCreerCC(false);
    setGrilleTransport(null);
    setPortEcrit(null); setPortModifs({}); setPortIntegre(false);
    /* Une nouvelle analyse repart d'une page blanche. Nécessaire depuis que le
       pré-remplissage ne réécrit plus ce qui est déjà renseigné : sans cela, le
       client et le contact du document précédent resteraient en place. */
    setCreerDevisClientId(''); setCreerCCClientId('');
    setContactsOdoo([]); setContactRetenu('');
    setChoixProduit({}); setChoixOdoo({}); setChoixOdooPlus({}); setRefusOdoo(new Set()); setDcClientId(''); setDcExclues({}); setDcPrix({}); setDcDocClasse(false);
    odooDOfficeRef.current = new Set();
    setQuantiteManuelle({}); setPrixManuel({});
    setVarianteSysteme({}); setSurfaceSysteme({}); setLargeurBande({}); setTailleSignaletique({}); setCouleurZone({}); setPaireSignaletique({}); setOptionsSysteme({}); setVarianteDocument('');
    setSystemeDocumentManuel(''); setModeHachure({}); setTailleMelange({}); setComposantsRetires({}); setConditionnementChoisi({}); setAuKilo({}); setKitsZone({}); setKitsAuChoix({}); setRalTeinte({});
    setSystemeManuel({}); setNoteSysteme({});
    setLibelleManuel({}); setRetraitLigne({});
    /* Les options d'ensemble sont indexées sur le RANG de la ligne : gardées
       d'une analyse à l'autre, elles cocheraient le support d'un panneau qui
       n'a rien à voir avec celui qu'on avait retenu. */
    setOptionsEnsemble({}); setHauteurSousPanneau({}); setSectionSupport('Ø60');
    setNomAgglo({}); setSupportsAgglo({}); setDptLivraison(''); setNiveauForce('');
    setPlanKadri(null); setPanneauxPlan(null); setGammesKadri({}); setRegroupementPlan('ensemble'); setClassePlan(null); setMatsNeufsPlan([]); setTauxPal(null);
    setContratOdoo(null); setClientOdoo(null); setTrouvaillesOdoo({}); setFichesOdoo({});
    setOdooMuet(null);
    setClientsProposes([]);
    setDfFournisseurId(''); setDfPrix({});
    setDfVersLien({}); setDfVersArticle({}); setDfCreer({}); setDfVersPublic({});
    setDfCoefRev({}); setDfVersRevendeur({}); setDfCompoChoix({});
    setDfFiche({}); setDfOdoo(null); setDfOdooEtat(''); setDfOdooChoix({}); setDfOdooPartenaire(undefined);
    dfTouche.current = false;
    chercheFaitePour.current = null;
    setOdooCible(null); setOdooResultats(null); setOdooMotsRetenus(null); setOdooTerme('');
    let impose = typeImposeRef.current || undefined;
    /** Concurrent reconnu par son nom : le document a été classé en devis concurrent. */
    let concurrentDetecte: { id: string; nom: string } | undefined;
    setDcConcurrentId('');
    signaturesRef.current = []; souvenirRef.current = undefined; texteSourceRef.current = '';
    try {
      let analysis: DocumentAnalysis;
      /* Le texte où relire poids et code postal du port : seulement ce que l'IA a lu
         (ni plan Kadri de cent pages, ni grille de transport, ni offre Odoo). */
      let lireSource: (() => Promise<string>) | null = null;
      if (pdfFile) {
        const texteSuppl = pdfsCtx.length > 0 && texteCtx.trim() ? texteCtx : undefined;
        if (texteCtx.trim()) analyseTexteRef.current = texteCtx;
        /* UN PLAN KADRI NE PASSE PAS PAR L'IA. Cent pages de cotes résumées
           par un modèle, ce sont des quantités inventées ; lues une à une,
           ce sont celles du bureau d'études. */
        let planFile = pdfFile;
        let pages = await extrairePagesPDF(await pdfFile.arrayBuffer()).catch(() => [] as string[]);
        /* Plusieurs PDF déposés : le plan Kadri est celui qui se lit en texte ;
           les autres, sans texte du tout, sont des bons pour exécution (images)
           dont on lit les panneaux Tasman. */
        let bons: { name: string; buffer: ArrayBuffer }[] = [];
        /* La pièce que lit l'IA : la première venue, sauf si une autre
           ressemble davantage au document chiffré (`choisirPdfPrincipal`) —
           les CGV d'AFC passaient avant leur devis DV5214. */
        let principal = pdfFile;
        if (pdfsCtx.length > 1) {
          const lus = await Promise.all(pdfsCtx.map(async s => ({
            s, pg: await extrairePagesPDF(s.buffer).catch(() => [] as string[]),
          })));
          const plan = lus.find(x => estPlanKadri(x.pg));
          if (plan) {
            pages = plan.pg;
            planFile = new File([plan.s.buffer], plan.s.name, { type: 'application/pdf' });
            bons = lus.filter(x => x !== plan && x.pg.every(t => t.replace(/\s/g, '').length < 40)).map(x => x.s);
          } else {
            const k = choisirPdfPrincipal(lus.map(x => ({ name: x.s.name, pages: x.pg })));
            if (lus[k].s.name !== pdfFile.name) {
              pages = lus[k].pg;
              principal = new File([lus[k].s.buffer], lus[k].s.name, { type: 'application/pdf' });
              /* L'écran montre en tête la pièce réellement lue. */
              setFichier(principal);
              setEmlPdfs([lus[k].s, ...pdfsCtx.filter((_, j) => j !== k)]);
              toast.info(`« ${lus[k].s.name} » analysé : c'est la pièce qui porte les prix.`);
            }
          }
        }
        /* NOTRE OFFRE DE PRIX (devis Odoo AF…), seule ou jointe à un mail :
           elle se lit sans IA et se compare au devis du CRM. Cherchée avant le
           plan Kadri — le mail qui la transmet joint souvent le plan refait
           par ISOSIGN, qui passerait sinon pour une demande. */
        /* GRILLE DE TRANSPORT, de deux sortes à ne pas confondre :
           MESSAGERIE (colis : zone × tranche de poids) ou AFFRÈTEMENT
           (département × nombre de palettes). Lue sans IA, à la position des
           cellules : six cents prix ne se confient pas à un modèle. Cherchée
           en premier — la détection automatique la reconnaît à sa forme, la
           messagerie d'abord (ses « Zone 01 » passeraient sinon pour l'Ain). */
        const grille: GrilleLue | null = await (async () => {
          if (impose && impose !== 'tarif_transport') return null;
          const items = await extraireItemsPDF(await principal.arrayBuffer()).catch(() => []);
          const mes = lireGrilleMessagerie(items);
          if (mes) return { mode: 'messagerie', grille: { ...mes, source: principal.name, dateImport: new Date().toISOString().split('T')[0] } };
          const aff = lireGrilleAffretement(items);
          return aff ? { mode: 'affretement', grille: { ...aff, source: principal.name, dateImport: new Date().toISOString().split('T')[0] } } : null;
        })();
        if (!grille && impose === 'tarif_transport') {
          throw new Error('Aucune grille lisible dans ce PDF (messagerie : zones × poids ; affrètement : départements × palettes). Un tarif au poids simple se dépose dans l’onglet Transport de la fiche fournisseur.');
        }
        /* Un type imposé court-circuite les lectures sans IA qui ne sont pas
           de ce type : notre offre Odoo, le plan Kadri (une demande). */
        const offre = grille || (impose && impose !== 'offre_prix') ? null : await (async () => {
          const sources = pdfsCtx.length > 1
            ? await Promise.all(pdfsCtx.map(x => extrairePagesPDF(x.buffer).catch(() => [] as string[])))
            : [pages];
          for (const pg of sources) {
            const o = lireDevisOdoo(pg);
            if (o?.lignes.length) return o;
          }
          return null;
        })();
        if (grille) {
          const fourn = fournisseurNomme(fournisseurs, [texteCtx, principal.name, pages.join('\n')]);
          setGrilleTransport({ ...grille, fournisseurId: fourn?.id ?? '' });
          analysis = {
            typeDocument: 'tarif_transport', lignes: [],
            nomPartenaire: fourn ? (fourn.societe || fourn.nom) : undefined,
            notes: [grille.grille.titre, grille.grille.validite].filter(Boolean).join(' · ') || undefined,
          };
        } else if (offre) {
          analysis = { ...offre, notes: texteCtx.trim() ? texteCtx.trim().slice(0, 1500) : offre.notes };
          toast.success(`Offre de prix ${offre.numeroDocument ?? ''} lue : ${offre.lignes.length} lignes — à comparer au devis du CRM`);
        } else if ((!impose || impose === 'demande_devis') && estPlanKadri(pages)) {
          const ensembles = lirePlanDirectionnel(pages);
          /* DESSIN EN IMAGE : le cartouche annonce une surface, le texte ne
             porte aucun panneau. Les annotations se lisent sur l'image, puis
             repassent par les contrôles de cote et de surface. */
          ensembles.splice(0, ensembles.length, ...await lirePagesEnImage(ensembles, planFile));
          if (bons.length) {
            const lus: BonPourExecution[] = [];
            for (const b of bons) {
              lus.push(...await lireBonsPourExecution(await pagesEnImages(b.buffer), lus.length + 1));
            }
            const dossier = ensembles[0]?.dossier ?? '';
            const sup = ensemblesBpe(lus, dossier).map(e => ({ ...e, section: ensembles[0]?.section ?? '' }));
            ensembles.push(...sup);
            const ecartes = lus.length - lus.filter(estTasmanPal).length;
            if (sup.length) toast.success(`Bons pour exécution : ${lus.filter(estTasmanPal).length} panneau(x) Tasman ajouté(s)`);
            else toast.warning('Bons pour exécution : aucun panneau Tasman lu');
            if (ecartes > 0) toast.warning(`${ecartes} bon(s) pour exécution non Tasman : à chiffrer à la main`);
          }
          /* La grille R4 dit quelles références existent. Illisible, on
             s'en passe : les références partent telles quelles, et Odoo
             dira lui-même s'il les connaît. */
          const grille = await chargerGrille('R4').catch(() => undefined);
          setPlanKadri({ ensembles, grille, fichier: planFile });
          analysis = documentDuPlan(ensembles, lignesDuPlan(ensembles, {},
            grille?.size ? (c: string) => grille.has(c.toUpperCase()) : undefined, 'ensemble'));
        } else {
          const indice = await rappelerEmetteur([texteCtx, ...pages].join('\n'));
          /* L'en-tête du PDF nomme un concurrent suivi : devis ou tarif
             concurrent, imposé AVANT l'IA — elle extrait alors selon ce type
             (prix nets, tarif sans quantité) et découpe un long document. */
          if (!impose) {
            concurrentDetecte = concurrentReconnu(pages[0] ?? '');
            if (concurrentDetecte) impose = 'devis_concurrent';
          }
          analysis = await analyserDocument({ type: 'pdf', buffer: await principal.arrayBuffer(), texteSupplementaire: texteSuppl }, apiKey, openrouterKey, impose, indice,
            /* Long devis/tarif concurrent lu en morceaux : on montre où en est la lecture. */
            (fait, total) => fait < total
              ? toast.loading(`Document long découpé : morceau ${fait + 1}/${total} en lecture…`, { id: 'analyse-morceaux' })
              : toast.success(`Document long lu en ${total} morceaux`, { id: 'analyse-morceaux' }));
          /* PLAN DE VOIRIE EN IMAGE. Un « Print To PDF » de plan d'exécution
             n'a ni texte ni calque : l'IA n'y lisait que le mail (« voici les
             7 panneaux ») et rendait une demande sans ligne. Les panneaux se
             lisent sur le dessin, comme le Chiffrage ISOSIGN les reconnaît —
             un code incertain reste « à vérifier ». */
          if ((!impose || impose === 'demande_devis') && !isFournisseurDoc(analysis.typeDocument)
              && estPlanDePanneauxEnImage(pages, texteCtx, principal.name)) {
            try {
              const panneaux = await detecterPanneauxSurPlan(await principal.arrayBuffer());
              if (panneaux.length) {
                const fusion = avecPanneauxDuPlan(analysis.lignes, panneaux,
                  t => !!codeDansTexte(normaliserCodes(t)));
                const annonce = panneauxAnnonces([texteCtx, principal.name].join('\n'));
                analysis = {
                  ...analysis,
                  typeDocument: 'demande_devis',
                  lignes: fusion.lignes as LigneAnalysee[],
                  notes: [analysis.notes, ...fusion.resumees.map(r => `Demande : ${r}`)].filter(Boolean).join('\n') || undefined,
                };
                setPanneauxPlan({ panneaux, premier: fusion.lignes.length - panneaux.length, annonce });
                const sansCode = panneaux.filter(p => !p.code).length;
                toast.success(`${panneaux.length} panneau(x) détecté(s) sur le plan`
                  + (sansCode ? ` — ${sansCode} code(s) à vérifier` : ''));
                if (annonce != null && annonce !== panneaux.length) {
                  toast.warning(`Le mail annonce ${annonce} panneaux, ${panneaux.length} détecté(s) sur le plan : à vérifier.`);
                }
              } else {
                toast.info('Plan en image : aucun panneau de police reconnu sur le dessin.');
              }
            } catch (e) {
              toast.warning(`Lecture des panneaux du plan impossible : ${(e as Error).message}`);
            }
          }
          const piece = principal;
          lireSource = async () => texteEnLignes(await extraireItemsPDF(await piece.arrayBuffer()));
        }
      } else if (texteCtx.trim()) {
        // Décoder le MIME côté client si c'est un email brut collé
        let texteAnalyse = texteCtx;
        const isMime = texteCtx.includes('Content-Type:') && texteCtx.includes('boundary=');
        if (isMime) {
          try {
            const emlFile = new File([texteCtx], 'email.eml', { type: 'message/rfc822' });
            const parsed = await parseEml(emlFile);
            if (parsed.contact) emlContactRef.current = parsed.contact;
            if (parsed.texte && parsed.texte.trim().length > 30) {
              const fromLine = texteCtx.match(/^From:\s*.+/mi)?.[0] ?? '';
              const subjLine = texteCtx.match(/^Subject:\s*.+/mi)?.[0] ?? '';
              const prefix = [fromLine, subjLine].filter(Boolean).join('\n');
              texteAnalyse = (prefix ? prefix + '\n\n' : '') + parsed.texte;
            }
          } catch { /* garder texte brut */ }
        }
        analyseTexteRef.current = texteAnalyse;
        const indice = await rappelerEmetteur(texteAnalyse);
        analysis = await analyserDocument({ type: 'text', texte: texteAnalyse }, apiKey, openrouterKey, impose, indice);
        const source = texteAnalyse;
        lireSource = async () => source;
      } else {
        toast.error('Glissez un PDF ou collez du texte'); return;
      }
      analysis = redresserAnalyse(analysis, impose);
      /* Après coup : l'émetteur lu par l'IA est un concurrent suivi. Le
         document passe à la veille ; un texte (mail du client) ne se juge
         que sur ce nom, jamais sur un concurrent simplement cité. */
      if (!impose && (['devis_fournisseur', 'devis_client', 'autre'] as TypeDocument[]).includes(analysis.typeDocument)) {
        concurrentDetecte = concurrentReconnu('', analysis.nomPartenaire);
        if (concurrentDetecte) analysis = { ...analysis, typeDocument: 'devis_concurrent' };
      }
      if (concurrentDetecte && analysis.typeDocument === 'devis_concurrent') {
        setDcConcurrentId(concurrentDetecte.id);
        toast.info(`Document de ${concurrentDetecte.nom}, concurrent suivi : ses prix vont à la veille concurrence. « Corriger le type » sinon.`);
      }
      /* « 1 160,57 € » lu 160,57 : le texte source rend le millier perdu. */
      const milliers = redresserMilliers(analysis, texteSourceRef.current || texteCtx);
      if (milliers) toast.info(`${milliers} prix relu${milliers > 1 ? 's' : ''} sur le document : millier oublié par la lecture.`);
      const texteEcrit = lireSource ? await lireSource().catch(() => '') : '';
      if (texteEcrit) setPortEcrit({ poids: lirePoidsEcrit(texteEcrit), codePostal: lireCodePostalLivraison(texteEcrit) });
      /* « 220 m² de peinture neutre rouge RAL 3016 » : un seau de neutre ISOMARK
         et son pigment, pas une « peinture rouge » cherchée chez Odoo. */
      if (analysis.typeDocument === 'demande_devis') {
        /* « 2 flèches + 10 pictogrammes piétons » lu en deux lignes muettes :
           le texte source rend la ligne entière (`recollerSignaletique`). */
        const recollees = recollerSignaletique(analysis, texteEcrit || analyseTexteRef.current || texteSourceRef.current || texteCtx);
        if (recollees) toast.info(`Flèches et piétons relus sur la demande : ${recollees} ligne${recollees > 1 ? 's' : ''} refaite${recollees > 1 ? 's' : ''}.`);
        const peinture = convertirPeintureTeintee(analysis.lignes, texteEcrit || analyseTexteRef.current || texteCtx);
        if (peinture) {
          analysis = {
            ...analysis,
            lignes: peinture.lignes,
            notes: [analysis.notes, ...peinture.explications.map(e => `Peinture neutre : ${e}`)].filter(Boolean).join('\n') || undefined,
          };
          if (peinture.explications.length) toast.info(`Peinture neutre ISOMARK : ${peinture.explications.join(' ; ')}`, { duration: 10000 });
          for (const p of peinture.aPreciser) toast.warning(p, { duration: 12000 });
        }
      }
      setResult(analysis);
      if (isFournisseurDoc(analysis.typeDocument) && analysis.numeroDocument) {
        const match = commandesFournisseur.find(cf =>
          cf.numero.toLowerCase().includes(analysis.numeroDocument!.toLowerCase()) ||
          analysis.numeroDocument!.toLowerCase().includes(cf.numero.toLowerCase())
        );
        if (match) { setMatchedCF(match); toast.success(`Commande trouvée : ${match.numero}`); }
        else toast.info('Aucune commande correspondante — vous pouvez la créer');
      } else {
        toast.success(`Document analysé : ${TYPE_LABELS[analysis.typeDocument]?.label}`);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erreur lors de l\'analyse');
    } finally {
      setLoading(false);
    }
  }, [apiKey, commandesFournisseur, fournisseurs, documentDuPlan, lirePagesEnImage]);

  /* ── traitement des fichiers pré-chargés depuis le dashboard ── */
  /** Le type imposé vient d'un dépôt typé (carte Veille concurrence), pas d'un choix à la main. */
  const typeDuDepotRef = useRef(false);
  useEffect(() => {
    if (!open || !initialFiles || initialFiles.length === 0) return;
    /* Lâché sur la carte Veille concurrence : devis ou tarif de concurrent,
       imposé AVANT de lancer — l'IA ne le devine jamais (il ressemble en tout
       point à un devis fournisseur). Un dépôt ordinaire qui suit ne doit pas
       en hériter. */
    if (initialType) {
      setTypeImpose(initialType); typeImposeRef.current = initialType; typeDuDepotRef.current = true;
    } else if (typeDuDepotRef.current) {
      setTypeImpose(''); typeImposeRef.current = ''; typeDuDepotRef.current = false;
    }
    processFiles(initialFiles);
  }, [open, initialFiles]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ── traitement du texte pré-chargé depuis le dashboard ── */
  useEffect(() => {
    if (!open || !initialText || !initialText.trim()) return;
    setTexte(initialText);
    /* type imposé AVANT de lancer : l'analyse lit la référence, pas l'état */
    if (initialType) { setTypeImpose(initialType); typeImposeRef.current = initialType; }
    lancerAnalyse(null, initialText, []);
  }, [open, initialText]); // eslint-disable-line react-hooks/exhaustive-deps


  /** Traitement commun fichiers (drop interne ou depuis dashboard) */
  const processFiles = useCallback(async (files: File[]) => {
    const isExcel = (f: File) => /\.(xlsx|xls|csv|ods)$/i.test(f.name) ||
      ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
       'application/vnd.ms-excel', 'text/csv', 'application/vnd.oasis.opendocument.spreadsheet'].includes(f.type);

    setFichiersOrigine(prev => [...prev, ...files.filter(f => !prev.some(p => p.name === f.name && p.size === f.size))]);
    const pdfFiles  = files.filter(f => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf'));
    const emlFiles  = files.filter(f => f.name.toLowerCase().endsWith('.eml') || f.type === 'message/rfc822');
    const msgFiles  = files.filter(f => f.name.toLowerCase().endsWith('.msg'));
    const xlsxFiles = files.filter(isExcel);

    const allPdfBuffers: { name: string; buffer: ArrayBuffer }[] = [];
    let emailTexte = '';

    /* Beaucoup de signatures professionnelles sont une image : le nom, la
       fonction et les téléphones n'existent nulle part dans le texte. Sur la
       demande de REFLEX SIGNALISATION, tout le bloc de Thierry BARAILLER était
       dans un PNG, et l'analyse retenait « Manue », le prénom de la
       destinataire lu dans le corps du message. On fait donc lire les images
       du message, en parallèle du reste. */
    setSignature(null);
    void (async () => {
      for (const f of [...emlFiles, ...msgFiles]) {
        try {
          const images = await extraireImages(f);
          const c = await lireSignature(images);
          if (c) { setSignature(c); break; }
        } catch { /* la signature reste facultative */ }
      }
    })();

    for (const f of emlFiles) {
      try {
        const eml = await parseEml(f);
        if (eml.texte) emailTexte += (emailTexte ? '\n\n' : '') + eml.texte;
        allPdfBuffers.push(...eml.pdfBuffers);
        if (eml.contact) emlContactRef.current = eml.contact;
      } catch { /* ignore */ }
    }
    if (msgFiles[0]) mailOrigineRef.current = await mailOrigineDeMsg(msgFiles[0]);
    for (const f of msgFiles) {
      try {
        const { extraireTexteDeMsg } = await import('@/lib/parseMsgPdf');
        const msgTxt = await extraireTexteDeMsg(f);
        if (msgTxt) emailTexte += (emailTexte ? '\n\n' : '') + msgTxt;
        const pjs = await extrairePJsDeMsg(f);
        // PDF → pile normale
        allPdfBuffers.push(...pjs.filter(p => p.type === 'pdf'));
        // Excel embarqué → extraire le texte tabulaire directement
        for (const xls of pjs.filter(p => p.type === 'xlsx')) {
          try {
            const xlFile = new File([xls.buffer], xls.name, { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
            const parsed = await parseExcel(xlFile);
            console.log('[msg→xlsx]', xls.name, '→ chars:', parsed.texte.length);
            if (parsed.texte) {
              // Excel prioritaire : analyser directement
              setTexte(parsed.texte); setFichier(null); setEmlPdfs([]);
              lancerAnalyse(null, parsed.texte, []);
              return;
            }
          } catch (err) {
            console.error('[msg→xlsx] erreur:', err);
          }
        }
      } catch (err) {
        console.error('[parseMsgPdf] erreur:', err);
      }
    }
    for (const f of pdfFiles) {
      allPdfBuffers.push({ name: f.name, buffer: await f.arrayBuffer() });
    }
    if (xlsxFiles.length > 0) {
      let xlTexte = '';
      for (const f of xlsxFiles) {
        try {
          const xls = await parseExcel(f);
          console.log('[parseExcel]', f.name, '→ feuilles:', xls.feuilles, 'chars:', xls.texte.length);
          if (xls.texte) xlTexte += (xlTexte ? '\n\n' : '') + xls.texte;
        } catch (err) {
          console.error('[parseExcel] erreur:', err);
          toast.error(`Impossible de lire ${f.name} : ${err instanceof Error ? err.message : String(err)}`);
        }
      }
      if (xlTexte) {
        setTexte(xlTexte);
        setFichier(null); setEmlPdfs([]);
        lancerAnalyse(null, xlTexte, []);
        return;
      } else if (xlsxFiles.length > 0) {
        toast.error('Le fichier Excel semble vide ou illisible');
        return;
      }
    }
    /* Même traitement que le Chiffrage : la signature est retirée avant
       l'analyse. Elle est pleine de nombres — téléphone, code postal, numéro
       de TVA — que l'IA prend volontiers pour des quantités. Le corps du
       message conserve, lui, l'agence de livraison quand elle y est citée.
       ⚠️ Signature retirée de CHAQUE message du fil (`coupeSignatures`) : couper
       au premier « Cordialement » jetait les échanges précédents — souvent ceux
       où le client liste les produits (mail transféré, réponse « voir ci-dessous »). */
    if (emailTexte) texteMailCompletRef.current = emailTexte;
    if (emailTexte) emailTexte = coupeSignatures(emailTexte);

    /* Un dépôt s'AJOUTE à ce qui est déjà dans la zone (PDF et texte), il ne
       le remplace pas : on ne lance alors pas l'analyse d'office, l'utilisateur
       peut encore déposer d'autres pièces avant de cliquer « Analyser ». */
    const dejaPdfs: { name: string; buffer: ArrayBuffer }[] = emlPdfs.length > 0
      ? emlPdfs
      : fichier && estPdf(fichier) ? [{ name: fichier.name, buffer: await fichier.arrayBuffer() }] : [];
    const dejaQuelqueChose = dejaPdfs.length > 0 || texte.trim().length > 0;
    const texteFinal = [texte.trim(), emailTexte].filter(Boolean).join('\n\n');

    if (allPdfBuffers.length > 0) {
      const tous = [...dejaPdfs, ...allPdfBuffers];
      if (texteFinal) setTexte(texteFinal);
      setEmlPdfs(tous);
      const blob = new Blob([tous[0].buffer], { type: 'application/pdf' });
      const firstFile = new File([blob], tous[0].name, { type: 'application/pdf' });
      setFichier(firstFile);
      if (dejaQuelqueChose) toast.success(`${allPdfBuffers.length} pièce${allPdfBuffers.length > 1 ? 's' : ''} ajoutée${allPdfBuffers.length > 1 ? 's' : ''} — cliquez sur Analyser`);
      else lancerAnalyse(firstFile, emailTexte, tous);
    } else if (emailTexte) {
      setTexte(texteFinal);
      if (dejaQuelqueChose) toast.success('Texte ajouté — cliquez sur Analyser');
      else lancerAnalyse(null, emailTexte, []);
    } else if (files.length > 0) {
      toast.error('Format non reconnu — utilisez PDF, Excel (.xlsx), email (.eml/.msg)');
    }
  }, [lancerAnalyse, emlPdfs, fichier, texte]);

  /* ── drag & drop ── */
  const handleDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault(); setDragging(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length === 0) {
      // Texte glissé directement (sélection dans mail)
      const txtPlain = e.dataTransfer.getData('text/plain');
      const txtHtml  = e.dataTransfer.getData('text/html');
      if (txtPlain) { setTexte(txtPlain); lancerAnalyse(null, txtPlain, []); return; }
      if (txtHtml) {
        const div = document.createElement('div');
        div.innerHTML = txtHtml;
        const t = (div.innerText || div.textContent || '').trim();
        if (t) { setTexte(t); lancerAnalyse(null, t, []); return; }
      }
      toast.error('Rien à importer'); return;
    }
    await processFiles(files);
  }, [lancerAnalyse, processFiles]);
  const handleDragOver = useCallback((e: React.DragEvent) => { e.preventDefault(); setDragging(true); }, []);
  const handleDragLeave = useCallback((e: React.DragEvent) => { e.preventDefault(); setDragging(false); }, []);

  function reset() {
    mailOrigineRef.current = null;
    texteMailCompletRef.current = '';
    setGrilleTransport(null);
    setPortEcrit(null); setPortModifs({}); setPortIntegre(false);
    setTexte(''); setFichier(null); setFichiersOrigine([]); setEmlPdfs([]); setResult(null); setMatchedCF(null); setDragging(false);
    setReceptionOpen(false); setShowCreerCF(false); setShowCreerCC(false);
    setExtractingContact(false); setContactToSave(null); setContactCible(null);
    setCreerCFFournisseurId(''); setCreerCFNumero(''); setCreerCFDateReception('');
    setCreerCFDateLivraison(''); setCreerCFNotes('');
    setCreerCCClientId(''); setCreerCCNumero(''); setCreerCCDate('');
    setCreerCCDateLivraison(''); setCreerCCNotes('');
    setShowCreerDevis(false);
    setCreerDevisClientId(''); setCreerDevisNumero(''); setCreerDevisDate('');
    setCreerDevisValidite(''); setCreerDevisRefAffaire(''); setCreerDevisChantier(''); setCreerDevisNotes('');
    setApercu(null);
    setPlanKadri(null); setPanneauxPlan(null); setGammesKadri({}); setRegroupementPlan('ensemble'); setClassePlan(null); setMatsNeufsPlan([]); setTauxPal(null);
    setTypeImpose('');
  }

  /* ── aperçu du PDF ─────────────────────────────────────────────────────────
     Permet de relire le document pendant qu'on corrige le type / les champs. */
  const estPdf = (f: File | null) =>
    !!f && (f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf'));

  // Libère l'URL objet dès qu'elle change (et à la fermeture du dialog).
  useEffect(() => () => { if (apercu) URL.revokeObjectURL(apercu.url); }, [apercu]);
  // Un nouveau fichier importé ⇒ on ferme l'aperçu précédent (sinon il montrerait
  // encore l'ancien document pendant la correction).
  useEffect(() => { setApercu(null); }, [fichier]);

  function ouvrirApercu(source: File | ArrayBuffer, name: string) {
    const blob = source instanceof File ? source : new Blob([source], { type: 'application/pdf' });
    setApercu({ name, url: URL.createObjectURL(blob) });
  }
  function basculerApercu(source: File | ArrayBuffer, name: string) {
    if (apercu && apercu.name === name) setApercu(null);
    else ouvrirApercu(source, name);
  }

  /* ── analyse manuelle (bouton) → délègue à lancerAnalyse avec le state courant ── */
  function handleAnalyse() {
    lancerAnalyse(fichier, texte, emlPdfs);
  }

  /* ── réception commande fournisseur existante ── */
  function handleReception(data: { dateReception: string; dateLivraisonClientPrevue: string; dateEcheance: string; lignesRecues: LigneReception[] }) {
    if (!matchedCF) return;
    updateCommandesFournisseur(prev =>
      prev.map(cf => cf.id === matchedCF.id ? { ...cf, statut: 'recue' as const, ...data } : cf)
    );
    setReceptionOpen(false);
    toast.success('Réception enregistrée');
    onOpenChange(false);
  }

  /* ── commande fournisseur reçue : rapprochement des lignes et port ──────
     Une ligne « FREIGHT FRAIS DE TRANSPORT » n'est pas un article : elle
     devient les frais de transport de la commande. Les autres lignes se
     rattachent à un article du CRM — d'abord par la référence que CE
     fournisseur a déjà vue (fiche fournisseur), sinon par le rapprochement du
     texte, sinon au choix de l'utilisateur. */
  const produitDeLigneCF = (i: number) => {
    const choisi = choixProduit[i];
    if (choisi) return produitParId(produits, choisi);
    const ref = (result?.lignes?.[i]?.reference || '').trim().toUpperCase();
    if (ref && creerCFFournisseurId) {
      const lien = produitFournisseurs.find(pf =>
        pf.fournisseurId === creerCFFournisseurId &&
        (pf.referenceFournisseur || '').trim().toUpperCase() === ref);
      const p = lien ? produitParId(produits, lien.produitId) : undefined;
      if (p) return p;
    }
    return rapprochements.get(i)?.meilleur;
  };

  const lignesPortCF = (result?.lignes ?? []).map((l, i) => ({ l, i })).filter(({ l }) => estLignePort(l));
  /* Fonction, pas valeur : `rapprochements` est déclaré plus bas, l'appeler au
     rendu ici lèverait une ReferenceError dès l'arrivée du résultat. */
  const poidsCF = () => (result?.lignes ?? []).reduce((s, l, i) => {
    if (estLignePort(l)) return s;
    const p = produitDeLigneCF(i);
    return s + (p?.poids ? p.poids * l.quantite : 0);
  }, 0);
  /* Une ligne « FREIGHT » passe avant le montant lu à part : jamais les deux. */
  const fraisPortCF = lignesPortCF.length
    ? lignesPortCF.reduce((s, { l }) => s + (l.prixUnitaireHT ?? 0) * (l.quantite || 1), 0)
    : (result?.fraisPortHT ?? 0);

  /**
   * Le port du document : valeurs lues, corrigées par l'utilisateur, et d'où
   * elles viennent. Fonction, pas valeur : `livraison` et `rapprochements` sont
   * déclarés plus bas. Le poids : écrit sur le document, sinon lu par le modèle,
   * sinon celui des fiches articles — et l'écran dit ce qu'il manque.
   */
  function portDuDocument() {
    const articles = (result?.lignes ?? []).map((l, i) => ({ l, i })).filter(({ l }) => !estLignePort(l));
    const ecrit = portEcrit?.poids;
    const lu = result?.poidsTotalKg;
    const sansPoids = articles.filter(({ i }) => !produitDeLigneCF(i)?.poids).length;
    const poids = ecrit?.kg ?? lu ?? poidsCF();
    const originePoids = ecrit ? LIBELLE_ORIGINE_POIDS[ecrit.origine] : lu ? 'lu sur le document' : 'fiches articles (aucun poids écrit sur le document)';
    const alertePoids = ecrit && ecrit.origine !== 'total' && ecrit.origine !== 'unique' && ecrit.nbLignes < articles.length
      ? `Poids écrit sur ${ecrit.nbLignes} ligne(s) d'article sur ${articles.length} : à vérifier.`
      : !ecrit && !lu && sansPoids > 0 ? `${sansPoids} article(s) sans poids : à vérifier.` : undefined;
    const cpEcrit = departementDeCodePostal(portEcrit?.codePostal);
    const valeur: PortSaisi = {
      fournisseurId: matchedCF?.fournisseurId || creerCFFournisseurId || dfFournisseurId
        || rapprocherFournisseur(result?.nomPartenaire, fournisseurs)?.id || '',
      cout: String(fraisPortCF),
      poids: String(Math.floor(poids)),
      dept: cpEcrit ?? livraison.dpt,
      mode: '',
      ...portModifs,
    };
    return {
      valeur, originePoids, alertePoids,
      origineDept: portModifs.dept !== undefined ? 'saisi à la main' : cpEcrit ? 'adresse de livraison du document' : livraison.origine,
      montantMarchandise: Math.max(0, (result?.totalHT ?? 0) - fraisPortCF),
    };
  }

  /* Le port devient un palier de la fiche, celui de sa destination : un palier de même
     poids ne remplace que celui de la même destination. Sans poids, le coût fixe. */
  function ecrirePortSurFiche(fournisseurId: string, v: PortSaisi) {
    const cout = parseFloat(v.cout.replace(',', '.')) || 0;
    const poidsMin = Math.max(0, Math.floor(parseFloat(v.poids.replace(',', '.')) || 0));
    const dept = normaliserDept(v.dept);
    updateFournisseurs(prev => prev.map(f => {
      if (f.id !== fournisseurId) return f;
      if (poidsMin > 0) {
        return { ...f, paliersPortPoids: fusionnerPaliers(f.paliersPortPoids ?? [], [
          { poidsMin, coutTransport: cout, ...(v.mode ? { mode: v.mode } : {}), ...(dept ? { dept } : {}) },
        ]) };
      }
      return f.coutTransport === cout ? f : { ...f, coutTransport: cout };
    }));
  }

  /* ── créer nouvelle commande fournisseur reçue ── */
  function handleCreerCF() {
    if (!creerCFFournisseurId) { toast.error('Veuillez sélectionner un fournisseur'); return; }
    if (!creerCFNumero.trim()) { toast.error('Veuillez saisir un numéro de commande'); return; }
    if (!creerCFDateReception) { toast.error('Veuillez saisir la date de réception'); return; }
    const fourn = fournisseurs.find(f => f.id === creerCFFournisseurId);
    const dateEch = formatDateISO(calculerDateEcheance(creerCFDateReception, fourn?.delaiReglement || '45j FDM'));
    const cibles: CibleEcriture[] = [];
    const lignes = (result?.lignes ?? []).flatMap((l, i) => {
      if (estLignePort(l)) return [];
      const p = produitDeLigneCF(i);
      const id = p?.id ?? generateId();
      // Le prix du document est celui qu'on paie : il passe avant la fiche.
      const prix = l.prixUnitaireHT ?? p?.prixAchat ?? 0;
      if (p && l.prixUnitaireHT != null) {
        cibles.push({
          produitId: p.id, prix: l.prixUnitaireHT, reference: (l.reference || '').trim(),
          versLien: true, versArticle: creerCFMajPrix,
          designation: l.description, quantite: l.quantite, unite: l.unite,
        });
      }
      return [{ produitId: id, description: l.description || '', reference: l.reference || '', quantite: l.quantite, prixAchat: prix, total: prix * l.quantite }];
    });
    const fraisTransport = fraisPortCF;
    const totalHT = result?.totalHT ?? lignes.reduce((s, l) => s + l.total, 0) + fraisTransport;
    const nouvelleCommande: CommandeFournisseur = {
      id: generateId(), fournisseurId: creerCFFournisseurId, numero: creerCFNumero.trim(),
      dateCreation: creerCFDateReception, statut: 'recue', lignes, totalHT, fraisTransport, totalTTC: result?.totalTTC ?? totalHT,
      notes: creerCFNotes || undefined, dateReception: creerCFDateReception,
      dateLivraisonClientPrevue: creerCFDateLivraison || undefined, dateEcheance: dateEch,
      lignesRecues: lignes.map(l => ({ produitId: l.produitId, description: l.description, reference: l.reference, quantiteCommandee: l.quantite, quantiteRecue: l.quantite })),
    };
    updateCommandesFournisseur(prev => [nouvelleCommande, ...prev]);

    /* Mémoire : la référence du fournisseur et son prix se rattachent à
       l'article choisi (fiche fournisseur) — la prochaine commande le
       retrouvera sans rapprochement. */
    if (cibles.length) {
      const horodate = new Date().toISOString();
      updateProduitFournisseurs(prev => appliquerPrix({
        cibles, fournisseurId: creerCFFournisseurId, liens: prev,
        produits: [], horodate, nouvelId: generateId,
      }).liens);
      /* La fiche article : le prix réellement payé, converti au conditionnement
         de la fiche (un prix au kg n'est pas celui du fût). Datée pour que la
         synchronisation Odoo ne la défasse pas. */
      if (creerCFMajPrix) {
        updateProduits(prev => appliquerPrix({
          cibles, fournisseurId: creerCFFournisseurId, liens: [],
          produits: prev, horodate, nouvelId: generateId,
        }).produits);
      }
    }
    /* Le port lu devient le port habituel du fournisseur, sauf refus. Le
       franco n'est jamais deviné : il reste celui de la fiche. */
    const portLu = portDuDocument().valeur;
    const portRetenu = parseFloat(portLu.cout.replace(',', '.')) || 0;
    if (creerCFMemoPort && portRetenu > 0 && fourn) {
      /* Déjà intégré par le bouton du panneau : ne pas l'écrire une seconde fois. */
      if (!portIntegre) ecrirePortSurFiche(fourn.id, portLu);
      /* Les liens article-fournisseur de cette commande portent un port par
         montant (« ≥ 0 € → 0 » veut dire franco) : tant que leur premier
         palier est à 0 €, le port annoncé sur l'article est « Gratuit ». On y
         inscrit le port lu, jusqu'au franco de la fiche s'il y en a un. Un
         palier déjà renseigné n'est jamais écrasé. */
      const ids = new Set(cibles.map(c => c.produitId));
      updateProduitFournisseurs(prev => prev.map(pf => {
        if (pf.fournisseurId !== creerCFFournisseurId || !ids.has(pf.produitId)) return pf;
        const paliers = pf.paliersPort ?? [];
        const premier = paliers.find(x => x.montantMin === 0);
        if (premier && premier.coutTransport > 0) return pf;
        const franco = fourn.francoPort > 0 ? [{ montantMin: fourn.francoPort, coutTransport: 0 }] : [];
        const autres = paliers.filter(x => x.montantMin > 0 && x.montantMin !== fourn.francoPort);
        return { ...pf, paliersPort: [{ montantMin: 0, coutTransport: portRetenu }, ...autres, ...franco]
          .sort((a, b) => a.montantMin - b.montantMin) };
      }));
    }
    toast.success(`Commande ${creerCFNumero} créée et réceptionnée`);
    onOpenChange(false);
  }

  /* Le coût d'un kit lu sur la commande va sur sa fiche, et seulement là : ni le
     lien fournisseur ni les prix de vente ne bougent. Daté, pour que la synchro
     Odoo ne le défasse pas. */
  function reporterCoutKit(k: KitCompare, prix: number) {
    const horodate = new Date().toISOString();
    updateProduits(prev => appliquerPrix({
      cibles: [{ produitId: k.kit.id, prix, versArticle: true, versLien: false }],
      fournisseurId: '', liens: [], produits: prev, horodate, nouvelId: generateId,
    }).produits);
    toast.success(`${k.kit.reference} : coût d'achat ${formatMontant(k.kit.prixAchat)} → ${formatMontant(prix)}. Prix de vente inchangés.`);
  }

  /* ── créer commande client ── */
  /**
   * Applique les prix d'achat lus sur un devis fournisseur.
   *
   * Trois écritures, et un enregistrement.
   *
   * — La FICHE FOURNISSEUR (`produit_fournisseurs`) reçoit le prix de ce
   *   fournisseur pour cet article, avec la référence sous laquelle il le
   *   vend : c'est elle qui permettra de le retrouver la prochaine fois sans
   *   deviner.
   * — La FICHE ARTICLE ne bouge que si la case est cochée. Son `prixAchat`
   *   commande toutes les marges de l'application ; le déclencheur
   *   `trg_noter_prix` en garde d'ailleurs l'historique, visible dans l'onglet
   *   « Prix ». On date le changement pour que la synchronisation Odoo ne le
   *   défasse pas au prochain passage.
   * — Un ARTICLE ABSENT n'est créé que sur demande, et son prix de vente n'est
   *   proposé que si le catalogue fournit un coefficient fiable pour sa
   *   famille. Sinon il reste à zéro : un prix de vente vide saute aux yeux au
   *   premier devis, un prix plausible et faux part chez le client.
   *
   * L'offre elle-même est enregistrée dans tous les cas, appliquée ou non.
   * C'est ce qui manquait : un tarif reçu et non répercuté ne se voyait nulle
   * part.
   */
  async function handleAppliquerPrixAchat() {
    if (!result) return;
    if (!dfFournisseurId) { toast.error('Choisissez le fournisseur'); return; }
    setDfEnCours(true);

    /* Un article à créer sans prix d'achat partirait à 0 € : on le dit au
       lieu de l'enregistrer en silence. */
    const sansPrix = (result.lignes || []).findIndex((_, j) => dfCreer[j] && dfPrixDeLigne(j) == null);
    if (sansPrix >= 0) {
      setDfEnCours(false);
      toast.error(`Ligne ${sansPrix + 1} : saisissez le prix d'achat de l'article à créer.`);
      return;
    }

    const horodate = new Date().toISOString();
    const nouveauxArticles: Produit[] = [];
    const cibles: CibleEcriture[] = [];
    const lignesDevis: DevisFournisseur['lignes'] = [];
    const devisId = generateId();
    /* Article MonCRM rattaché à un article Odoo retenu : seule sa référence
       Odoo bouge, dans MonCRM. RIEN N'EST ÉCRIT DANS ODOO (règle du 15/10). */
    const liaisonsOdoo = new Map<string, string>();
    /* UN ARTICLE RÉPÉTÉ N'EST CRÉÉ QU'UNE FOIS. Le devis TTS 73974 porte trois
       fois le 0015339 (solaire, 230 V, SEP) : trois articles « PPRF BTR A13a »
       sortaient, suffixés -2 et -3. Le code du fournisseur désigne l'article. */
    const creesParCode = new Map<string, Produit>();
    /* Prix conseillé à poser en prix PUBLIC d'un article existant. */
    const publics = new Map<string, number>();
    /* Prix REVENDEUR d'un article existant : achat × coefficient. */
    const revendeurs = new Map<string, { achat: number; coef: number }>();
    /* Cocher « créer » sur une occurrence vaut pour toutes celles du même code. */
    /* Un kit : le code ET l'intitulé — les deux kits du devis TTS 74164 portent
       le même code générique 0046062 et ne doivent pas fusionner. */
    const codeDe = (l: LigneAnalysee) => cleLigneAchat(l);
    const codesACreer = new Set((result.lignes || []).filter((l, j) => dfCreer[j] && codeDe(l)).map(l => codeDe(l)));
    /* La fiche saisie (code, intitulé…) est celle de la ligne où l'on a coché. */
    const ligneDeFiche = new Map<string, number>();
    (result.lignes || []).forEach((l, j) => {
      if (dfCreer[j] && codeDe(l) && !ligneDeFiche.has(codeDe(l))) ligneDeFiche.set(codeDe(l), j);
    });

    /* UN CODE SAISI À LA MAIN NE SE RENUMÉROTE PAS. Pris par un autre article,
       il est refusé — `referenceLibre` en ferait « X-2 » sans le dire. */
    /* Code saisi → code fournisseur de la ligne : deux articles différents
       ne peuvent pas recevoir le même code ; les occurrences d'un même
       article, si. */
    const prises = new Map<string, string>();
    for (const [j, l] of (result.lignes || []).entries()) {
      if (!(dfCreer[j] || codesACreer.has(codeDe(l)))) continue;
      const saisie = (dfFiche[j]?.reference || '').trim();
      if (!saisie) continue;
      const cle = saisie.toUpperCase();
      const deja = prises.get(cle);
      if (referencePrise(saisie, produits) || (deja !== undefined && (deja !== codeDe(l) || !deja))) {
        setDfEnCours(false);
        toast.error(`Le code « ${saisie} » est déjà pris par un autre article : saisissez-en un autre.`);
        return;
      }
      prises.set(cle, codeDe(l));
    }

    (result.lignes || []).forEach((l, i) => {
      const prop = propositionsFournisseur.get(i);
      const prix = dfPrixDeLigne(i);
      /* La référence du fournisseur corrigée dans la fiche de création vaut
         pour l'article créé comme pour sa fiche fournisseur. */
      const refFournisseur = (dfCreer[i] && dfFiche[i]?.referenceFournisseur !== undefined
        ? dfFiche[i]!.referenceFournisseur! : (l.reference || '')).trim();
      let produitId = prop?.produit?.id;
      const odoo = odooDeLigne(i);
      /* Créer vaut aussi sur une ligne RAPPROCHÉE : le rapprochement a pu
         retenir un mauvais article (« PPRF BTR A13a », panneau lumineux à
         777 €, rapproché du panneau A13A à 9,09 €). */
      const aCreer = prix != null && (dfCreer[i] || codesACreer.has(codeDe(l)));
      const cleCree = l.composants?.length ? codeDe(l) : refFournisseur.toUpperCase();
      const dejaCree = cleCree ? creesParCode.get(cleCree) : undefined;

      if (aCreer && dejaCree) {
        produitId = dejaCree.id;
      /* Article absent qu'on demande à créer, avec la fiche arrêtée à l'écran :
         catégorie, prix public et remise revendeur (règles de la catégorie,
         retouchées à la main). Même fabrique que la page Devis Fournisseurs. */
      } else if (aCreer) {
        const fiche = ficheProposee(dfCreer[i] ? i : (ligneDeFiche.get(codeDe(l)) ?? i));
        const reference = referenceLibre(fiche.reference || refFournisseur || (l.description || '').slice(0, 40),
          [...produits, ...nouveauxArticles]);
        const nomFournisseur = (() => { const fo = fournisseurs.find(x => x.id === dfFournisseurId); return fo?.societe || fo?.nom; })();
        /* UN KIT : ses composants d'abord. Déjà au catalogue, ils sont repris ;
           sinon créés sans prix (le fournisseur ne les chiffre pas), une seule
           fois s'ils servent à deux kits. Leur lien fournisseur retient le code
           pour le prochain devis, sans écraser un prix existant. */
        const composantsKit = l.composants?.length ? l.composants.map(c => {
          let article = articleDuComposant(i, c);
          if (!article) {
            const cleC = `composant|${(c.reference || c.description).trim().toUpperCase()}`;
            article = creesParCode.get(cleC);
            if (!article) {
              article = articleDepuisLigne({
                id: generateId(),
                reference: referenceLibre(c.reference || c.description.slice(0, 40), [...produits, ...nouveauxArticles]),
                referenceFournisseur: c.reference,
                designation: c.description, prixAchat: 0,
                categorie: fiche.categorie, fournisseurId: dfFournisseurId,
                notes: `Composant du kit « ${fiche.designation} »${nomFournisseur ? ` chez ${nomFournisseur}` : ''}. Prix non détaillé par le fournisseur : à compléter.`,
                produits, horodate, aujourdhui: today(),
              });
              nouveauxArticles.push(article);
              creesParCode.set(cleC, article);
            }
          }
          const id = article.id;
          if (c.reference && !produitFournisseurs.some(pf => pf.produitId === id && pf.fournisseurId === dfFournisseurId)
              && !cibles.some(x => x.produitId === id && x.versLien)) {
            cibles.push({ produitId: id, prix: 0, reference: c.reference, versLien: true, versArticle: false });
          }
          return { produitId: id, quantite: c.quantite };
        }) : undefined;
        const neuf: Produit = articleDepuisLigne({
          id: generateId(),
          /* Référence UNIQUE en base : libre face au catalogue ET aux
             articles créés dans ce même lot. */
          reference,
          referenceFournisseur: refFournisseur,
          designation: fiche.designation, prixAchat: prix, tva: fiche.tva,
          unite: fiche.unite, poids: fiche.poids,
          /* L'intitulé d'ACHAT et le tarif de revente conseillé vont aux
             notes : la désignation, elle, est l'intitulé de VENTE. */
          notes: [noteAchat({
            fournisseur: nomFournisseur,
            intituleAchat: fiche.designationAchat !== fiche.designation ? fiche.designationAchat : undefined,
            referenceFournisseur: refFournisseur || undefined,
            prixAchat: prix, coefs: coefsDoc,
            date: new Date().toLocaleDateString('fr-FR'),
          }), noteKit(l)].filter(Boolean).join('\n\n'),
          ...(composantsKit ? { composants: composantsDuKit(composantsKit, prix) } : {}),
          categorie: fiche.categorie, fournisseurId: dfFournisseurId,
          vente: { prixHT: fiche.vente.prixHT, coeffRevendeur: fiche.coefRevendeur, remiseRevendeur: fiche.vente.remiseRevendeur },
          referenceOdoo: (() => {
            const o = odooPourCreation(i);
            return o?.reference && o.reference !== reference ? o.reference : undefined;
          })(),
          produits, horodate, aujourdhui: today(),
        });
        nouveauxArticles.push(neuf);
        if (cleCree) creesParCode.set(cleCree, neuf);
        produitId = neuf.id;
      } else if (prop?.produit) {
        const article = prop.produit;
        if (odoo?.reference && odoo.reference !== (article.referenceOdoo || article.reference)) {
          liaisonsOdoo.set(article.id, odoo.reference);
        }
        if (dfVersPublic[i] && l.prixConseille != null && l.prixConseille > 0) {
          publics.set(article.id, l.prixConseille);
        }
        /* Prix revendeur = achat × coefficient, sur le prix du CONDITIONNEMENT
           (un prix lu au kilo est d'abord ramené au fût, comme l'achat). */
        if (dfVersRevendeur[i] && prix != null) {
          revendeurs.set(article.id, {
            achat: prixConditionnement(prix, article, { designation: l.description, quantite: l.quantite, unite: l.unite }),
            coef: coefRevDeLigne(i),
          });
        }
      }

      if (produitId && prix != null && (dfVersLien[i] || dfVersArticle[i])) {
        cibles.push({
          produitId, prix, reference: refFournisseur,
          versLien: !!dfVersLien[i], versArticle: !!dfVersArticle[i],
          designation: l.description, quantite: l.quantite, unite: l.unite,
        });
      }

      lignesDevis.push({
        id: generateId(),
        devisId,
        ordre: i,
        reference: refFournisseur || undefined,
        /* Le devis du fournisseur garde SON intitulé : celui d'achat. */
        designation: (dfCreer[i] && dfFiche[i]?.designationAchat?.trim()) || l.description || undefined,
        quantite: l.quantite,
        prixAchat: prix,
        produitId,
        action: prop?.action,
        applique: !!(produitId && prix != null && (dfVersLien[i] || dfVersArticle[i])),
        appliqueLe: (dfVersLien[i] || dfVersArticle[i]) ? horodate : undefined,
      });
    });

    /* Les articles d'abord, ET ATTENDUS : un lien fournisseur qui pointe vers
       un produit pas encore écrit est refusé par sa clé étrangère. C'est ce qui
       arrivait (28/09/2026, « Bordures résine GRIS GRANIT ») : l'article était
       créé en tâche de fond, le lien partait avant lui et se perdait. */
    if (nouveauxArticles.length) {
      const refus = await creerProduits(nouveauxArticles);
      if (refus) {
        setDfEnCours(false);
        toast.error(`Article refusé : ${refus}`);
        return;
      }
    }
    if (cibles.some(c => c.versArticle)) {
      updateProduits(prev => appliquerPrix({
        cibles, fournisseurId: dfFournisseurId, liens: produitFournisseurs,
        produits: prev, horodate, nouvelId: generateId,
      }).produits);
    }

    if (cibles.some(c => c.versLien)) {
      updateProduitFournisseurs(prev => appliquerPrix({
        cibles, fournisseurId: dfFournisseurId, liens: prev,
        produits: [], horodate, nouvelId: generateId,
      }).liens);
    }

    /* Le prix CONSEILLÉ devient le prix public, daté : le revendeur suit la
       remise de l'article, sur le prix d'achat tel qu'il vient d'être posé. */
    if (publics.size) {
      updateProduits(prev => prev.map(p => {
        const pub = publics.get(p.id);
        return pub == null ? p : {
          ...p,
          ...prixVenteArticle({ prixAchat: p.prixAchat, prixHT: pub, remiseRevendeur: p.remiseRevendeur }),
          prixVenteMaj: horodate,
        };
      }));
    }

    /* Après le public : le revendeur posé au coefficient l'emporte sur celui
       que le public recalculé vient de déduire de la remise. */
    if (revendeurs.size) {
      updateProduits(prev => prev.map(p => {
        const r = revendeurs.get(p.id);
        if (!r) return p;
        const v = prixVenteParCoef({ prixAchat: r.achat, prixHT: p.prixHT, coeffRevendeur: r.coef });
        return {
          ...p,
          prixRevendeur: v.prixRevendeur, coeffRevendeur: v.coeffRevendeur, coefficient: v.coefficient,
          ...(p.prixHT > 0 ? { remiseRevendeur: v.remiseRevendeur } : {}),
          prixVenteMaj: horodate,
        };
      }));
    }

    if (liaisonsOdoo.size) {
      updateProduits(prev => prev.map(p =>
        liaisonsOdoo.has(p.id) ? { ...p, referenceOdoo: liaisonsOdoo.get(p.id) } : p));
    }

    const fournisseur = fournisseurs.find(f => f.id === dfFournisseurId);
    const appliquees = lignesDevis.filter(l => l.applique).length;

    /* Le devis enregistré CONFIRME l'émetteur : fournisseur, et celui-là. Le
       prochain document qui porte ses signatures le retrouvera d'office. */
    if (signaturesRef.current.length) {
      void retenirDocument(signaturesRef.current, {
        sens: 'fournisseur', typeDocument: 'devis_fournisseur',
        nom: fournisseur?.societe || fournisseur?.nom, fournisseurId: dfFournisseurId,
      }).then(err => { if (err) console.warn('[memoire_documents]', err); });
    }

    const erreur = await enregistrerDevisFournisseur({
      id: devisId,
      fournisseurId: dfFournisseurId,
      fournisseurNom: result.nomPartenaire || fournisseur?.nom,
      numero: result.numeroDocument,
      dateDocument: result.dateDocument,
      reference: result.referencePartenaire,
      totalHT: result.totalHT,
      devise: 'EUR',
      statut: appliquees ? 'applique' : 'recu',
      notes: result.notes,
      sourceFichier: fichier?.name,
      createdAt: horodate,
      lignes: lignesDevis,
    }, analyseTexteRef.current);

    setDfEnCours(false);

    if (erreur) {
      /* Les prix sont écrits, le devis non : le dire plutôt que d'afficher un
         succès qui laisserait croire que tout est en place. */
      toast.error(`Prix appliqués, mais le devis fournisseur n'a pas pu être enregistré : ${erreur}`);
      return;
    }

    const quoi = [
      appliquees ? `${appliquees} prix appliqué${appliquees > 1 ? 's' : ''}` : null,
      publics.size ? `${publics.size} prix public${publics.size > 1 ? 's' : ''} repris du prix conseillé` : null,
      revendeurs.size ? `${revendeurs.size} prix revendeur${revendeurs.size > 1 ? 's' : ''} posé${revendeurs.size > 1 ? 's' : ''} au coefficient` : null,
      nouveauxArticles.length ? `${nouveauxArticles.length} article${nouveauxArticles.length > 1 ? 's' : ''} créé${nouveauxArticles.length > 1 ? 's' : ''}` : null,
    ].filter(Boolean).join(', ');
    toast.success(quoi ? `Devis fournisseur enregistré — ${quoi}` : 'Devis fournisseur enregistré');
    onDevisFournisseurEnregistre?.({
      numero: result.numeroDocument || undefined,
      fournisseur: fournisseur?.societe || fournisseur?.nom || result.nomPartenaire || undefined,
      resume: quoi || 'aucun prix modifié',
    });
    onOpenChange(false);
  }

  function handleCreerCC() {
    if (!creerCCClientId) { toast.error('Veuillez sélectionner un client'); return; }
    if (!creerCCNumero.trim()) { toast.error('Veuillez saisir un numéro'); return; }
    if (!creerCCDate) { toast.error('Veuillez saisir la date'); return; }
    const lignes = (result?.lignes ?? []).map(l => {
      const p = produits.find(p => p.reference?.toLowerCase() === l.reference?.toLowerCase());
      return {
        // L'ARTICLE NOMME LA LIGNE, PAS LA DEMANDE. Voir handleCreerDevis.
        id: generateId(), produitId: p?.id, description: (p ? designationProduit(p) : '') || l.description || '',
        // « prixVente » n'existe pas sur Produit : le champ s'appelle prixHT.
        // La faute passait inaperçue — quand le document n'annonçait pas de
        // prix, la ligne partait à 0,00 € au lieu du tarif catalogue.
        quantite: l.quantite, unite: 'u', prixUnitaireHT: l.prixUnitaireHT ?? p?.prixHT ?? 0,
        tva: l.tva ?? 20, remise: 0,
      };
    });
    const totalHT = result?.totalHT ?? lignes.reduce((s, l) => s + l.quantite * l.prixUnitaireHT, 0);
    const totalTVA = lignes.reduce((s, l) => s + l.quantite * l.prixUnitaireHT * l.tva / 100, 0);
    const nouvelleCC: CommandeClient = {
      id: generateId(), clientId: creerCCClientId, numero: creerCCNumero.trim(),
      dateCreation: creerCCDate, statut: 'a_traiter', lignes,
      totalHT, totalTVA, totalTTC: result?.totalTTC ?? totalHT + totalTVA, fraisPortHT: 0,
      dateLivraisonPrevue: creerCCDateLivraison || undefined,
      notes: creerCCNotes || undefined,
    };
    updateCommandesClient(prev => [nouvelleCC, ...prev]);
    toast.success(`Commande client ${creerCCNumero} créée`);
    onOpenChange(false);
  }

  /* ── créer devis depuis analyse ── */
  /**
   * Articles du catalogue susceptibles de correspondre à une ligne demandée.
   *
   * Un client écrit « J11 » ; le catalogue Odoo, lui, contient J11C2,
   * J11C2DOUILLE80, J11C2SANSDOUILLE et J11C2DROUGE. Prendre le premier venu
   * revient à choisir la variante à sa place — et une balise avec douille n'est
   * pas la même chose qu'une balise sans. On remonte donc tous les candidats,
   * du plus court au plus long : le plus court est le modèle de base.
   */
  /**
   * Rapprochement de chaque ligne demandée avec le catalogue.
   *
   * Calculé une fois par analyse : `rapprocherArticle` balaie les 22 634
   * articles, on ne le refait pas à chaque rendu ni à chaque ligne affichée.
   *
   * L'ancienne version ne lisait que le premier mot de la demande. « Support
   * Ø 60 mm long 3.50 m » se réduisait à « support », et la référence la plus
   * courte commençant par ce mot l'emportait — SUPPORTGB, un support de
   * glissière béton pour tube 40×40, chiffré au prix contrat de ce mauvais
   * article. Le 3,50 m et le 4,00 m recevaient le même.
   */
  /**
   * Lignes qui nomment un SYSTÈME plutôt qu'un article.
   *
   * « SYSTEME FLOWSHIELD COMFORT 3MM », quantité 30 : le catalogue n'a rien
   * de tel à vendre, et le rapprochement par le libellé retenait le seul
   * article contenant le mot « système » — un kit de deux crochets pour
   * panneau, à 0,70 €, multiplié par 30. Une résine se chiffre par ses
   * composants, chacun avec son dosage au m² et son conditionnement.
   */
  /**
   * Le texte d'une ligne demandée : celui que l'utilisateur a corrigé, sinon
   * celui du document.
   *
   * Un seul point de vérité — la détection, le rapprochement d'article et la
   * recherche Odoo doivent lire la même chose, faute de quoi on corrigerait
   * un libellé sans que le chiffrage bouge.
   */
  const texteDemande = useCallback((
    l: { reference?: string; description?: string },
    i: number,
  ) => normaliserCodes(libelleManuel[i]
    ?? [l.reference, l.description].filter(Boolean).join(' ').trim()),
  /* ⚠️ Le code tronqué (« B6- ») est complété ICI, pour tout le calcul —
     rapprochement, grille, panonceau, recherche Odoo. Le champ affiché, lui,
     garde le texte du client. Voir `normaliserCodes`. */
  [libelleManuel]);

  /**
   * Choix d'article fait à la main sur une ligne de demande client — et le mot
   * du client, retenu au passage.
   *
   * ⚠️ **C'EST LE SEUL ENDROIT OÙ LE VOCABULAIRE DU CLIENT ET L'ARTICLE SONT
   * ENSEMBLE.** Le rapprochement automatique a échoué (sinon on ne serait pas
   * en train de choisir), l'utilisateur sait, lui, que « cycliste » veut dire
   * « Homme à vélo » — et cette connaissance disparaissait avec la fermeture
   * du dialogue. Le devis suivant, chez lui ou chez un collègue, repartait de
   * zéro.
   *
   * Un ou deux mots restants : c'est un synonyme, on l'inscrit sans rien
   * demander (avec de quoi revenir en arrière). Au-delà, c'est une phrase de
   * circonstance : on la propose. Voir `produitTags.ts`.
   */
  const choisirArticle = useCallback((
    i: number,
    ligne: { reference?: string; description?: string },
    id: string,
  ) => {
    setChoixProduit(prev => ({ ...prev, [i]: id }));
    const demande = texteDemande(ligne, i);
    if (!id) {
      /* Vider le choix : la demande n'a plus d'article désigné, son souvenir
         non plus — sinon il le remettrait à la demande suivante. */
      void oublierDemande(demande);
      return;
    }
    const p = produitParId(produits, id);
    if (!p) return;
    /* LA DEMANDE ENTIÈRE SE RETIENT, même quand aucun mot n'est un tag :
       « AK3 700 C2 » n'apprend aucun synonyme, mais la correction doit
       valoir pour la demande suivante identique. Voir `memoireArticles.ts`. */
    void retenirArticle(demande, {
      produitId: p.id, reference: p.referenceOdoo || p.reference, designation: designationProduit(p),
    }).then(erreur => { if (erreur) toast.error('Correction non mémorisée', { description: erreur }); });
    const candidat = tagACandidat(texteDemande(ligne, i), p, tagsDe(p.id), vocabulaireCatalogue(produits));
    if (!candidat) return;

    const { tag, automatique } = candidat;
    if (!automatique) {
      /* ⚠️ **UNE PROPOSITION DE TAG NE DOIT PAS S'ÉVANOUIR.** Elle attendait
         un clic pendant DIX SECONDES, puis disparaissait sans laisser de
         trace — et le tag n'était jamais inscrit. « J'ai déjà tagué mais ce
         n'est pas persistant » : c'est cela, et l'utilisateur n'avait aucun
         moyen de le savoir, le choix de l'article ayant bien été pris en
         compte par ailleurs.

         Mesuré sur « colliers 40x80mm avec visserie » face à « BRIDE 80X40
         SIMPLE FACE P50 » : le résidu fait trois mots — colliers, 40x80mm,
         visserie — donc au-dessus de MOTS_MAX_AUTOMATIQUE, donc proposé. Or
         « collier » EST le mot du client pour une bride : le tag le plus utile
         du lot était justement celui qu'on laissait filer.

         La proposition reste donc à l'écran jusqu'à ce qu'on tranche. Elle ne
         s'inscrit toujours pas toute seule — trois mots peuvent être une
         phrase de circonstance — mais le choix cesse d'être une course. */
      toast(`Retenir « ${tag} » comme tag de ${p.reference} ?`, {
        description: 'Ce mot retrouverait cet article dans la recherche. Jamais affiché dans le devis.',
        duration: Infinity,
        action: { label: 'Retenir', onClick: () => { void ajouterTag(p.id, tag, 'appris'); } },
        cancel: { label: 'Non', onClick: () => {} },
      });
      return;
    }
    void ajouterTag(p.id, tag, 'appris').then(erreur => {
      if (erreur) return;
      toast.success(`Tag retenu : « ${tag} » → ${p.description}`, {
        description: 'Ce mot retrouvera désormais cet article. Jamais affiché dans le devis.',
        action: { label: 'Annuler', onClick: () => { void oublierTag(p.id, tag); } },
      });
    });
  }, [produits, texteDemande, tagsDe]);

  const detectesBase = useMemo(() => {
    const m = new Map<number, RapprochementSysteme>();
    if (!systemes.length || result?.typeDocument === 'offre_prix') return m;
    (result?.lignes || []).forEach((l, i) => {
      const manuel = systemeManuel[i];
      if (manuel === SANS_SYSTEME || manuel === DANS_DOCUMENT) return;
      const r = manuel
        ? systemeImpose(manuel, texteDemande(l, i), systemes)
        : rapprocherSysteme(texteDemande(l, i), systemes);
      if (r) m.set(i, r);
    });
    return m;
  }, [result, systemes, texteDemande, systemeManuel]);

  /**
   * Un composant facultatif est-il retenu ? Le choix de l'écran d'abord ; à
   * défaut, coché si la demande le réclame par son rôle (« avec la silice »),
   * décoché sinon — la fiche le propose, le chantier le décide.
   */
  const optionRetenue = useCallback((i: number, role: string) => (c: { id: string; role: string; libelle: string }) => {
    const choix = optionsSysteme[`${i}:${c.id}`];
    if (choix !== undefined) return choix;
    const l = result?.lignes?.[i];
    if (!l) return false;
    const demande = texteDemande(l, i);
    /* « Bandes de délimitation (jaune) » : le pigment jaune que la fiche dose
       à part est retenu d'office — la teinte est dans la demande. */
    const teinte = teinteDuComposant(c);
    return composantDemande(role, demande) || (!!teinte && teinte === couleurDansTexte(demande));
  }, [optionsSysteme, result, texteDemande]);

  /**
   * LE SYSTÈME NOMMÉ UNE FOIS POUR TOUT LE DOCUMENT.
   *
   * « Merci de chiffrer un système Flowfast 319 Concrete : » puis « Ligne
   * jaune 0,10 m de largeur x 965 ml », « Flèches bleu 3 ml x 1,40 m x 16 » :
   * c'est ainsi qu'on écrit une demande de marquage, et c'est ainsi que le
   * devis Odoo AF037640 a été monté. Aucune ligne ne nomme le système, et
   * chacune partait au rapprochement d'articles — « Ligne jaune » ne trouvait
   * rien, le système ne ressortait pas du tout.
   *
   * Le système se cherche donc dans le document entier, et les lignes qui
   * décrivent un tracé en deviennent les ZONES : une surface chacune, un
   * seul chiffrage pour le chantier (`chiffrerZones`).
   */
  const systemeDocumentBase = useMemo(() => {
    const lignes = result?.lignes || [];
    if (!systemes.length || !lignes.length || result?.typeDocument === 'offre_prix') return null;
    const corps = [texte, result?.notes, ...lignes.map((l, i) => texteDemande(l, i))]
      .filter(Boolean).join('\n');
    const nomme = rapprocherSysteme(corps, systemes);
    if (!nomme) return null;
    const rap = (systemeDocumentManuel && systemeImpose(systemeDocumentManuel, corps, systemes)) || nomme;
    const zones = new Map<number, ZoneDemande>();
    lignes.forEach((l, i) => {
      if (detectesBase.has(i)) return;
      const z = zoneDeDemande(texteDemande(l, i), l.quantite, l.unite, taillesDeLigne(i));
      if (z) zones.set(i, z);
    });
    return zones.size ? { rap, nomme: nomme.nom, zones } : null;
  }, [result, systemes, texte, texteDemande, detectesBase, systemeDocumentManuel, taillesDeLigne]);

  /**
   * LE MARQUAGE SE POSE SUR LE SOL QU'ON VIENT DE COULER (03/12).
   *
   * « Peinture sol atelier 700 m² », « Zones parking 450 m² », puis des
   * hachures jaune/noir et des flèches : le système du document (BC UNI)
   * comptait 1 190,41 m² peints — les 40 m² de marquage prenaient primaire,
   * masse et finition comme s'ils étaient un sol de plus. Quand le document
   * a au moins une vraie surface de sol, ses zones de MARQUAGE (hachures,
   * flèches et pictogrammes, bandes et lignes) se chiffrent d'office en
   * « Marquage sur existant » et sortent de la surface du système. Le
   * sélecteur de la ligne les y ramène (« nouvelle zone du système »).
   */
  const marquagesSurExistant = useMemo(() => {
    const m = new Map<number, RapprochementSysteme>();
    if (!systemeDocumentBase) return m;
    const estMarquage = (z: ZoneDemande) => !!(z.hachure || z.signaletique || z.couleurParDefaut || z.bande);
    const zones = [...systemeDocumentBase.zones.entries()];
    if (!zones.some(([, z]) => !estMarquage(z))) return m;
    /* Le marquage de la gamme du sol d'abord (03/12) : sur un Flowcoat SF41,
       le « Marquage sur existant Flowcoat SF41 filmogène » — même code
       (SF41, 319…) dans le nom ; sinon le 319 Concrete, le défaut. */
    const marquages = systemes.filter(sy => /^marquage sur existant /i.test(sy.nom));
    const codesSol = (systemeDocumentBase.rap.retenu?.nom ?? '').match(/\b[a-z]*\d+[a-z0-9]*\b/gi) ?? [];
    const deLaGamme = (sy: Systeme) => codesSol.some(code => new RegExp(`\\b${code}\\b`, 'i').test(sy.nom));
    const marquage = marquages.find(sy => deLaGamme(sy) && /concrete/i.test(sy.nom))
      ?? marquages.find(deLaGamme)
      ?? marquages.find(sy => /concrete/i.test(sy.nom))
      ?? marquages[0];
    if (!marquage) return m;
    for (const [i, z] of zones) {
      if (!estMarquage(z) || systemeManuel[i] !== undefined) continue;
      const l = result?.lignes?.[i];
      const r = l ? systemeImpose(marquage.nom, texteDemande(l, i), systemes) : null;
      if (r) m.set(i, r);
    }
    return m;
  }, [systemeDocumentBase, systemes, systemeManuel, result, texteDemande]);

  const systemesDetectes = useMemo(() => {
    if (!marquagesSurExistant.size) return detectesBase;
    return new Map([...detectesBase, ...marquagesSurExistant]);
  }, [detectesBase, marquagesSurExistant]);

  const systemeDocument = useMemo(() => {
    if (!systemeDocumentBase || !marquagesSurExistant.size) return systemeDocumentBase;
    const zones = new Map([...systemeDocumentBase.zones].filter(([i]) => !marquagesSurExistant.has(i)));
    return zones.size ? { ...systemeDocumentBase, zones } : null;
  }, [systemeDocumentBase, marquagesSurExistant]);

  /** La ligne est chiffrée par un système — le sien, ou celui du document. */
  const estLigneSysteme = useCallback(
    (i: number) => systemesDetectes.has(i) || !!systemeDocument?.zones.has(i),
    [systemesDetectes, systemeDocument]);

  /** La variante retenue pour le système du document. */
  const systemeDuDocument = useMemo((): Systeme | undefined => {
    if (!systemeDocument) return undefined;
    const { rap } = systemeDocument;
    return (varianteDocument && rap.variantes.find(v => v.id === varianteDocument)) || rap.retenu;
  }, [systemeDocument, varianteDocument]);

  /** Les zones, surface et libellé corrigés à la main compris. */
  const zonesDocument = useMemo((): ZoneSysteme[] => {
    if (!systemeDocument) return [];
    return [...systemeDocument.zones.entries()].flatMap(([i, z]): ZoneSysteme[] => {
      const l = result?.lignes?.[i];
      const zone: ZoneSysteme = {
        id: String(i),
        libelle: libelleManuel[i] || l?.description || l?.reference || `zone ${i + 1}`,
        surfaceM2: surfaceSysteme[i] ?? z.surfaceM2,
        bande: z.bande,
        couleur: couleurZone[i] ?? z.couleur,
      };
      /* Hachures jaune/noir : deux teintes, posées au choix (`zonesDeHachure`). */
      return z.hachure ? zonesDeHachure(zone, z.hachure, modeHachure[i] ?? 'superpose') : [zone];
    });
  }, [systemeDocument, result, libelleManuel, surfaceSysteme, modeHachure, couleurZone]);

  /**
   * Lignes qui nomment un système que la base ne connaît pas.
   *
   * « Flowfast 319 Concrete » est arrivé dans le dossier des fiches avant
   * d'arriver en base : la ligne se chiffrait alors comme un article. On relit
   * la table une fois — un collègue a pu l'ajouter depuis l'ouverture — puis
   * `SystemeIntrouvable` cherche la fiche dans le dossier.
   */
  const systemesManquants = useMemo(() => {
    const s = new Set<number>();
    (result?.lignes || []).forEach((l, i) => {
      if (!estLigneSysteme(i) && ressembleASysteme(texteDemande(l, i), systemes)) s.add(i);
    });
    return s;
  }, [result, systemes, estLigneSysteme, texteDemande]);

  const baseRelue = useRef<unknown>(null);
  useEffect(() => {
    if (!systemesManquants.size || baseRelue.current === result) return;
    baseRelue.current = result;
    void rechargerSystemes();
  }, [systemesManquants, result, rechargerSystemes]);

  const rapprochements = useMemo(() => {
    const m = new Map<number, ReturnType<typeof rapprocherArticle>>();
    /* Une offre de prix porte ses références : elle se compare, elle ne se
       rapproche pas — 631 lignes contre 22 700 articles figeraient l'écran. */
    if (result?.typeDocument === 'offre_prix') return m;
    (result?.lignes || []).forEach((l, i) => {
      /* Une ligne système ne cherche pas d'article : la balayer contre les
         22 634 références ne produirait qu'un faux candidat à écarter. */
      if (estLigneSysteme(i)) return;
      /* Une ligne de plan Kadri porte une référence de grille, calculée :
         la rapprocher par ressemblance du catalogue local ne ramènerait
         qu'un voisin. Elle se résout chez Odoo, par code exact. */
      if (planKadri) return;
      /* Un panneau du plan sans code : rapproché par ses mots (« panneau
         détecté sur le plan »), il ramènerait n'importe quel panneau. */
      if (estPanneauAVerifier(texteDemande(l, i))) return;
      /* Les mots du client comptent ici aussi : « plot PVC » doit retrouver
         le PLASTOBLOC dès qu'on le lui a appris une fois, sans quoi le tag ne
         servirait qu'à la recherche à la main — c'est-à-dire jamais quand
         l'appli choisit toute seule. */
      m.set(i, rapprocherArticle(texteDemande(l, i), produits, 20, tagsParProduit));
    });
    return m;
  }, [result, produits, estLigneSysteme, texteDemande, tagsParProduit, planKadri]);

  /** Variante retenue pour une ligne : le choix de l'utilisateur, sinon celle
      que l'épaisseur désigne. Rien tant que la variante reste à trancher. */
  const systemeDeLigne = useCallback((i: number): Systeme | undefined => {
    const rap = systemesDetectes.get(i);
    if (!rap) return undefined;
    const choisi = varianteSysteme[i];
    if (choisi) return rap.variantes.find(v => v.id === choisi);
    return rap.retenu;
  }, [systemesDetectes, varianteSysteme]);

  /**
   * DES MÈTRES LINÉAIRES, PAS DES MÈTRES CARRÉS.
   *
   * « 22 ml » de pavés 15×20 : la quantité 22 était prise pour une surface,
   * sept fois trop grande. Quand la demande donne une longueur (unité lue,
   * ou « ml » écrit dans la ligne ou le document) et que la variante a un
   * format, la bande se chiffre sur le plus petit côté : 22 × 0,15 = 3,3 m².
   * Un tracé (« 0,10 m × 965 ml ») ou une surface écrite gardent leur calcul.
   */
  const lineaireDeLigne = useCallback((i: number, quantite?: number | null) => {
    const rap = systemesDetectes.get(i);
    const l = result?.lignes?.[i];
    if (!rap || !l || rap.surfaceM2 != null || rap.trace) return undefined;
    const choisi = varianteSysteme[i];
    const sys = (choisi && rap.variantes.find(v => v.id === choisi)) || rap.retenu;
    const ml = lineaireDeDemande({
      texteLigne: texteDemande(l, i), quantite, unite: l.unite,
      texteDocument: [texte, analyseTexteRef.current].filter(Boolean).join('\n'),
    });
    return ml ? surfaceDepuisLineaire(ml, sys?.variante) : undefined;
  }, [systemesDetectes, result, varianteSysteme, texteDemande, texte]);

  /**
   * La ligne décrit-elle une bande dont la largeur n'est pas écrite ?
   * (`estDemandeDeBande`) — le champ « largeur de bande » s'affiche alors.
   */
  const ligneDeBande = useCallback((i: number) => {
    const rap = systemesDetectes.get(i);
    const l = result?.lignes?.[i];
    if (!rap || !l || rap.trace || rap.surfaceM2 != null) return false;
    /* Des pavés 15×20 au ml : le format donne déjà la largeur. */
    if (lineaireDeLigne(i, l.quantite)) return false;
    return estDemandeDeBande(texteDemande(l, i), l.unite);
  }, [systemesDetectes, result, texteDemande, lineaireDeLigne]);

  /**
   * La bande, une fois sa largeur saisie : longueur × largeur. La longueur
   * est celle que la demande écrit en ml, à défaut la quantité de la ligne.
   */
  const bandeDeLigne = useCallback((i: number, quantite?: number | null) => {
    const largeur = largeurBande[i];
    const l = result?.lignes?.[i];
    if (!largeur || !l || !ligneDeBande(i)) return undefined;
    const ml = lineaireDeDemande({
      texteLigne: texteDemande(l, i), quantite, unite: l.unite,
      texteDocument: [texte, analyseTexteRef.current].filter(Boolean).join('\n'),
    }) ?? (quantite && quantite > 0 ? quantite : undefined);
    return surfaceDeBande(ml, largeur);
  }, [largeurBande, result, ligneDeBande, texteDemande, texte]);

  /**
   * Flèches et piétons comptés sans cote sur une ligne système (03/12) :
   * « 2 flèches + 10 pictogrammes piétons » — 1 m par défaut, taille choisie à
   * l'écran. La quantité n'est pas une surface.
   */
  const signaletiqueDeLigne = useCallback((i: number, quantite?: number | null) => {
    const rap = systemesDetectes.get(i);
    const l = result?.lignes?.[i];
    if (!rap || !l || rap.trace || rap.surfaceM2 != null) return undefined;
    if (/^m\s*(2|²)$/i.test(String(l.unite ?? '').trim())) return undefined;
    return signaletiqueDansTexte(texteDemande(l, i), quantite, taillesDeLigne(i));
  }, [systemesDetectes, result, texteDemande, taillesDeLigne]);

  /** Le calcul de la surface d'une ligne système, à afficher : tracé, bande saisie, ou format. */
  const calculSurfaceDeLigne = useCallback((i: number, quantite?: number | null): string | undefined => {
    if (surfaceSysteme[i] != null) return undefined;
    return systemesDetectes.get(i)?.trace?.calcul
      ?? bandeDeLigne(i, quantite)?.calcul
      ?? signaletiqueDeLigne(i, quantite)?.calcul
      ?? lineaireDeLigne(i, quantite)?.calcul;
  }, [surfaceSysteme, systemesDetectes, bandeDeLigne, signaletiqueDeLigne, lineaireDeLigne]);

  /** Surface chiffrée pour une ligne système, correction manuelle comprise. */
  const surfaceDeLigne = useCallback((i: number, quantite?: number | null) =>
    surfaceSysteme[i]
      ?? bandeDeLigne(i, quantite)?.surfaceM2
      ?? signaletiqueDeLigne(i, quantite)?.surfaceM2
      ?? lineaireDeLigne(i, quantite)?.surfaceM2
      ?? surfaceDeDemande(systemesDetectes.get(i), quantite),
  [surfaceSysteme, systemesDetectes, bandeDeLigne, signaletiqueDeLigne, lineaireDeLigne]);

  /**
   * Les deux teintes d'une ligne système : « hachures jaune/noir », mais aussi
   * « Passages piétons (jaune et noir) » (02/12) — deux couleurs nommées, deux
   * pigments, posés au choix (superposé ou moitié chacun).
   */
  const hachureDeLigne = useCallback((i: number): [string, string] | undefined => {
    const l = result?.lignes?.[i];
    if (!l || !systemesDetectes.has(i)) return undefined;
    const c = couleursDansTexte(texteDemande(l, i));
    return c.length === 2 ? [c[0], c[1]] : undefined;
  }, [result, systemesDetectes, texteDemande]);

  /**
   * LE RAL D'UNE TEINTE DE PIGMENT (02/12), à préciser : celui saisi à l'écran,
   * sinon celui que la demande écrit (autant de RAL que de couleurs, dans
   * l'ordre), sinon le RAL que les devis réalisés emploient pour cette couleur
   * (`ralDeCouleur` : jaune → 1023, noir → 9005). `cle` = la case saisie :
   * « <rang>:<couleur> » pour une ligne, « doc:<zone> » pour une zone du
   * système du document — DEUX ZONES GRISES ONT CHACUNE LEUR RAL (gris clair,
   * gris foncé) : une clé par couleur les liait, modifier l'une changeait
   * l'autre (02/12).
   */
  const ralDeTeinte = useCallback((cle: string, couleur: string, texteLigne?: string): string | undefined => {
    const saisi = ralTeinte[cle];
    if (saisi !== undefined) return /^\d{4}$/.test(saisi) ? saisi : undefined;
    if (texteLigne) {
      const couleurs = couleursDansTexte(texteLigne);
      const rals = ralsNommes(texteLigne);
      const k = couleurs.indexOf(couleur);
      if (k >= 0 && rals.length === couleurs.length) return rals[k];
    }
    return ralDeCouleur(couleur, devis, id => produitParId(produits, id))?.ral
      /* Blanc = RAL 9010 (règle du 29/11, `peintureTeintee.ts`) quand aucun
         devis réalisé ne le dit : flèches et pictogrammes sont blancs. */
      ?? (couleur === 'blanc' ? '9010' : undefined);
  }, [ralTeinte, devis, produits]);

  /** Une bande (≤ 0,15 m) se prépare en petits mélanges, tracé écrit ou largeur saisie. */
  const estBandeEtroite = useCallback((i: number, quantite?: number | null) =>
    !!systemesDetectes.get(i)?.trace?.bande || !!bandeDeLigne(i, quantite)?.bande,
  [systemesDetectes, bandeDeLigne]);

  /**
   * LES KITS SONT PROPOSÉS AUSSI AU-DELÀ DU PLAFOND (03/12) : 100 m² de 319
   * Concrete partaient au kilo — 3 seaux, 20 SNL, 20 pigments — sans dire que
   * ce sont 20 kits de 5 m². Le kit est désormais le chiffrage par défaut ;
   * « au kilo (grand mélange) » reste au choix sur une surface pleine.
   */
  const enKits = useCallback((i: number, quantite?: number | null) =>
    estBandeEtroite(i, quantite) || !auKilo[i],
  [estBandeEtroite, auKilo]);

  /**
   * LES KITS DE CHAQUE TEINTE (03/12), quand le nombre de kits fait le
   * chiffrage : d'office sur des hachures (26 m² de jaune + 13 m² de noir →
   * 2 + 1 kits de 13 m²), sur demande ailleurs. Rien quand une taille de
   * mélange ou le kilo a été choisi.
   */
  const kitsParTeinte = useCallback((i: number, quantite?: number | null) => {
    const fiche = systemeDeLigne(i);
    if (!fiche?.surfaceKitM2 || tailleMelange[i] != null || !enKits(i, quantite)) return undefined;
    const hachure = hachureDeLigne(i);
    if (!hachure && !kitsAuChoix[i]) return undefined;
    const surface = surfaceDeLigne(i, quantite);
    if (!(surface > 0)) return undefined;
    const zones = hachure
      ? zonesDeHachure({ id: 'h', libelle: '', surfaceM2: surface, bande: false }, hachure, modeHachure[i] ?? 'superpose')
      : [{ id: '', libelle: '', surfaceM2: surface, bande: false, couleur: undefined as string | undefined }];
    const defaut = hachure ? kitsParDefautHachure(fiche, zones)
      : { '': Math.max(1, Math.ceil(surface / fiche.surfaceKitM2 - 1e-9)) };
    return zones.map(z => {
      const kits = kitsZone[`${i}:${z.id}`] ?? defaut[z.id] ?? 1;
      return { id: z.id, couleur: z.couleur, surfaceM2: z.surfaceM2, kits, surfaceKitM2: z.surfaceM2 / kits };
    });
  }, [systemeDeLigne, tailleMelange, enKits, hachureDeLigne, kitsAuChoix, surfaceDeLigne, modeHachure, kitsZone]);

  /**
   * Les sachets et contenants dosables du catalogue (charges SNLC, pigments),
   * filtrés une fois : chaque ligne de composant y cherche les siens.
   */
  const catalogueSachets = useMemo(
    () => produits.filter(p => /^(?:SNLC|PIGMENT)/i.test(p.reference ?? '') && (p.poids ?? 0) > 0),
    [produits]);

  /**
   * CHANGER DE CONDITIONNEMENT (03/12) : sur une charge ou un pigment, les
   * autres contenants du catalogue. Un poids qui ne tombe pas sur la dose d'un
   * mélange est un gros contenant que l'applicateur pèse sur place.
   */
  const choixConditionnement = (cle: string, c: SystemeComposant) => {
    const options = conditionnementsPossibles(c, catalogueSachets);
    const choisi = conditionnementChoisi[cle];
    if (options.length < 2 && !choisi) return null;
    const actuel = choisi ?? c.produitId;
    const fr = (n?: number) => String(n ?? '').replace('.', ',');
    return (
      <Select
        value={actuel && options.some(o => o.id === actuel) ? actuel : undefined}
        onValueChange={v => setConditionnementChoisi(pr => {
          const n = { ...pr };
          if (v === '__calcule__') delete n[cle]; else n[cle] = v;
          return n;
        })}
      >
        <SelectTrigger
          className={`h-6 w-auto min-w-[6.5rem] shrink-0 text-[11px] ${choisi ? 'border-primary text-primary' : ''}`}
          title="Changer de conditionnement : un autre sachet du catalogue, ou un gros contenant pesé sur place par l'applicateur"
        >
          <SelectValue placeholder="conditionnement…" />
        </SelectTrigger>
        <SelectContent>
          {options.map(o => (
            <SelectItem key={o.id} value={o.id} className="text-xs">{o.reference} · {fr(o.poids)} kg</SelectItem>
          ))}
          {choisi && (
            <>
              <SelectSeparator />
              <SelectItem value="__calcule__" className="text-xs">revenir au conditionnement calculé</SelectItem>
            </>
          )}
        </SelectContent>
      </Select>
    );
  };

  /**
   * Le système d'une ligne, décliné sur sa surface.
   *
   * Le poids du contenant vient de l'article du catalogue : c'est lui qui
   * convertit 135 kg de résine en huit seaux de 19 kg. Un composant sans
   * article rattaché reste en kilogrammes — on ne devine pas un
   * conditionnement.
   */
  const lignesSystemeDe = useCallback((i: number, quantite?: number | null): LigneSysteme[] => {
    const fiche = systemeDeLigne(i);
    if (!fiche) return [];
    /* UN AUTRE MÉLANGE QUE CELUI DE LA FICHE (40, 20, 10, 2, 1 ou 0,5 m²) :
       plus ou moins de mélanges, et un sachet dosé par mélange
       (`sachetsParMelange`) — SNLC10 pour 40 m², SNLC1 pour les 5 m² de la fiche. */
    const taille = tailleMelange[i];
    const autreTaille = !!taille && !!fiche.surfaceKitM2 && taille !== fiche.surfaceKitM2;
    const sys: Systeme = autreTaille ? { ...fiche, surfaceKitM2: taille } : fiche;
    /* Chaque pigment porte sa couleur : celle de son rôle (« pigment jaune »),
       sinon celle que la ligne nomme — c'est elle qui choisit le RAL. */
    const couleurLigne = (result?.lignes?.[i] ? couleurDansTexte(texteDemande(result.lignes[i], i)) : undefined)
      /* Flèches et pictogrammes sans couleur écrite : blanc (règle du 03/12). */
      ?? (signaletiqueDeLigne(i, quantite) ? 'blanc' : undefined);
    /* Le nombre de kits choisi teinte par teinte, s'il fait le chiffrage. */
    const parTeinte = kitsParTeinte(i, quantite);
    const finir = (lignes: LigneSysteme[]) => (sys.surfaceKitM2 && !parTeinte ? sachetsParMelange(lignes, sys.surfaceKitM2, catalogueSachets) : lignes)
      .filter(ls => !composantsRetires[`${i}:${ls.composant.id}`])
      /* Un autre conditionnement choisi à l'écran : sachet ou gros contenant pesé sur place. */
      .map(ls => {
        const id = conditionnementChoisi[`${i}:${ls.composant.id}`];
        const article = id ? catalogueSachets.find(a => a.id === id) : undefined;
        return article ? imposerConditionnement(ls, article, sys.surfaceKitM2) : ls;
      })
      .map(ls => (ls.couleur || !estPigment(ls.composant) ? ls
        : { ...ls, ...((teinteDuComposant(ls.composant) ?? couleurLigne) ? { couleur: teinteDuComposant(ls.composant) ?? couleurLigne } : {}) }));
    const retenus = new Set(
      sys.composants
        .filter(c => !c.obligatoire && optionRetenue(i, c.role)(c))
        .map(c => c.id),
    );
    /* Le pigment de teinte retenu remplace les pigments standards, comme dans
       `chiffrerZones` : les deux partaient, et le standard se mettait à zéro
       à la main. */
    const poidsParProduit = (produitId?: string) => {
      if (!produitId) return undefined;
      const p = produitParId(produits, produitId);
      return p?.poids && p.poids > 0 ? p.poids : undefined;
    };
    /* HACHURES JAUNE/NOIR sur la ligne : deux teintes, posées au choix — la
       1re partout et la 2de par-dessus sur la moitié, ou moitié chacune. */
    const hachure = hachureDeLigne(i);
    if (hachure) {
      return finir(lignesDeHachure(sys, surfaceDeLigne(i, quantite), hachure, modeHachure[i] ?? 'superpose', {
        conditionnelsRetenus: retenus, poidsParProduit, bande: enKits(i, quantite),
        ...(parTeinte ? { kitsParZone: Object.fromEntries(parTeinte.map(z => [z.id, z.kits])) } : {}),
      }));
    }
    const specifique = sys.composants.find(c => retenus.has(c.id) && teinteDuComposant(c));
    return finir(declinerSysteme({ ...sys, composants: composantsPourTeinte(sys.composants, specifique) }, surfaceDeLigne(i, quantite), {
      conditionnelsRetenus: retenus,
      /* Une bande de 0,10 m se trace en petits mélanges, quelle que soit sa
         longueur : un mélange de 20 kg prend avant d'être posé. */
      bande: enKits(i, quantite),
      poidsParProduit,
      ...(parTeinte ? { nombreKits: parTeinte[0].kits } : {}),
    }));
  }, [systemeDeLigne, surfaceDeLigne, optionRetenue, produits, enKits, hachureDeLigne, modeHachure, tailleMelange, result, texteDemande, kitsParTeinte, composantsRetires, signaletiqueDeLigne, catalogueSachets, conditionnementChoisi]);

  /** La taille de mélange retenue pour une ligne, en m² : la sienne, sinon celle de la fiche. */
  const tailleMelangeDe = useCallback((i: number): number | undefined => {
    const fiche = systemeDeLigne(i);
    const t = tailleMelange[i];
    return t && fiche?.surfaceKitM2 ? t : fiche?.surfaceKitM2;
  }, [systemeDeLigne, tailleMelange]);

  /**
   * Quantité commandée pour un composant : des contenants entiers quand le
   * catalogue en donne le poids, des kilogrammes sinon.
   *
   * Un seul point de vérité — l'écran et le devis doivent afficher le même
   * nombre, faute de quoi on chiffre à l'écran et on commande autre chose.
   */
  const quantiteComposant = useCallback((i: number, ls: LigneSysteme) =>
    quantiteManuelle[`d${i}:${ls.composant.id}`]
      ?? ls.contenants
      ?? Math.round(ls.quantiteKg * 100) / 100,
  [quantiteManuelle]);

  /**
   * LA PRÉCISION DU CLIENT SOUS LES PAVÉS.
   *
   * « Pavé rustique 15×20 jaune clair » : le système chiffre « m² Pavés
   * préfabriqués à coller 15x20 », qui ne dit ni l'aspect ni la teinte. Une
   * ligne de texte les reprend sous le premier composant vendu au m² —
   * « Pavé rustique couleur Jaune clair » — modifiable à l'écran, vide si la
   * demande ne précise rien.
   */
  const noteDeSysteme = useCallback((i: number, sys?: Systeme): string => {
    if (noteSysteme[i] !== undefined) return noteSysteme[i];
    const surface = sys?.composants.find(c => c.unite === 'm2');
    const l = result?.lignes?.[i];
    if (!surface || !l) return '';
    const sujet = (surface.libelle.split(/\s+/)[0] || '').replace(/s$/i, '');
    return precisionDemande(texteDemande(l, i), sujet) ?? '';
  }, [noteSysteme, result, texteDemande]);

  /* Les kits du catalogue, pour la comparaison d'une commande reçue : 22 000 articles
     à ne parcourir qu'une fois, et seulement si le document en est une. */
  const typeCommandeRecue = isFournisseurDoc(result?.typeDocument);
  const kitsCatalogue = useMemo(
    () => (typeCommandeRecue ? kitsDuCatalogue(produits) : []),
    [typeCommandeRecue, produits],
  );

  const candidatsPour = useCallback(
    (i: number) => rapprochements.get(i)?.candidats ?? [],
    [rapprochements],
  );

  /**
   * Article retenu pour une ligne : le choix de l'utilisateur, sinon celui que
   * le rapprochement juge sûr. Quand il ne l'est pas, on ne retient rien : une
   * ligne vide se remarque, un mauvais article chiffré avec assurance non.
   */
  /**
   * Texte envoyé à Odoo pour une ligne, et clé des résultats reçus.
   *
   * Un panneau se décline en centaines de variantes : Odoo nomme la nôtre
   * « B14#30km/h.650.C2.BTR.IS.BRUT ». Chercher « B14 30 » ramène les premières
   * par ordre alphabétique — des 450, des 850 — et jamais celle qu'on veut. La
   * dimension et la classe figurent dans la référence : on les y ajoute, tirées
   * de la gamme et de la classe choisies à l'écran. C'est ce qui relie la
   * grille tarifaire au catalogue Odoo.
   *
   * Une seule fonction pour l'envoi et pour la lecture : deux calculs séparés
   * finiraient par diverger, et les résultats deviendraient introuvables.
   */
  /**
   * Panneau sous lequel se pose le panonceau de la ligne i.
   *
   * Un panonceau n'a pas de taille propre : elle se déduit de la gamme du
   * panneau qu'il accompagne. Les clients écrivent le panneau puis son
   * panonceau, on remonte donc les lignes précédentes jusqu'au premier
   * panneau véritable.
   */
  const porteurDeLigne = useCallback((i: number): string | null => {
    for (let k = i - 1; k >= 0; k--) {
      const lk = (result?.lignes ?? [])[k];
      const ck = codeDansTexte(normaliserCodes(
        [lk?.reference, lk?.description].filter(Boolean).join(' ')));
      const fk = ck && formeDeCode(ck.code);
      if (fk && fk !== FORME_PANONCEAU) return ck!.code;
    }
    return null;
  }, [result]);

  /**
   * Niveau de remise appliqué : celui qu'on force, sinon celui du contrat,
   * sinon R4.
   *
   * Il était recalculé à six endroits par le même appel ; en forcer un seul
   * aurait laissé les cinq autres sur l'ancienne valeur. Un seul point de
   * vérité, dont tout le reste dépend.
   *
   * ⚠️ **LE NIVEAU EST DANS LE NOM DU CONTRAT-CADRE, PAS DANS CELUI DE LA
   * LISTE DE PRIX.** On lisait `contratOdoo.contrat`, qui est la liste
   * (« AGILIS / NGE (ISO-STI) (EUR) ») : elle ne porte jamais de R, la
   * lecture échouait donc toujours et R4 tombait par défaut. Le contrat,
   * lui, l'annonce — « CCI10031 CONTRAT CADRE AGILIS 2026 **R4** & PAL ».
   * Chez AGILIS les deux voies donnent R4, l'une par lecture et l'autre par
   * hasard ; chez un client en R2 seul le contrat le dit, et le devis
   * partait 15 points trop bas. La liste reste consultée en dernier recours,
   * certaines en portant un.
   */
  const niveauRemise = useMemo(
    () => niveauForce
      || niveauDepuisContrat(contratOdoo?.cadre)
      || niveauDepuisContrat(contratOdoo?.contrat)
      /* Le niveau de la fiche client (onglet Tarifs) passe après ce qu'Odoo
         annonce, mais avant le R4 par défaut, qui n'est qu'une supposition. */
      || clients.find(c => c.id === creerDevisClientId)?.niveauTarif
      || 'R4',
    [niveauForce, contratOdoo, clients, creerDevisClientId],
  );

  /**
   * L'ENSEMBLE QUE FORME UN PANNEAU DE POLICE — et rien qu'un seul calcul.
   *
   * Un panneau ne se pose pas seul : il porte souvent un panonceau, il tient
   * sur un support, et il s'y fixe par des brides. Ces trois-là se chiffraient
   * à l'affichage et n'allaient nulle part — le devis créé ne portait que le
   * panneau, et le mât se ressaisissait à la main. Ils sont désormais des
   * OPTIONS : l'écran les montre ligne à ligne, on coche ce qu'on retient, et
   * ce qui est coché part au devis. L'affichage et la création du devis lisent
   * donc la même fonction, faute de quoi l'un montrerait un prix que l'autre
   * ne facturerait pas.
   *
   * ⚠️ **LA HAUTEUR SOUS PANNEAU N'EST PAS TOUJOURS 2,10 m.** Les chevrons
   * B21 et les balises J5 se posent bas : la règle par défaut y devient la
   * hauteur du panneau lui-même — un B21a de 650 se pose à 650 mm — et reste
   * modifiable. Voir `estPoseBasse`.
   */
  const ensembleDeLigne = useCallback((i: number): {
    code: string;
    panneau: Chiffre;
    /**
     * Le panonceau que le client DEMANDE, jamais un panonceau proposé. Il
     * compte toujours pour la hauteur du mât et le nombre de brides.
     */
    panonceau: Chiffre | null;
    /**
     * Vrai quand il est écrit sur la ligne du panneau (« AB3a+M9c ») : il n'a
     * alors pas d'autre ligne au devis, et part avec l'ensemble. Faux quand il
     * a sa propre ligne à la suite — il n'est alors pas refacturé.
     */
    panonceauSurLaLigne: boolean;
    /** Code du panonceau demandé (« M9C »), pour le nommer au devis. */
    codePanonceau: string | null;
    hauteurPanneau: number;
    hauteurLibre: number;
    poseBasse: boolean;
    support: Support | null;
    fixations: Fixations;
  } | null => {
    const l = (result?.lignes ?? [])[i];
    if (!l) return null;
    /* « DF50.1900.250.C1… » porte un « C1 » que `codeDansTexte` prendrait
       pour un panneau carré : un directionnel n'est pas un ensemble de
       police, son mât et ses fixations sont ceux du plan. */
    if (planKadri) return null;
    const trouve = codeDansTexte(texteDemande(l, i));
    if (!trouve) return null;
    /* Les panneaux d'agglomération et les panonceaux ont leur propre encart :
       les uns ne se dimensionnent pas d'après un tarif, les autres sont
       eux-mêmes le porté d'un ensemble. */
    if (typeAgglomeration(trouve.code)) return null;
    const forme = formeDeCode(trouve.code);
    if (!forme || forme === FORME_PANONCEAU) return null;

    const opts = { taille: gammePanneau, classe: classePanneau, niveau: niveauRemise };
    const panneau = prixPanneau(trouve.code, opts);
    if (!panneau) return null;

    /* ⚠️ ON NE PROPOSE PAS UN PANONCEAU QUE PERSONNE N'A DEMANDÉ.
       Un M9z partait d'office sous chaque panneau. Il ne se contentait pas de
       s'afficher : il allongeait le mât de sa hauteur et ajoutait un rail,
       donc une bride. Un « AB4 STOP » seul sortait ainsi avec un mât de
       3,50 m et trois colliers là où l'ensemble n'en demande que deux.
       Le panonceau n'existe donc QUE si le client en nomme un, et il le fait
       de deux façons :
       - SUR LA MÊME LIGNE — « AB3a+M9c Cédez le passage ». La ligne ne
         désigne que le panneau : le panonceau n'a nulle part ailleurs où
         partir, il est donc facturé ici, d'office puisqu'il est demandé ;
       - À LA LIGNE SUIVANTE. Il y a déjà sa ligne au devis : le reprendre ici
         le facturerait deux fois.
       Dans les deux cas il compte dans la hauteur portée et dans les brides :
       il est sur le même mât. */
    const surLaLigne = panonceauDansTexte(texteDemande(l, i), trouve.code);
    const suivante = (result?.lignes ?? [])[i + 1];
    const cSuiv = !surLaLigne && suivante
      ? codeDansTexte(texteDemande(suivante, i + 1)) : null;
    const demande = surLaLigne
      ?? (cSuiv && formeDeCode(cSuiv.code) === FORME_PANONCEAU
        ? { code: cSuiv.code, mention: suivante?.description || '' }
        : null);
    const codePano = demande?.code ?? null;
    const panonceau = demande
      ? panonceauPour(demande.code, trouve.code, { ...opts, mention: demande.mention })
      : null;
    const panonceauSurLaLigne = !!surLaLigne && !!panonceau;

    const hauteurPanneau = hauteurDeDimension(panneau.dimension);
    const poseBasse = estPoseBasse(trouve.code);
    const hauteurLibre = hauteurSousPanneau[`d${i}`]
      ?? (poseBasse ? hauteurPanneau : POSE.hauteurLibre);

    /* ⚠️ DÉCOCHÉ, LE CLIENT N'EN VEUT PAS DU TOUT. Le panonceau demandé sur la
       ligne et décoché ne se pose pas : il sort du mât et des brides comme du
       devis, sans quoi on facturerait un mât trop long et un collier de trop
       pour un panonceau qui n'existe pas. Celui de la ligne suivante n'a pas
       de case : il est posé. */
    const panonceauPose = !!panonceau
      && (!panonceauSurLaLigne || (optionsEnsemble[`d${i}:pano`] ?? true));

    const portes = [hauteurPanneau];
    if (panonceau && panonceauPose) portes.push(hauteurDeDimension(panonceau.dimension));
    const support = supportPour(portes, {
      niveau: niveauRemise, hauteurLibre, section: sectionSupport,
    });

    /* Une fixation par rail, et le nombre de rails se LIT dans la table du
       catalogue. Le code et la cote suffisent à l'y retrouver. */
    const elements = [{ texte: `${trouve.code} ${panneau.dimension}`, quantite: 1 }];
    if (panonceau && codePano && panonceauPose) {
      elements.push({ texte: `${codePano} ${panonceau.dimension}`, quantite: 1 });
    }
    const fixations = fixationsPour(elements, {
      niveau: niveauRemise, section: sectionSupport,
    });

    return {
      code: trouve.code, panneau, panonceau, panonceauSurLaLigne, codePanonceau: codePano,
      hauteurPanneau, hauteurLibre, poseBasse, support, fixations,
    };
  }, [result, texteDemande, gammePanneau, classePanneau, niveauRemise,
    sectionSupport, hauteurSousPanneau, optionsEnsemble, planKadri]);

  /**
   * LES COLLIERS P50 D'UN PANNEAU D'AGGLOMÉRATION.
   *
   * Un EB10 / EB20 est un panneau DIRECTIONNEL Lapérouse P50 : il part en
   * DR50 et se fixe comme lui — un collier (ou une bride) simple face P50 par
   * rail et par support, les rails lus dans la table Lapérouse
   * (`fixationsP50`), la référence d'après la section du support choisie pour
   * l'affaire. Il n'est pas un ensemble de police (`ensembleDeLigne` l'écarte) :
   * il partait donc sans rien pour le fixer.
   *
   * `null` sans format — le nom n'est pas saisi. Coché par défaut (clé
   * « d<i>:colliers » absente) : un panneau se livre avec ses fixations.
   * Prix de la grille du niveau affiché ; R0 n'en a pas, la ligne part alors
   * sans prix plutôt qu'à un prix déduit.
   */
  const colliersAgglo = useCallback((i: number) => {
    if (planKadri) return null;
    const l = (result?.lignes ?? [])[i];
    if (!l) return null;
    const texte = texteDemande(l, i);
    const trouve = codeDansTexte(texte);
    const type = trouve ? typeAgglomeration(trouve.code) : null;
    if (!trouve || !type) return null;
    const cle = `d${i}`;
    const nom = nomAgglo[cle] ?? nomAgglomerationDansTexte(texte, trouve.code) ?? '';
    const p = nom.trim() ? dimensionnerAgglomerationAuto(nom, {
      type, hc: hcAgglo[cle] ?? HC_AGGLO_DEFAUT, mention: mentionAgglo[cle],
    }) : null;
    if (!p) return null;
    const supports = supportsAgglo[cle] ?? 1;
    const f = fixationsP50(p.hauteur, supports, sectionSupport);
    const prix = niveauRemise === 'R0' ? null
      : grillesNiveau[niveauRemise]?.get(f.reference)?.prix ?? null;
    return { ...f, supports, hauteur: p.hauteur, prix, coche: optionsEnsemble[`${cle}:colliers`] ?? true };
  }, [planKadri, result, texteDemande, nomAgglo, hcAgglo, mentionAgglo, supportsAgglo,
    sectionSupport, niveauRemise, grillesNiveau, optionsEnsemble]);

  /** Les lignes d'agglomération dont le format est connu. */
  const lignesAgglo = useMemo(
    () => (result?.lignes ?? []).map((_, i) => i).filter(i => !!colliersAgglo(i)),
    [result, colliersAgglo],
  );

  /** Les lignes de demande qui forment un ensemble de police. */
  const lignesEnsemble = useMemo(
    () => (result?.lignes ?? []).map((_, i) => i).filter(i => !!ensembleDeLigne(i)),
    [result, ensembleDeLigne],
  );

  /**
   * Ce qu'une option coche ou décoche, pour une ligne ou pour toutes.
   *
   * Le sélecteur général du devis appelle le même chemin que la case d'une
   * ligne : sans quoi « tous les supports » et la case d'à côté finiraient par
   * ne plus dire la même chose.
   */
  const cocherOption = useCallback(
    (option: 'pano' | 'support' | 'fixations', valeur: boolean, lignes?: number[]) => {
      const cibles = lignes ?? lignesEnsemble;
      setOptionsEnsemble(prev => {
        const suite = { ...prev };
        for (const i of cibles) suite[`d${i}:${option}`] = valeur;
        return suite;
      });
    }, [lignesEnsemble]);

  /** Vrai quand TOUTES les lignes de police portent l'option. */
  const optionPartout = useCallback(
    (option: 'support' | 'fixations') =>
      lignesEnsemble.length > 0
      && lignesEnsemble.every(i => !!optionsEnsemble[`d${i}:${option}`]),
    [lignesEnsemble, optionsEnsemble]);

  /** Ce que pèsent les accessoires cochés d'une ligne — le total les compte. */
  const totalOptionsDe = useCallback((i: number, quantite: number) => {
    const eb = colliersAgglo(i);
    if (eb) {
      return eb.coche && eb.nombre != null && eb.prix != null ? eb.nombre * eb.prix * quantite : 0;
    }
    const ens = ensembleDeLigne(i);
    if (!ens) return 0;
    let t = 0;
    /* Demandé sur la ligne du panneau : coché tant qu'on ne l'a pas décoché. */
    if (ens.panonceauSurLaLigne && ens.panonceau && (optionsEnsemble[`d${i}:pano`] ?? true)) {
      t += ens.panonceau.prix;
    }
    if (optionsEnsemble[`d${i}:support`] && ens.support) t += ens.support.prix;
    if (optionsEnsemble[`d${i}:fixations`] && ens.fixations.prix != null) {
      t += ens.fixations.prix;
    }
    return t * quantite;
  }, [ensembleDeLigne, optionsEnsemble, colliersAgglo]);

  const texteRechercheOdoo = useCallback((
    l: { reference?: string; description?: string },
    i: number,
  ) => {
    /* Ligne de plan : sa référence ; à défaut, ce qu'on sait nommer
       (« URVILLE 1900 250 C1 »), sinon rien — une désignation cherchée par
       mots ramènerait un article voisin. */
    if (planKadri) return lignesPlan[i]?.recherche || String(l.reference || '').trim();
    const brut = texteDemande(l, i);
    const trouve = codeDansTexte(brut);
    /* La CLASSE part avec la demande même quand la ligne ne porte aucun code
       IISR reconnu.
       
       Elle n'était ajoutée que dans les branches ci-dessous, c'est-à-dire
       uniquement pour les codes que `codeDansTexte` sait lire — A, B, C, EB,
       M… La gamme temporaire n'en fait pas partie : « panneaux AK5 en
       1000 mm » ne rendait aucun code, donc aucune classe, et Odoo recevait
       une demande muette sur ce point. Il répondait alors avec les cinq
       variantes AK5 mélangées, C1 comme C2, et la première venue était
       retenue — un C1 à 41,31 € pour une demande de classe 2 à 56,84 €.
       
       Sur les lignes où la classe n'a aucun sens — un PLASTOBLOC, une bride —
       le mot ne correspond à rien : la recherche le lâche au relâchement, et
       le classement ne pénalise que les articles portant une classe
       DIFFÉRENTE, jamais ceux qui n'en portent pas. */
    if (!trouve) return `${brut} C${classePanneau}`;

    /* Un panneau d'agglomération est facturé comme un rectangle : le devis de
       référence porte « DR50.1300.400.C2… » pour ses EB10 et EB20. C'est donc
       la DIMENSION calculée qu'il faut envoyer chercher, pas le code EB, qui
       ne figure nulle part dans le catalogue Odoo. Sans le nom, on ne peut
       rien dimensionner : on s'en tient au texte brut. */
    const typeEB = typeAgglomeration(trouve.code);
    if (typeEB) {
      const cle = `d${i}`;
      const nom = nomAgglo[cle] ?? nomAgglomerationDansTexte(brut, trouve.code) ?? '';
      const p = nom.trim() ? dimensionnerAgglomerationAuto(nom, {
        type: typeEB,
        hc: hcAgglo[cle] ?? HC_AGGLO_DEFAUT,
        mention: mentionAgglo[cle],
      }) : null;
      return p ? `DR ${p.largeur} ${p.hauteur} C${classePanneau}` : brut;
    }

    /* LA GAMME CHANTIER GARDE SA CLASSE.
     *
     * Elle se reconnaît maintenant — mais elle n'a pas de forme, faute de
     * grille locale. Or la sortie « pas de forme » ci-dessous rend le texte
     * BRUT, sans le `C${classe}`. Tant qu'AK3 n'était reconnu par personne,
     * la ligne partait par le chemin « aucun code » quelques lignes plus
     * haut, qui lui, ajoute la classe. La reconnaître sans traiter ce cas
     * l'aurait donc privée de sa classe et fait retomber Odoo sur la
     * première variante venue — un C1 pour une demande de C2, l'écart que le
     * commentaire du haut décrit déjà.
     *
     * Odoo la chiffre seul, et il a besoin de la classe pour cela. */
    if (estCodeChantier(trouve.code)) return `${brut} C${classePanneau}`;

    const forme = formeDeCode(trouve.code);
    if (!forme) return brut;

    /* Un panonceau se dimensionne d'après le panneau qu'il accompagne : sous
       un A de gamme P, un M9z d'une ligne fait 700x200. Sans cette dimension,
       « M9z rappel » ramenait les M9Z de toutes les tailles — 350x150,
       1200x400… — et jamais celui du devis. La règle est la même que celle
       qui affiche le panonceau à l'écran : on la réutilise plutôt que de la
       réinventer, pour que l'article proposé soit celui qui est chiffré. */
    if (forme === FORME_PANONCEAU) {
      const porteur = porteurDeLigne(i);
      if (!porteur) return brut;
      const p = panonceauPour(trouve.code, porteur, {
        taille: gammePanneau, classe: classePanneau,
        niveau: niveauRemise,
        mention: l.description || '',
      });
      /* « 700x200 » → « 700 200 » : la recherche Odoo travaille par mots, et
         la référence les porte comme deux segments distincts. */
      const dims = p?.dimension.match(/\d+/g);
      if (!dims?.length) return brut;
      return `${brut} ${dims.join(' ')} C${classePanneau}`;
    }

    const pan = prixPanneau(trouve.code, {
      taille: gammePanneau, classe: classePanneau,
      niveau: niveauRemise,
    });
    const mm = pan?.dimension.match(/(\d+)/)?.[1];
    /* « AB3a+M9c Cédez le passage » : le panonceau accolé n'est pas le
       panneau. L'envoyer avec lui brouillait la recherche — aucun AB3A
       n'était retenu, et la ligne partait en négoce. Le panneau se cherche
       seul ; le panonceau reçoit sa propre référence au devis. */
    const accole = panonceauDansTexte(brut, trouve.code);
    const haut = brut.toUpperCase();
    const coupe = accole
      ? haut.indexOf(accole.code, haut.indexOf(trouve.code) + trouve.code.length)
      : -1;
    const panneauSeul = coupe > 0 ? brut.slice(0, coupe).replace(/[\s+&,/-]+$/, '') : brut;
    return `${panneauSeul}${mm ? ` ${mm}` : ''} C${classePanneau}`;
  }, [gammePanneau, classePanneau, contratOdoo, niveauRemise, porteurDeLigne, nomAgglo, hcAgglo, mentionAgglo,
      texteDemande, planKadri, lignesPlan]);

  /** Articles par code de référence (AB3A → AB3A.*), IS et SO confondus. */
  const produitsParCode = useMemo(() => {
    const m = new Map<string, typeof produits>();
    for (const p of produits) {
      const code = (p.reference || '').split('.')[0].trim().toUpperCase();
      if (!code) continue;
      const l = m.get(code);
      if (l) l.push(p); else m.set(code, [p]);
    }
    return m;
  }, [produits]);

  /* ⚠️ **L'ARTICLE RETENU D'OFFICE OBÉIT À LA CLASSE ET À LA GAMME DE
     L'ÉCRAN, ISOSIGN D'ABORD.** Un tag appris sur un C1 (« cédez passage »
     → AB3A.700.C1) retenait ce C1 sur la demande suivante, Classe 2 à
     l'écran : les règles métier ne s'appliquaient qu'aux propositions Odoo.
     Voir `varianteSelonDemande`. Un choix fait à la main n'est jamais
     corrigé. */
  /**
   * LA CORRECTION DÉJÀ FAITE SUR LA MÊME DEMANDE.
   *
   * Le commercial a corrigé l'article de « panneau AK3 » au devis d'avant :
   * la même demande retient d'office l'article qu'il a choisi, avant tout
   * rapprochement. Ni ligne système (chiffrée par ses composants) ni ligne de
   * plan (résolue par sa référence de grille). Voir `memoireArticles.ts`.
   */
  const memoireDeLigne = useMemo(() => {
    const m = new Map<number, MemoireArticle>();
    if (planKadri) return m;
    (result?.lignes || []).forEach((l, i) => {
      if (estLigneSysteme(i)) return;
      const s = souvenir(texteDemande(l, i));
      if (s && !estDemandeRetiree(s)) m.set(i, s);
    });
    return m;
  }, [result, souvenir, texteDemande, estLigneSysteme, planKadri]);

  /** La ligne part-elle au devis ? Le choix de l'écran, sinon la mémoire. */
  const ligneRetiree = useCallback((i: number): boolean => {
    const ecran = retraitLigne[i];
    if (ecran != null) return ecran;
    const l = result?.lignes?.[i];
    return !!l && !planKadri && estDemandeRetiree(souvenir(texteDemande(l, i)));
  }, [retraitLigne, result, planKadri, souvenir, texteDemande]);

  /**
   * TOUTES LES LIGNES DANS LE MÊME SYSTÈME (04/12) : le système de la ligne
   * `i` — et sa variante si elle est choisie — est imposé à chaque ligne
   * de la demande qui part au devis (une ligne retirée n'est pas touchée).
   * Chaque ligne garde son sélecteur pour revenir en arrière.
   */
  const appliquerSystemeATout = useCallback((i: number, nom: string) => {
    const n = result?.lignes?.length ?? 0;
    const cibles = Array.from({ length: n }, (_, k) => k).filter(k => k === i || !ligneRetiree(k));
    /* La variante EFFECTIVE de la ligne (choisie, ou lue dans son texte) :
       une autre ligne sans indice resterait « variante à choisir ». */
    const actuel = systemeDeLigne(i);
    const variante = actuel && actuel.nom === nom ? actuel.id : varianteSysteme[i];
    setSystemeManuel(pr => {
      const m = { ...pr };
      for (const k of cibles) m[k] = nom;
      return m;
    });
    setVarianteSysteme(pr => {
      const m = { ...pr };
      for (const k of cibles) {
        if (variante !== undefined) m[k] = variante; else delete m[k];
      }
      return m;
    });
    toast.success(`${nom} : ${cibles.length} ligne${cibles.length > 1 ? 's' : ''} chiffrée${cibles.length > 1 ? 's' : ''} dans ce système`);
  }, [result, ligneRetiree, varianteSysteme, systemeDeLigne]);

  /** Retire ou rétablit une ligne, et l'apprend pour la même demande. */
  const basculerRetrait = useCallback((i: number, retirer: boolean) => {
    setRetraitLigne(pr => ({ ...pr, [i]: retirer }));
    const l = result?.lignes?.[i];
    if (!l || planKadri) return;
    const demande = texteDemande(l, i);
    if (!demande.trim()) return;
    const avant = souvenir(demande);
    if (retirer) {
      void retenirArticle(demande, { reference: IGNORER_DEMANDE, designation: 'ligne retirée de l’analyse' })
        .then(err => { if (err) toast.error(`Retrait non mémorisé : ${err}`); });
    } else if (estDemandeRetiree(avant)) {
      void oublierDemande(demande);
    }
  }, [result, planKadri, texteDemande, souvenir]);

  const varianteDOffice = useMemo(() => {
    const m = new Map<number, typeof produits[number]>();
    (result?.lignes || []).forEach((l, i) => {
      /* Le souvenir passe devant le rapprochement, mais reste un choix
         D'OFFICE : il suit la classe et la gamme de l'écran comme le reste. */
      const memo = memoireDeLigne.get(i);
      /* Un souvenir hors du catalogue local désigne un article Odoo : le
         voisin local du rapprochement ne le remplace pas. */
      const auto = memo ? produitDeMemoire(memo, produits) : rapprochements.get(i)?.meilleur;
      if (!auto) return;
      const code = (auto.reference || '').split('.')[0].trim().toUpperCase();
      m.set(i, varianteSelonDemande(auto, produitsParCode.get(code) ?? [], texteRechercheOdoo(l, i)));
    });
    return m;
  }, [result, rapprochements, produitsParCode, texteRechercheOdoo, memoireDeLigne, produits]);

  const produitDeLigne = useCallback((i: number) => {
    const choisi = choixProduit[i];
    if (choisi) return produitParId(produits, choisi);
    /* Souvenir d'un article Odoo absent du catalogue : il est retenu par la
       sélection Odoo (fiche lue à code exact), pas par un voisin local. */
    if (memoireDeLigne.has(i) && !varianteDOffice.has(i)) return undefined;
    /* Code posé par une règle (neutre ISOMARK, pigment 2,5 kg) : la fiche
       Odoo lue par ce code EXACT fait foi ; à défaut, l'article MonCRM de
       même référence — `PIGMENT2,5KG.L3016` est la teinte RAL 3016 de la
       fiche `PIGMENT2,5KG`, absente d'Odoo (29/11) : son prix est celui de
       MonCRM et l'envoi la passe en négoce. Jamais un voisin (PIGMENT2KG,
       PIGMENT25KG). */
    const imposee = result?.lignes?.[i];
    if (imposee?.referenceImposee) {
      const ref = String(imposee.reference || '').trim().toUpperCase();
      if (!ref || fichesOdoo[ref]) return undefined;
      const base = ref.replace(/\.L\d{4}$/, '');
      return (produitsParCode.get(ref.split('.')[0]) ?? [])
        .find(p => [ref, base].includes(String(p.reference || '').trim().toUpperCase()));
    }
    return varianteDOffice.get(i) ?? rapprochements.get(i)?.meilleur;
  }, [choixProduit, produits, rapprochements, varianteDOffice, memoireDeLigne, result, fichesOdoo, produitsParCode]);

  /* ── Devis fournisseur ─────────────────────────────────────────────────── */

  /**
   * L'article visé par une ligne de devis FOURNISSEUR.
   *
   * La référence portée sur le document est celle du fournisseur, pas la
   * nôtre : « 30021504 » chez Tremco est « HYDRASEAL DPM 12KG » chez nous.
   * Quand ce fournisseur a déjà été rattaché à cet article, la table le sait —
   * `reference_fournisseur` a justement été remplie pour ça. C'est un lien
   * exact, bien plus sûr qu'une ressemblance de libellé, et il passe donc
   * d'abord. Le rapprochement par le texte ne sert qu'à la première fois.
   */
  const produitDeLigneFournisseur = useCallback((i: number) => {
    const choisi = choixProduit[i];
    if (choisi) return produitParId(produits, choisi);

    const ligne = result?.lignes?.[i];
    const ref = (ligne?.reference || '').trim().toUpperCase();
    /* UN KIT : son code de tête est générique (0046062 chez TTS, pour des kits
       différents). Le lien ne vaut que pour le même intitulé, de vente ou d'achat
       (gardé dans les notes), et une ressemblance de mots ne retient rien : une
       composition ne se devine pas, on propose de la créer. */
    const estKit = !!ligne?.composants?.length;
    if (ref && dfFournisseurId) {
      const liens = produitFournisseurs.filter(pf =>
        pf.fournisseurId === dfFournisseurId &&
        (pf.referenceFournisseur || '').trim().toUpperCase() === ref);
      for (const lien of liens) {
        const p = produitParId(produits, lien.produitId);
        if (p && (!estKit || memeIntitule(designationProduit(p), ligne?.description)
                  || (!!ligne?.description && (p.notes || '').includes(ligne.description)))) return p;
      }
    }
    return estKit ? undefined : rapprochements.get(i)?.meilleur;
  }, [choixProduit, produits, rapprochements, result, dfFournisseurId, produitFournisseurs]);

  /** Une ligne du devis reçu, corrigée à la main (référence, libellé, quantité…). */
  const corrigerLigneDf = useCallback((i: number, patch: Partial<LigneAnalysee>) => {
    dfTouche.current = true;
    setResult(prev => prev ? { ...prev, lignes: prev.lignes.map((l, j) => j === i ? { ...l, ...patch } : l) } : prev);
  }, []);

  /* Une ligne que l'analyse n'a pas lue s'ajoute à la main ; elle n'a pas
     d'article, elle se crée d'office. Ajoutée EN FIN de liste : les choix
     de l'écran sont rangés par indice de ligne. */
  const ajouterLigneDf = useCallback(() => {
    dfTouche.current = true;
    const i = result?.lignes?.length ?? 0;
    setResult(prev => prev ? { ...prev, lignes: [...prev.lignes, { reference: '', description: '', quantite: 1 }] } : prev);
    setDfCreer(prev => ({ ...prev, [i]: true }));
    setDfVersLien(prev => ({ ...prev, [i]: true }));
  }, [result]);

  /* « Ce n'est pas un kit » : ses composants redeviennent des lignes, EN FIN de
     liste pour la même raison. */
  const separerKitDf = useCallback((i: number) => {
    dfTouche.current = true;
    setResult(prev => {
      if (!prev?.lignes[i]) return prev;
      const { ligne, lignes } = separerKit(prev.lignes[i]);
      return { ...prev, lignes: [...prev.lignes.map((l, j) => (j === i ? ligne : l)), ...lignes] };
    });
  }, []);

  /** Le prix d'achat retenu pour une ligne : celui lu, ou celui corrigé. */
  const dfPrixDeLigne = useCallback((i: number) =>
    dfPrix[i] ?? result?.lignes?.[i]?.prixUnitaireHT ?? undefined,
  [dfPrix, result]);

  /* Le tarif de revente conseillé écrit en pied de devis (COM'ROAD :
     « grand compte X 1,25, applicateur indépendant X 1,6, client final
     X 2 »), lu dans le texte du document et dans les notes de l'analyse. */
  const coefsDoc = useMemo(() => {
    if (!result || !isDevisFourn(result.typeDocument)) return [];
    const duTexte = coefficientsDeVente(texteSourceRef.current);
    return duTexte.length ? duTexte : coefficientsDeVente(result.notes || '');
  }, [result]);

  /* Les articles MonCRM par code, référence comme référence Odoo : la fiche
     Odoo retenue y a souvent déjà son jumeau, prix Odoo compris. */
  const produitParCodeOdoo = useMemo(() => {
    const m = new Map<string, Produit>();
    for (const p of produits) {
      for (const c of [p.referenceOdoo, p.reference]) {
        const k = (c || '').trim().toUpperCase();
        /* Le jumeau importé d'Odoo l'emporte sur une copie CRM. */
        if (k && (!m.has(k) || p.origine === 'odoo')) m.set(k, p);
      }
    }
    return m;
  }, [produits]);
  const jumeauOdoo = useCallback((ref?: string) =>
    ref ? produitParCodeOdoo.get(ref.trim().toUpperCase()) : undefined,
  [produitParCodeOdoo]);

  /* Un composant se désigne par son code, pas par son rang : le rang bouge quand
     on en retire un. */
  const cleCompo = (i: number, c: ComposantLu) => `${i}:${(c.reference || c.description).trim().toUpperCase()}`;

  /** L'article d'un composant : choisi, sinon lu par le code du fournisseur, sinon par la référence exacte. Rien = à créer. */
  const articleDuComposant = useCallback((i: number, c: ComposantLu): Produit | undefined => {
    const k = cleCompo(i, c);
    if (k in dfCompoChoix) {
      const choisi = dfCompoChoix[k];
      return choisi ? produitParId(produits, choisi) : undefined;
    }
    const ref = (c.reference || '').trim().toUpperCase();
    if (!ref) return undefined;
    const lien = produitFournisseurs.find(pf =>
      pf.fournisseurId === dfFournisseurId && (pf.referenceFournisseur || '').trim().toUpperCase() === ref);
    return (lien && produitParId(produits, lien.produitId)) || produitParCodeOdoo.get(ref);
  }, [dfCompoChoix, produits, produitFournisseurs, dfFournisseurId, produitParCodeOdoo]);

  /* Les articles proches de chaque composant, proposés au sélecteur — sans
     jamais en retenir un d'office. */
  const suggestionsComposants = useMemo(() => {
    const m = new Map<string, Produit[]>();
    if (!result || !isDevisFourn(result.typeDocument)) return m;
    result.lignes.forEach((l, i) => (l.composants ?? []).forEach(c =>
      m.set(cleCompo(i, c), articlesComparables([c.reference, c.description].filter(Boolean).join(' '), produits).map(x => x.produit))));
    return m;
  }, [result, produits]);

  /* La catégorie que désigne la gamme de chaque ligne (FLOWFAST → MMA),
     calculée une fois par analyse : elle balaie tout le catalogue. */
  const gammeDeLigne = useMemo(() => {
    const m = new Map<number, ReturnType<typeof categorieParGamme>>();
    if (!result || !isDevisFourn(result.typeDocument)) return m;
    result.lignes.forEach((l, i) => m.set(i, categorieParGamme(l.description || '', produits)));
    return m;
  }, [result, produits]);

  /* Les articles MonCRM proches de chaque ligne, à mettre en regard avant de
     créer (« CRAMIC » ne rapprochait rien, FLOWFASTF107 existait). Une fois
     par analyse : la recherche balaie le catalogue. */
  const comparablesDeLigne = useMemo(() => {
    const m = new Map<number, Produit[]>();
    if (!result || !isDevisFourn(result.typeDocument)) return m;
    result.lignes.forEach((l, i) => m.set(i,
      articlesComparables([l.reference, l.description].filter(Boolean).join(' '), produits).map(x => x.produit)));
    return m;
  }, [result, produits]);

  /** Coefficient revendeur d'un article existant : saisi, sinon celui de
      l'applicateur conseillé par le fournisseur, sinon × 1,67. */
  const coefRevDeLigne = useCallback((i: number) => {
    const saisi = parseFloat((dfCoefRev[i] ?? '').replace(',', '.'));
    return saisi > 0 ? saisi : coefsDoc.find(c => c.role === 'revendeur')?.coef ?? COEF_REVENDEUR_DEFAUT;
  }, [dfCoefRev, coefsDoc]);

  /** Ce qu'il faut faire de chaque ligne, en l'état des choix de l'écran. */
  const propositionsFournisseur = useMemo<Map<number, PropositionPrix>>(() => {
    const m = new Map<number, PropositionPrix>();
    if (!result?.lignes?.length || !isDevisFourn(result.typeDocument)) return m;
    result.lignes.forEach((_, i) => {
      m.set(i, proposerPrix({
        indice: i,
        prixLu: dfPrixDeLigne(i),
        produit: produitDeLigneFournisseur(i),
        fournisseurId: dfFournisseurId || undefined,
        liens: produitFournisseurs,
        produits,
      }));
    });
    return m;
  }, [result, dfPrixDeLigne, produitDeLigneFournisseur, dfFournisseurId, produitFournisseurs, produits]);

  /* Les cases sont cochées d'office là où l'intention ne fait pas de doute :
     la fiche fournisseur, qui n'est que le prix de CE fournisseur pour CET
     article. La fiche article, elle, commande toutes les marges — elle reste
     décochée, à cocher en connaissance de cause. Une fois que l'utilisateur a
     touché une case, on ne repropose plus rien. */
  const dfTouche = useRef(false);
  /* UN ÉCART ÉNORME DÉSIGNE UN MAUVAIS ARTICLE, PAS UNE HAUSSE. « PPRF BTR
     A13a » (panneau lumineux, 777 €) rapproché du panneau A13A à 9,09 € :
     +8 449 %, et la fiche fournisseur était cochée d'office. Au-delà de trois
     fois (ou en deçà d'un tiers), rien n'est coché et l'écran le signale. */
  const ecartDouteux = (ecart?: number) => ecart != null && (ecart > 200 || ecart < -67);
  useEffect(() => {
    if (!result || !isDevisFourn(result.typeDocument) || dfTouche.current) return;
    const versLien: Record<number, boolean> = {};
    /* UN ARTICLE ABSENT DU CATALOGUE SE PROPOSE À LA CRÉATION, fiche ouverte :
       le devis AFC DV5214 (thermocollants Alerte SNCF) n'avait aucun
       équivalent, et rien ne s'affichait. Les lignes de frais (port,
       maquette) restent à cocher à la main. */
    const creer: Record<number, boolean> = {};
    propositionsFournisseur.forEach((p, i) => {
      if ((p.action === 'actualiser' || p.action === 'rattacher')
        && !ecartDouteux(p.ecartLien ?? p.ecartArticle)) versLien[i] = true;
      const l = result.lignes[i];
      if (!p.produit && l && !estFraisAnnexe(l) && (p.prixLu ?? 0) > 0) {
        creer[i] = true;
        versLien[i] = true;
      }
    });
    setDfVersLien(versLien);
    setDfCreer(creer);
  }, [propositionsFournisseur, result]);

  /* ── Devis fournisseur : Odoo, et la fiche de l'article à créer ─────────── */

  const fournisseurDf = fournisseurs.find(f => f.id === dfFournisseurId);

  /* Les catégories du catalogue, proposées à la saisie de la fiche. */
  const categoriesCatalogue = useMemo(
    () => [...new Set(produits.map(p => (p.categorie || '').trim()).filter(Boolean))].sort(),
    [produits]);
  /* Un fournisseur de résines vend des résines : sa catégorie habituelle est
     la proposition par défaut d'un article qu'il nous fait connaître. */
  const categorieFournisseur = useMemo(
    () => categorieDuFournisseur(dfFournisseurId || undefined, produits, produitFournisseurs),
    [dfFournisseurId, produits, produitFournisseurs]);

  /** L'article Odoo retenu pour une ligne : choisi, sinon celui lu par un code. */
  const odooDeLigne = useCallback((i: number): ArticleOdooAchat | undefined => {
    if (i in dfOdooChoix) return dfOdooChoix[i] ?? undefined;
    /* Le code de tête d'un kit est générique : il ne désigne pas l'article Odoo. */
    if (result?.lignes?.[i]?.composants?.length) return undefined;
    return dfOdoo?.lignes?.[i]?.exact;
  }, [dfOdooChoix, dfOdoo, result]);

  /**
   * L'article Odoo d'un article à CRÉER : celui choisi à la main, ou celui lu
   * par le code du fournisseur. Jamais celui déduit de l'article MonCRM
   * rapproché — si l'on crée, c'est que ce rapprochement était faux.
   */
  const odooPourCreation = useCallback((i: number): ArticleOdooAchat | undefined => {
    if (i in dfOdooChoix) return dfOdooChoix[i] ?? undefined;
    if (result?.lignes?.[i]?.composants?.length) return undefined;
    const exact = dfOdoo?.lignes?.[i]?.exact;
    if (!exact) return undefined;
    return !propositionsFournisseur.get(i)?.produit || exact.par === 'code fournisseur' ? exact : undefined;
  }, [dfOdooChoix, dfOdoo, propositionsFournisseur, result]);

  /**
   * La fiche de l'article à créer pour une ligne : ce qui a été saisi, sinon
   * ce que proposent l'article Odoo retenu (référence, désignation) et les
   * règles de la catégorie — coefficient MESURÉ (rien s'il n'est pas fiable :
   * un prix public vide se voit, un prix plausible et faux part chez le
   * client), remise revendeur de gamme ou de famille, 30 % à défaut.
   */
  const ficheProposee = useCallback((i: number) => {
    const l = result?.lignes?.[i];
    const saisie = dfFiche[i] ?? {};
    const odoo = odooPourCreation(i);
    const refF = (l?.reference || '').trim();
    /* Code et intitulé se SAISISSENT (demande du 15/10) : le code proposé
       n'est qu'un exemple affiché en grisé, pris seulement si rien n'est tapé. */
    /* Le code de tête d'un kit est générique : deux kits ne le partagent pas chez nous. */
    const referenceProposee = odoo?.reference
      || referenceLibre((l?.composants?.length ? '' : refF) || (l?.description || '').slice(0, 40), produits);
    const reference = saisie.reference?.trim() || referenceProposee;
    const designation = saisie.designation ?? (odoo?.designation || l?.description || '');
    /* LA GAMME COMMANDE LA CATÉGORIE (règle du 20/10) : un FLOWFAST va où
       sont déjà les FLOWFAST ; à défaut, la catégorie habituelle du
       fournisseur. */
    const gamme = gammeDeLigne.get(i);
    const categorie = saisie.categorie ?? (gamme?.categorie || categorieFournisseur || '');
    const origineCategorie = saisie.categorie !== undefined ? 'saisie à la main'
      : gamme ? `gamme ${gamme.gamme}, comme ${gamme.effectif} articles du catalogue`
      : categorieFournisseur ? 'catégorie habituelle du fournisseur' : '';
    const prixAchat = dfPrixDeLigne(i) ?? 0;
    const nombre = (v: string) => parseFloat(v.replace(',', '.'));
    /* 1. ACHAT × COEFFICIENT = PRIX REVENDEUR (règle du 20/10) : × 1,67 par
       défaut, celui de l'applicateur quand le fournisseur en conseille un,
       toujours modifiable. */
    const revConseille = coefsDoc.find(c => c.role === 'revendeur');
    const coefSaisi = saisie.coefRevendeur !== undefined ? nombre(saisie.coefRevendeur) : NaN;
    const coefRevendeur = coefSaisi > 0 ? coefSaisi : revConseille?.coef ?? COEF_REVENDEUR_DEFAUT;
    const origineCoef = coefSaisi > 0 ? 'saisi à la main'
      : revConseille ? `« ${revConseille.libelle} » conseillé par le fournisseur`
      : 'défaut × 1,67';
    const prixRevendeur = prixVenteParCoef({ prixAchat, prixHT: 0, coeffRevendeur: coefRevendeur }).prixRevendeur;
    /* 2. PUBLIC = REVENDEUR ÷ (1 − REMISE DE LA CATÉGORIE) : 30 % → ÷ 0,7.
       Un prix public ÉCRIT par le fournisseur (conseillé, palier « client
       final ») passe avant ; la remise s'en déduit alors. */
    /* Un conseillé égal à l'achat, sans remise, n'est que le PU répété
       (`sansFauxConseille`) : on ne vend pas au prix d'achat. */
    const conseille = l?.prixConseille != null && l.prixConseille > 0
      && !(Math.abs(l.prixConseille - prixAchat) < 0.005 && !(l.remise && l.remise > 0))
      ? l.prixConseille : undefined;
    const parCoefs = venteDepuisCoefficients(prixAchat, coefsDoc);
    const regleRemise = remiseRevendeurCategorie(produits, categorie);
    const remiseSaisie = saisie.remise !== undefined ? nombre(saisie.remise) : NaN;
    const remiseCategorie = remiseSaisie >= 0 && remiseSaisie < 100 ? remiseSaisie : regleRemise?.remise ?? 30;
    const origineRemise = remiseSaisie >= 0 && remiseSaisie < 100 ? 'saisie à la main'
      : regleRemise?.origine ?? 'défaut 30 %';
    const publicEcrit = conseille ?? parCoefs?.prixHT;
    const prixPropose = publicEcrit ?? publicDepuisRevendeur(prixRevendeur, remiseCategorie);
    const publicSaisi = saisie.prixHT !== undefined;
    const prixHT = publicSaisi ? (nombre(saisie.prixHT!) || 0) : prixPropose;
    const originePublic = publicSaisi ? 'saisi à la main'
      : conseille != null ? 'prix conseillé du fournisseur'
      : parCoefs ? 'palier « client final » conseillé par le fournisseur'
      : `revendeur ÷ (1 − ${String(remiseCategorie).replace('.', ',')} %)`;
    const vente = prixVenteParCoef({
      prixAchat, prixHT, coeffRevendeur: coefRevendeur,
      /* La remise qui a fait le public est gardée telle quelle. */
      remiseRevendeur: !publicSaisi && publicEcrit == null ? remiseCategorie : undefined,
    });
    const remise = vente.remiseRevendeur;
    /* Deux intitulés : celui d'ACHAT est la désignation du fournisseur (elle
       reste sur son devis et dans les notes de la fiche) ; celui de VENTE
       nomme l'article dans nos devis clients. */
    const designationAchat = saisie.designationAchat ?? (l?.description || '');
    /* Le reste de la fiche : lu sur le document, corrigeable. Le poids vient
       du conditionnement ÉCRIT dans un intitulé (« PRIMER 180KG »), sinon
       il reste vide — jamais deviné. */
    const referenceFournisseur = saisie.referenceFournisseur ?? refF;
    const unite = saisie.unite ?? (uniteArticle(l?.unite) || 'u');
    const tva = saisie.tva !== undefined ? (nombre(saisie.tva) || 0) : (l?.tva ?? 20);
    const poidsLu = poidsDepuisLibelle(designationAchat) ?? poidsDepuisLibelle(designation) ?? undefined;
    const poids = saisie.poids !== undefined ? nombre(saisie.poids) : poidsLu;
    return { reference, referenceProposee, designation, designationAchat, categorie, origineCategorie, prixAchat, conseille, prixPropose, vente, remise,
             prixRevendeur, coefRevendeur, origineCoef, remiseCategorie, origineRemise, originePublic, publicSaisi, parCoefs,
             referenceFournisseur, unite, tva,
             poids: poids != null && poids > 0 ? poids : undefined, poidsLu, saisie };
  }, [result, dfFiche, odooPourCreation, produits, categorieFournisseur, dfPrixDeLigne, coefsDoc, gammeDeLigne]);

  /* Ce qu'Odoo connaît des lignes, relu quand le fournisseur ou l'article
     MonCRM d'une ligne change — en LECTURE seule. */
  const cleOdooAchat = useMemo(() => {
    if (!result || !isDevisFourn(result.typeDocument) || !result.lignes?.length) return '';
    const lignes = result.lignes.map((l, i) => {
      const article = produitDeLigneFournisseur(i);
      const code = (l.reference || '').trim();
      return {
        indice: i,
        codeFournisseur: code || undefined,
        designation: l.description || undefined,
        /* Sans article MonCRM, le code du fournisseur peut être aussi la
           référence chez Odoo — c'est fréquent sur le négoce. */
        codes: article ? codesOdooDe(article) : (code ? [code] : []),
      };
    });
    const fournisseur = {
      odooId: dfOdooPartenaire ?? odooIdDuFournisseur(fournisseurDf),
      nom: fournisseurDf?.societe || fournisseurDf?.nom || nomDuFournisseur(result),
    };
    return JSON.stringify({ fournisseur, lignes });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result, produitDeLigneFournisseur, dfOdooPartenaire, fournisseurDf]);

  useEffect(() => {
    if (!cleOdooAchat) return;
    const controleur = new AbortController();
    const minuteur = setTimeout(async () => {
      setDfOdooEtat('enCours');
      try {
        const { fournisseur, lignes } = JSON.parse(cleOdooAchat);
        const r = await chercherArticlesOdooAchat({ fournisseur, lignes, signal: controleur.signal });
        if (controleur.signal.aborted) return;
        setDfOdoo(r);
        setDfOdooEtat('');
      } catch (e) {
        if (!controleur.signal.aborted) setDfOdooEtat((e as Error).message || 'Odoo injoignable');
      }
    }, 600);
    return () => { clearTimeout(minuteur); controleur.abort(); };
  }, [cleOdooAchat]);

  /** La fiche de l'article à créer, modifiable avant l'import. */
  const ficheArticleAchat = (i: number) => {
    const f = ficheProposee(i);
    const prixAchat = dfPrixDeLigne(i);
    const maj = (champ: 'reference' | 'designation' | 'categorie' | 'prixHT' | 'coefRevendeur' | 'remise'
      | 'referenceFournisseur' | 'unite' | 'tva' | 'poids' | 'designationAchat', v: string) => {
      dfTouche.current = true;
      setDfFiche(prev => ({ ...prev, [i]: { ...prev[i], [champ]: v } }));
    };
    /* Le prix ramené au kilo quand le poids d'une unité est connu. */
    const auKg = (prix?: number) => {
      const k = prixAuKg(prix, f.poids);
      return k != null ? <span className="text-[10px] text-muted-foreground tabular-nums">soit {formatMontant(k)}/kg</span> : null;
    };
    return (
      <div className="mt-1 rounded border border-success/40 bg-background/60 p-1.5 space-y-1.5">
        <p className="text-[10px] font-medium text-success">
          Nouvel article MonCRM — tout se corrige avant l'enregistrement
          <span className="ml-2 font-normal text-muted-foreground">Prix de vente précédent : aucun (création)</span>
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          <label className="space-y-0.5">
            <span className="text-[10px] text-muted-foreground">Code article MonCRM</span>
            <Input
              className="h-7 text-xs font-mono" placeholder={f.referenceProposee}
              title="Saisissez le code ; vide, le code grisé est pris"
              value={f.saisie.reference ?? ''} onChange={e => maj('reference', e.target.value)}
            />
          </label>
          <label className="space-y-0.5">
            <span className="text-[10px] text-muted-foreground">Catégorie</span>
            <Input
              className="h-7 text-xs" list="df-categories" placeholder="Choisir ou saisir…"
              value={f.categorie} onChange={e => maj('categorie', e.target.value)}
            />
          </label>
          <label className="space-y-0.5 sm:col-span-2">
            <span className="text-[10px] text-muted-foreground">
              <strong className="text-foreground">Intitulé de VENTE</strong> — nomme l'article dans nos devis clients
            </span>
            <Input className="h-7 text-xs" value={f.designation} onChange={e => maj('designation', e.target.value)} />
          </label>
          <label className="space-y-0.5 sm:col-span-2">
            <span className="text-[10px] text-muted-foreground">
              <strong className="text-foreground">Intitulé d'ACHAT</strong> — désignation du fournisseur, gardée dans les notes de la fiche
            </span>
            <Input className="h-7 text-xs" value={f.designationAchat} onChange={e => maj('designationAchat', e.target.value)} />
          </label>
          <label className="space-y-0.5">
            <span className="text-[10px] text-muted-foreground">Réf. chez le fournisseur</span>
            <Input
              className="h-7 text-xs font-mono" placeholder="aucune"
              value={f.referenceFournisseur} onChange={e => maj('referenceFournisseur', e.target.value)}
            />
          </label>
          <label className="space-y-0.5">
            <span className="text-[10px] text-muted-foreground">Prix d'achat HT (net)</span>
            <Input
              className={`h-7 text-xs text-right tabular-nums ${prixAchat == null ? 'border-warning' : ''}`}
              type="number" step="0.01" placeholder="à saisir"
              value={prixAchat ?? ''}
              onChange={e => {
                dfTouche.current = true;
                const v = parseFloat(e.target.value);
                setDfPrix(prev => ({ ...prev, [i]: isNaN(v) ? 0 : v }));
              }}
            />
            {auKg(prixAchat)}
          </label>
          <div className="grid grid-cols-3 gap-1.5 sm:col-span-2">
            <label className="space-y-0.5">
              <span className="text-[10px] text-muted-foreground">Unité</span>
              <Input
                className="h-7 text-xs" list="df-unites"
                value={f.unite} onChange={e => maj('unite', e.target.value)}
              />
            </label>
            <label className="space-y-0.5">
              <span className="text-[10px] text-muted-foreground">TVA %</span>
              <Input
                className="h-7 text-xs text-right tabular-nums" inputMode="decimal"
                value={f.saisie.tva ?? String(f.tva)} onChange={e => maj('tva', e.target.value)}
              />
            </label>
            <label className="space-y-0.5">
              <span className="text-[10px] text-muted-foreground">Poids unitaire (kg)</span>
              <Input
                className="h-7 text-xs text-right tabular-nums" inputMode="decimal" placeholder="inconnu"
                value={f.saisie.poids ?? (f.poidsLu ? String(f.poidsLu) : '')} onChange={e => maj('poids', e.target.value)}
              />
              {f.saisie.poids === undefined && f.poidsLu
                ? <span className="text-[10px] text-muted-foreground">lu dans l'intitulé</span> : null}
            </label>
          </div>
          {/* L'ordre du chargé d'affaires : achat × coef. = REVENDEUR, puis
              revendeur ÷ (1 − remise de la catégorie) = PUBLIC. */}
          <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-1.5 rounded border border-border p-1.5">
            <div className="space-y-0.5">
              <span className="text-[10px] text-muted-foreground"><strong className="text-foreground">1. Revendeur</strong> = achat × coef.</span>
              <div className="flex items-center gap-1">
                <span className="text-xs text-muted-foreground">×</span>
                <Input
                  className="h-7 w-16 text-xs text-right tabular-nums" inputMode="decimal"
                  title="Coefficient revendeur sur le prix d'achat"
                  value={f.saisie.coefRevendeur ?? String(f.coefRevendeur).replace('.', ',')}
                  onChange={e => maj('coefRevendeur', e.target.value)}
                />
                <span className="flex-1 text-right text-xs font-medium tabular-nums">
                  {f.vente.prixRevendeur > 0 ? formatMontant(f.vente.prixRevendeur) : '—'}
                </span>
              </div>
              {auKg(f.vente.prixRevendeur)}
            </div>
            <label className="space-y-0.5">
              <span className="text-[10px] text-muted-foreground"><strong className="text-foreground">2. Remise</strong> revendeur %</span>
              <Input
                className="h-7 text-xs text-right tabular-nums" inputMode="decimal"
                disabled={f.publicSaisi || f.conseille != null || !!f.parCoefs}
                title="Remise de la catégorie : le public = revendeur ÷ (1 − remise)"
                value={f.saisie.remise ?? String(f.remise).replace('.', ',')}
                onChange={e => maj('remise', e.target.value)}
              />
              <span className="text-[10px] text-muted-foreground">{f.origineRemise}</span>
            </label>
            <label className="space-y-0.5">
              <span className="text-[10px] text-muted-foreground"><strong className="text-foreground">3. Public</strong> HT</span>
              <Input
                className="h-7 text-xs text-right tabular-nums" inputMode="decimal"
                placeholder="à saisir"
                value={f.saisie.prixHT ?? (f.prixPropose > 0 ? String(f.prixPropose) : '')}
                onChange={e => maj('prixHT', e.target.value)}
              />
              {auKg(f.vente.prixHT)}
            </label>
            {f.vente.prixHT > 0 && f.vente.prixRevendeur >= f.vente.prixHT && (
              <p className="sm:col-span-3 text-[10px] text-warning">Revendeur au-dessus du public : à revoir.</p>
            )}
          </div>
        </div>
        {/* Le tarif de revente du pied de devis, palier par palier : prix net
            de vente = notre achat × coefficient conseillé. */}
        {coefsDoc.length > 0 && (
          <div className="rounded border border-info/30 bg-info/5 p-1.5 space-y-0.5">
            <p className="text-[10px] font-medium text-info">Tarif de revente conseillé par le fournisseur</p>
            <table className="w-full text-[11px] tabular-nums">
              <tbody>
                {coefsDoc.map(c => (
                  <tr key={c.libelle}>
                    <td className="pr-2">{c.libelle}</td>
                    <td className="pr-2 text-right text-muted-foreground">× {String(c.coef).replace('.', ',')}</td>
                    <td className="pr-2 text-right font-medium">{f.prixAchat > 0 ? formatMontant(f.prixAchat * c.coef) : '—'}</td>
                    <td className="text-muted-foreground">
                      {c.role === 'public' ? '→ prix public' : c.role === 'revendeur' ? '→ prix revendeur' : 'noté sur la fiche'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!coefsDoc.some(c => c.role === 'public') && (
              <p className="text-[10px] text-warning">Aucun palier « client final » nommé : prix public à saisir.</p>
            )}
          </div>
        )}
        <p className="text-[10px] text-muted-foreground leading-relaxed">
          {f.vente.prixHT > 0
            ? <>Public : {f.originePublic}. </>
            : <span className="text-warning">Prix public à saisir : l'article serait créé sans prix public. </span>}
          Coef. revendeur : {f.origineCoef}.
          {f.origineCategorie ? <> Catégorie : {f.origineCategorie}.</> : null}
        </p>
      </div>
    );
  };

  /**
   * Les articles MonCRM proches de la ligne, prix en regard : achat,
   * revendeur et public, au kilo quand le poids est connu, et le prix lu sur
   * le devis pour comparer. Un clic retient l'article au lieu d'en créer un.
   */
  const blocKit = (i: number, l: LigneAnalysee) => {
    if (!l.composants?.length) return null;
    const prix = dfPrixDeLigne(i);
    const retirer = (c: ComposantLu) => {
      const reste = l.composants!.filter(x => x !== c);
      corrigerLigneDf(i, { composants: reste.length ? reste : undefined });
    };
    const corriger = (c: ComposantLu, quantite: number) => corrigerLigneDf(i, {
      composants: l.composants!.map(x => {
        if (x !== c) return x;
        const { aVerifier: _v, ...reste } = x;
        return { ...reste, quantite };
      }),
    });
    return (
      <div className="mt-1 rounded border border-info/40 bg-info/5 p-1.5 space-y-1">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-[11px] font-medium text-info">
            Kit : {String(l.quantite).replace('.', ',')} × {prix != null ? formatMontant(prix) : '—'}
            {prix != null ? ` = ${formatMontant(prix * (l.quantite || 0))}` : ''}
          </p>
          <button
            type="button"
            className="text-[11px] text-muted-foreground underline underline-offset-2 hover:text-foreground"
            onClick={() => separerKitDf(i)}
          >Ce n'est pas un kit : séparer</button>
        </div>
        <p className="text-[10px] text-muted-foreground">Composition pour UN kit. Le prix retenu est celui d'un kit ; les composants ne sont pas chiffrés par le fournisseur.</p>
        <div className="overflow-x-auto">
          <table className="w-full text-[11px]">
            <thead>
              <tr className="text-[10px] text-muted-foreground">
                <th className="text-left font-normal px-1">Composant</th>
                <th className="text-right font-normal px-1" title="Quantité écrite sur le document, pour tous les kits">Document</th>
                <th className="text-right font-normal px-1">Par kit</th>
                <th className="text-left font-normal px-1 min-w-[180px]">Article MonCRM</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {l.composants.map(c => {
                const k = cleCompo(i, c);
                const article = articleDuComposant(i, c);
                return (
                  <tr key={k} className="border-t border-border/50 align-top">
                    <td className="px-1 py-0.5">
                      {c.reference && <span className="font-mono text-[10px] mr-1">{c.reference}</span>}
                      {c.description}
                      {c.aVerifier && (
                        <div className="text-[10px] text-warning flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3 shrink-0" />Quantité par kit à vérifier
                        </div>
                      )}
                    </td>
                    <td className="px-1 py-0.5 text-right tabular-nums text-muted-foreground">
                      {c.quantiteDocument ? String(c.quantiteDocument).replace('.', ',') : '—'}
                    </td>
                    <td className="px-1 py-0.5">
                      <ChampLigne
                        className="ml-auto text-right tabular-nums" nombre ajuste
                        valeur={String(c.quantite).replace('.', ',')}
                        onValider={v => {
                          const q = parseFloat(v.replace(',', '.'));
                          if (q > 0) corriger(c, q);
                        }}
                      />
                    </td>
                    <td className="px-1 py-0.5">
                      <ProduitCombobox
                        produits={produits}
                        suggestions={suggestionsComposants.get(k) ?? []}
                        value={article?.id ?? ''}
                        onSelect={id => {
                          dfTouche.current = true;
                          setDfCompoChoix(prev => ({ ...prev, [k]: id || null }));
                        }}
                      />
                      {!article && <div className="text-[10px] text-success">À créer dans MonCRM, sans prix (à compléter)</div>}
                    </td>
                    <td className="px-1 py-0.5 text-right">
                      <button
                        type="button" title="Retirer ce composant du kit"
                        className="text-muted-foreground hover:text-destructive"
                        onClick={() => retirer(c)}
                      ><X className="w-3 h-3" /></button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {!!l.notesKit?.length && (
          <ul className="text-[10px] text-muted-foreground list-disc pl-4">
            {l.notesKit.map(n => <li key={n}>{n}</li>)}
          </ul>
        )}
      </div>
    );
  };

  const comparablesAchat = (i: number) => {
    const retenu = propositionsFournisseur.get(i)?.produit;
    const liste = (comparablesDeLigne.get(i) ?? []).filter(p => !retenu || dfCreer[i] || p.id !== retenu.id);
    if (!liste.length) return null;
    const prixLu = dfPrixDeLigne(i);
    const cellule = (v: number, poids: number | null) => {
      if (!(v > 0)) return <span className="text-muted-foreground">—</span>;
      const k = prixAuKg(v, poids);
      return <>{formatMontant(v)}{k != null && <div className="text-[10px] text-muted-foreground">{formatMontant(k)}/kg</div>}</>;
    };
    return (
      <div className="mt-1 rounded border border-border bg-background/60 p-1">
        <p className="text-[10px] font-medium text-muted-foreground px-1">Articles déjà dans MonCRM — à comparer avant de créer</p>
        <div className="overflow-x-auto">
          <table className="w-full text-[11px] tabular-nums">
            <thead>
              <tr className="text-[10px] text-muted-foreground">
                <th className="text-left font-normal px-1">Article</th>
                <th className="text-right font-normal px-1">Achat</th>
                <th className="text-right font-normal px-1">Revendeur</th>
                <th className="text-right font-normal px-1">Public</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {liste.map(p => {
                const poids = poidsUnitaireDe(p);
                const ecart = prixLu != null && p.prixAchat > 0 ? (prixLu - p.prixAchat) / p.prixAchat * 100 : undefined;
                return (
                  <tr key={p.id} className="border-t border-border/50 align-top">
                    <td className="px-1 py-0.5">
                      <span className="font-mono text-[10px]">{p.reference}</span>
                      <div className="truncate max-w-[260px]" title={designationProduit(p)}>{designationProduit(p)}</div>
                    </td>
                    <td className="px-1 py-0.5 text-right">
                      {cellule(p.prixAchat, poids)}
                      {ecart != null && Math.abs(ecart) >= 0.5 && (
                        <div className={`text-[10px] ${ecart > 0 ? 'text-destructive' : 'text-success'}`}>
                          devis {ecart > 0 ? '+' : ''}{ecart.toFixed(1)} %
                        </div>
                      )}
                    </td>
                    <td className="px-1 py-0.5 text-right">{cellule(p.prixRevendeur, poids)}</td>
                    <td className="px-1 py-0.5 text-right">{cellule(p.prixHT, poids)}</td>
                    <td className="px-1 py-0.5 text-right">
                      <button
                        type="button"
                        className="text-primary underline underline-offset-2 whitespace-nowrap"
                        onClick={() => {
                          dfTouche.current = true;
                          setChoixProduit(prev => ({ ...prev, [i]: p.id }));
                          setDfCreer(prev => ({ ...prev, [i]: false }));
                          setDfVersLien(prev => ({ ...prev, [i]: true }));
                        }}
                      >Retenir</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  /**
   * Ce qu'Odoo connaît de la ligne : article retenu ou propositions. LECTURE
   * SEULE — rien n'est créé ni modifié chez Odoo (règle du 15/10/2026) ;
   * l'article retenu ne fait que porter sa référence sur la fiche MonCRM.
   */
  const blocOdooAchat = (i: number) => {
    const l = result?.lignes?.[i];
    if (!l) return null;
    if (!dfOdoo) {
      return dfOdooEtat === 'enCours'
        ? <p className="mt-1 text-[11px] text-muted-foreground flex items-center gap-1"><Loader2 className="w-3 h-3 animate-spin" />Recherche dans Odoo…</p>
        : null;
    }
    const info = dfOdoo.lignes?.[i];
    const retenu = odooDeLigne(i);
    const propositions = [
      ...(info?.exact && dfOdooChoix[i] === null ? [info.exact] : []),
      ...(info?.propositions ?? []),
    ].slice(0, 5);
    return (
      <div className="mt-1 rounded border border-primary/30 bg-primary/5 p-1 space-y-0.5">
        <p className="text-[10px] font-medium text-primary">Odoo <span className="font-normal text-muted-foreground">— lecture seule</span></p>
        {retenu ? (
          <div className="flex items-baseline gap-2 text-[11px]">
            <Check className="w-3 h-3 text-primary shrink-0" />
            <span className="font-mono text-[10px]">{retenu.reference || `#${retenu.id}`}</span>
            <span className="truncate flex-1" title={retenu.designation}>{retenu.designation}</span>
            {info?.exact?.id === retenu.id && <span className="text-muted-foreground shrink-0">par {info.exact.par}</span>}
            <button
              type="button" title="Ce n'est pas cet article"
              className="text-muted-foreground hover:text-destructive shrink-0"
              onClick={() => setDfOdooChoix(prev => ({ ...prev, [i]: null }))}
            ><X className="w-3 h-3" /></button>
          </div>
        ) : (
          <>
            {propositions.map(t => {
              const j = jumeauOdoo(t.reference);
              return (
                <button
                  key={t.id} type="button" title="Retenir cet article Odoo"
                  onClick={() => setDfOdooChoix(prev => ({ ...prev, [i]: t }))}
                  className="flex w-full items-baseline gap-2 text-[11px] rounded px-1 py-0.5 text-left hover:bg-primary/10"
                >
                  <span className="font-mono text-[10px]">{t.reference || `#${t.id}`}</span>
                  <span className="truncate flex-1" title={t.designation}>{t.designation}</span>
                  {j && j.prixRevendeur > 0 && (
                    <span className="shrink-0 text-muted-foreground tabular-nums">rev. {formatMontant(j.prixRevendeur)}</span>
                  )}
                </button>
              );
            })}
            {!propositions.length && <p className="text-[11px] text-muted-foreground">Aucun article Odoo ne correspond.</p>}
          </>
        )}
        {/* LE PRIX REVENDEUR D'ODOO EN FACE DE L'ARTICLE (règle du 20/10) :
            la fiche Odoo retenue a souvent son jumeau au catalogue MonCRM
            (FLOWFASTF107, 180 kg : revendeur 2 861,97 €). On le montre, et on
            propose de le reprendre plutôt que de créer un doublon. */}
        {retenu && (() => {
          const j = jumeauOdoo(retenu.reference);
          if (!j) return <p className="text-[10px] text-muted-foreground">Pas de fiche MonCRM pour cet article Odoo.</p>;
          const poids = poidsUnitaireDe(j);
          const kg = (v: number) => {
            const k = prixAuKg(v, poids);
            return k != null ? <span className="text-muted-foreground"> ({formatMontant(k)}/kg)</span> : null;
          };
          const dejaRetenu = propositionsFournisseur.get(i)?.produit?.id === j.id && !dfCreer[i];
          return (
            <div className="text-[11px] tabular-nums flex flex-wrap items-baseline gap-x-3 gap-y-0.5 pl-5">
              <span><span className="text-muted-foreground">Revendeur Odoo </span>
                <strong>{j.prixRevendeur > 0 ? formatMontant(j.prixRevendeur) : 'aucun'}</strong>{j.prixRevendeur > 0 && kg(j.prixRevendeur)}</span>
              <span><span className="text-muted-foreground">public </span>
                {j.prixHT > 0 ? <>{formatMontant(j.prixHT)}{kg(j.prixHT)}</> : 'aucun'}</span>
              <span><span className="text-muted-foreground">achat </span>
                {j.prixAchat > 0 ? <>{formatMontant(j.prixAchat)}{kg(j.prixAchat)}</> : 'aucun'}</span>
              {!dejaRetenu && (
                <button
                  type="button"
                  className="text-primary underline underline-offset-2"
                  onClick={() => {
                    dfTouche.current = true;
                    setChoixProduit(prev => ({ ...prev, [i]: j.id }));
                    setDfCreer(prev => ({ ...prev, [i]: false }));
                    setDfVersLien(prev => ({ ...prev, [i]: true }));
                  }}
                >Retenir {j.reference} au lieu de créer un article</button>
              )}
            </div>
          );
        })()}
      </div>
    );
  };

  /**
   * Articles ajoutés d'office par les règles d'accompagnement.
   *
   * Le client demande quatorze balises J11 ; il lui faut aussi quatorze
   * galettes de scellement, un seau d'enduit ARAVIS par vingtaine de balises,
   * et le durcisseur qui va avec ce seau — à 0 €, il est compris dans l'enduit.
   * Ces règles sont celles de MonCRM, les mêmes que celles du Chiffrage : elles
   * vivent en base parce que ce sont des décisions commerciales, qui changent
   * sans qu'on redéploie l'application.
   *
   * Le calcul part des articles RETENUS, pas du texte du client : c'est la
   * variante choisie qui déclenche la règle.
   */
  const accompagnements = useMemo(() => {
    if (!result?.lignes?.length || !regles.length || !produitsCharges) return [];
    const demandees: LigneChiffrage[] = result.lignes
      .map((l, i) => {
        const p = produitDeLigne(i);
        return p ? { produitId: p.id, produitMatch: p.description,
                     quantite: quantiteManuelle[`d${i}`] ?? (l.quantite || 1),
                     confidence: 'high' as const } : null;
      })
      .filter(Boolean) as LigneChiffrage[];
    if (!demandees.length) return [];

    const referentiel = produits.map(p => ({
      id: p.id, reference: p.reference, description: designationProduit(p),
    }));
    return appliquerAccompagnements(demandees, regles, referentiel)
      .filter(l => l.auto);
  }, [result, regles, produits, produitsCharges, produitDeLigne, quantiteManuelle]);

  /* Prix du contrat cadre, pour toutes les lignes — accompagnements compris.
     Le tarif se négocie avec la société, pas avec la personne : « Guillaume
     Brugel » ne dit rien de l'accord, c'est « AGILIS » qui le porte. Et la
     galette suit le même contrat que la balise : la facturer au tarif public
     ferait un devis faux. */
  /**
   * Département de livraison, et d'où il vient.
   *
   * Ordre de préférence : ce que l'utilisateur a saisi, puis l'adresse de
   * LIVRAISON lue sur le document, puis celle du client dans MonCRM, puis son
   * adresse de facturation. Le devis AF035816 justifie ce dernier repli : sa
   * livraison est « À PRÉCISER » et le transport y est pourtant chiffré pour
   * le 78, celui de la facturation. Mais un repli n'est pas une certitude,
   * d'où l'origine rendue avec la valeur — et un champ toujours modifiable.
   */
  const livraison = useMemo(() => {
    const cp = (v?: string) => {
      const d = departement(String(v || '').trim().slice(0, 2));
      return /^(\d{2}|2[AB])$/.test(d) ? d : '';
    };
    if (dptLivraison) return { dpt: cp(dptLivraison), origine: 'saisi à la main' };

    const duDoc = cp(result?.codePostalLivraison);
    if (duDoc) return { dpt: duDoc, origine: 'adresse de livraison du document' };

    const cli = clients.find(c => c.id === creerDevisClientId);
    const liv = cli?.adressesLivraison?.find(a => cp(a.codePostal));
    if (liv) return { dpt: cp(liv.codePostal), origine: `livraison « ${liv.libelle || liv.ville} »` };

    const fact = cp(cli?.codePostal);
    if (fact) return { dpt: fact, origine: 'adresse de facturation, à défaut' };

    return { dpt: '', origine: '' };
  }, [dptLivraison, result, clients, creerDevisClientId]);

  /**
   * Le chiffrage du système du document : composants communs une fois,
   * pigment par teinte. Un seul calcul pour l'écran et pour le devis.
   */
  const chiffrageDocument = useMemo((): LigneChiffreeSysteme[] => {
    const sys = systemeDuDocument;
    if (!sys || !zonesDocument.length) return [];
    const retenus = new Set(
      sys.composants.filter(c => !c.obligatoire && optionsSysteme[`doc:${c.id}`]).map(c => c.id));
    /* Une ligne retirée d'une croix sort de l'écran, du total, du port et du
       devis ; « Retirés : » la rétablit. */
    return chiffrerZones(sys, zonesDocument, {
      conditionnelsRetenus: retenus,
      poidsParProduit: (produitId) => {
        if (!produitId) return undefined;
        const p = produitParId(produits, produitId);
        return p?.poids && p.poids > 0 ? p.poids : undefined;
      },
    }).filter(ls => !composantsRetires[`doc:${ls.cle}`])
      .map(ls => {
        const id = conditionnementChoisi[`doc:${ls.cle}`];
        const article = id ? catalogueSachets.find(a => a.id === id) : undefined;
        return article ? imposerConditionnement(ls, article, sys.surfaceKitM2) : ls;
      });
  }, [systemeDuDocument, zonesDocument, optionsSysteme, produits, composantsRetires, conditionnementChoisi, catalogueSachets]);

  const quantiteDocument = useCallback((ls: LigneChiffreeSysteme) =>
    quantiteManuelle[`doc:${ls.cle}`] ?? ls.contenants ?? Math.round(ls.quantiteKg * 100) / 100,
  [quantiteManuelle]);

  const produitDocument = useCallback((ls: LigneChiffreeSysteme) =>
    ls.composant.produitId ? produitParId(produits, ls.composant.produitId) : undefined,
  [produits]);

  /**
   * Frais de transport des produits plastique STI présents dans la demande.
   *
   * Le barème est celui du classeur ISOSIGN : messagerie au poids contre
   * affrètement à l'encombrement, le moins cher l'emporte. Il ne couvre QUE
   * le catalogue plastique — les panneaux et les supports relèvent d'un autre
   * barème, qu'on n'a pas. Les lignes qu'il ne sait pas chiffrer sont donc
   * laissées de côté plutôt que comptées à zéro.
   */
  const transport = useMemo(() => {
    if (!result?.lignes?.length || !livraison.dpt) return null;
    const detail: { texte: string; montant: number; explication: string }[] = [];
    let total = 0;
    result.lignes.forEach((l, i) => {
      if (ligneRetiree(i)) return;
      const cle = `d${i}`;
      const ref = choixOdoo[i]?.reference
        || produitDeLigne(i)?.referenceOdoo || produitDeLigne(i)?.reference || '';
      const art = articlePlastique(ref)
        || articlePlastique([l.reference, l.description].filter(Boolean).join(' ').trim());
      if (!art) return;
      /* On lit `quantiteManuelle` directement plutôt que d'appeler
         `quantiteDe` : ce raccourci est déclaré PLUS BAS dans le composant,
         et une constante n'existe pas avant sa ligne. L'appeler ici faisait
         lever « Cannot access before initialization » au premier rendu qui
         suivait le choix du client — l'analyse disparaissait et l'écran
         revenait au tableau de bord. */
      const qte = quantiteManuelle[cle] ?? (l.quantite || 1);
      const d = chiffrerTransport(art, qte, livraison.dpt);
      if (!d) return;
      total += d.montant;
      detail.push({ texte: art.reference, montant: d.montant, explication: d.explication });
    });
    /* PORT ISOSIGN, qui s'AJOUTE au port plastique.
     *
     * Les deux expéditions sont distinctes — le plastique part de chez STI,
     * les panneaux et supports de chez ISOSIGN — et le devis AF035816 les
     * réunit sur une seule ligne « BALISAGE + SV ». Le franco de 700 € se
     * juge donc sur les seules lignes ISOSIGN : le plastique voyage à part et
     * ne peut pas faire franchir un seuil qui ne le concerne pas. */
    let baseIsosign = 0;
    const lignesIsosign: { reference: string; designation?: string }[] = [];
    /* Les gammes ISOMARK et ISOFLOOR ont leur propre barème, au poids, et
       leurs propres expéditions — H1 depuis ISOSIGN, H2 depuis l'usine
       ISOMARK, ISOFLOOR à part. Les laisser dans le sac ISOSIGN leur faisait
       franchir un franco de 700 € qui ne les concerne pas. */
    const lignesGamme: LigneGamme[] = [];
    const clientPort = clients.find(c => c.id === creerDevisClientId);
    result.lignes.forEach((l, i) => {
      if (ligneRetiree(i)) return;
      const cle = `d${i}`;
      const odoo = choixOdoo[i];
      const local = produitDeLigne(i);
      const ref = odoo?.reference || local?.referenceOdoo || local?.reference || '';
      if (!ref || articlePlastique(ref)) return;   // le plastique a son barème
      const qte = quantiteManuelle[cle] ?? (l.quantite || 1);
      const designation = odoo?.designation || (local ? designationProduit(local) : '') || '';
      const categorie = odoo?.categorie || local?.categorie || '';
      const niveau = niveauGamme(categorie, local?.catalogue);
      const gamme = niveau !== null || estGamme(local?.catalogue);
      if (gamme) {
        // La règle du devis (`prixGamme`) : public de la fiche, remise client ou de gamme (revendeur).
        // Public du palier atteint quand le prix vient de la fiche locale.
        const pub = odoo?.fiche ?? (local ? publicPourQuantite(local, qte) : undefined);
        const remise = prixGamme({ prixHT: pub, categorie, catalogue: local?.catalogue }, clientPort?.remisesParCategorie, clientPort?.estRevendeur);
        const pu = prixManuel[cle] ?? (remise ? remise.prix : (odoo?.contrat ?? pub ?? 0));
        lignesGamme.push({ reference: ref, designation, quantite: qte,
                           montant: (Number(pu) || 0) * qte, niveau, adr: !!local?.adr,
                           poidsUnitaire: local?.poids && local.poids > 0 ? local.poids : undefined });
        return;
      }
      const pu = prixManuel[cle] ?? odoo?.contrat ?? 0;
      baseIsosign += (Number(pu) || 0) * qte;
      lignesIsosign.push({ reference: ref, designation: odoo?.designation });
    });
    /* LES COMPOSANTS D'UN SYSTÈME VOYAGENT AUSSI.
     *
     * Une ligne système ne retient aucun article : elle était sautée ici, et
     * « Pavés à coller » — pavés, colle Eclipse, quartz, tous ISOMARK H2 —
     * partait sans le port ISOMARK que la même demande portait quand elle
     * se chiffrait en article (51 € sous le franco de 1 000 €). Chaque
     * composant rattaché à un article rejoint donc le sac de sa gamme, avec
     * la quantité et le prix que l'écran lui donne ; un composant sans
     * article n'a ni gamme ni poids connus et reste de côté. */
    const composantAuPort = (p: Produit | undefined, qte: number, cle: string) => {
      if (!p || !(qte > 0)) return;
      const ref = p.referenceOdoo || p.reference || '';
      if (!ref || articlePlastique(ref)) return;
      const categorie = p.categorie || '';
      const niveau = niveauGamme(categorie, p.catalogue);
      const remise = prixGamme(p, clientPort?.remisesParCategorie, clientPort?.estRevendeur, qte);
      const pu = prixManuel[cle] ?? (remise ? remise.prix : publicPourQuantite(p, qte));
      if (niveau !== null || estGamme(p.catalogue)) {
        lignesGamme.push({ reference: ref, designation: designationProduit(p), quantite: qte,
                           montant: (Number(pu) || 0) * qte, niveau, adr: !!p.adr,
                           poidsUnitaire: p.poids && p.poids > 0 ? p.poids : undefined });
      } else {
        baseIsosign += (Number(pu) || 0) * qte;
        lignesIsosign.push({ reference: ref, designation: designationProduit(p) });
      }
    };
    result.lignes.forEach((l, i) => {
      if (!systemesDetectes.has(i) || ligneRetiree(i)) return;
      for (const ls of lignesSystemeDe(i, l.quantite)) {
        const p = ls.composant.produitId ? produitParId(produits, ls.composant.produitId) : undefined;
        composantAuPort(p, quantiteComposant(i, ls), `d${i}:${ls.composant.id}`);
      }
    });
    for (const ls of chiffrageDocument) {
      composantAuPort(produitDocument(ls), quantiteDocument(ls), `doc:${ls.cle}`);
    }

    const isosign = lignesIsosign.length
      ? chiffrerPortIsosign(baseIsosign, lignesIsosign)
      : null;
    const gammes = lignesGamme.length ? portGammes(lignesGamme) : [];

    if (isosign) total += isosign.montant;
    for (const g of gammes) total += g.montant;
    return (detail.length || isosign || gammes.length)
      ? { total, detail, isosign, gammes }
      : null;
  }, [result, livraison.dpt, choixOdoo, produitDeLigne, quantiteManuelle, prixManuel,
      systemesDetectes, lignesSystemeDe, quantiteComposant, produits,
      chiffrageDocument, produitDocument, quantiteDocument, clients, creerDevisClientId, ligneRetiree]);

  /* Date de la dernière synchronisation réussie. Une grille périmée est
     indiscernable d'une grille à jour : il faut la montrer. */
  useEffect(() => {
    if (!open) return;
    supabase
      .from('grille_synchro')
      .select('fin')
      .eq('etat', 'terminé')
      .order('fin', { ascending: false })
      .limit(1)
      .then(({ data }) => setGrilleMaj(data?.[0]?.fin ?? ''));
  }, [open]);

  const synchroniserGrilles = useCallback(async () => {
    setGrilleEnCours(true);
    try {
      const { data, error } = await supabase.functions.invoke('odoo-grille-sync', {
        body: { niveaux: ['R1', 'R2', 'R3', 'R4'] },
      });
      if (error) throw error;
      const faits = (data?.contrats || []) as { nom: string; lignes: number }[];
      if (!faits.length) {
        toast.warning(data?.message || 'Aucune grille trouvée chez Odoo.');
      } else {
        const total = faits.reduce((t, c) => t + (c.lignes || 0), 0);
        toast.success(`${faits.length} grille(s), ${total} ligne(s) recopiée(s).`);
        setGrilleMaj(new Date().toISOString());
      }
    } catch (e) {
      toast.error(`Synchronisation impossible : ${(e as Error).message}`);
    } finally {
      setGrilleEnCours(false);
    }
  }, []);

  const referencesDuDevis = useMemo(() => {
    const refs = new Set<string>();
    (result?.lignes ?? []).forEach((l, i) => {
      const p = produitDeLigne(i);
      if (p) refs.add(p.referenceOdoo || p.reference);
      /* La référence ÉCRITE PAR LE CLIENT, même quand MonCRM ne la connaît
         pas. C'est une lecture par code, la plus sûre qui soit, et elle ne
         coûte rien quand le code n'existe pas chez Odoo : il ne remonte
         simplement aucune fiche. Sans elle, un article que le client
         désigne exactement mais qui manque à la copie locale n'était
         atteignable que par la recherche approximative. */
      const brute = String(l.reference || '').trim();
      if (brute.length >= 4 && /[.\d]/.test(brute)) refs.add(brute.toUpperCase());

      /* LES COMPOSANTS D'UN SYSTÈME SONT LES ARTICLES VENDUS.
       *
       * Une ligne système ne retient aucun article, donc n'apportait aucune
       * référence. Sur un document qui n'en contient qu'une — « HORUS systeme
       * flowshield comfort 30m² » — la liste tombait à zéro et l'appel à Odoo
       * était sauté tout entier : plus de contrat cadre, plus de client
       * reconnu, et des composants tarifés au catalogue faute de grille.
       *
       * Ce sont pourtant les composants qu'on facture, et ils portent chacun
       * leur référence. On les envoie donc chercher leur prix contrat comme
       * n'importe quel autre article. Toutes les variantes sont couvertes,
       * pas seulement celle retenue : la liste reste ainsi stable quand on
       * change de variante ou qu'on coche une option, au lieu de relancer
       * Odoo à chaque clic. */
      const sys = systemesDetectes.get(i);
      if (sys) {
        for (const v of sys.variantes) {
          for (const c of v.composants) {
            const pc = c.produitId ? produitParId(produits, c.produitId) : undefined;
            if (pc) refs.add(pc.referenceOdoo || pc.reference);
          }
        }
      }
    });
    /* Les composants du système du document, pour la même raison. */
    for (const v of systemeDocument?.rap.variantes ?? []) {
      for (const c of v.composants) {
        const pc = c.produitId ? produitParId(produits, c.produitId) : undefined;
        if (pc) refs.add(pc.referenceOdoo || pc.reference);
      }
    }
    for (const a of accompagnements) {
      const p = produits.find(x => x.id === a.produitId);
      if (p) refs.add(p.referenceOdoo || p.reference);
    }
    /* L'article Odoo qu'un souvenir désigne, lu par son code. */
    for (const memo of memoireDeLigne.values()) {
      if (!produitDeMemoire(memo, produits)) refs.add(memo.reference.trim().toUpperCase());
    }
    return [...refs];
  }, [result, accompagnements, produits, produitDeLigne, systemesDetectes, systemeDocument, memoireDeLigne]);

  useEffect(() => {
    /* Devis d'un CONCURRENT : le partenaire du document est le concurrent, pas
       un client d'ISOSIGN. Odoo se questionne avec le client choisi dans le
       panneau — et avec lui seul : chercher « Reflex » comme client Odoo
       ramènerait un contrat qui n'a rien à voir. */
    const estConcurrent = result?.typeDocument === 'devis_concurrent';
    const cli = clients.find(c => c.id === (estConcurrent ? dcClientId : creerDevisClientId));
    /* Sans client MonCRM, on interroge quand même Odoo avec ce que le message
       a livré : l'adresse de l'expéditeur suffit à retrouver la société et son
       contrat. C'est ainsi que procède le Chiffrage. */
    /* L'adresse de l'expéditeur désigne une agence précise ; la raison sociale
       peut en désigner plusieurs. On la lit donc dans le message analysé. */
    const indices = extraireIndices(analyseTexteRef.current || '');
    const sigOdoo = signature;
    /* Raison sociale devinée du texte, faute d'adresse.
     *
     * Le glisser-déposer d'un .msg apporte les en-têtes et l'image de
     * signature : l'adresse de l'expéditeur y est toujours. Un copier-coller,
     * lui, ne donne souvent que le corps du message — Outlook ne met pas les
     * en-têtes dans le presse-papiers, et la signature est une image qui ne se
     * colle pas en texte. Sans adresse, aucun critère n'était formé, l'appel à
     * Odoo n'avait pas lieu, et l'on perdait TOUT : contrat cadre, contacts,
     * et jusqu'aux propositions d'articles, qui pourtant ne dépendent pas du
     * client.
     *
     * `extraireIndices` sait repérer les raisons sociales dans le texte — les
     * libellés suivis de SARL, SAS, SIGNALISATION, MARQUAGE… « REFLEX
     * Signalisation » écrit dans une signature textuelle suffit. C'est moins
     * sûr qu'une adresse, mais infiniment mieux que rien. */
    const societeDuTexte = indices.noms.find(n => n.length >= 4 && !/@/.test(n));

    const critere = cli
      ? { email: cli.email, societe: cli.societe, nom: cli.nom, ville: cli.ville }
      : estConcurrent ? null
      : (sigOdoo?.email || indices.emails[0] || sigOdoo?.societe
         || societeDuTexte || result?.nomPartenaire)
        ? {
            email: sigOdoo?.email || indices.emails[0],
            /* Le domaine avant le nom deviné : « thierry@reflex-signalisation.fr »
               dit REFLEX SIGNALISATION, quand le modèle proposait « Manue »,
               le prénom de la personne à qui le message était adressé. Passer
               ce prénom à Odoo l'envoyait chercher un partenaire qui n'existe
               pas — ou pire, un homonyme. */
            societe: sigOdoo?.societe
              || societeDepuisEmail(sigOdoo?.email || indices.emails[0])
              || societeDuTexte
              || result?.nomPartenaire,
            nom: sigOdoo?.nom || result?.nomPartenaire,
            ville: sigOdoo?.ville || indices.villes[0] || emlContactRef.current?.ville,
          }
        : null;

    /* Les demandes qu'aucun article MonCRM ne satisfait : on les fait chercher
       directement dans le catalogue d'Odoo. La copie locale est incomplète —
       le support acier galva Ø60 en 3500 n'y figure pas alors qu'Odoo le
       facture 39,852 € — et à moitié non tarifée. C'est la voie qu'avait prise
       le Chiffrage local, et c'est elle qui trouve les prix. */
    /* On interroge Odoo pour TOUTES les lignes, même celles qu'un article
       MonCRM semble satisfaire.
       Sur « Support Ø 60 mm long 3.50 m », le rapprochement local retenait
       SA603500CUS — un tube alu anodisé — avec assurance : le diamètre et la
       longueur concordent. La ligne n'était donc jamais envoyée à Odoo, et le
       vrai support acier galva, SG60.3500.IS.BRUT, ne pouvait pas être
       proposé. Un article local plausible n'est pas une raison de ne pas
       demander à la source. */
    const aChercher = (result?.lignes || [])
      .map((l, i) => ({
        /* Une ligne système ne désigne pas un article : la chercher chez Odoo
           ne peut ramener qu'un homonyme — le mot « système » y trouve un kit
           de crochets pour panneau. Elle se chiffre par ses composants, qui
           portent chacun leur propre référence. */
        texte: estLigneSysteme(i) || estPanneauAVerifier(texteDemande(l, i)) ? '' : texteRechercheOdoo(l, i),
        quantite: quantiteManuelle[`d${i}`] ?? (l.quantite || 1),
      }))
      .filter(r => r.texte.length >= 2)
      /* PLAFOND DES LIGNES ENVOYÉES À ODOO.
       *
       * Il était à douze parce que les recherches partaient l'une après
       * l'autre, chacune redemandant jusqu'à sept fois la même chose en
       * relâchant ses critères un par un : une treizième ligne, c'était dix
       * secondes de plus. Elles partent désormais par paquets de huit, et une
       * échelle de relâchement tient en une seule requête. Le coût d'une
       * ligne supplémentaire a été divisé par sept.
       *
       * Vingt, pas l'infini : une demande qui en compte davantage n'est plus
       * un devis mais un bordereau, et il vaut mieux la traiter en plusieurs
       * fois que de faire attendre une minute. */
      .slice(0, 20);

    /* Sans critère, Odoo n'est pas interrogé du tout — et l'utilisateur n'en
       savait rien. Un copier-coller sans adresse ni raison sociale donnait une
       analyse muette, sans qu'on comprenne pourquoi le glisser-déposer du même
       message marchait. On le dit maintenant, et désigner le client à la main
       relance tout. */
    setOdooMuet(!critere ? 'sans-client' : null);
    /* Le contrat cadre et le client ne dépendent pas des articles : un
       document dont tous les composants manquent au catalogue n'apporte
       aucune référence, et laisserait pourtant le contrat à l'écran s'il y a
       un système à chiffrer. On interroge donc Odoo dès qu'il y a de quoi
       reconnaître le client ET quelque chose à tarifer, système compris. */
    /* Une offre de prix est déjà tarifée : on ne la redemande pas à Odoo. */
    const aTarifer = result?.typeDocument !== 'offre_prix' && (referencesDuDevis.length || aChercher.length
      || systemesDetectes.size || systemeDocument);
    if (!critere || !aTarifer) {
      /* L'écran est vidé : la demande précédente n'est plus « appliquée ».
         Sans cet oubli, y revenir — retirer un article puis le remettre —
         serait pris pour un état déjà à l'écran, et rien ne se rechargerait. */
      cleOdooRef.current = '';
      demandeOdooRef.current?.controleur.abort();
      demandeOdooRef.current = null;
      setContratOdoo(null); setTrouvaillesOdoo({});
      setTarificationEnCours(false);
      return;
    }
    const corps: CorpsAppelOdoo = {
      client: critere,
      lignes: referencesDuDevis.map(r => ({ reference: r, quantite: 1 })),
      recherches: aChercher,
      /* Niveau imposé : Odoo ira lire la grille de CE niveau au lieu de
         celle rattachée au client. Rien n'est copié en local. */
      /* R0 n'a pas de contrat chez Odoo : l'imposer n'y chargerait rien, et
         le calcul local (`prixAuNiveau`) s'en charge. */
      niveau: niveauForce && niveauForce !== 'R0' ? niveauForce : undefined,
      /* Niveau affiché, envoyé comme FILET : il ne sert que si le client
         n'a aucun contrat rattaché. Sans lui, l'absence de rattachement
         faisait retomber la tarification sur la liste de prix, qui
         recalcule depuis des fiches à 1 €. */
      niveauDefaut: niveauRemise,
    };
    const cle = cleAppelOdoo(corps);

    /* RIEN N'A CHANGÉ POUR ODOO : on ne redemande pas.
       C'est le cas de loin le plus fréquent — une écriture dans `clients`, un
       article corrigé qui porte la même référence Odoo, une variante de
       système cochée. L'état affiché est déjà le bon ; le reconstruire à
       l'identique ferait clignoter l'écran pour rien. */
    if (cle === cleOdooRef.current) { setTarificationEnCours(false); return; }

    /* DÉJÀ EN ROUTE. L'effet se rejoue pendant que la réponse se fait
       attendre — il suffit d'une écriture dans `clients`. Relancer la MÊME
       demande la ferait repartir de zéro à chaque fois, et sur un document
       qui met dix secondes elle ne serait jamais arrivée au bout. */
    if (demandeOdooRef.current?.cle === cle) return;

    /* La demande précédente ne sert plus à personne : on l'abandonne pour de
       bon. Sans ce signal, un drapeau local se contentait d'ignorer la
       réponse pendant qu'Odoo continuait de travailler, et les appels
       s'empilaient derrière celui dont on avait besoin. */
    demandeOdooRef.current?.controleur.abort();
    demandeOdooRef.current = null;

    /* La réponse déjà obtenue pour cette demande. Revenir sur un choix — le
       défaire puis le refaire — retombe sur une demande déjà posée, et
       l'attente était alors intégralement rejouée. */
    const enCache = cacheOdooRef.current.get(cle);

    /* DÉLAI DE GRÂCE. Corriger trois articles de suite lançait trois appels,
       dont les deux premiers ne servaient à rien mais occupaient Odoo — et la
       réponse utile arrivait derrière eux. On attend que la main s'arrête.
       Une demande déjà en cache n'attend pas : il n'y a rien à ménager. */
    setTarificationEnCours(true);
    const minuteur = setTimeout(() => { void lancer(); }, enCache ? 0 : 500);

    async function lancer() {
      const controleur = new AbortController();
      demandeOdooRef.current = { cle, controleur };
      /* Cette réponse est-elle encore celle qu'on attend ? Le drapeau local
         d'autrefois était propre à UN passage de l'effet ; il retombait donc
         sur une demande identique relancée entre-temps, dont le résultat
         n'était plus appliqué. La demande en cours fait seule autorité. */
      const caduque = () => demandeOdooRef.current?.controleur !== controleur;
      try {
        const data = enCache ?? await (async () => {
          const { data: recu } = await supabase.functions.invoke('odoo-prix', {
            body: corps,
            signal: controleur.signal,
          });
          if (recu) cacheOdooRef.current.set(cle, recu);
          return recu;
        })();
        if (caduque()) return;
        cleOdooRef.current = cle;
        /* Les articles supprimés du catalogue ne reviennent pas par Odoo. */
        const noire = await chargerListeNoire();
        const brutes = (data?.trouvailles || {}) as Record<string, TrouvailleOdoo[]>;
        const trouvailles: Record<string, TrouvailleOdoo[]> = {};
        for (const [k, v] of Object.entries(brutes)) {
          trouvailles[k] = (v || []).filter(t => !noire.has(String(t.reference || '').trim().toUpperCase()));
        }
        setTrouvaillesOdoo(trouvailles);
        /* Les fiches lues par référence exacte, gardées entières : le panneau
           Odoo doit pouvoir les proposer comme n'importe quelle trouvaille. */
        const fiches: Record<string, TrouvailleOdoo> = {};
        for (const [ref, v] of Object.entries((data?.prix || {}) as Record<string, any>)) {
          if (!v || noire.has(ref.trim().toUpperCase())) continue;
          fiches[ref] = {
            reference: ref,
            designation: v.designation || ref,
            categorie: '', unite: '',
            contrat: v.contrat ?? null,
            fiche: v.fiche || 0,
            cout: v.cout || 0,
            /* Lue par son code, pas devinée : aucune incertitude. */
            certitude: 1,
          };
        }
        setFichesOdoo(fiches);

        /* Les interlocuteurs de la société. On présélectionne celui dont
           l'adresse est celle de l'expéditeur — pas celui dont le prénom
           traîne dans le corps du message. */
        /* Odoo écrit « (Vide) » dans la fonction de certains contacts : ce
           n'est pas une fonction, et elle finissait sur la fiche client. */
        const cts = ((data?.contacts || []) as ContactOdoo[]).map(c => ({
          ...c,
          fonction: /^\s*\(?\s*(vide|néant|neant|-+)?\s*\)?\s*$/i.test(c.fonction || '') ? '' : c.fonction,
        }));
        setContactsOdoo(cts);
        /* Le NOM du signataire prime sur l'adresse.
           Le bloc de signature de REFLEX porte « Thierry BARAILLER » au-dessus
           de « contact@reflex-signalisation.fr » — une boîte partagée. Chercher
           d'abord par l'adresse ramenait la personne qui tient cette boîte,
           l'assistante, et non le signataire. Les adresses génériques sont donc
           écartées de l'identification : elles désignent l'entreprise. */
        const parNom = contactDuSignataire(cts, [sigOdoo?.nom, indices.expediteur]);
        const adresses = [sigOdoo?.email, ...indices.emails]
          .filter((e): e is string => !!e && !adresseGenerique(e))
          .map(e => e.toLowerCase());
        const parMail = cts.find(c => c.email && adresses.includes(c.email.toLowerCase()));
        const contactPreselectionne = parNom || parMail
          || contactNommeDansTexte(cts, texteMailCompletRef.current || analyseTexteRef.current || '');
        /* Ne jamais écraser un choix déjà fait. Cet effet se rejoue dès qu'une
           référence du devis change — donc au moindre article rectifié — et il
           remettait alors la présélection, effaçant le contact désigné à la
           main. C'est ce qui faisait « revenir en arrière ». */
        setContactRetenu(prev => {
          if (prev && cts.some(c => String(c.id) === prev)) return prev;
          return String(contactPreselectionne?.id ?? '');
        });
        /* Client absent de MonCRM mais connu d'Odoo : on propose de l'importer.
         *
         * ⚠️ **« ABSENT » N'EST PAS « PAS ENCORE SÉLECTIONNÉ ».** La condition
         * ne regardait que `cli`, c'est-à-dire le client RETENU à l'écran. Tant
         * qu'on n'avait rien choisi — le cas même où l'on hésite — le bandeau
         * annonçait « AGILIS IDF ROISSY CDG existe dans Odoo mais pas encore
         * dans MonCRM » alors que la fiche existait. Il invitait à créer ce qui
         * était déjà là, et c'est ainsi que le fichier s'est retrouvé avec deux
         * « Cyrpien ALLART / AGILIS IDF ROISSY CDG » le 11/09/2026.
         *
         * On cherche donc pour de bon, par l'adresse du partenaire Odoo — celle
         * de la fiche comme celles de ses contacts, puisque c'est ce couple qui
         * sert à la retrouver partout ailleurs. */
        const mailOdoo = String(data?.coordonnees?.email || '').trim().toLowerCase();
        const dejaAuFichier = mailOdoo
          ? clients.some(c =>
              String(c.email || '').trim().toLowerCase() === mailOdoo
              || (c.contacts || []).some(ct =>
                String(ct.email || '').trim().toLowerCase() === mailOdoo))
          : false;
        /* ODOO A RECONNU LA SOCIÉTÉ, LE FICHIER DOIT SUIVRE.
         *
         * Demande EMPREINTE SIGNA du 28/09/2026 : Odoo trouvait la société,
         * son contrat cadre et son interlocuteur « Martial MARLIERE »
         * (`martialmarliere@gorez.fr`), et l'écran restait sans client — la
         * fiche MonCRM « Martial Marlière / Empreinte Signalisation » porte une
         * autre adresse. Le contact présélectionné et la fiche Odoo désignent
         * pourtant une personne connue : on la cherche au fichier
         * (`clientsParPersonne`, adresse personnelle ou prénom + nom), et on ne
         * retient qu'une réponse UNIQUE, sans jamais remplacer un client déjà
         * choisi. */
        const ctPre = contactPreselectionne;
        const connusParOdoo = cli ? [] : clientsParPersonne(
          [ctPre?.nom, data?.coordonnees?.nom].filter(Boolean).join('\n'),
          [ctPre?.email, data?.coordonnees?.email].filter((e): e is string => !!e),
          clients);
        if (connusParOdoo.length === 1) {
          console.log('[client] reconnu par le contact Odoo : %s (%s)',
            connusParOdoo[0].nom, connusParOdoo[0].societe || '-');
          setCreerDevisClientId(prev => prev || connusParOdoo[0].id);
        }
        if (!cli && !dejaAuFichier && !connusParOdoo.length && data?.coordonnees?.nom) {
          setClientOdoo({ ...data.coordonnees, societe: data.societe || data.coordonnees.nom });
        } else setClientOdoo(null);
        if (data?.contrat) {
          const prix: Record<string, number> = {};
          for (const [ref, v] of Object.entries((data.prix || {}) as Record<string, any>)) {
            if (v?.contrat != null) prix[ref] = v.contrat;
          }
          const isomark: Record<string, number> = {};
          for (const [ref, v] of Object.entries((data.prix || {}) as Record<string, any>)) {
            if (v?.isomark != null) isomark[ref] = v.isomark;
          }
          setContratOdoo({
            contrat: data.contrat, societe: data.societe || data.partenaire || '', prix, isomark,
            societeIncertaine: !!data.societeIncertaine,
            cadre: String(data.contratCadre || ''),
            cadreActif: !!data.contratCadreActif,
            cadreTarife: !!data.contratCadreTarife,
            niveauApplique: String(data.niveauApplique || ''),
            niveauParDefaut: !!data.niveauParDefaut,
          });
        } else setContratOdoo(null);
      } catch {
        /* Un abandon volontaire n'est pas une panne : vider l'écran effacerait
           le contrat cadre affiché au profit d'une demande qu'on vient
           soi-même d'annuler. */
        if (!caduque()) { setContratOdoo(null); setTrouvaillesOdoo({}); setFichesOdoo({}); }
      } finally {
        /* ⚠️ Seule la demande ENCORE ATTENDUE éteint le témoin. Une demande
           abandonnée qui s'éteindrait en partant laisserait l'écran annoncer
           « terminé » alors que sa remplaçante travaille encore. */
        if (!caduque()) setTarificationEnCours(false);
      }
    }

    /* On n'annule PAS la demande en cours au démontage de l'effet : il se
       rejoue à tout propos, et l'abandonner à chaque fois revenait à ne
       jamais la laisser aboutir. Elle est abandonnée au passage suivant, et
       seulement si la demande a réellement changé. */
    return () => { clearTimeout(minuteur); };
    /* ⚠️ **LA GAMME ET LA CLASSE DOIVENT RELANCER LA RECHERCHE.**
       Elles y manquaient, et l'`eslint-disable` ci-dessous empêchait l'outil
       de le dire. Changer « Classe 2 » en « Classe 1 » ne redemandait donc
       RIEN : l'écran affichait le nouveau réglage, la question posée à Odoo
       gardait l'ancienne classe, et les propositions restaient celles du C2.
       Il fallait relancer l'analyse entière pour que le choix soit pris en
       compte — autant dire que le sélecteur ne servait à rien.

       TOUT CE QUI COMPOSE LA QUESTION DOIT FIGURER ICI. `texteRechercheOdoo`
       est bâti sur gamme, classe, libellé corrigé à la main et réglages
       d'agglomération ; quatre d'entre eux manquaient, et chacun produisait
       le même silence.

       ⚠️ `libelleManuel` est le plus coûteux des quatre : **corriger le
       libellé d'une ligne est précisément la façon de rattraper un mauvais
       rapprochement**, et c'était sans effet — on réécrivait la demande, et
       Odoo continuait de répondre à l'ancienne. Le délai de grâce de 500 ms
       existe pour ce cas : on attend que la frappe s'arrête.

       Le NIVEAU de tarif, lui, était déjà là (`niveauForce`).

       Ce sont des valeurs simples, pas des fonctions : les ajouter ne peut
       pas boucler. Et si rien n'a bougé pour Odoo, la clé d'appel
       (`cleAppelOdoo`) arrête la demande avant le réseau. */
    // `quantiteManuelle` volontairement hors dépendances :
    // les inclure relancerait l'appel Odoo à chaque frappe dans une quantité.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [creerDevisClientId, dcClientId, clients, referencesDuDevis, result, signature, niveauForce,
      gammePanneau, classePanneau, libelleManuel, nomAgglo, hcAgglo, mentionAgglo,
      systemesDetectes, estLigneSysteme, systemeDocument]);

  /**
   * Retient d'office la meilleure proposition Odoo.
   *
   * Odoo est la source : quand il trouve l'article et que le catalogue local
   * ne l'a pas, laisser la ligne en « — Libre — » n'apporte rien. Elle
   * obligeait à cliquer pour valider ce que l'appli savait déjà, et surtout
   * elle partait au devis SANS PRIX si on oubliait de le faire.
   *
   * Trois garde-fous :
   *  - un article déjà retenu, ici ou dans le catalogue local, n'est jamais
   *    écrasé ;
   *  - un retrait explicite est mémorisé et n'est pas défait au rechargement ;
   *  - la certitude du rapprochement voyage avec la proposition, pour que
   *    l'affichage distingue « acquis » de « à vérifier ». On retient dans
   *    les deux cas — une ligne sans prix est le pire des états — mais on ne
   *    fait pas passer une hypothèse pour une certitude.
   */
  useEffect(() => {
    const lignes = result?.lignes;
    if (!lignes?.length) return;
    setChoixOdoo(prev => {
      const n = { ...prev };
      let change = false;
      lignes.forEach((l, i) => {
        /* Une ligne système est déjà chiffrée par ses composants : lui coller
           en plus un article Odoo la ferait compter deux fois. */
        /* ⚠️ Une proposition retenue D'OFFICE se réévalue : changer la classe
           à l'écran la laissait sur l'ancienne (un C1 pour une demande C2).
           Seul un clic la fige. */
        if ((n[i] && !odooDOfficeRef.current.has(i)) || refusOdoo.has(i)
            || produitDeLigne(i) || estLigneSysteme(i)) return;
        /* Ligne de plan : seule la fiche lue par RÉFÉRENCE EXACTE se retient
           d'office. Ce que la recherche par mots ramène — Urville, une
           variante D3 voisine d'un Tasman qu'Odoo n'a pas créé — se propose,
           sans plus : un D3.1900.1500 ne vaut pas un 4151 × 2550. */
        if (planKadri && !fichesOdoo[String(l.reference || '').trim().toUpperCase()]) return;
        /* LE SOUVENIR D'UN ARTICLE ODOO : la correction faite au devis
           d'avant, lue par son code — elle passe devant la recherche. */
        const memo = memoireDeLigne.get(i);
        const ficheMemo = memo && fichesOdoo[memo.reference.trim().toUpperCase()];
        if (ficheMemo) {
          odooDOfficeRef.current.add(i);
          if (n[i]?.reference !== ficheMemo.reference) { n[i] = ficheMemo; change = true; }
          return;
        }
        /* Même ordre qu'à l'affichage : la fiche lue par référence exacte
           d'abord, la recherche par mots ensuite. */
        const brute = String(l.reference || '').trim().toUpperCase();
        const exacte = brute ? fichesOdoo[brute] : undefined;
        /* Un code posé par une règle n'accepte que lui-même : la recherche par
           mots ramenait PIGMENT25KG.L3016 — 25 kg — pour un pigment de 2,5 kg. */
        if (l.referenceImposee && !exacte) return;
        /* Même contrôle qu'à l'affichage : une proposition qu'on n'aurait pas
           montrée ne doit pas être retenue d'office dans son dos. */
        const props = exacte
          ? [exacte]
          : (trouvaillesOdoo[texteRechercheOdoo(l, i)] || []).filter(
              t => memeFamille(texteDemande(l, i), `${t.reference} ${t.designation || ''}`));
        if (!props.length) return;
        /* ⚠️ L'ORDRE D'ODOO N'EST PAS L'ORDRE DE CE QU'ON VEND. Sur
           « panneau AK3 » il rend le AK3.1000 avant le AK3.700 : retenir le
           premier posait un 1000 à 50,02 € là où la règle dit gamme Petite,
           soit le 700 à 39,41 €. On applique donc les mêmes défauts métier
           qu'à la main (voir `variantesParDefaut`), en gardant l'ordre de
           pertinence d'Odoo à l'intérieur de ce qui reste. */
        /* ⚠️ **LE TEXTE ENRICHI, PAS LA DEMANDE BRUTE.** La demande du client
           ne dit ni la gamme ni la classe — « panneau KC1 chantier interdit au
           public » n'en souffle mot — et les défauts métier comblaient alors
           ce silence par leurs propres valeurs : classe 2, alors que l'écran
           affiche Classe 1 et que le devis Odoo porte du C1. La proposition
           juste, KC1.800.600.C1.BTR.R.IS.BRUT, était écartée au profit d'une
           C2. `texteRechercheOdoo` porte la gamme et la classe choisies à
           l'écran — c'est la même chaîne qui a servi à interroger Odoo, donc
           la seule qui puisse en trier la réponse sans la contredire. */
        const gardees = new Set(variantesParDefaut(
          props.map(t => ({ reference: t.reference, description: t.designation })),
          texteRechercheOdoo(l, i),
        ));
        const choix = props.find(t => gardees.has(t.reference)) ?? props[0];
        odooDOfficeRef.current.add(i);
        if (n[i]?.reference === choix.reference) return;
        n[i] = choix;
        change = true;
      });
      return change ? n : prev;
    });
  }, [trouvaillesOdoo, fichesOdoo, result, refusOdoo, produitDeLigne, texteRechercheOdoo,
      estLigneSysteme, texteDemande, planKadri, memoireDeLigne]);

  /**
   * Prix d'un article : celui du contrat, celui du catalogue, et le retenu.
   *
   * Le tarif ISOMARK l'emporte quand il diffère du contrat Odoo. Ce n'est pas
   * un caprice : une remise oubliée dans Odoo y fait apparaître un prix plus
   * élevé que le tarif applicateur, et c'est ce dernier qui a été annoncé au
   * client. Les deux restent affichés — l'écart se voit, il ne se subit pas.
   */
  const prixDetail = useCallback((
    p: typeof produits[number] | undefined,
    prixImpose?: number | null,
    /** Quantité de la ligne : le prix public est celui de son palier. */
    quantite?: number,
  ) => {
    if (!p) return { retenu: prixImpose ?? 0, contrat: null as number | null, catalogue: 0, source: 'aucun' as const, remise: null as PrixGamme | null };
    const ref = p.referenceOdoo || p.reference;
    const contrat = contratOdoo?.prix[ref] ?? null;
    /* ⚠️ LE PALIER DE LA QUANTITÉ, PAS LE PRIX DE LA FICHE : 100
       PTSNCFALERTE100 partaient au public du palier de 10. */
    const catalogue = publicPourQuantite(p, quantite);

    /* Remise de gamme. Le catalogue ISOMARK/ISOFLOOR ne porte que le TARIF
       PUBLIC ; la remise applicateur se lit sur la catégorie Odoo de
       l'article — « ISOMARK / H1 » à 50 %, « ISOMARK / H2 » à 30 %, ISOFLOOR
       à 30 %.
       ⚠️ Sur le PRIX PUBLIC DE LA FICHE, jamais `prixTarif`, et pour un
       client REVENDEUR seulement (règle du 14/10/2026, `prixGamme`) : un
       client sans remise saisie paie le public — FLOWFASTF1 à 130,36 €, pas
       79,22 € (30 % d'un `prixTarif` de 113,17 €). */
    const client = clients.find(c => c.id === creerDevisClientId);
    const gamme = client?.estRevendeur && (estGamme(p.catalogue) || niveauGamme(p.categorie, p.catalogue))
      ? prixApplicateur(catalogue, p.categorie, p.catalogue)
      : null;
    /* LA FICHE CLIENT PASSE AVANT LE TARIF DE GAMME.
     *
     * Le prix revendeur est le prix PUBLIC moins la remise que le client a
     * négociée pour cette famille — c'est la règle, et les exceptions sont
     * précisément ce que sa fiche enregistre. Le tarif de gamme n'est qu'un
     * défaut pour les clients qui n'ont rien de négocié.
     *
     * Les deux donnaient 30 % chez HORUS, mais pas sur la même base : la
     * gamme remise `prixTarif` quand il existe — 244,80 € sur l'Hydraseal
     * DPM — là où le prix public est à 264,70 €. Le seau partait à 171,36 €
     * au lieu de 185,29 €, et le devis entier était faux de 13,93 €. */
    const negociee = prixRevendeur(catalogue, p.categorie, client?.remisesParCategorie);
    const remise = negociee ?? (gamme && gamme.remise > 0 ? gamme : null);

    if (prixImpose !== undefined && prixImpose !== null) {
      return { retenu: prixImpose, contrat, catalogue, source: 'règle' as const, remise };
    }
    /* Niveau forcé : le même calcul que le devis. */
    if (niveauForce) {
      const auNiveau = prixAuNiveau(p, niveauForce, grillesNiveau[niveauForce], grillesNiveau.R4);
      if (auNiveau) return { retenu: auNiveau.prix, contrat, catalogue, source: 'contrat' as const, remise };
      /* R0 = prix public : ce que la grille ne couvre pas prend la fiche, pas
         le contrat du client — sauf gamme remisée, traitée plus bas. */
      if (niveauForce === 'R0' && !remise) {
        return catalogue > SEUIL_PRIX_FACTICE
          ? { retenu: catalogue, contrat, catalogue, source: 'catalogue' as const, remise }
          : { retenu: 0, contrat, catalogue, source: 'absent' as const, remise };
      }
    }
    /* Le tarif ISOMARK doit primer sur le contrat quand il diffère — une remise
       oubliée dans Odoo y fait apparaître un prix qui n'est pas celui annoncé
       au client. Mais il faut le VRAI tarif ISOMARK, qui vit dans une liste de
       prix Odoo dédiée. Le prix rangé dans MonCRM, lui, est le TARIF PUBLIC :
       l'ARAVIS y vaut 90,86 € quand le tarif ISOMARK est à 63,60 €. S'en
       servir gonflerait les devis. La bascule n'agit donc que lorsque la
       fonction odoo-prix renvoie ce tarif — voir la note en fin de séance. */
    /* Le tarif applicateur ISOMARK est désormais rangé sur l'article, issu du
       catalogue PDF et rapproché à la main. Il est DÉJÀ remisé — H1 à 50 %,
       H2 à 30 % — et prime sur le contrat Odoo quand il en diffère : une
       remise oubliée dans Odoo y ferait apparaître un prix jamais annoncé. */
    const tarifMetier = remise ? remise.prix : contratOdoo?.isomark?.[ref];
    if (tarifMetier != null && contrat !== null
        && Math.abs(contrat - tarifMetier) >= 0.01) {
      return { retenu: tarifMetier, contrat, catalogue: tarifMetier,
               source: (remise?.libelle || p.sourceTarif || 'catalogue métier') as any, remise };
    }
    if (contrat !== null) return { retenu: contrat, contrat, catalogue, source: 'contrat' as const, remise };

    /* Faute de contrat, la remise de gamme tient lieu de prix : c'est
       exactement le cas des primaires ISOFLOOR, absents de toute grille. */
    if (remise) {
      return { retenu: remise.prix, contrat, catalogue: remise.public,
               source: remise.libelle as any,
               remise };
    }

    /* Sur 22 635 articles vendables, 7 670 portent un prix inférieur à 2 € et
       4 657 un prix nul : chez ISOSIGN le prix de vente n'est pas sur la fiche
       Odoo, il vit dans les listes de prix. L'import a recopié la fiche, à 1 €,
       parfois multipliée par un coefficient — d'où les 1,43 € et 1,44 € qu'on
       retrouve partout. Ces valeurs ne sont pas des prix ; les afficher comme
       tels a mis un support Ø60 à 1,00 € sur une demande où Odoo facture
       39,852 €. Faute de prix contrat, on ne propose plus rien. */
    if (catalogue <= SEUIL_PRIX_FACTICE) {
      return { retenu: 0, contrat, catalogue, source: 'absent' as const, remise };
    }
    return { retenu: catalogue, contrat, catalogue, source: 'catalogue' as const, remise };
  }, [contratOdoo, clients, creerDevisClientId, niveauForce, grillesNiveau]);

  /**
   * Prix d'un article venu d'Odoo, remise de gamme comprise.
   *
   * La fiche Odoo porte le tarif PUBLIC et sa catégorie dit le niveau de
   * remise ; la grille du client, elle, ne couvre pas ces gammes. Sans ce
   * calcul, un primaire ISOFLOOR arrivait à 0,00 € — hors barème — ou au
   * prix public.
   *
   * Déclaré ici, au-dessus de tout ce qui s'en sert : une constante n'existe
   * pas avant sa ligne, et l'appeler plus haut ferait disparaître l'écran.
   */
  const prixOdoo = useCallback((odoo: TrouvailleOdoo) => {
    /* LE PRIX LE PLUS RÉCENT L'EMPORTE — sur la ligne comme sur la fiche.
     *
     * L'article retenu chez Odoo entre au catalogue (`enregistrerArticleOdoo`),
     * qui ne remplace un prix local que par une fiche Odoo plus récente. La
     * ligne, elle, se chiffrait toujours sur la fiche Odoo : un prix corrigé
     * ici après la dernière retouche Odoo restait au catalogue mais pas au
     * devis. L'article local daté plus tard qu'Odoo se chiffre donc comme un
     * article local (`prixDetail` : remise client, gamme, contrat). Sans date
     * d'un côté, Odoo fait foi — c'est la source. */
    const ref = String(odoo.reference || '').trim().toUpperCase();
    const local = ref ? produits.find(p =>
      String(p.referenceOdoo || p.reference).toUpperCase() === ref) : undefined;
    const majOdoo = odoo.maj ? new Date(odoo.maj.replace(' ', 'T') + 'Z').getTime() : NaN;
    const majLocale = local?.prixVenteMaj ? new Date(local.prixVenteMaj).getTime() : NaN;
    if (local && (local.prixHT || 0) > SEUIL_PRIX_FACTICE
        && !isNaN(majOdoo) && !isNaN(majLocale) && majLocale > majOdoo) {
      return prixDetail(local);
    }

    /* La remise négociée du client passe avant le tarif de gamme — la règle
       de `prixDetail`. L'oublier ici chiffrait un article ISOFLOOR retenu
       chez Odoo au tarif de gamme, jamais à la remise de la fiche client. */
    const client = clients.find(c => c.id === creerDevisClientId);
    const negociee = prixRevendeur(odoo.fiche, odoo.categorie, client?.remisesParCategorie);
    // Remise de gamme : client revendeur seulement (`prixGamme`), sinon le public.
    const gamme = client?.estRevendeur ? prixApplicateur(odoo.fiche, odoo.categorie) : null;
    const remise = negociee ?? (gamme && gamme.remise > 0 ? gamme : null);
    if (remise) {
      return { retenu: remise.prix, contrat: odoo.contrat,
               catalogue: remise.public,
               source: remise.libelle as any,
               remise };
    }
    /* Niveau forcé : le même calcul que le devis. Un article trouvé chez Odoo
       hors gamme remisée est tenu pour ISOSIGN — les gammes ISOMARK et
       ISOFLOOR sont sorties juste au-dessus. */
    if (niveauForce) {
      const auNiveau = prixAuNiveau(
        { reference: odoo.reference, catalogue: 'ISOSIGN', categorie: odoo.categorie, prixHT: odoo.fiche },
        niveauForce, grillesNiveau[niveauForce], grillesNiveau.R4,
      );
      if (auNiveau) {
        return { retenu: auNiveau.prix, contrat: odoo.contrat, catalogue: odoo.fiche,
                 source: 'contrat' as any, remise: null as PrixGamme | null };
      }
      if (niveauForce === 'R0') {
        return { retenu: odoo.fiche > SEUIL_PRIX_FACTICE ? odoo.fiche : 0, contrat: odoo.contrat,
                 catalogue: odoo.fiche, source: 'contrat' as any, remise: null as PrixGamme | null };
      }
    }
    return { retenu: odoo.contrat ?? 0, contrat: odoo.contrat,
             catalogue: odoo.fiche, source: 'contrat' as any,
             remise: null as PrixGamme | null };
  }, [niveauForce, grillesNiveau, produits, prixDetail, clients, creerDevisClientId]);

  /** Prix effectivement appliqué, correction manuelle comprise. */
  const prixDe = useCallback((
    p: typeof produits[number] | undefined,
    prixImpose?: number | null,
    cle?: string,
    quantite?: number,
  ) => {
    if (cle && prixManuel[cle] !== undefined) return prixManuel[cle];
    return prixDetail(p, prixImpose, quantite).retenu;
  }, [prixDetail, prixManuel]);

  /** Quantité effectivement retenue pour une ligne. */
  const quantiteDe = useCallback((cle: string, defaut: number) =>
    quantiteManuelle[cle] ?? defaut, [quantiteManuelle]);

  const totalDocument = useMemo(() => chiffrageDocument.reduce((t, ls) =>
    t + quantiteDocument(ls) * prixDe(produitDocument(ls), undefined, `doc:${ls.cle}`, quantiteDocument(ls)), 0),
  [chiffrageDocument, quantiteDocument, prixDe, produitDocument]);

  const surfaceDocument = useMemo(
    () => Math.round(zonesDocument.reduce((s, z) => s + z.surfaceM2, 0) * 1000) / 1000,
    [zonesDocument]);

  /** La première zone porte le chiffrage du système ; les autres, rien. */
  const premiereZone = systemeDocument ? Math.min(...systemeDocument.zones.keys()) : -1;

  /**
   * LE PRIX UNITAIRE D'UNE LIGNE DEMANDÉE — UN SEUL CALCUL.
   *
   * Il s'en faisait trois, qui ne disaient pas la même chose. Sur trente
   * plots de route, la ligne affichait 6,95 € — le bordereau VILL'EQUIP lu
   * chez Odoo — le TOTAL comptait 9,93 € — le tarif ISOMARK H2 de l'article
   * local — et le devis partait avec 6,95 €. L'écran annonçait donc 297,90 €
   * pour un devis de 208,50 €.
   *
   * L'article Odoo l'emporte quand il est retenu : c'est un choix explicite,
   * et c'est déjà ce que fait la création du devis.
   */
  /* La grille du niveau affiché, pour tarifer les lignes du plan. R0 n'en a
     pas chez Odoo, et la règle « R4 ÷ 0,65 » ne vaut que pour la police :
     en R0, un directionnel reste sans prix plutôt qu'à un prix déduit. */
  useEffect(() => {
    if (!open || !(planKadri || lignesAgglo.length) || niveauRemise === 'R0' || grillesNiveau[niveauRemise]) return;
    chargerGrille(niveauRemise)
      .then(g => setGrillesNiveau(prev => (prev[niveauRemise] ? prev : { ...prev, [niveauRemise]: g })))
      .catch(e => toast.error(`Grille ${niveauRemise} illisible : ${(e as Error).message}`));
  }, [open, planKadri, lignesAgglo.length, niveauRemise, grillesNiveau]);

  /** Prix de grille d'une ligne de plan, au niveau affiché. */
  const prixGrillePlan = useCallback((i: number) => {
    const ref = String(result?.lignes?.[i]?.reference || '').trim();
    if (!planKadri || !ref) return null;
    /* L'article Odoo peut porter un segment que la grille n'écrit pas :
       TIGE.89.M22.500 y est coté « TIGE.89.M22 ». */
    const g = prixDansGrille(grillesNiveau[niveauRemise], ref)
      ?? (ref.includes('.') ? prixDansGrille(grillesNiveau[niveauRemise], ref.replace(/\.[^.]+$/, '')) : null);
    return g ? { prix: Math.round(g.prix * 100) / 100, gabarit: g.gabarit } : null;
  }, [planKadri, result, grillesNiveau, niveauRemise]);

  /**
   * Prix d'un panneau Tasman : surface fabriquée × taux PAL au m² de sa
   * classe, lu dans le contrat cadre (grille du niveau affiché). La variante
   * D3 y vaut 0 € : c'est ce taux qui fait le prix, comme dans les devis
   * Odoo (174,42 €/m² en C2 au niveau R4).
   */
  const prixPal = useCallback((i: number) => {
    const t = planKadri ? lignesPlan[i]?.tasman : undefined;
    if (!t) return null;
    const code = codificationPal(t.classe);
    const contrat = code ? grillesNiveau[niveauRemise]?.get(code)?.prix : undefined;
    const reference = t.classe ? TAUX_PAL_REFERENCE[t.classe] : undefined;
    /* Le taux PAL qu'une offre envoyée à CE client a pratiqué (PMSD ÷ m²). */
    const appris = t.classe ? prixAppris(creerDevisClientId, `PMSD.C${t.classe}`) : undefined;
    /* Saisi > appris d'une offre > référence du chargé d'affaires > contrat cadre. */
    const [taux, origine] = tauxPal ? [tauxPal, 'saisi']
      : appris ? [appris.prix, `appris de ${appris.numeroOffre ?? 'l’offre'}`]
      : reference ? [reference, 'référence']
        : contrat ? [contrat, `contrat ${niveauRemise}`] : [undefined, ''];
    return taux ? { prix: Math.round(taux * t.surface * 100) / 100, taux, surface: t.surface, origine } : null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [planKadri, lignesPlan, grillesNiveau, niveauRemise, tauxPal, creerDevisClientId, versionPrixAppris]);

  /**
   * Le prix qu'une offre envoyée à CE client a pratiqué pour la référence de
   * la ligne — avant le contrat (SFGAB168 : 35,30 € dans AF039468, 8,25 € au
   * contrat PROMO AGILIS). Voir `memoirePrix.ts`.
   */
  const prixApprisDeLigne = useCallback((i: number) => {
    const ref = choixOdoo[i]?.reference
      || (planKadri ? String(result?.lignes?.[i]?.reference || '') : '')
      || (() => { const p = produitDeLigne(i); return p ? (p.referenceOdoo || p.reference) : ''; })();
    return prixAppris(creerDevisClientId, ref);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [choixOdoo, planKadri, result, produitDeLigne, creerDevisClientId, versionPrixAppris]);

  const puDeLigne = useCallback((i: number) => {
    const cle = `d${i}`;
    const odoo = choixOdoo[i];
    /* Tasman : le taux PAL du contrat fait le prix, même quand la variante
       D3 est trouvée chez Odoo — elle y est cotée 0 €. */
    const pal = prixPal(i);
    if (pal) return prixManuel[cle] ?? pal.prix;
    const appris = prixApprisDeLigne(i);
    if (appris) return prixManuel[cle] ?? appris.prix;
    if (odoo) return prixManuel[cle] ?? prixOdoo(odoo).retenu;
    const p = produitDeLigne(i);
    /* Ligne de plan qu'Odoo ne connaît pas (encore) : la grille du niveau
       la tarife sous sa référence. Ni référence ni grille → 0, à vérifier. */
    if (planKadri && !p) return prixManuel[cle] ?? prixGrillePlan(i)?.prix ?? 0;
    // Le palier se lit à la quantité retenue à l'écran.
    return prixDe(p, undefined, cle, quantiteDe(cle, result?.lignes?.[i]?.quantite || 1));
  }, [choixOdoo, prixManuel, prixOdoo, prixDe, produitDeLigne, planKadri, prixGrillePlan, prixPal, prixApprisDeLigne, quantiteDe, result]);

  /** Ce que pèse une ligne système : la somme de ses composants. */
  const totalSystemeDe = useCallback((i: number, quantite?: number | null) =>
    lignesSystemeDe(i, quantite).reduce((t, ls) => {
      const p = ls.composant.produitId
        ? produitParId(produits, ls.composant.produitId) : undefined;
      return t + quantiteComposant(i, ls) * prixDe(p, undefined, `d${i}:${ls.composant.id}`, quantiteComposant(i, ls));
    }, 0),
  [lignesSystemeDe, produits, quantiteComposant, prixDe]);

  /** Les ensembles du plan où va la ligne : le poseur s'en sert. */
  const noteDuPlan = (i: number) => {
    /* Par ensemble, le titre du groupe le dit déjà. */
    if (regroupementPlan === 'ensemble') return undefined;
    const ens = planKadri ? lignesPlan[i]?.ensembles : undefined;
    return ens?.length ? `Ensembles : ${ens.join(', ')}` : undefined;
  };

  function handleCreerDevis() {
    if (!creerDevisClientId) { toast.error('Veuillez sélectionner un client'); return; }
    if (!creerDevisNumero.trim()) { toast.error('Veuillez saisir un numéro de devis'); return; }
    if (!creerDevisDate) { toast.error('Veuillez saisir la date'); return; }
    /* LES ARTICLES ODOO ENTRENT AU CATALOGUE, ET ODOO FAIT FOI.
     *
     * L'analyse retient souvent un article trouvé chez Odoo et absent de
     * MonCRM : la ligne partait « libre », sans article, et la colonne Réf.
     * restait vide. Désormais l'article est CRÉÉ dans le catalogue local au
     * moment où on s'en sert, et la ligne le désigne comme n'importe quel
     * autre. S'il existe déjà — même référence, ou même référence Odoo — il
     * est MIS À JOUR : désignation, catégorie, unité et prix viennent
     * d'Odoo, qui est la source. Le catalogue local converge ainsi vers
     * Odoo au fil des devis, au lieu de s'en écarter.
     *
     * Rien n'est écrit tant que le devis n'est pas confirmé : seuls les
     * articles réellement retenus entrent au catalogue. */
    const aEcrire = new Map<string, Produit>();
    const idParReference = new Map<string, string>();

    const enregistrerArticleOdoo = (o: TrouvailleOdoo): string => {
      const ref = String(o.reference || '').trim();
      if (!ref) return '';
      const deja = idParReference.get(ref.toUpperCase());
      if (deja) return deja;

      const local = produits.find(p =>
        String(p.referenceOdoo || p.reference).toUpperCase() === ref.toUpperCase());
      const article: Produit = local ? { ...local } : {
        id: generateId(), reference: ref, description: '',
        prixAchat: 0, coefficient: 1, prixHT: 0,
        coeffRevendeur: 1, remiseRevendeur: 0, prixRevendeur: 0,
        tva: 20, unite: 'u', stock: 0, stockMin: 0,
        /* Né d'une fiche Odoo : sans cela la base le poserait en « crm ». */
        origine: 'odoo',
        dateCreation: today(),
      };

      article.referenceOdoo = ref;
      if (o.designation) article.description = o.designation;
      if (o.categorie) article.categorie = o.categorie;
      if (o.unite) article.unite = o.unite;
      /* LE PLUS RÉCENT L'EMPORTE, PAS ODOO SYSTÉMATIQUEMENT.
       *
       * « Odoo fait foi » ne peut pas vouloir dire « Odoo écrase toujours » :
       * un prix corrigé ici hier serait effacé par une fiche Odoo inchangée
       * depuis un an. On compare donc les dates — celle de la fiche Odoo
       * contre celle du dernier changement de prix chez nous — et on ne
       * remplace que par plus récent. Faute de date d'un côté ou de l'autre,
       * Odoo l'emporte : c'est la source.
       *
       * Le prix de la FICHE est le tarif public ; les remises se recalculent
       * à l'affichage. Un prix nul ou dérisoire n'est pas un prix : sur
       * 22 637 articles, 7 670 fiches Odoo portent moins de 2 €. */
      const majOdoo = o.maj ? new Date(o.maj.replace(' ', 'T') + 'Z') : null;
      const plusRecentQue = (dateLocale?: string) => {
        if (!majOdoo || isNaN(majOdoo.getTime())) return true;
        if (!dateLocale) return true;
        return majOdoo.getTime() >= new Date(dateLocale).getTime();
      };
      const horodate = (majOdoo && !isNaN(majOdoo.getTime())
        ? majOdoo : new Date()).toISOString();

      if ((o.fiche || 0) > SEUIL_PRIX_FACTICE
          && Math.abs((article.prixHT || 0) - o.fiche) >= 0.01
          && plusRecentQue(article.prixVenteMaj)) {
        article.prixHT = o.fiche;
        article.prixVenteMaj = horodate;
      }
      if ((o.cout || 0) > 0
          && Math.abs((article.prixAchat || 0) - o.cout) >= 0.01
          && plusRecentQue(article.prixAchatMaj)) {
        article.prixAchat = o.cout;
        article.prixAchatMaj = horodate;
      }
      /* Un article tout neuf n'a pas d'antériorité : on date ses deux prix
         pour que la prochaine synchro ait un point de comparaison. */
      if (!local) {
        article.prixVenteMaj = article.prixVenteMaj || horodate;
        article.prixAchatMaj = article.prixAchatMaj || horodate;
      }
      article.disponibleVente = true;
      /* Le stock d'Odoo est RECOPIÉ, pas fusionné : `stock` reste celui de
         MonCRM. On date la lecture — un stock sans date ne veut rien dire. */
      if (o.stockDispo !== undefined) {
        article.stockOdoo = o.stockDispo;
        article.stockOdooPrevu = o.stockPrevu ?? o.stockDispo;
        article.stockOdooMaj = new Date().toISOString();
      }
      /* La gamme se déduit de la catégorie Odoo : elle commande les remises
         et le barème de port, autant la fixer tout de suite. */
      const niveau = niveauGamme(o.categorie, article.catalogue);
      if (niveau === 'ISOFLOOR') article.catalogue = 'ISOFLOOR';
      else if (niveau === 'H1' || niveau === 'H2') article.catalogue = 'ISOMARK';

      aEcrire.set(ref.toUpperCase(), article);
      idParReference.set(ref.toUpperCase(), article.id);
      return article.id;
    };

    /* LE SYSTÈME DU DEVIS : le champ « Système » se remplit de ce qui part en
       système, et c'est lui qui fait cocher la fiche système et la FICHE RÉCAP
       dans le mail d'envoi (`systemeEstObjet`) ; la récap rejoint aussi les
       fichiers du devis (`recapSysteme.ts`). */
    const systemesDuDevis = new Map<string, Systeme>();
    const teintesHorsNuancier = new Set<string>();
    const teintesTier2 = new Set<string>();
    /** Le RAL de la demande : celui de la ligne, sinon l'unique du document. Deux RAL : on ne choisit pas. */
    const ralDeLigne = (i: number, l: { reference?: string; description?: string }): string | undefined => {
      const surLaLigne = ralsNommes(texteDemande(l, i));
      if (surLaLigne.length) return surLaLigne.length === 1 ? surLaLigne[0] : undefined;
      const duDocument = ralsNommes([texte, analyseTexteRef.current, result?.notes].filter(Boolean).join('\n'));
      return duDocument.length === 1 ? duDocument[0] : undefined;
    };

    /** Lignes du devis pour une ligne de demande reconnue comme système. */
    const lignesDuSysteme = (i: number, l: { reference?: string; description?: string; quantite: number; tva?: number }): LigneDevis[] => {
      const sys = systemeDeLigne(i);
      const declinees = lignesSystemeDe(i, l.quantite);
      if (!sys || !declinees.length) return [];
      systemesDuDevis.set(sys.nom, sys);
      const ral = ralDeLigne(i, l);
      const surface = surfaceDeLigne(i, l.quantite);

      /* Un en-tête de groupe porte le nom du système et la surface : sans lui,
         le devis aligne huit seaux et trois pots sans dire de quoi ils sont la
         mise en œuvre. Il ne compte pas dans les totaux. */
      /* Une bande en petits mélanges : combien de mètres linéaires par mélange. */
      const kits = declinees.find(ls => ls.kits)?.kits ?? kitsPour(sys, surface, enKits(i, l.quantite));
      const taille = tailleMelangeDe(i);
      const largeur = surfaceSysteme[i] == null
        ? bandeDeLigne(i, l.quantite)?.largeurM ?? systemesDetectes.get(i)?.trace?.largeurM : undefined;
      /* Combien de kits, et ce que chacun réalise : des ml sur une bande, des m² sinon. */
      const parTeinte = kitsParTeinte(i, l.quantite);
      const frK = (n: number) => String(Math.round(n * 100) / 100).replace('.', ',');
      const parMelange = parTeinte
        ? ` · ${parTeinte.map(z => `${z.couleur ? `${z.couleur} ` : ''}${z.kits} kit${z.kits > 1 ? 's' : ''} de ${frK(z.surfaceKitM2)} m²`).join(' + ')}`
        : !kits || !taille ? ''
        : largeur
          ? ` · ${kits} mélange${kits > 1 ? 's' : ''} de ${String(Math.round(taille / largeur * 10) / 10).replace('.', ',')} ml`
          : ` · ${kits} kit${kits > 1 ? 's' : ''} de ${String(taille).replace('.', ',')} m²`;
      const entete: LigneDevis = {
        id: generateId(), type: 'groupe',
        description: `${sys.nom}${sys.variante ? ` — ${sys.variante}` : ''} · ${
          calculSurfaceDeLigne(i, l.quantite) ?? `${surface} m²`}${parMelange}`,
        quantite: 0, unite: '', prixUnitaireHT: 0, tva: 0, remise: 0,
      };

      const composants = declinees.map((ls): LigneDevis => {
        const p = ls.composant.produitId
          ? produitParId(produits, ls.composant.produitId) : undefined;
        const cle = `d${i}:${ls.composant.id}`;
        /* Le conditionnement fait la quantité : on achète huit seaux de 19 kg,
           pas 135 kg. Sans article rattaché, la fiche ne dit pas le contenant :
           la ligne reste en kilogrammes et son prix est à saisir. */
        const quantite = quantiteComposant(i, ls);
        /* Un pigment de couleur prend le RAL de SA couleur (jaune 1023, noir
           9005, à préciser à l'écran) ; le reste, le RAL de la ligne. */
        const teinte = teinteDemandee(p, ls.couleur ? ralDeTeinte(`${i}:${ls.couleur}`, ls.couleur, texteDemande(l, i)) : ral);
        if (teinte && !teinte.auNuancier && p) teintesHorsNuancier.add(`${teinte.valeur} — ${designationProduit(p)}`);
        if (teinte?.delai?.tier === 2) teintesTier2.add(`${teinte.valeur} : ${teinte.delai.delai}, minimum ${teinte.delai.minimum}`);
        return {
          id: generateId(),
          produitId: p?.id,
          ...(teinte ? { variantesChoisies: { [teinte.dimensionId]: teinte.valeur } } : {}),
          description: p
            ? `${designationProduit(p)}${ls.couleur ? ` — ${ls.couleur}` : ''}`
            : ls.composant.libelle,
          quantite,
          /* Des pavés se facturent au m², quoi qu'en dise la fiche Odoo
             (« Units ») : la quantité EST une surface. */
          unite: ls.composant.unite === 'm2' ? 'm²' : p?.unite || (ls.contenants ? 'u' : 'kg'),
          prixUnitaireHT: prixDe(p, undefined, cle, quantite),
          tva: p?.tva ?? l.tva ?? 20,
          remise: 0,
          /* La surface et le dosage restent portés par la ligne : le devis
             peut ainsi se recalculer si la surface change, et le chargé
             d'affaires lit d'où sort la quantité. */
          /* Hachures superposées : le noir ne couvre que la moitié, le primaire
             que le sol — la surface de chaque ligne est celle de SA quantité. */
          surfaceM2: ls.quantiteKg > 0 && ls.composant.consommation
            ? Math.round(ls.quantiteKg / ls.composant.consommation * 1000) / 1000 : surface,
          consommation: ls.composant.consommation,
          /* Un système est une mise en œuvre Flowcrete : un composant sans
             article part en négoce ISOFLOOR (NEG.SH.ISO), pas ISOSIGN. */
          ...(p ? {} : { gamme: 'ISOFLOOR' }),
          note: noteDeComposant(sys, ls.composant, ls.explication),
        };
      });

      /* La précision du client, sous ce qu'on pose. */
      const note = noteDeSysteme(i, sys).trim();
      const rangSurface = declinees.findIndex(ls => ls.composant.unite === 'm2');
      const rangees = composants.map((ligne, k) => ({ composantId: declinees[k].composant.id, ligne }));
      if (note) {
        rangees.splice(rangSurface + 1, 0, {
          composantId: declinees[rangSurface]?.composant.id ?? '',
          ligne: {
            id: generateId(), type: 'texte', description: note,
            quantite: 0, unite: '', prixUnitaireHT: 0, tva: 0, remise: 0,
          },
        });
      }

      /* LE RÉSUMÉ DE LA DEMANDE, au-dessus du groupe : ce que le client a
         écrit et d'où sort la surface — « Bandes de délimitation (jaune) :
         400 ml × 0,08 m = 32 m² », la pose d'une hachure en plus. */
      const demande = (libelleManuel[i] || l.description || l.reference || '').trim();
      const hachure = hachureDeLigne(i);
      const fr2 = (n: number) => String(Math.round(n * 1000) / 1000).replace('.', ',');
      const pose = hachure
        ? ((modeHachure[i] ?? 'superpose') === 'superpose'
          ? ` — ${hachure[0]} sur ${fr2(surface)} m² + ${hachure[1]} par-dessus sur ${fr2(surface / 2)} m²`
          : ` — ${hachure[0]} sur ${fr2(surface / 2)} m² + ${hachure[1]} sur ${fr2(surface / 2)} m²`)
        : '';
      const resume: LigneDevis[] = demande ? [{
        id: generateId(), type: 'texte',
        description: `${demande} : ${calculSurfaceDeLigne(i, l.quantite) ?? `${fr2(surface)} m²`}${pose}`,
        quantite: 0, unite: '', prixUnitaireHT: 0, tva: 0, remise: 0,
      }] : [];

      return enPhases(sys, entete, rangees, resume);
    };

    /**
     * LES LIGNES D'UN SYSTÈME RANGÉES PAR PHASES (`phasesDuSysteme`) :
     * Primaire, Masse, Finition, ou « Marquage sur existant ». Le premier
     * groupe garde le nom du système et sa surface. Un système tiré d'un devis
     * modèle reprend LES GROUPES DU MODÈLE (primaire, Couche de masse,
     * Finition, Outillage — `SystemeComposant.groupe`) : un en-tête unique
     * les perdait (DEV-2026-219, Flowfast BC UNI, 02/12). `tete` (les zones
     * du document) suit le premier en-tête.
     */
    const enPhases = (
      sys: Systeme, entete: LigneDevis,
      rangees: { composantId: string; ligne: LigneDevis }[], tete: LigneDevis[] = [],
    ): LigneDevis[] => {
      const phases = phasesDuSysteme(sys);
      /* « FInition » → « Finition » : le modèle s'écrit à la main. */
      const libelle = (g: string) => g.charAt(0).toUpperCase() + g.slice(1).toLowerCase();
      const groupeDe = (id: string) => {
        const c = sys.composants.find(x => x.id === id || id.startsWith(`${x.id}:`));
        return c?.groupe ? libelle(c.groupe) : undefined;
      };
      /* LE RÉSUMÉ DE LA DEMANDE AU-DESSUS DES GROUPES (03/12) : placées
         sous l'en-tête du premier groupe, les zones semblaient faire partie
         du primaire. Chaque groupe se ferme (repère de sous-total), pour
         que le résumé du système suivant ne tombe pas dans son dernier
         groupe. */
      const fermer = (): LigneDevis => ({
        id: generateId(), type: 'soustotal', description: '',
        quantite: 0, unite: '', prixUnitaireHT: 0, tva: 0, remise: 0,
      });
      /* Un modèle sans aucun groupe garde son en-tête unique. */
      if (sys.depuisDevis && !sys.composants.some(c => c.groupe)) {
        return [...tete, entete, ...rangees.map(r => r.ligne), fermer()];
      }
      const out: LigneDevis[] = [...tete];
      let courante: string | undefined;
      for (const { composantId, ligne } of rangees) {
        const phase = (sys.depuisDevis ? groupeDe(composantId) : phases.get(composantId))
          ?? courante ?? 'Masse';
        if (phase !== courante) {
          const premier = courante === undefined;
          if (!premier) out.push(fermer());
          out.push({
            ...entete, id: generateId(),
            description: !premier ? phase
              : entete.description.toLowerCase().startsWith(phase.toLowerCase()) ? entete.description
                : `${phase} — ${entete.description}`,
          });
          courante = phase;
        }
        out.push(ligne);
      }
      if (courante === undefined) return [...tete, entete, fermer()];
      out.push(fermer());
      return out;
    };

    /**
     * L'ARTICLE DU CATALOGUE QUE DÉSIGNE UN ÉLÉMENT CHIFFRÉ À LA GRILLE.
     *
     * Un panonceau ou un panneau chiffré à la grille partait en ligne libre,
     * sans référence : Odoo le créait en négoce (« GE NEGOCE ISO »), et le
     * devis AF037419 en a porté trois. La référence se déduit pourtant du
     * chiffrage — code, cotes, classe — dans la forme du catalogue ISOSIGN,
     * brut et bord tombé rebordé : M9C.350.150.C1.BTR.IS.BRUT.
     *
     * ⚠️ **ON NE LA RETIENT QUE SI L'ARTICLE EXISTE AU CATALOGUE.** Une
     * référence fabriquée qu'Odoo ne connaît pas se ferait rapprocher « par
     * ressemblance » d'une voisine — un C2 pour un C1.
     */
    const articlePolice = (code: string, dimension: string): Produit | undefined => {
      const cotes = dimension.match(/\d+/g);
      if (!cotes?.length) return undefined;
      const ref = `${code}.${cotes.join('.')}.C${classePanneau}.BTR.IS.BRUT`.toUpperCase();
      return produits.find(p =>
        (p.referenceOdoo || '').toUpperCase() === ref || (p.reference || '').toUpperCase() === ref);
    };

    /**
     * LES ACCESSOIRES COCHÉS D'UN ENSEMBLE DE POLICE.
     *
     * L'encart de tarif chiffrait panonceau, mât et colliers, puis le devis
     * créé ne portait que le panneau : il fallait ressaisir à la main ce qui
     * était à l'écran une seconde plus tôt. Ce qui est coché part désormais en
     * ligne propre, au prix de la grille et avec de quoi se relire.
     *
     * Les fixations partent en QUANTITÉ, pas en forfait : « 6 × Bride acier à
     * 3,24 € » se vérifie sur le devis, « 1 × 19,44 € » ne se vérifie pas.
     */
    const lignesOptionsEnsemble = (
      i: number, l: { quantite: number; tva?: number },
    ): LigneDevis[] => {
      /* Panneau d'agglomération : ses colliers P50, sous leur référence. */
      const eb = colliersAgglo(i);
      if (eb) {
        if (!eb.coche || eb.nombre == null) return [];
        const article = produits.find(p => (p.referenceOdoo || p.reference || '').toUpperCase() === eb.reference);
        return [{
          id: generateId(),
          produitId: article?.id,
          referenceOdoo: eb.reference,
          description: article ? designationProduit(article) : `Fixation simple face P50 ${eb.reference}`,
          quantite: quantiteDe(`d${i}`, l.quantite || 1) * eb.nombre, unite: article?.unite || 'u',
          prixUnitaireHT: eb.prix ?? 0,
          tva: l.tva ?? 20, remise: 0,
          note: `1 par rail et par support : ${eb.rails} rail(s) × ${eb.supports} support(s)`,
        }];
      }
      const ens = ensembleDeLigne(i);
      if (!ens) return [];
      const qte = quantiteDe(`d${i}`, l.quantite || 1);
      const tva = l.tva ?? 20;
      const out: LigneDevis[] = [];

      /* On ne propose aucun panonceau. Celui que le client demande À LA LIGNE
         SUIVANTE a déjà la sienne : le reprendre le facturerait deux fois.
         Celui qu'il écrit SUR LA LIGNE DU PANNEAU — « AB3a+M9c » — n'en a
         aucune autre : il part ici, en ligne sous le panneau. Sa case est
         COCHÉE PAR DÉFAUT (clé absente = coché) puisqu'il est demandé ; la
         décocher le retire du devis. */
      if (ens.panonceauSurLaLigne && ens.panonceau && ens.codePanonceau
          && (optionsEnsemble[`d${i}:pano`] ?? true)) {
        const article = articlePolice(ens.codePanonceau, ens.panonceau.dimension);
        out.push({
          id: generateId(),
          produitId: article?.id,
          referenceOdoo: article ? (article.referenceOdoo || article.reference) : undefined,
          description: article
            ? designationProduit(article)
            : `Panonceau ${ens.codePanonceau} ${ens.panonceau.dimension} — classe ${classePanneau}`,
          quantite: qte, unite: article?.unite || 'u', prixUnitaireHT: ens.panonceau.prix,
          tva, remise: 0, note: ens.panonceau.explication,
        });
      }
      if (optionsEnsemble[`d${i}:support`] && ens.support) {
        out.push({
          id: generateId(),
          description: `${ens.support.libelle} — ${ens.support.longueur} m`,
          quantite: qte, unite: 'u', prixUnitaireHT: ens.support.prix,
          tva, remise: 0, note: ens.support.explication,
        });
      }
      if (optionsEnsemble[`d${i}:fixations`] && ens.fixations.nombre != null) {
        out.push({
          id: generateId(),
          description: ens.fixations.nom,
          quantite: qte * ens.fixations.nombre, unite: 'u',
          prixUnitaireHT: ens.fixations.prixUnitaire,
          tva, remise: 0,
          note: `une par rail — ${ens.fixations.explication}`,
        });
      }
      return out;
    };

    /** Le système du document, en un bloc : en-tête, zones, composants. */
    const blocDocument = (): LigneDevis[] => {
      const sys = systemeDuDocument;
      if (!sys || !chiffrageDocument.length) return [];
      systemesDuDevis.set(sys.nom, sys);
      const fr = (n: number) => String(Math.round(n * 100) / 100).replace('.', ',');
      const entete: LigneDevis = {
        id: generateId(), type: 'groupe',
        description: `${sys.nom}${sys.variante ? ` — ${sys.variante}` : ''} · ${fr(surfaceDocument)} m²`,
        quantite: 0, unite: '', prixUnitaireHT: 0, tva: 0, remise: 0,
      };
      /* Les zones, comme la note du devis Odoo : c'est d'elles que sortent
         les quantités, le client doit pouvoir les relire.
         ⚠️ UNE LIGNE DE NOTE PAR ZONE : jointes par des retours à la ligne dans une
         seule note, le devis n'en montrait que la première — la bande blanche
         restait seule, le vert et le jaune disparaissaient (métré du Chiffrage
         ISOSIGN, 18/10). Le « Zone — » d'en-tête de ligne est retiré du libellé. */
      const zones: LigneDevis[] = zonesDocument.map(z => {
        /* « 3:2 » : la seconde teinte d'une hachure — sa surface, pas le calcul de la ligne. */
        const rang = parseInt(z.id, 10);
        const zd = systemeDocument?.zones.get(rang);
        const calcul = surfaceSysteme[rang] == null && zd && !zd.hachure ? zd.calcul : `${fr(z.surfaceM2)} m²`;
        const libelle = z.libelle.replace(/^\s*zone\s*[—–-]\s*/i, '');
        return {
          id: generateId(), type: 'texte',
          description: `${libelle} : ${calcul}`,
          quantite: 0, unite: '', prixUnitaireHT: 0, tva: 0, remise: 0,
        };
      });
      const composants = chiffrageDocument.map((ls): LigneDevis => {
        const p = produitDocument(ls);
        /* Le pigment d'une zone prend le RAL de sa couleur, à préciser à l'écran. */
        const couleur = ls.zone?.couleur;
        const teinte = couleur && estPigment(ls.composant) ? teinteDemandee(p, ralDeTeinte(`doc:${ls.zone!.id}`, couleur)) : undefined;
        return {
          id: generateId(),
          produitId: p?.id,
          ...(teinte ? { variantesChoisies: { [teinte.dimensionId]: teinte.valeur } } : {}),
          description: p
            ? `${designationProduit(p)}${ls.zone ? ` — ${ls.zone.couleur ?? ls.zone.libelle}` : ''}`
            : ls.libelle,
          quantite: quantiteDocument(ls),
          unite: ls.composant.unite === 'm2' ? 'm²' : p?.unite || (ls.contenants ? 'u' : 'kg'),
          prixUnitaireHT: prixDe(p, undefined, `doc:${ls.cle}`, quantiteDocument(ls)),
          tva: p?.tva ?? 20,
          remise: 0,
          consommation: ls.composant.consommation,
          /* LA SURFACE DE LA LIGNE, celle d'où sort sa quantité : kg ÷ dosage
             (13 kg de primaire à 0,5 = 26 m², les seules zones qui en
             reçoivent). Sans elle, le devis n'offrait ni « Qté auto » ni
             « Qté chantier » (DEV-2026-219, 02/12). Vendu au m², c'est la
             surface posée, que le coût chantier compte. */
          ...(ls.quantiteKg > 0 && ls.composant.consommation
            ? { surfaceM2: Math.round(ls.quantiteKg / ls.composant.consommation * 1000) / 1000 } : {}),
          ...(p ? {} : { gamme: 'ISOFLOOR' }),
          note: noteDeComposant(sys, ls.composant, ls.explication),
        };
      });
      return enPhases(sys, entete,
        composants.map((ligne, k) => ({ composantId: chiffrageDocument[k].composant.id, ligne })), zones);
    };

    /* PAR ENSEMBLE, CHAQUE ENSEMBLE DU PLAN OUVRE SON GROUPE, sous le nom et
       le numéro que porte le plan Kadri. Le groupe ne compte pas dans les
       totaux. */
    const enteteDuPlan = (i: number): LigneDevis[] => {
      const e = planKadri && regroupementPlan === 'ensemble' ? lignesPlan[i]?.ensemble : undefined;
      if (!e || lignesPlan[i - 1]?.ensemble?.nom === e.nom) return [];
      return [{
        id: generateId(), type: 'groupe', description: titreEnsemble(e),
        quantite: 0, unite: '', prixUnitaireHT: 0, tva: 0, remise: 0,
      }];
    };
    /* LA DEMANDE DU CLIENT SUIT SA LIGNE, sans s'afficher : comparé plus tard
       au devis réellement envoyé, c'est elle qui dira quel article cette
       demande voulait dire (`comparaisonDevis.ts`). Sur la première ligne
       d'article seulement — les options d'ensemble ne sont pas la demande.
       Ni système ni plan : ils ne se résolvent pas en un article. */
    const avecDemande = (i: number, l: { reference?: string; description?: string }, ls: LigneDevis[]): LigneDevis[] => {
      if (planKadri || estLigneSysteme(i)) return ls;
      const k = ls.findIndex(x => x.type !== 'groupe' && x.type !== 'soustotal' && x.type !== 'texte');
      if (k < 0) return ls;
      const demande = texteDemande(l, i);
      return demande ? ls.map((x, j) => (j === k ? { ...x, demandeClient: demande } : x)) : ls;
    };
    const lignes: LigneDevis[] = (result?.lignes ?? []).flatMap((l, i) => ligneRetiree(i) ? [] : [...enteteDuPlan(i), ...avecDemande(i, l, ((): LigneDevis[] => {
      const cle = `d${i}`;
      if (systemeDocument?.zones.has(i)) {
        /* Une zone ne part pas seule : la première porte le bloc entier. Sans
           variante tranchée, rien ne part — mieux qu'un chiffrage au hasard. */
        return i === premiereZone ? blocDocument() : [];
      }
      /* UNE LIGNE SYSTÈME S'ÉCLATE EN SES COMPOSANTS.
       *
       * Elle ne désigne aucun article : la laisser passer telle quelle
       * mettait au devis un kit de crochets à 0,70 €. Chaque composant part
       * en ligne propre, avec son conditionnement et son prix remisé — c'est
       * aussi ce qu'attendent le stock et la commande fournisseur. */
      if (systemesDetectes.has(i)) {
        const eclatees = lignesDuSysteme(i, l);
        /* Tant que la variante n'est pas tranchée, on ne chiffre rien plutôt
           que de chiffrer au hasard : entre 2 et 3 mm il y a 620 € d'écart. */
        if (eclatees.length) return eclatees;
      }
      /* Un article Odoo retenu l'emporte sur le rapprochement local : c'est un
         choix explicite, et souvent la bonne marchandise là où le catalogue
         local proposait un article approchant. Faute d'exister dans MonCRM, il
         part en ligne libre — référence dans le libellé, prix du bordereau. */
      const odoo = choixOdoo[i];
      if (odoo) {
        return [{
          id: generateId(),
          /* L'article existe désormais dans le catalogue : la ligne le
             désigne, et la colonne Réf. l'affiche comme les autres. */
          produitId: enregistrerArticleOdoo(odoo) || undefined,
          /* La référence Odoo reste portée par la ligne : elle sert à
             l'envoi vers Odoo même si l'article venait à changer ici. */
          referenceOdoo: odoo.reference,
          description: odoo.designation || odoo.reference,
          quantite: quantiteDe(cle, l.quantite),
          unite: odoo.unite || 'u',
          /* Le prix AFFICHÉ, remise de gamme comprise : `odoo.contrat` seul
             ignorait le calcul applicateur et faisait partir au devis un prix
             que l'écran n'avait jamais montré. */
          prixUnitaireHT: puDeLigne(i),
          tva: l.tva ?? 20,
          remise: 0,
          note: noteDuPlan(i),
        }, ...lignesOptionsEnsemble(i, l),
        /* Articles Odoo retenus en plus : une ligne chacun, même quantité, prix du bordereau. */
        ...(choixOdooPlus[i] || []).filter(t => t.reference !== odoo.reference).map(t => ({
          id: generateId(),
          produitId: enregistrerArticleOdoo(t) || undefined,
          referenceOdoo: t.reference,
          description: t.designation || t.reference,
          quantite: quantiteDe(cle, l.quantite),
          unite: t.unite || 'u',
          prixUnitaireHT: prixOdoo(t).retenu,
          tva: l.tva ?? 20,
          remise: 0,
        }))];
      }
      const p = produitDeLigne(i);
      /* AUCUN ARTICLE RETENU, MAIS UN PANNEAU DE POLICE CHIFFRÉ À LA GRILLE.
         La ligne partait avec le seul texte du document (« Cédez le
         passage »), à 0 €, et Odoo la créait en négoce. Elle part désormais
         au prix que l'encart affiche, et sous l'article que le chiffrage
         désigne quand il existe au catalogue. */
      const ens = p ? null : ensembleDeLigne(i);
      if (ens) {
        const police = articlePolice(ens.code, ens.panneau.dimension);
        return [{
          id: generateId(),
          produitId: police?.id,
          referenceOdoo: police ? (police.referenceOdoo || police.reference) : undefined,
          description: libelleManuel[i]
            || (police ? designationProduit(police) : `${ens.code} ${ens.panneau.dimension} — classe ${classePanneau}`),
          quantite: quantiteDe(cle, l.quantite),
          unite: police?.unite || 'u',
          prixUnitaireHT: prixManuel[cle] ?? ens.panneau.prix,
          tva: l.tva ?? 20,
          remise: 0,
          note: l.description || undefined,
        }, ...lignesOptionsEnsemble(i, l)];
      }
      /* La teinte que la LIGNE nomme (« PIGMENT2,5KG.L3016 », « RAL 3016 ») :
         sans elle, un pigment partait dans la première teinte de sa fiche. */
      const ralLigne = ralsNommes(texteDemande(l, i));
      const teinteLigne = p && ralLigne.length === 1 ? teinteDemandee(p, ralLigne[0]) : undefined;
      return [{
        id: generateId(),
        produitId: p?.id,
        ...(teinteLigne ? { variantesChoisies: { [teinteLigne.dimensionId]: teinteLigne.valeur } } : {}),
        /* L'ARTICLE NOMME LA LIGNE, PAS LA DEMANDE.
           « mât 1.50M », « plot PVC », « ensemble plot PVC + Mât + Brides
           80×40 en 2.50M » : c'est ainsi que le client écrit, et c'est ce qui
           partait sur le devis alors que l'article, lui, était reconnu. On
           renvoyait donc au client sa propre approximation en guise de
           désignation — et deux lignes rattachées au même article pouvaient
           porter deux noms différents. Dès qu'un article est retenu, sa
           désignation Odoo fait foi.

           Le libellé corrigé à la main garde la priorité : le rectifier à
           l'écran n'aurait aucun sens s'il ne partait pas au devis. */
        description: libelleManuel[i] || (p ? designationProduit(p) : '') || l.description || '',
        /* Ligne de plan sans article : sa référence de grille part quand
           même vers Odoo, qui la résout par code exact — sans elle, la ligne
           y serait créée en négoce. */
        referenceOdoo: planKadri && !p ? (String(l.reference || '').trim() || undefined) : undefined,
        quantite: quantiteDe(cle, l.quantite),
        unite: p?.unite || 'u',
        prixUnitaireHT: puDeLigne(i),
        tva: l.tva ?? 20,
        remise: 0,
        note: noteDuPlan(i),
      }, ...lignesOptionsEnsemble(i, l)];
    })())]);
    // Les articles ajoutés par les règles suivent les articles demandés.
    for (const a of accompagnements) {
      const p = produits.find(x => x.id === a.produitId);
      const cle = `a${a.regleId}`;
      lignes.push({
        id: generateId(),
        produitId: a.produitId,
        description: (p ? designationProduit(p) : '') || a.produitMatch,
        quantite: quantiteDe(cle, a.quantite),
        unite: p?.unite || 'u',
        prixUnitaireHT: prixDe(p, a.prixImpose, cle, quantiteDe(cle, a.quantite)),
        tva: p?.tva ?? 20,
        remise: 0,
      });
    }

    /* L'interlocuteur retenu à l'écran, rattaché au fichier client sans y
       créer de doublon. Sans contact désigné, `rattachement` ne change rien.

       ⚠️ **À DÉFAUT, L'EXPÉDITEUR.** On n'inscrivait QUE le contact choisi dans
       la liste Odoo. Celui qui écrit — et dont l'adresse permettra de retrouver
       la société à la demande suivante — restait inconnu du fichier client :
       `callart@agilis.net` n'y figurait nulle part, et rien ne menait plus à
       « AGILIS IDF ROISSY CDG ». C'est cette inscription qui donne sa valeur au
       rapprochement par l'adresse d'un contact.

       Le contact Odoo garde la priorité : il a été DÉSIGNÉ, l'expéditeur n'est
       qu'un constat. Et `rattacherContact` ne crée rien sans nom, ne remplace
       jamais un champ saisi à la main, et tranche sur l'adresse plutôt que sur
       le nom — « Jean MARTIN » et « Sophie MARTIN » ne se confondront pas. */
    const ctOdoo = contactsOdoo.find(c => String(c.id) === contactRetenu);
    const clientDuDevis = clients.find(c => c.id === creerDevisClientId);
    const source: ContactSource | null = ctOdoo
      ? { nom: ctOdoo.nom, fonction: ctOdoo.fonction, email: ctOdoo.email,
          telephone: ctOdoo.telephone, mobile: ctOdoo.mobile }
      : contactExpediteur;
    const rattachement = rattacherContact(clientDuDevis?.contacts, source, generateId);

    const validite = creerDevisValidite || (() => {
      const d = new Date(creerDevisDate);
      d.setDate(d.getDate() + 30);
      return d.toISOString().split('T')[0];
    })();
    const nouveauDevis: Devis = {
      id: generateId(),
      numero: creerDevisNumero.trim(),
      clientId: creerDevisClientId,
      dateCreation: creerDevisDate,
      dateValidite: validite,
      statut: 'brouillon',
      lignes,
      referenceAffaire: creerDevisRefAffaire || undefined,
      chantier: creerDevisChantier || undefined,
      systeme: [...systemesDuDevis.keys()].join(' + ') || undefined,
      notes: creerDevisNotes || result?.notes || undefined,
      /* LE TRANSPORT SUIT LE DEVIS.
       *
       * L'écran chiffrait le port — « Port ISOFLOOR 85,00 € » — et le devis
       * créé arrivait avec des frais de port VIDES : le calcul restait dans
       * la fenêtre d'analyse et personne ne le reportait. Il fallait le
       * ressaisir à la main, ou l'oublier. */
      fraisPortHT: transport?.total || undefined,
      fraisPortTVA: transport?.total ? 20 : undefined,
      /* LE BON ARTICLE DE PORT CHEZ ODOO. Un envoi unique, payé à la tranche
         de poids, porte le nom du mode d'expédition Odoo — « FRAIS DE PORT
         SH DE 26 A 100KG » — par lequel l'envoi retrouve PORTSH100. Plusieurs
         expéditions payantes (ISOSIGN + ISOMARK, plastique…) n'en désignent
         aucune à elles seules : le port reste alors générique. */
      ...(() => {
        if (!transport?.total) return {};
        const payants = [
          ...transport.gammes.filter(g => g.montant > 0),
          ...(transport.isosign && !transport.isosign.offert && transport.isosign.montant > 0 ? [transport.isosign] : []),
          ...transport.detail,
        ];
        const seul = payants.length === 1 ? transport.gammes.find(g => g.montant > 0) : undefined;
        return seul?.modeExpedition ? { fraisPortLibelle: seul.modeExpedition } : {};
      })(),
      /* L'INTERLOCUTEUR SUIT LE DEVIS.
       *
       * L'écran désignait déjà la bonne personne dans « Contact de l'affaire »
       * — présélectionnée sur le nom du signataire — puis la perdait : le devis
       * créé n'avait pas de contact et la fiche client n'en gardait rien. Il
       * fallait rouvrir le devis et ressaisir quelqu'un qui était à l'écran une
       * seconde plus tôt. */
      contactId: rattachement.contactId,
    };
    /* Le contact appartient au client : on l'y inscrit avant le devis, qui n'en
       retient que l'identifiant. */
    if (rattachement.modifie) {
      updateClients(prev => prev.map(c =>
        c.id === creerDevisClientId ? { ...c, contacts: rattachement.contacts } : c));
    }
    /* Le catalogue d'abord, le devis ensuite : les lignes désignent ces
       articles, ils doivent exister quand l'écran Devis les relit. */
    if (aEcrire.size) {
      updateProduits(prev => {
        const parId = new Map(prev.map(p => [p.id, p]));
        for (const a of aEcrire.values()) parId.set(a.id, a);
        return [...parId.values()];
      });
    }
    /* LA DEMANDE SUIT LE DEVIS, ET LA PROPOSITION DE L'AGENT AUSSI.
     *
     * Le mail du client (le .msg / .eml tel que déposé, ses PDF) rejoint
     * « Notes & Fichiers » du devis ; le texte analysé et les lignes proposées
     * sont figés dans le devis. Chaque correction faite ensuite dans l'éditeur
     * s'y compare et l'agent en apprend (`correctionsDevis.ts`). */
    const piecesDemande = fichiersOrigine.length > 0 ? fichiersOrigine : fichier ? [fichier] : [];
    const texteDemandeDevis = (analyseTexteRef.current || texte).trim();
    nouveauDevis.chiffrageAnalyse = figerChiffrage(nouveauDevis, [...produits, ...aEcrire.values()], {
      demande: texteDemandeDevis,
      pieces: piecesDemande.map(f => f.name),
    });
    updateDevis(prev => [nouveauDevis, ...prev]);
    if (mailOrigineRef.current) retenirMailOrigine(nouveauDevis.id, mailOrigineRef.current);
    /* Sans pièce (texte collé, dictée), la demande part en .txt : c'est elle
       qu'on relira pour comprendre une correction. */
    const aJoindre = piecesDemande.length > 0 ? piecesDemande
      : texteDemandeDevis && !/Chiffrage ISOSIGN/i.test(texte)
        ? [new File([texteDemandeDevis], 'demande client.txt', { type: 'text/plain;charset=utf-8' })]
        : [];
    if (aJoindre.length) {
      Promise.allSettled(aJoindre.map(f => joindreAuDevis(nouveauDevis.id, f)))
        .then(res => {
          const echecs = res.filter((r): r is PromiseRejectedResult => r.status === 'rejected');
          if (echecs.length) toast.error(`Demande du client non jointe au devis : ${echecs[0].reason?.message ?? echecs[0].reason}`);
        });
    }
    /* Demande venue du Chiffrage ISOSIGN : son PDF (plan annoté + résumé) rejoint
       d'office « Notes & Fichiers » du devis. Pris seulement pour CE texte. */
    const pdfChiffrage = /Chiffrage ISOSIGN/i.test(texte) ? prendreFichierChiffrage() : null;
    if (pdfChiffrage) {
      joindreAuDevis(nouveauDevis.id, pdfChiffrage)
        .then(() => toast.success(`${pdfChiffrage.name} joint au devis ${creerDevisNumero}`))
        .catch((e: Error) => toast.error(`PDF du Chiffrage non joint : ${e.message}`));
    }
    const nb = aEcrire.size;
    toast.success(`Devis ${creerDevisNumero} créé`,
      nb ? { description: `${nb} article(s) Odoo repris au catalogue.` } : undefined);
    if (systemesDuDevis.size) {
      joindreFichesRecap(nouveauDevis.id, [...systemesDuDevis.values()], systemesFiches)
        .then(({ joints, absentes }) => {
          if (joints.length) toast.success(`Fiche récap jointe au devis : ${joints.join(', ')}`);
          if (absentes.length) toast.warning(`Aucune fiche récap trouvée pour : ${absentes.join(', ')}`);
        })
        .catch((e: Error) => toast.error(`Fiche récap non jointe : ${e.message}`));
    }
    if (teintesTier2.size) {
      toast.info('Teinte en Tier 2', { description: [...teintesTier2].join(' · '), duration: 15000 });
    }
    if (teintesHorsNuancier.size) {
      toast.warning('Teinte hors nuancier : à vérifier (disponibilité et prix)', {
        description: [...teintesHorsNuancier].join(' · '), duration: 15000,
      });
    }
    onOpenChange(false);
    /* Le devis créé s'ouvre aussitôt : c'est là que le travail continue
       (relecture, envoi, export Odoo). Il fallait sinon aller le chercher dans
       la liste. `Devis.tsx` ouvre le devis que désigne `editDevis`. */
    navigate(`/devis?editDevis=${nouveauDevis.id}`);
  }

  /* ── quantités pré-remplies pour réception ── */
  function buildQuantitesRecues(): Record<string, number> {
    if (!matchedCF || !result) return {};
    const map: Record<string, number> = {};
    for (const ligne of matchedCF.lignes) {
      const al = result.lignes.find(l =>
        (l.reference && ligne.reference && l.reference.toLowerCase() === ligne.reference.toLowerCase()) ||
        (l.description && ligne.description && l.description.toLowerCase().includes(ligne.description.toLowerCase()))
      );
      if (al) map[ligne.produitId] = al.quantite;
    }
    return map;
  }

  const fournisseurMatch = matchedCF ? fournisseurs.find(f => f.id === matchedCF.fournisseurId) : undefined;
  const noMatchCF = result && isFournisseurDoc(result.typeDocument) && !matchedCF;
  const isDevisClient = result &&
    (result.typeDocument === 'devis_client' || result.typeDocument === 'demande_devis');
  /* Une demande de pochoirs (avec cotes) : chiffrage AFC à la page Pochoirs alu. */
  const pochoirsDemande = result && result.typeDocument === 'demande_devis'
    ? pochoirsDepuisLignes(result.lignes, analyseTexteRef.current || texteSourceRef.current, generateId)
    : null;
  const ouvrirPochoirsAlu = () => {
    if (!pochoirsDemande) return;
    const state: PochoirsDepuisAnalyse = {
      pochoirAlu: { clientId: creerDevisClientId || undefined, pochoirs: pochoirsDemande.pochoirs, aPreciser: pochoirsDemande.aPreciser },
    };
    onOpenChange(false);
    navigate('/pochoirs-alu', { state });
  };
  const isCC = result && result.typeDocument === 'commande_client';
  const isFact = result && (result.typeDocument === 'facture_fournisseur' || result.typeDocument === 'facture_client');
  const isAutre = result && result.typeDocument === 'autre';
  const isDevisFournisseur = result && isDevisFourn(result.typeDocument);
  const isDevisConcurrent = result && result.typeDocument === 'devis_concurrent';
  /* Nos articles ISOMARK / ISOFLOOR par famille (peinture solvantée, enduit à
     froid…) : un produit GEVEKO n'a aucun mot commun avec notre catalogue. */
  const indexEquiv = useMemo(
    () => (isDevisConcurrent ? indexEquivalences(produits) : new Map()),
    [isDevisConcurrent, produits]);

  /** Concurrent déjà connu dont le nom ressemble à celui du document. */
  const concurrentPressenti = isDevisConcurrent && result?.nomPartenaire
    ? concurrentsVeille.find(c => {
        const a = c.nom.trim().toLowerCase();
        const b = result.nomPartenaire!.trim().toLowerCase();
        return a === b || a.includes(b) || b.includes(a);
      })
    : undefined;

  function handleCreerClientConcurrent() {
    const societe = dcNouveauSociete.trim();
    if (!societe) { toast.error('Indiquez le nom du client'); return; }
    const id = generateId();
    updateClients(prev => [{
      id, nom: societe, societe, email: dcNouveauEmail.trim(), telephone: '',
      adresse: '', ville: '', codePostal: '', notes: '',
      dateCreation: new Date().toISOString(), adressesLivraison: [],
    }, ...prev]);
    setDcClientId(id);
    setDcNouveauClient(false);
    setDcNouveauSociete(''); setDcNouveauEmail('');
    toast.success(`Client "${societe}" créé`);
  }

  /** Le concurrent retenu, créé au besoin sous le nom du document ; null si impossible. */
  async function concurrentRetenu(): Promise<string | null> {
    if (!result) return null;
    let concurrentId = dcConcurrentId || concurrentPressenti?.id || '';
    if (!concurrentId || concurrentId === '__nouveau') {
      const nom = (dcNom || result.nomPartenaire || '').trim();
      if (!nom) { toast.error('Indiquez le nom du concurrent'); return null; }
      const cree = await addConcurrent({ nom });
      if (!cree) { toast.error('Création du concurrent impossible'); return null; }
      concurrentId = cree.id;
      setDcConcurrentId(cree.id);
    }
    return concurrentId;
  }

  /** Le fichier analysé : le PDF lu, à défaut le mail ou le fichier déposé. */
  const documentAnalyse = fichier ?? fichiersOrigine[0] ?? null;

  /**
   * Classe le document analysé sur la fiche du concurrent (onglet Documents),
   * une fois par analyse. Rend vrai si c'est fait ou déjà fait.
   */
  async function classerDocumentDuConcurrent(concurrentId: string): Promise<boolean> {
    if (!result || !documentAnalyse) return false;
    if (dcDocClasse) return true;
    const clientDc = clients.find(c => c.id === dcClientId);
    try {
      await classerDocumentConcurrent(concurrentId, documentAnalyse, {
        libelle: result.numeroDocument ? `Devis / tarif ${result.numeroDocument}` : 'Devis / tarif concurrent',
        clientNom: clientDc ? (clientDc.societe || clientDc.nom) : undefined,
        dateDocument: result.dateDocument || undefined,
      });
      setDcDocClasse(true);
      return true;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Classement du document impossible');
      return false;
    }
  }

  async function handleClasserDocumentSeul() {
    setDcEnCours(true);
    try {
      const id = await concurrentRetenu();
      if (id && await classerDocumentDuConcurrent(id)) {
        toast.success(`« ${documentAnalyse?.name} » classé sur la fiche du concurrent (onglet Documents)`);
      }
    } finally {
      setDcEnCours(false);
    }
  }

  async function handleEnregistrerDevisConcurrent() {
    if (!result) return;
    const lignes = result.lignes
      .map((l, i) => ({ l, i, prix: Number((dcPrix[i] ?? String(l.prixUnitaireHT ?? '')).replace(',', '.')) }))
      .filter(x => !dcExclues[x.i] && x.prix > 0);
    if (!lignes.length) { toast.error('Aucune ligne avec un prix à enregistrer'); return; }

    setDcEnCours(true);
    try {
      const concurrentId = await concurrentRetenu();
      if (!concurrentId) return;
      /* Le document suit ses prix : on saura d'où vient chaque chiffre. */
      const docClasse = dcJoindre && documentAnalyse && !dcDocClasse
        ? await classerDocumentDuConcurrent(concurrentId) : false;
      const clientDc = clients.find(c => c.id === dcClientId);
      const jour = result.dateDocument || new Date().toISOString().split('T')[0];
      /* Un tarif n'a souvent pas de numéro : le nom du fichier dit d'où vient le prix. */
      const ref = result.numeroDocument ? `Devis ${result.numeroDocument}`
        : fichier?.name ? `Devis/tarif concurrent « ${fichier.name} »` : 'Devis concurrent';
      let faits = 0;
      for (const { l, i, prix } of lignes) {
        const odoo = choixOdoo[i];
        const p = await addProduitConcurrent({
          concurrentId,
          nom: l.description || l.reference || 'Article',
          reference: l.reference || undefined,
          quantite: l.quantite || undefined,
          quantiteUnite: l.unite || undefined,
          prixHT: prix,
          /* « 4.77 € » sous une unité « Kg » : un prix au kilo. */
          prixUnite: l.unite ? `€/${l.unite.trim().toLowerCase()}` : undefined,
          produitId: (odoo && produits.find(p => p.referenceOdoo === odoo.reference || p.reference === odoo.reference)?.id)
            ?? produitDeLigne(i)?.id,
          clientId: clientDc?.id,
          clientNom: clientDc ? (clientDc.societe || clientDc.nom) : undefined,
          /* Équivalent Odoo absent de la base produits : on garde au moins sa référence. */
          description: odoo ? `${ref} — Odoo : ${odoo.reference}` : ref,
          dateRenseignement: jour,
        });
        /* Une ligne enregistrée se décoche : un second clic ne la double pas. */
        if (p) { faits++; setDcExclues(prev => ({ ...prev, [i]: true })); }
      }
      if (faits === lignes.length) toast.success(`${faits} prix concurrent enregistré${faits > 1 ? 's' : ''}`
        + (docClasse ? ' — document classé sur la fiche' : ''));
      else toast.error(`${faits}/${lignes.length} prix enregistrés — réessayez pour le reste`);
    } finally {
      setDcEnCours(false);
    }
  }

  const typeMeta = result ? TYPE_LABELS[result.typeDocument] : null;

  function handleContactExtracted(contact: ExtractedContact) {
    const now = new Date().toISOString();
    const name = contact.societe || contact.nom || '—';
    if (contactSaveType === 'client') {
      updateClients(prev => [{
        id: generateId(), nom: contact.nom, email: contact.email, telephone: contact.telephone,
        telephoneMobile: contact.telephoneMobile || undefined,
        adresse: contact.adresse, ville: contact.ville, codePostal: contact.codePostal,
        societe: contact.societe, notes: contact.notes, dateCreation: now, adressesLivraison: [],
      }, ...prev]);
      toast.success(`Client "${name}" créé`);
    } else {
      updateFournisseurs(prev => [{
        id: generateId(), nom: contact.nom, email: contact.email, telephone: contact.telephone,
        telephoneMobile: contact.telephoneMobile || undefined,
        adresse: contact.adresse, ville: contact.ville, codePostal: contact.codePostal,
        societe: contact.societe || contact.nom, notes: contact.notes, dateCreation: now,
        francoPort: 0, coutTransport: 0, delaiReglement: '30j',
      }, ...prev]);
      toast.success(`Fournisseur "${name}" créé`);
    }
    setContactToSave(null);
    onOpenChange(false);
  }

  /**
   * Crée le client lu dans le mail et le retient sur le devis (ou la
   * commande) en cours — sans fermer la fenêtre, qui porte tout le chiffrage.
   *
   * ⚠️ **NE PAS RECRÉER CE QUI EXISTE.** Même garde que « Créer ce client
   * depuis Odoo » : une fiche qui porte déjà l'adresse — sur la fiche ou sur
   * un contact — est retenue telle quelle. Deux fiches sur une même adresse,
   * et l'adresse ne désigne plus personne au rapprochement suivant.
   */
  function creerClientDepuisMail(contact: ExtractedContact, cible: 'devis' | 'commande') {
    const choisir = cible === 'commande' ? setCreerCCClientId : setCreerDevisClientId;
    const email = String(contact.email || '').trim().toLowerCase();
    const deja = email
      ? clients.find(c =>
          String(c.email || '').trim().toLowerCase() === email
          || (c.contacts || []).some(ct => String(ct.email || '').trim().toLowerCase() === email))
      : undefined;
    if (deja) {
      choisir(deja.id);
      toast.info(`${deja.societe || deja.nom} existe déjà (${email}) : fiche retenue`);
    } else {
      const societe = contact.societe.trim() || contact.nom.trim();
      /* L'interlocuteur s'inscrit avec la société : c'est son adresse qui
         retrouvera la fiche à sa prochaine demande. */
      const { contacts } = rattacherContact([], contact.nom.trim() ? {
        nom: contact.nom.trim(),
        email: contact.email || undefined,
        telephone: contact.telephone || undefined,
        mobile: contact.telephoneMobile || undefined,
        fonction: signature?.fonction,
      } : null, generateId);
      const id = generateId();
      updateClients(prev => [...prev, {
        id,
        nom: contact.nom.trim() || societe,
        societe,
        email: contact.email,
        telephone: contact.telephone,
        telephoneMobile: contact.telephoneMobile || undefined,
        adresse: contact.adresse,
        ville: contact.ville,
        codePostal: contact.codePostal,
        notes: contact.notes || "Créé depuis l'analyse d'une demande — fiche à compléter.",
        dateCreation: today(),
        adressesLivraison: [],
        ...(contacts.length ? { contacts } : {}),
      }]);
      choisir(id);
      toast.success(`Client « ${societe} » créé et retenu sur le ${cible}`);
    }
    setClientsProposes([]);
    setClientOdoo(null);
    setContactToSave(null);
    setContactCible(null);
  }

  async function handleExtractContact(
    type: 'client' | 'fournisseur',
    cible: 'devis' | 'commande' | null = null,
  ) {
    // Priorité : texte de la dernière analyse > texte collé > infos du résultat
    const emailText = analyseTexteRef.current || texte ||
      (result ? [result.nomPartenaire, result.notes].filter(Boolean).join('\n') : '');
    if (!emailText.trim()) { toast.error('Aucun texte à analyser'); return; }
    setContactSaveType(type);
    setContactCible(cible);
    setExtractingContact(true);
    setContactToSave(null);
    try {
      const { data, error } = await supabase.functions.invoke('analyze-email', {
        body: { action: 'extract-contact', emailText, type },
      });
      if (error) throw new Error(error.message);
      if (data?.error) throw new Error(data.error);

      // Compléter les champs vides avec les coordonnées extraites du HTML lors du chargement
      const result = { ...data, telephoneMobile: data.telephoneMobile || '' };
      const emlContact = emlContactRef.current;
      if (emlContact) {
        if (!result.telephone && emlContact.telephone) result.telephone = emlContact.telephone;
        if (!result.telephoneMobile && emlContact.telephoneMobile) result.telephoneMobile = emlContact.telephoneMobile;
        if (!result.adresse && emlContact.adresse) result.adresse = emlContact.adresse;
        if (!result.ville && emlContact.ville) result.ville = emlContact.ville;
        if (!result.codePostal && emlContact.codePostal) result.codePostal = emlContact.codePostal;
      }
      /* ⚠️ **NOUS NE SOMMES JAMAIS LE CLIENT.** Un mail transféré ou une
         réponse porte notre propre signature (« ISOSIGN, ZA du Monay ») : le
         modèle la prenait volontiers pour celle du client. Une adresse
         interne est donc remplacée par celle de l'expéditeur, et la société
         avec elle. */
      if (adresseInterne(result.email)) {
        const indices = extraireIndices(emailText);
        result.email = (!adresseInterne(signature?.email) && signature?.email) || indices.emails[0] || '';
        result.societe = '';
      }
      if (/\b(isosign|isofloor|isomark)\b/i.test(String(result.societe || ''))) result.societe = '';
      /* La signature lue en image, quand elle existe, porte ce que le client
         a écrit lui-même : elle prime, comme pour le rapprochement. */
      if (signature && !adresseInterne(signature.email)) {
        result.societe = signature.societe || result.societe;
        result.nom = signature.nom || result.nom;
        result.email = signature.email || result.email;
        result.telephone = signature.telephone || result.telephone;
        result.telephoneMobile = signature.mobile || result.telephoneMobile;
        result.adresse = signature.adresse || result.adresse;
        result.codePostal = signature.codePostal || result.codePostal;
        result.ville = signature.ville || result.ville;
      }
      // Fallback société depuis le domaine email si manquant
      // (`societeDepuisEmail` ne rend rien pour gmail, orange… ni pour nous.)
      if (!result.societe && result.email) {
        result.societe = societeDepuisEmail(result.email).toUpperCase();
      }
      setContactToSave(result);
    } catch (e: any) {
      toast.error(e.message || 'Erreur extraction contact');
    } finally {
      setExtractingContact(false);
    }
  }

  /* ── correction manuelle du type ── */
  function handleChangeType(value: string) {
    if (value === 'creer_client') { handleExtractContact('client'); return; }
    if (value === 'creer_fournisseur') { handleExtractContact('fournisseur'); return; }
    const newType = value as TypeDocument;
    /* ISOSIGN n'est jamais le partenaire d'un document fournisseur : passer
       en devis fournisseur reprend l'émetteur de l'en-tête. */
    const partenaire = (r: DocumentAnalysis) =>
      sensDuType(newType) === 'fournisseur' && (!r.nomPartenaire?.trim() || /\bisosign\b/i.test(r.nomPartenaire))
        ? souvenirRef.current?.nom || emetteurDuTexte(texteSourceRef.current) || r.nomPartenaire
        : r.nomPartenaire;
    setResult(prev => prev ? { ...prev, typeDocument: newType, nomPartenaire: partenaire(prev) } : prev);
    /* LA CORRECTION S'APPREND : le sens retenu ici vaudra pour le prochain
       document du même émetteur (`memoireDocuments.ts`). */
    const sens = sensDuType(newType);
    if (sens && signaturesRef.current.length && result) {
      const nom = partenaire(result);
      void retenirDocument(signaturesRef.current, {
        sens, typeDocument: newType,
        nom: nom && !/\bisosign\b/i.test(nom) ? nom : undefined,
      }).then(err => { if (err) console.warn('[memoire_documents]', err); });
    }
    setMatchedCF(null);
    setShowCreerCF(false);
    setShowCreerCC(false);
    /* Les cases cochées valaient pour le type précédent : les garder ferait
       appliquer des prix qu'on n'a plus sous les yeux. */
    setDfVersLien({});
    setDfVersArticle({}); setDfVersPublic({});
    setDfCreer({});
    setDfFiche({}); setDfOdooChoix({});
    dfTouche.current = false;
    setDcExclues({});
    setDcPrix({});
  }

  // Panneau d'aperçu (un seul rendu à la fois : sous la zone d'import avant
  // l'analyse, sous l'en-tête de correction ensuite).
  const panneauApercu = apercu ? (
    <div className="rounded-xl border border-border overflow-hidden bg-muted/30">
      <div className="flex items-center gap-2 px-2.5 py-1.5 border-b border-border bg-muted/50">
        <FileText className="w-3.5 h-3.5 text-primary shrink-0" />
        <span className="text-xs font-medium flex-1 truncate" title={apercu.name}>{apercu.name}</span>
        <a
          href={apercu.url} target="_blank" rel="noopener noreferrer"
          title="Ouvrir dans un onglet"
          className="text-muted-foreground hover:text-primary shrink-0"
        ><ExternalLink className="w-3.5 h-3.5" /></a>
        <button onClick={() => setApercu(null)} title="Fermer l'aperçu" className="text-muted-foreground hover:text-destructive shrink-0">
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
      <iframe
        src={apercu.url}
        title={`Aperçu ${apercu.name}`}
        className="w-full h-[300px] sm:h-[420px] bg-white"
      />
      <p className="px-2.5 py-1 text-[10px] text-muted-foreground">
        Si l'aperçu reste vide (mobile notamment), ouvrez le document dans un onglet.
      </p>
    </div>
  ) : null;

  return (
    <>
      <Dialog open={open} onOpenChange={(v) => { if (!v) reset(); onOpenChange(v); }}>
        {/* LARGE, ET JAMAIS DE DÉFILEMENT HORIZONTAL. Plafonné à 5xl, le
            dialogue faisait déborder la rangée gamme / classe / tarif /
            section du support : une barre horizontale apparaissait et la
            section se lisait coupée. Il prend désormais presque tout l'écran,
            et les rangées de réglages passent à la ligne. */}
        {/* ⚠️ **UN CLIC SUR UNE NOTIFICATION FERMAIT L'ANALYSE ET L'EFFAÇAIT.**
            Choisir un article ouvre « Retenir « … » comme tag ? » : cette
            notification vit HORS du dialogue, Radix prenait donc le clic sur
            « Retenir » pour un clic à l'extérieur, fermait le dialogue, et
            `reset()` jetait toute l'analyse. Un clic dans une notification ne
            ferme plus rien ; et une fois l'analyse faite, un clic égaré à côté
            non plus — on ferme par la croix ou Échap. */}
        <DialogContent
          mobileFullscreen
          className="sm:max-w-[96vw] xl:max-w-7xl sm:max-h-[90vh] overflow-y-auto overflow-x-hidden flex flex-col p-4 sm:p-5 [&>button]:z-20"
          onInteractOutside={(e) => {
            const cible = e.target as HTMLElement | null;
            /* Pendant l'analyse, ou dès qu'un document / un texte est posé,
               un clic ou un changement de focus à l'extérieur (notification,
               sélecteur de fichier, fenêtre qui reprend le focus) fermait le
               dialogue et `reset()` jetait l'analyse en cours. */
            if (cible?.closest?.('[data-sonner-toaster]') || result || loading
              || fichier || texte.trim()) e.preventDefault();
          }}
        >
          <DialogHeader className="shrink-0">
            <DialogTitle className="flex items-center gap-2">
              <ScanText className="w-5 h-5 text-primary" />
              Analyse de document
            </DialogTitle>
          </DialogHeader>

          {/* ── Layout colonne unique ── */}
          <div className="flex flex-col gap-0 flex-1 min-h-0 pt-3">

            {/* ══ Zone unifiée PDF + texte ══ */}
            <div className="flex flex-col gap-3">

              {/* Zone combinée drag-and-drop + textarea */}
              <div
                ref={zoneRef}
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                className={`relative flex flex-col gap-2 rounded-xl border-2 transition-colors p-3 ${
                  dragging ? 'border-primary bg-primary/10' : 'border-dashed border-border hover:border-primary/50'
                }`}
              >
                {/* Overlay drag */}
                {dragging && (
                  <div className="absolute inset-0 rounded-xl bg-primary/10 border-2 border-primary flex flex-col items-center justify-center gap-2 z-10 pointer-events-none">
                    <Upload className="w-8 h-8 text-primary" />
                    <span className="text-sm font-semibold text-primary">Relâcher pour importer</span>
                  </div>
                )}

                {/* Badge PDF / Email importé */}
                {fichier && (
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center gap-2 px-2 py-1.5 rounded-lg bg-primary/10 border border-primary/20">
                      <FileText className="w-4 h-4 text-primary shrink-0" />
                      <span className="text-xs font-medium text-primary flex-1 truncate">{fichier.name}</span>
                      {estPdf(fichier) && (
                        <button
                          onClick={() => basculerApercu(fichier, fichier.name)}
                          title={apercu?.name === fichier.name ? 'Masquer l\'aperçu' : 'Aperçu du document'}
                          className="text-primary/70 hover:text-primary shrink-0"
                        >{apercu?.name === fichier.name ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}</button>
                      )}
                      <button onClick={() => { setFichier(null); setEmlPdfs([]); setApercu(null); }} className="text-primary/60 hover:text-destructive shrink-0"><X className="w-3.5 h-3.5" /></button>
                    </div>
                    {/* PDF supplémentaires de l'email */}
                    {emlPdfs.length > 1 && emlPdfs.slice(1).map((p, i) => (
                      <div key={i} className="flex items-center gap-2 px-2 py-1 rounded-lg bg-muted/50 border border-border">
                        <FileText className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                        <span className="text-xs text-muted-foreground flex-1 truncate">{p.name}</span>
                        <button
                          onClick={() => basculerApercu(p.buffer, p.name)}
                          title={apercu?.name === p.name ? 'Masquer l\'aperçu' : 'Aperçu de cette pièce jointe'}
                          className="text-muted-foreground hover:text-primary shrink-0"
                        >{apercu?.name === p.name ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}</button>
                        <span className="text-xs text-muted-foreground">pj {i + 2}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Textarea + bouton dictée */}
                <div className="relative">
                  <Textarea
                    ref={zoneTexteRef}
                    placeholder={fichier ? 'Texte complémentaire (optionnel)…' : 'Coller texte, email, commande…\nou glisser un PDF / Excel / .eml\nou dicter →'}
                    value={texte}
                    onChange={e => setTexte(e.target.value)}
                    title="Tirez le coin inférieur droit pour agrandir la zone — la taille est retenue."
                    className={`font-mono text-xs border-0 bg-transparent shadow-none focus-visible:ring-0 resize-y p-0 pr-10 placeholder:text-muted-foreground/60 ${result ? 'min-h-[90px]' : 'min-h-[140px] sm:min-h-[200px]'}`}
                  />
                  <div className="absolute top-0 right-0">
                    <VoiceButton
                      cible="le texte à analyser"
                      onTranscript={t => setTexte(prev => prev ? prev + ' ' + t : t)}
                    />
                  </div>
                </div>

                {/* Bouton parcourir PDF */}
                <button
                  onClick={() => fileRef.current?.click()}
                  className="self-start flex items-center gap-1.5 text-xs text-muted-foreground hover:text-primary transition-colors"
                >
                  <Upload className="w-3.5 h-3.5" />
                  {fichier ? 'Ajouter un fichier' :'Parcourir PDF, Excel, email (.eml)…'}
                </button>
                <input ref={fileRef} type="file"
                  accept="application/pdf,.eml,message/rfc822,.xlsx,.xls,.csv,.ods,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv"
                  className="hidden"
                  onChange={async e => {
                    const f = e.target.files?.[0]; e.target.value = '';
                    if (!f) return;
                    if (f.name.toLowerCase().endsWith('.eml') || f.type === 'message/rfc822') {
                      const eml = await parseEml(f);
                      if (eml.texte) setTexte(eml.texte);
                      if (eml.contact) emlContactRef.current = eml.contact;
                      if (eml.pdfBuffers.length > 0) {
                        setEmlPdfs(eml.pdfBuffers);
                        const blob = new Blob([eml.pdfBuffers[0].buffer], { type: 'application/pdf' });
                        setFichier(new File([blob], eml.pdfBuffers[0].name, { type: 'application/pdf' }));
                      }
                    } else if (/\.(xlsx|xls|csv|ods)$/i.test(f.name) || f.type.includes('spreadsheet') || f.type.includes('excel') || f.type === 'text/csv') {
                      try {
                        const xls = await parseExcel(f);
                        if (xls.texte) {
                          setTexte(xls.texte);
                          setFichier(null); setEmlPdfs([]);
                          toast.success(`Excel importé : ${f.name} (${xls.feuilles.length} feuille${xls.feuilles.length > 1 ? 's' : ''})`);
                          lancerAnalyse(null, xls.texte, []);
                        }
                      } catch { toast.error('Impossible de lire le fichier Excel'); }
                    } else {
                      await processFiles([f]);
                    }
                  }} />
              </div>

              {/* Aperçu avant analyse (pendant la correction, il est affiché plus bas) */}
              {!result && panneauApercu}

              {/* Le type se choisit AVANT l'analyse : l'IA ne le devine plus, et
                  extrait selon ses règles. Vide = détection automatique. */}
              <div className="flex items-center gap-2 flex-wrap">
                <Label className="text-xs text-muted-foreground shrink-0">Document à traiter</Label>
                <Select
                  value={typeImpose || '__auto'}
                  onValueChange={v => setTypeImpose(v === '__auto' ? '' : v as TypeDocument)}
                >
                  <SelectTrigger className="h-8 text-xs w-auto min-w-[220px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__auto"><span className="text-xs">Détection automatique</span></SelectItem>
                    <SelectSeparator />
                    {(Object.entries(TYPE_LABELS) as [TypeDocument, { label: string; color: string }][])
                      .filter(([key]) => key !== 'autre')
                      .map(([key, meta]) => (
                        <SelectItem key={key} value={key}>
                          <span className={`text-xs font-medium px-1.5 py-0.5 rounded-full ${meta.color}`}>{meta.label}</span>
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
                {typeImpose === 'devis_fournisseur' && !result && (
                  <span className="text-[11px] text-muted-foreground">
                    Fournisseur, prix d'achat, articles MonCRM et Odoo — rapprochés ou créés.
                  </span>
                )}
                {result && typeImpose && typeImpose !== result.typeDocument && (
                  <span className="text-[11px] text-warning">Cliquez « Analyser » pour relire le document sous ce type.</span>
                )}
              </div>

              {/* Une fiche technique n'est pas un document commercial : le bloc
                  n'a rien à faire là quand on a dit ce qu'on traite. */}
              {!typeImpose && !ressembleTarifTransport(fichier?.name ?? '', texte) && (
                <FicheTechniqueArticle
                  fichiers={fichiersOrigine.length > 0 ? fichiersOrigine : fichier ? [fichier] : []}
                  produits={produits}
                  updateProduits={updateProduits}
                />
              )}

              <Button onClick={handleAnalyse} disabled={loading || (!fichier && !texte.trim())} className="w-full">
                {loading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Analyse en cours…</> : <><ScanText className="w-4 h-4 mr-2" />Analyser</>}
              </Button>

              {result && (
                <Button variant="outline" onClick={reset} className="w-full">
                  <X className="w-4 h-4 mr-2" />Nouvelle analyse
                </Button>
              )}
            </div>

            {/* ══ Résultats / loading ══ */}
            {(result || loading) && (
              <div className="flex flex-col gap-4 mt-4 border-t border-border pt-4">

                {/* ── Skeleton pendant l'analyse ── */}
                {loading && !result && (
                  <div className="flex flex-col items-center justify-center flex-1 gap-4 py-12 text-muted-foreground">
                    <Loader2 className="w-10 h-10 animate-spin text-primary" />
                    <p className="text-sm font-medium">Analyse IA en cours…</p>
                    <p className="text-xs text-center max-w-xs">Le document est lu et interprété par le modèle.</p>
                  </div>
                )}

                {result && (<>

                {/* ── En-tête : type + sélecteur correction ── */}
                {typeMeta && (
                  <div className="flex items-center gap-3 flex-wrap">
                    {result.typeDocument !== 'autre' && (
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold tracking-wide ${typeMeta.color}`}>
                        {result.typeDocument === 'facture_fournisseur' || result.typeDocument === 'facture_client'
                          ? <Receipt className="w-3.5 h-3.5" /> : <FileText className="w-3.5 h-3.5" />}
                        {typeMeta.label}
                      </span>
                    )}
                    <Select value={result.typeDocument} onValueChange={handleChangeType}>
                      <SelectTrigger className="h-7 text-xs w-auto gap-1 px-2.5 border-dashed text-muted-foreground hover:text-foreground">
                        <span>Corriger le type</span>
                      </SelectTrigger>
                      <SelectContent>
                        {(Object.entries(TYPE_LABELS) as [TypeDocument, { label: string; color: string }][])
                          .filter(([key]) => key !== 'autre')
                          .map(([key, meta]) => (
                            <SelectItem key={key} value={key}>
                              <span className={`text-xs font-medium px-1.5 py-0.5 rounded-full ${meta.color}`}>{meta.label}</span>
                            </SelectItem>
                          ))}
                        <SelectSeparator />
                        <SelectItem value="creer_client">
                          <span className="flex items-center gap-1.5 text-xs font-medium text-primary">
                            <Users className="w-3.5 h-3.5" />Créer client
                          </span>
                        </SelectItem>
                        <SelectItem value="creer_fournisseur">
                          <span className="flex items-center gap-1.5 text-xs font-medium text-info">
                            <Truck className="w-3.5 h-3.5" />Créer fournisseur
                          </span>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {/* ── Aperçu du document pendant la correction ── */}
                {estPdf(fichier) && !apercu && (
                  <button
                    onClick={() => ouvrirApercu(fichier as File, (fichier as File).name)}
                    className="self-start inline-flex items-center gap-1.5 text-xs text-primary hover:underline"
                  ><Eye className="w-3.5 h-3.5" /> Voir le document pour vérifier</button>
                )}
                {panneauApercu}

                {/* ── Grille de transport du fournisseur : messagerie (zones × poids) OU affrètement (dépts × palettes) ── */}
                {result.typeDocument === 'tarif_transport' && (grilleTransport ? (() => {
                  const cible = fournisseurs.find(f => f.id === grilleTransport.fournisseurId);
                  const messagerie = grilleTransport.mode === 'messagerie';
                  const existanteAff = cible?.grilleAffretement;
                  const existanteMes = cible?.grilleMessagerie;
                  const existante = messagerie
                    ? existanteMes && { resume: `${existanteMes.zones.length} zones`, validite: existanteMes.validite, dateImport: existanteMes.dateImport }
                    : existanteAff && { resume: `${existanteAff.tarifs.length} départements`, validite: existanteAff.validite, dateImport: existanteAff.dateImport };
                  const libelle = messagerie ? 'Grille MESSAGERIE (colis : zone × tranche de poids)' : 'Grille AFFRÈTEMENT (palettes : département × nombre de palettes)';
                  return (
                    <div className="rounded-lg border border-border bg-muted/30 p-3 space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <Truck className="w-4 h-4 text-primary shrink-0" />
                        <span className="text-sm font-semibold">{libelle} à enregistrer sur la fiche</span>
                        <Select value={grilleTransport.fournisseurId || '__aucun__'}
                          onValueChange={v => setGrilleTransport(g => g && { ...g, fournisseurId: v === '__aucun__' ? '' : v, enregistree: false })}>
                          <SelectTrigger className="h-8 text-xs w-auto min-w-[220px]"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="__aucun__"><span className="text-xs">Fournisseur à choisir</span></SelectItem>
                            {[...fournisseurs].sort((a, b) => (a.societe || a.nom).localeCompare(b.societe || b.nom)).map(f => (
                              <SelectItem key={f.id} value={f.id}><span className="text-xs">{f.societe || f.nom}</span></SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      {!grilleTransport.fournisseurId && (
                        <p className="text-xs text-warning">Aucun fournisseur nommé dans la consigne, le fichier ou le document : choisissez-le.</p>
                      )}
                      {existante && !grilleTransport.enregistree && (
                        <p className="text-xs text-warning">
                          La fiche porte déjà une grille {messagerie ? 'messagerie' : 'd’affrètement'} ({existante.resume}{existante.validite ? `, ${existante.validite}` : ''}, importée le {existante.dateImport}) : elle sera remplacée. L’autre grille de la fiche n’est pas touchée.
                        </p>
                      )}
                      {grilleTransport.mode === 'messagerie'
                        ? <GrilleMessagerieTable grille={grilleTransport.grille} />
                        : <GrilleAffretementTable grille={grilleTransport.grille} />}
                      <Button size="sm" disabled={!cible || grilleTransport.enregistree}
                        onClick={() => {
                          if (!cible) return;
                          const g = grilleTransport;
                          updateFournisseurs(prev => prev.map(f => {
                            if (f.id !== cible.id) return f;
                            if (g.mode === 'messagerie') return { ...f, grilleMessagerie: g.grille };
                            /* Le poids par palette est une saisie de la fiche : une nouvelle grille le garde. */
                            return { ...f, grilleAffretement: { ...g.grille, ...(existanteAff?.kgParPalette ? { kgParPalette: existanteAff.kgParPalette } : {}) } };
                          }));
                          setGrilleTransport(x => x && { ...x, enregistree: true });
                          toast.success(g.mode === 'messagerie'
                            ? `Grille messagerie enregistrée sur la fiche ${cible.societe || cible.nom} : ${g.grille.zones.length} zones, ${Object.keys(g.grille.departements).length} départements (onglet Transport).`
                            : `Grille d’affrètement enregistrée sur la fiche ${cible.societe || cible.nom} : ${g.grille.tarifs.length} départements (onglet Transport).`
                              + (existanteAff?.kgParPalette ? '' : ' Renseignez-y le poids par palette pour qu’elle chiffre le port.'));
                        }}>
                        {grilleTransport.enregistree
                          ? <><CheckCircle2 className="w-4 h-4 mr-1.5" />Enregistrée sur la fiche {cible?.societe || cible?.nom}</>
                          : <><Truck className="w-4 h-4 mr-1.5" />Enregistrer dans la fiche {cible ? (cible.societe || cible.nom) : 'fournisseur'}</>}
                      </Button>
                    </div>
                  );
                })() : (
                  <p className="text-xs text-warning">
                    Aucune grille lue : choisissez « Tarif transport fournisseur » dans « Document à traiter », puis Analyser.
                  </p>
                ))}

                {/* ── Mini-GED : ranger les pièces chez le fournisseur ── */}
                {/* Pas pour un document CLIENT (demande de devis, devis, commande, facture
                    client, offre de prix, devis concurrent) : il n'a rien à faire chez un
                    fournisseur. Il réapparaît dès que « Corriger le type » le rend fournisseur. */}
                {!TYPES_SANS_CLASSEMENT_FOURNISSEUR.has(result.typeDocument) && (
                  <ClasserDocumentFournisseur
                    fichiers={fichiersOrigine.length > 0 ? fichiersOrigine : fichier ? [fichier] : []}
                    result={result}
                    fournisseurs={fournisseurs}
                    fournisseurIdConnu={matchedCF?.fournisseurId || creerCFFournisseurId || dfFournisseurId || grilleTransport?.fournisseurId || undefined}
                  />
                )}

                {/* ── Bandeaux match / no-match ── */}
                {matchedCF && (
                  <div className="flex items-center gap-2.5 rounded-lg bg-success/10 border border-success/20 text-success px-4 py-2.5 text-sm font-medium">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <div>
                      <span className="font-semibold">Commande trouvée</span>
                      <span className="text-success/80"> · {matchedCF.numero}{fournisseurMatch ? ` — ${fournisseurMatch.societe}` : ''}</span>
                    </div>
                  </div>
                )}
                {noMatchCF && (
                  <div className="flex items-center gap-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 px-4 py-2.5 text-sm font-medium dark:bg-amber-950/30 dark:border-amber-800 dark:text-amber-400">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{result.numeroDocument ? `N° ${result.numeroDocument} non trouvé dans le CRM` : 'Aucune commande correspondante'}</span>
                  </div>
                )}

                {/* ── Strip montants (si présents) ── */}
                {(result.totalHT != null || result.totalTTC != null) && (
                  <div className="grid grid-cols-2 gap-2 sm:gap-3">
                    {result.totalHT != null && (
                      <div className="rounded-lg bg-muted/50 border border-border px-3 py-2.5 sm:px-4 sm:py-3">
                        <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-semibold mb-0.5">Total HT</p>
                        <p className="text-base sm:text-lg font-bold tabular-nums">{result.totalHT.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}</p>
                      </div>
                    )}
                    {result.totalTTC != null && (
                      <div className="rounded-lg bg-primary/8 border border-primary/20 px-3 py-2.5 sm:px-4 sm:py-3">
                        <p className="text-[10px] text-primary/70 uppercase tracking-widest font-semibold mb-0.5">Total TTC</p>
                        <p className="text-base sm:text-lg font-bold text-primary tabular-nums">{result.totalTTC.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}</p>
                      </div>
                    )}
                  </div>
                )}

                {/* ── Frais de transport lus : à intégrer à la fiche du fournisseur ── */}
                {(isFournisseurDoc(result.typeDocument) || isDevisFourn(result.typeDocument)) && (fraisPortCF > 0 ? (() => {
                  const port = portDuDocument();
                  return (
                    <PortDocumentPanel
                      valeur={port.valeur}
                      onChange={patch => { setPortModifs(m => ({ ...m, ...patch })); setPortIntegre(false); }}
                      originePoids={port.originePoids}
                      alertePoids={port.alertePoids}
                      origineDept={port.origineDept}
                      montantMarchandise={port.montantMarchandise}
                      fournisseurs={fournisseurs}
                      integre={portIntegre}
                      onOuvrirFiche={setFicheTransportId}
                      onIntegrer={() => {
                        const f = fournisseurs.find(x => x.id === port.valeur.fournisseurId);
                        if (!f) return;
                        ecrirePortSurFiche(f.id, port.valeur);
                        setPortIntegre(true);
                        toast.success(`Transport intégré à la fiche ${f.societe || f.nom} (onglet Transport).`);
                      }}
                    />
                  );
                })() : (
                  <p className="text-xs text-muted-foreground">Aucun frais de transport lu sur ce document.</p>
                ))}

                {/* ── Commande reçue : prix du document comparés au CRM, kits rapprochés, total ── */}
                {isFournisseurDoc(result.typeDocument) && result.lignes.some(l => (l.prixUnitaireHT ?? 0) > 0) && (() => {
                  const port = portDuDocument();
                  const f = fournisseurs.find(x => x.id === port.valeur.fournisseurId);
                  const fiche = f && fraisPortCF > 0
                    ? portFournisseur(f, Math.floor(parseFloat(port.valeur.poids.replace(',', '.')) || 0), port.montantMarchandise, port.valeur.dept || undefined)
                    : null;
                  return (
                    <ComparaisonCommandePanel onReporterKit={reporterCoutKit} comparaison={comparerCommande({
                      lignes: result.lignes,
                      produitDe: produitDeLigneCF,
                      kits: kitsCatalogue,
                      fournisseurId: port.valeur.fournisseurId || undefined,
                      liens: produitFournisseurs,
                      totalHT: result.totalHT,
                      portDoc: fraisPortCF,
                      portFiche: fiche?.montant,
                    })} />
                  );
                })()}

                {/* ── Ce que l'analyse a lu, brut ──────────────────────────
                    Replié par défaut. C'est l'état AVANT correction : les
                    articles n'y sont pas rapprochés, les prix y valent 1 €
                    faute de tarif, et le nom lu dans le message peut être
                    celui d'une assistante. Le panneau de devis, plus bas,
                    porte la version corrigée — c'est elle qui compte. Ce
                    détail reste consultable pour vérifier ce qui a été
                    compris, pas pour être lu à chaque fois. */}
                <details className="rounded-lg border border-border overflow-hidden group">
                  <summary className="bg-muted/40 px-4 py-2 cursor-pointer select-none list-none flex items-center gap-2">
                    <ChevronRight className="w-3.5 h-3.5 text-muted-foreground transition-transform group-open:rotate-90" />
                    <span className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
                      Détail de l’analyse
                    </span>
                  </summary>
                <div className="overflow-hidden">
                  <div className="bg-muted/40 px-4 py-2 border-y border-border">
                    <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">Informations extraites</p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-px bg-border">
                    {([
                      result.numeroDocument  && ['N° document',   result.numeroDocument],
                      /* On montre la société retrouvée, pas le nom deviné : le
                         modèle avait retenu « Manue » sur un message signé de
                         ce prénom, quand l'expéditeur était REFLEX
                         SIGNALISATION. Le nom deviné reste affiché à côté
                         quand il apporte autre chose. */
                      /* Une société identifiée porte l'étiquette « Client ».
                         Un nom simplement lu dans le texte ne la porte jamais :
                         « Manue » est la personne à qui le message est adressé,
                         et l'afficher comme client donnait à croire qu'il avait
                         été retrouvé. On ordonne : la société retenue dans
                         MonCRM, sinon celle qu'Odoo a reconnue, sinon rien. */
                      (() => {
                        const cl = clients.find(c => c.id === (creerDevisClientId || creerCCClientId));
                        const societe = cl?.societe || cl?.nom || contratOdoo?.societe;
                        return societe
                          ? [isFournisseurDoc(result.typeDocument) ? 'Fournisseur' : 'Client', societe]
                          : false;
                      })(),
                      /* Le nom lu dans le message n'est plus affiché : dès lors
                         que la société est identifiée et le contact désigné,
                         il n'apprend rien et sème le doute — « Manue » est la
                         personne à qui l'on écrit, pas celle avec qui l'on
                         traite. Il reste dans le détail de l'analyse, replié,
                         pour qui veut vérifier ce que le modèle a compris. */
                      /* Ce que l'image de signature a livré : sur cette
                         demande, tout le bloc de Thierry BARAILLER était dans
                         un PNG, invisible au texte. */
                      signature?.nom && ['Contact (signature)',
                        signature.fonction ? `${signature.nom} — ${signature.fonction}` : signature.nom],
                      signature?.mobile && ['Mobile (signature)', signature.mobile],
                      signature?.telephone && ['Téléphone (signature)', signature.telephone],
                      signature?.email && ['Courriel (signature)', signature.email],
                      result.referencePartenaire && ['Réf. partenaire', result.referencePartenaire],
                      result.dateDocument    && ['Date',          new Date(result.dateDocument).toLocaleDateString('fr-FR')],
                      result.dateLivraisonPrevue && ['Livraison',  new Date(result.dateLivraisonPrevue).toLocaleDateString('fr-FR')],
                      result.dateEcheance    && ['Échéance',       new Date(result.dateEcheance).toLocaleDateString('fr-FR')],
                      // `filter(Boolean)` ne restreint pas le type : TypeScript
                      // continuait de croire qu'une case pouvait valoir `false`
                      // et refusait de la déstructurer. Ce test-ci le dit.
                    ] as ([string, string] | '' | false | undefined)[])
                      .filter((e): e is [string, string] => Array.isArray(e))
                      .map(([label, value], i) => (
                      <div key={i} className="bg-background px-4 py-2.5">
                        <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium mb-0.5">{label}</p>
                        <p className="text-sm font-semibold truncate" title={value}>{value}</p>
                      </div>
                    ))}
                  </div>
                  {result.notes && (
                    <div className="bg-background px-4 py-2.5 border-t border-border">
                      <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium mb-0.5">Notes</p>
                      <p className="text-xs text-muted-foreground italic">{result.notes}</p>
                    </div>
                  )}
                </div>

                {/* ── Lignes ── */}
                {result.lignes.length > 0 && (
                  <div className="overflow-hidden">
                    <div className="bg-muted/40 px-4 py-2 border-y border-border flex items-center justify-between">
                      <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">Lignes lues ({result.lignes.length})</p>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead className="bg-muted/20">
                          <tr>
                            <th className="text-left px-3 py-2 font-semibold text-muted-foreground text-[11px]">Description</th>
                            <th className="text-center px-2 py-2 font-semibold text-muted-foreground text-[11px]">Qté</th>
                            <th className="hidden sm:table-cell text-right px-3 py-2 font-semibold text-muted-foreground text-[11px] whitespace-nowrap">P.U. HT</th>
                            <th className="text-right px-3 py-2 font-semibold text-muted-foreground text-[11px] whitespace-nowrap">Total HT</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {result.lignes.map((l, i) => {
                            /* Une demande de devis n'annonce aucun prix : c'est
                               le contrat du client qui le donne. Afficher un
                               tiret revenait à cacher le seul chiffre utile. */
                            const pu = l.prixUnitaireHT ?? (
                              isDevisClient ? prixDe(produitDeLigne(i), undefined, undefined, l.quantite) : null
                            );
                            const total = pu != null ? pu * l.quantite : null;
                            return (
                              <tr key={i} className="hover:bg-muted/20 transition-colors">
                                <td className="px-3 py-2 max-w-[180px] sm:max-w-[240px]">
                                  {l.reference && <span className="block font-mono text-[10px] text-muted-foreground">{l.reference}</span>}
                                  {l.description || '—'}
                                </td>
                                <td className="px-2 py-2 text-center font-bold text-sm">{l.quantite}</td>
                                <td className="hidden sm:table-cell px-3 py-2 text-right whitespace-nowrap text-muted-foreground">{pu != null ? pu.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' }) : '—'}</td>
                                <td className="px-3 py-2 text-right whitespace-nowrap font-semibold">{total != null ? total.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' }) : '—'}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
                </details>

                {/* ═══ ACTION : commande fournisseur existante ═══ */}
                {matchedCF && (
                  matchedCF.statut !== 'recue' && matchedCF.statut !== 'payee' ? (
                    <Button onClick={() => setReceptionOpen(true)} size="lg" className="w-full">
                      <Package className="w-4 h-4 mr-2" />Enregistrer la réception
                    </Button>
                  ) : (
                    <div className="flex items-center gap-2 justify-center text-sm text-muted-foreground py-2">
                      <CheckCircle2 className="w-4 h-4 text-success" />Déjà réceptionnée
                    </div>
                  )
                )}

                {/* ═══ ACTION : créer commande fournisseur ═══ */}
                {noMatchCF && (
                  <div className="rounded-xl border border-primary/30 bg-primary/5 p-3 sm:p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-primary/15 flex items-center justify-center shrink-0">
                          <PlusCircle className="w-4 h-4 text-primary" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold">Créer comme commande reçue</p>
                          <p className="text-[11px] text-muted-foreground">Enregistrer dans les achats fournisseurs</p>
                        </div>
                      </div>
                      <button onClick={() => setShowCreerCF(v => !v)} className="text-xs text-primary hover:underline shrink-0">{showCreerCF ? 'Masquer' : 'Configurer'}</button>
                    </div>
                    {showCreerCF && (
                      <div className="space-y-2 pt-1">
                        <div className="grid grid-cols-2 gap-2">
                          <div className="space-y-1"><Label className="text-xs">Fournisseur *</Label>
                            <Select value={creerCFFournisseurId} onValueChange={setCreerCFFournisseurId}>
                              <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Sélectionner…" /></SelectTrigger>
                              <SelectContent>{fournisseurs.map(f => <SelectItem key={f.id} value={f.id}>{f.societe || f.nom}</SelectItem>)}</SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-1"><Label className="text-xs">N° commande *</Label><Input className="h-8 text-xs" value={creerCFNumero} onChange={e => setCreerCFNumero(e.target.value)} /></div>
                          <div className="space-y-1"><Label className="text-xs">Date réception *</Label><Input className="h-8 text-xs" type="date" value={creerCFDateReception} onChange={e => setCreerCFDateReception(e.target.value)} /></div>
                          <div className="space-y-1"><Label className="text-xs">Livraison client</Label><Input className="h-8 text-xs" type="date" value={creerCFDateLivraison} onChange={e => setCreerCFDateLivraison(e.target.value)} /></div>
                        </div>
                        <div className="space-y-1"><Label className="text-xs">Notes</Label><Input className="h-8 text-xs" value={creerCFNotes} onChange={e => setCreerCFNotes(e.target.value)} /></div>

                        {/* Rapprochement des lignes avec le catalogue */}
                        <div className="space-y-2 pt-1">
                          <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">Articles du CRM</p>
                          {result.lignes.map((l, i) => {
                            if (estLignePort(l)) return null;
                            const article = produitDeLigneCF(i);
                            return (
                              <div key={i} className="space-y-1">
                                <p className="text-xs truncate" title={l.description}>
                                  {l.reference ? <span className="font-mono text-muted-foreground mr-1.5">{l.reference}</span> : null}
                                  {l.description} <span className="text-muted-foreground">× {l.quantite}</span>
                                </p>
                                <ProduitCombobox
                                  produits={produits}
                                  suggestions={candidatsPour(i)}
                                  value={article?.id ?? ''}
                                  onSelect={(id) => setChoixProduit(prev => ({ ...prev, [i]: id }))}
                                />
                                {!article && (
                                  <p className="text-[10px] text-amber-700">Aucun article rapproché — à choisir.</p>
                                )}
                              </div>
                            );
                          })}
                        </div>

                        <label className="flex items-center gap-2 text-[11px]">
                          <Checkbox checked={creerCFMajPrix} onCheckedChange={v => setCreerCFMajPrix(!!v)} />
                          Mettre à jour le prix d'achat de la fiche article avec le prix du document
                        </label>

                        {/* Le port se corrige dans « Frais de transport du document », plus haut. */}
                        {fraisPortCF > 0 && !portIntegre && (() => {
                          const v = portDuDocument().valeur;
                          return (
                            <label className="flex items-center gap-2 text-[11px]">
                              <Checkbox checked={creerCFMemoPort} onCheckedChange={c => setCreerCFMemoPort(!!c)} />
                              Retenir ce port dans la fiche fournisseur : {v.cout} € dès {v.poids} kg{v.dept ? `, livraison dépt ${v.dept}` : ''}
                            </label>
                          );
                        })()}
                      </div>
                    )}
                    <Button onClick={() => showCreerCF ? handleCreerCF() : setShowCreerCF(true)} className="w-full" size="sm">
                      <PlusCircle className="w-4 h-4 mr-2" />{showCreerCF ? 'Confirmer la création' : 'Créer la commande reçue'}
                    </Button>
                  </div>
                )}

                {/* ═══ DEVIS RÉALISÉ : comparé au chiffrage du CRM ═══ */}
                {(result.typeDocument === 'devis_client' || result.typeDocument === 'offre_prix') && (
                  <ComparaisonDevisRealise analyse={result} clientId={creerDevisClientId || creerCCClientId} texte={texte} />
                )}

                {/* ═══ POCHOIRS ALU : chiffrage AFC, prix à l'unité ═══ */}
                {pochoirsDemande && (
                  <div className="rounded-xl border border-sky-300 bg-sky-50 dark:bg-sky-950/40 dark:border-sky-800 p-3 space-y-2">
                    <div className="text-sm font-medium">
                      {pochoirsDemande.pochoirs.length} pochoir{pochoirsDemande.pochoirs.length > 1 ? 's' : ''} dans la demande
                    </div>
                    <ul className="text-xs space-y-0.5">
                      {pochoirsDemande.pochoirs.map((p, i) => (
                        <li key={i}>
                          {p.quantite} × {p.designation} — {p.largeur > 0 && p.hauteur > 0 ? `motif ${p.largeur} × ${p.hauteur} cm` : <span className="text-amber-700 dark:text-amber-300">cotes à saisir</span>}
                        </li>
                      ))}
                    </ul>
                    <p className="text-xs text-muted-foreground">
                      Pochoirs alu brut 1,5 mm fabriqués par AFC : format hors-tout, contraintes de découpe, coût d'achat et prix unitaire de chaque pochoir.
                    </p>
                    <Button size="sm" variant="outline" className="w-full" onClick={ouvrirPochoirsAlu}>
                      <ExternalLink className="w-4 h-4 mr-2" /> Chiffrer en pochoirs alu (AFC)
                    </Button>
                  </div>
                )}

                {/* ═══ ACTION : créer devis ═══ */}
                {isDevisClient && (
                  <div className="rounded-xl border border-primary/30 bg-primary/5 p-3 sm:p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-primary/15 flex items-center justify-center shrink-0">
                          <FileText className="w-4 h-4 text-primary" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold">Créer comme devis</p>
                          <p className="text-[11px] text-muted-foreground">Enregistrer dans les devis clients</p>
                        </div>
                      </div>
                      <button onClick={() => setShowCreerDevis(v => !v)} className="text-xs text-primary hover:underline shrink-0">{showCreerDevis ? 'Masquer' : 'Configurer'}</button>
                    </div>
                    {showCreerDevis && (
                      <div className="space-y-2 pt-1">
                        <div className="grid grid-cols-2 gap-2">
                          <div className="space-y-1"><Label className="text-xs">Client *</Label>
                            <Select value={creerDevisClientId} onValueChange={setCreerDevisClientId}>
                              <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Sélectionner…" /></SelectTrigger>
                              <SelectContent>{clients.map(c => <SelectItem key={c.id} value={c.id}>{c.societe || c.nom}</SelectItem>)}</SelectContent>
                            </Select>
                          </div>
                          {suggestionsClient(setCreerDevisClientId)}
                          {rechercheOdoo('devis')}
                          <div className="space-y-1"><Label className="text-xs">N° devis *</Label><Input className="h-8 text-xs" value={creerDevisNumero} onChange={e => setCreerDevisNumero(e.target.value)} /></div>
                          <div className="space-y-1"><Label className="text-xs">Date *</Label><Input className="h-8 text-xs" type="date" value={creerDevisDate} onChange={e => setCreerDevisDate(e.target.value)} /></div>
                          <div className="space-y-1"><Label className="text-xs">Validité</Label><Input className="h-8 text-xs" type="date" value={creerDevisValidite} onChange={e => setCreerDevisValidite(e.target.value)} /></div>
                          <div className="space-y-1"><Label className="text-xs">Réf. affaire</Label><Input className="h-8 text-xs" value={creerDevisRefAffaire} onChange={e => setCreerDevisRefAffaire(e.target.value)} /></div>
                          <div className="space-y-1"><Label className="text-xs">Chantier</Label><Input className="h-8 text-xs" placeholder="Ex : PANTIN" title="Le chantier tel qu'Odoo l'attend — il part dans sa case « Chantier »." value={creerDevisChantier} onChange={e => setCreerDevisChantier(e.target.value)} /></div>
                          <div className="space-y-1"><Label className="text-xs">Notes</Label><Input className="h-8 text-xs" value={creerDevisNotes} onChange={e => setCreerDevisNotes(e.target.value)} /></div>
                        </div>

                        {clientOdoo && !creerDevisClientId && (
                          <div className="rounded-lg border border-warning/40 bg-warning/5 p-2 space-y-1.5">
                            <p className="text-[11px]">
                              <strong>{clientOdoo.societe}</strong> existe dans Odoo mais pas
                              encore dans MonCRM.
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                              {[clientOdoo.email, clientOdoo.telephone,
                                [clientOdoo.codePostal, clientOdoo.ville].filter(Boolean).join(' ')]
                                .filter(Boolean).join(' · ')}
                            </p>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-xs"
                              onClick={() => {
                                /* ⚠️ **NE PAS RECRÉER CE QUI EXISTE DÉJÀ.**
                                   Chaque clic ajoutait une fiche de plus : le
                                   11/09/2026, le fichier portait DEUX
                                   « Cyrpien ALLART / AGILIS IDF ROISSY CDG »,
                                   créés à un jour d'intervalle, tous deux avec
                                   `callart@agilis.net`. Et plus il y a de
                                   fiches sur une même adresse, moins elle
                                   désigne quelqu'un : l'appli s'abstenait, on
                                   recréait, on aggravait. « Je crée le client
                                   mais à la relance il n'est pas retrouvé. »

                                   On cherche donc d'abord — par l'adresse de la
                                   fiche ET par celle de ses contacts, puisque
                                   c'est ce couple qui sert à la retrouver. */
                                const cherchee = String(clientOdoo.email || '')
                                  .trim().toLowerCase();
                                const deja = cherchee
                                  ? clients.find(c =>
                                      String(c.email || '').trim().toLowerCase() === cherchee
                                      || (c.contacts || []).some(ct =>
                                        String(ct.email || '').trim().toLowerCase() === cherchee))
                                  : undefined;
                                if (deja) {
                                  setCreerDevisClientId(deja.id);
                                  setClientOdoo(null);
                                  toast.info(`${deja.societe || deja.nom} existe déjà : fiche retenue`);
                                  return;
                                }
                                const id = generateId();
                                /* ⚠️ **LE CONTACT S'INSCRIT AVEC LA SOCIÉTÉ.**
                                   La fiche créée ne portait que l'adresse de la
                                   SOCIÉTÉ — souvent une boîte de facturation,
                                   `facture-agilis@nge.fr` chez AGILIS Roissy.
                                   Celui qui écrit restait inconnu, si bien que
                                   la demande suivante du même interlocuteur ne
                                   retrouvait pas la société qu'on venait de
                                   créer pour lui. On inscrit donc l'expéditeur
                                   du même geste : c'est son adresse qui fera le
                                   lien la prochaine fois. */
                                const { contacts } = rattacherContact(
                                  [], contactExpediteur, generateId);
                                updateClients(prev => [...prev, {
                                  id,
                                  nom: clientOdoo.nom,
                                  societe: clientOdoo.societe,
                                  email: clientOdoo.email,
                                  telephone: clientOdoo.telephone,
                                  adresse: clientOdoo.adresse,
                                  ville: clientOdoo.ville,
                                  codePostal: clientOdoo.codePostal,
                                  dateCreation: today(),
                                  adressesLivraison: [],
                                  ...(contacts.length ? { contacts } : {}),
                                } as any]);
                                setCreerDevisClientId(id);
                                setClientOdoo(null);
                                toast.success(contacts.length
                                  ? `${clientOdoo.societe} créé depuis Odoo, avec ${contacts[0].nom}`
                                  : `${clientOdoo.societe} créé depuis Odoo`);
                              }}
                            >
                              Créer ce client depuis Odoo
                            </Button>
                          </div>
                        )}

                        {contratOdoo && (
                          <div className="rounded-lg border border-primary/30 bg-primary/5 px-2 py-1.5 text-[11px]">
                            {/* DEUX CHOSES DISTINCTES, longtemps confondues ici.
                                `contrat` est la LISTE DE PRIX Odoo — « APPLIQU
                                SIGNA (ISO-STI) » — et cette étiquette l'appelait
                                « Contrat cadre ». Le vrai contrat-cadre est
                                l'objet Studio « CCI10019 TARIF R4 … », et c'est
                                LUI qui tarife. Tant que les deux portaient le
                                même nom à l'écran, son absence était invisible. */}
                            {contratOdoo.cadreActif && contratOdoo.cadre && !contratOdoo.niveauParDefaut ? (
                              /* ⚠️ **DIRE QUE LE CONTRAT TARIFE, pas seulement
                                 qu'il existe.** L'encart nommait le contrat et
                                 s'arrêtait là, alors que les prix affichés
                                 venaient de la liste de prix : on lisait
                                 « Contrat cadre CCI10031 » au-dessus de
                                 montants qui n'en sortaient pas. */
                              <>
                                Prix du contrat cadre <strong>{contratOdoo.cadre}</strong>
                                {!contratOdoo.cadreTarife && (
                                  <span className="text-warning">
                                    {' '}<AlertTriangle className="inline w-3 h-3 mr-1" />
                                    rattaché mais sans effet sur les prix affichés
                                  </span>
                                )}
                              </>
                            ) : (
                              contratOdoo.niveauParDefaut && contratOdoo.cadre ? (
                                <span className="text-warning">
                                  <AlertTriangle className="inline w-3 h-3 mr-1" />
                                  Aucun contrat rattaché à ce client : les prix viennent
                                  de la liste de prix ; la grille{' '}
                                  <strong>{contratOdoo.niveauApplique}</strong> ne sert que
                                  de filet — <strong>{contratOdoo.cadre}</strong>
                                </span>
                              ) : (
                                <span className="text-warning">
                                  <AlertTriangle className="inline w-3 h-3 mr-1" />
                                  Aucun contrat cadre trouvé pour ce client — les prix
                                  viennent de la liste de prix, pas du bordereau
                                </span>
                              )
                            )}
                            <span className="text-muted-foreground">
                              {' '}· liste de prix <strong>{contratOdoo.contrat}</strong>
                            </span>
                           {contratOdoo.societe && <> chez <strong>{contratOdoo.societe}</strong></>}
                            {contratOdoo.societeIncertaine && (
                              <span
                                className="ml-1.5 inline-flex items-center gap-1 text-warning"
                                title="Cette fiche Odoo n'a pas de société rattachée : « chez ... » affiche le nom d'un simple contact (souvent une adresse de livraison mal reliée à sa société). À vérifier/corriger dans Odoo."
                              >
                                <AlertTriangle className="w-3 h-3" />
                                nom de contact, pas de société liée dans Odoo
                              </span>
                            )}
                          </div>
                        )}

                        {/* Odoo muet, et on dit pourquoi. Le cas typique est le
                            copier-coller : Outlook ne met pas les en-têtes dans
                            le presse-papiers, et la signature est une image qui
                            ne se colle pas. */}
                        {odooMuet === 'sans-client' && (
                          <div className="rounded-lg border border-warning/40 bg-warning/5 px-3 py-2 text-[11px] space-y-0.5">
                            <p className="font-medium text-warning">
                              Odoo n’a pas été interrogé : aucun client identifié dans le texte.
                            </p>
                            <p className="text-muted-foreground">
                              Ni adresse électronique, ni raison sociale. C’est fréquent sur un
                              copier-coller — les en-têtes et la signature ne suivent pas.
                              Choisissez le client ci-dessus : le contrat cadre, les contacts et
                              les articles Odoo se chargeront aussitôt.
                            </p>
                          </div>
                        )}

                        {/* Interlocuteur de l'affaire. La demande peut être
                            transmise par une assistante ; le contact du dossier
                            est une autre personne, et c'est un choix. */}
                        {contactsOdoo.length > 0 && (
                          <div className="space-y-1 pt-1">
                            <Label className="text-xs">Contact de l’affaire</Label>
                            <Select value={contactRetenu || '__aucun__'}
                              onValueChange={v => setContactRetenu(v === '__aucun__' ? '' : v)}>
                              <SelectTrigger className="h-8 text-xs">
                                <SelectValue placeholder="À désigner" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="__aucun__">À désigner</SelectItem>
                                {contactsOdoo.map(c => (
                                  <SelectItem key={c.id} value={String(c.id)}>
                                    {c.nom}{c.fonction ? ` — ${c.fonction}` : ''}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            {(() => {
                              const c = contactsOdoo.find(x => String(x.id) === contactRetenu);
                              if (!c) return null;
                              const bouts = [c.email, c.mobile || c.telephone].filter(Boolean);
                              return bouts.length
                                ? <p className="text-[11px] text-muted-foreground">{bouts.join(' · ')}</p>
                                : null;
                            })()}
                          </div>
                        )}

                        {/* Gamme et classe : elles décident du prix bien plus
                            que le code du panneau. Un B14 en petite classe 2
                            vaut 46,62 € ; le même en normale, 67,06 €. */}
                        {(result?.lignes ?? []).some(l =>
                          codeDansTexte([l.reference, l.description].filter(Boolean).join(' '))) && (
                          <div className="space-y-2 pt-1">
                            {/* Une rangée qui passe à la ligne : sur un écran
                                étroit elle débordait du dialogue. */}
                            <div className="flex flex-wrap items-end gap-x-3 gap-y-2">
                            <div className="space-y-1">
                              <Label className="text-xs">Gamme</Label>
                              <Select value={gammePanneau} onValueChange={v => setGammePanneau(v as Taille)}>
                                <SelectTrigger className="h-8 w-32 text-xs"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="M">Mini</SelectItem>
                                  <SelectItem value="P">Petite</SelectItem>
                                  <SelectItem value="N">Normale</SelectItem>
                                  <SelectItem value="G">Grande</SelectItem>
                                  <SelectItem value="TG">Très grande</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="space-y-1">
                              <Label className="text-xs">Classe</Label>
                              <Select value={String(classePanneau)} onValueChange={v => setClassePanneau(Number(v))}>
                                <SelectTrigger className="h-8 w-24 text-xs"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="1">Classe 1</SelectItem>
                                  <SelectItem value="2">Classe 2</SelectItem>
                                  <SelectItem value="3">Classe 3</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            {/* NIVEAU DE REMISE, FORÇABLE.
                                Il se lit normalement dans l'intitulé du contrat
                                cadre — « TARIF R4 » — mais tous ne le portent
                                pas, et il arrive qu'on doive en imposer un
                                autre : le contrat CCI10019 a lui-même été forcé
                                sur le devis AF035816. */}
                            <div className="flex flex-wrap items-center gap-2 pb-1.5 text-[11px]">
                              {/* ⚠️ **LE SABLIER SE MET LÀ OÙ L'ON AGIT.** Il existait
                                  déjà sur « Articles demandés », mais cette section est
                                  plus BAS que les sélecteurs : on changeait la classe,
                                  on attendait devant un écran immobile, et rien ne
                                  disait qu'Odoo était reparti chercher. Changer gamme,
                                  classe ou niveau relance toute la tarification — c'est
                                  ici que l'attente commence, c'est ici qu'elle doit se
                                  voir. */}
                              {tarificationEnCours && (
                                <span className="inline-flex items-center gap-1 text-primary font-medium">
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                  Mise à jour des prix…
                                </span>
                              )}
                              <span className="text-muted-foreground">grille ISOSIGN 2026, tarif</span>
                              {/* Le même sélecteur que Gamme et Classe, et pour
                                  une raison de fond : un <select> natif ouvre une
                                  liste hors du DOM, que le dialogue Radix prend
                                  pour un clic « en dehors » — il reprend le focus
                                  et le choix est annulé avant d'être enregistré.
                                  Le niveau restait donc bloqué sur R4.

                                  « auto » plutôt que la chaîne vide : Radix
                                  refuse une valeur vide sur un SelectItem. Et
                                  cette entrée « automatique » explicite est
                                  nécessaire — sans elle, le sélecteur affichait
                                  déjà « R4 » et choisir R4 ne changeait rien,
                                  donc on ne pouvait pas forcer le niveau qui se
                                  trouvait être le défaut.

                                  ⚠️ **LE CONTRAT DU CLIENT EST LE CHOIX PAR
                                  DÉFAUT, LES R SONT LE REPLI.** Quand un
                                  contrat-cadre est rattaché, c'est lui qui
                                  tarife et l'entrée « automatique » le dit par
                                  son nom : choisir un R le REMPLACE, ce qui
                                  n'est pas anodin et ne doit pas se faire sans
                                  le savoir. Sans contrat rattaché, l'entrée
                                  retombe sur le niveau déduit, et les R ne
                                  remplacent rien puisque rien ne tarifait. */}
                              <Select
                                value={niveauForce || 'auto'}
                                onValueChange={v => setNiveauForce(estNiveauTarif(v) ? v : '')}
                              >
                                <SelectTrigger className="h-7 w-56 text-[11px]"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="auto">
                                    {contratOdoo?.cadreActif
                                      ? `Contrat cadre${niveauRemise ? ` — ${niveauRemise}` : ''}`
                                      : `${niveauRemise} — automatique`}
                                  </SelectItem>
                                  <SelectItem value="R0">R0 — tarif public</SelectItem>
                                  <SelectItem value="R1">R1 — 20 %</SelectItem>
                                  <SelectItem value="R2">R2 — 25 %</SelectItem>
                                  <SelectItem value="R3">R3 — 30 %</SelectItem>
                                  <SelectItem value="R4">R4 — 35 %</SelectItem>
                                </SelectContent>
                              </Select>
                              {/* Ce que le sélecteur vient de faire, en clair.
                                  « forcé à la main » ne suffisait pas : forcer
                                  un R chez un client SOUS CONTRAT écarte le
                                  tarif négocié, et rien ne le disait. */}
                              <span className={niveauForce ? 'text-warning' : 'text-muted-foreground'}>
                                {niveauForce
                                  ? (contratOdoo?.cadreActif
                                      ? 'forcé à la main — remplace le contrat cadre'
                                      : 'forcé à la main')
                                  : (contratOdoo?.cadreTarife
                                      ? 'le contrat cadre tarife'
                                      : (contratOdoo?.cadreActif
                                          ? 'contrat cadre rattaché'
                                          : (niveauDepuisContrat(contratOdoo?.cadre)
                                              || niveauDepuisContrat(contratOdoo?.contrat)
                                              ? 'lu dans le contrat cadre'
                                              : 'valeur par défaut, aucun niveau lisible dans le contrat')))}
                              </span>
                              {niveauForce && (
                                <button
                                  type="button"
                                  onClick={() => setNiveauForce('')}
                                  className="text-warning hover:underline"
                                  title="Revenir au niveau du contrat cadre"
                                >↺</button>
                              )}
                            </div>
                            </div>
                            {/* COPIE LOCALE DES GRILLES.
                                Les quatre grilles vivent dans Supabase, pas dans
                                Odoo à chaque appel. Odoo reste la source : cette
                                copie se refait à la demande, et sa date doit
                                rester visible — une grille périmée ressemble
                                trait pour trait à une grille à jour. */}
                            <div className="flex flex-wrap items-center gap-2 text-[10px]">
                              <span className={grilleMaj ? 'text-muted-foreground' : 'text-warning'}>
                                {grilleMaj === null
                                  ? 'Grilles R1–R4 : vérification…'
                                  : grilleMaj
                                    ? `Grilles R1–R4 copiées le ${new Date(grilleMaj).toLocaleString('fr-FR')}`
                                    : 'Grilles R1–R4 jamais copiées — les prix sont lus directement chez Odoo, plus lentement'}
                              </span>
                              <button
                                onClick={synchroniserGrilles}
                                disabled={grilleEnCours}
                                className="rounded border px-1.5 py-0.5 hover:bg-primary/10 disabled:opacity-50"
                              >
                                {grilleEnCours ? 'Synchronisation…' : 'Synchroniser depuis Odoo'}
                              </button>
                            </div>

                            {/* ── SUPPORTS ET FIXATIONS, POUR TOUT LE DEVIS ──
                                Un chantier se pose sur UNE section : la
                                choisir trente fois, ligne à ligne, c'est
                                trente occasions de se tromper. Et la section
                                commande la fixation — un mât rond se ceinture
                                d'un collier, un profil carré se boulonne par
                                une bride acier. Choisir l'une sans l'autre
                                ferait facturer des colliers Ø60 sur du 80×80. */}
                            {(lignesEnsemble.length > 0 || lignesAgglo.length > 0) && (() => {
                              const fixation = fixationDeSection(sectionSupport, niveauRemise);
                              return (
                                <div className="rounded border border-border bg-muted/30 p-1.5 space-y-1 text-[11px]">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-medium shrink-0">Section du support</span>
                                    <Select
                                      value={sectionSupport}
                                      onValueChange={v => setSectionSupport(v as SectionSupport)}
                                    >
                                      <SelectTrigger className="h-7 w-44 text-[11px]"><SelectValue /></SelectTrigger>
                                      <SelectContent>
                                        {SECTIONS_SUPPORT.map(s => (
                                          <SelectItem key={s} value={s}>{LIBELLE_SECTION[s]}</SelectItem>
                                        ))}
                                      </SelectContent>
                                    </Select>
                                    <span className="text-muted-foreground">
                                      fixation : {fixation.nom} — {formatMontant(fixation.prix)} l’unité
                                    </span>
                                  </div>
                                  <div className="flex flex-wrap items-center gap-4">
                                    <label className="flex items-center gap-1.5 cursor-pointer">
                                      <Checkbox
                                        className="h-3.5 w-3.5"
                                        checked={optionPartout('support')}
                                        onCheckedChange={v => cocherOption('support', v === true)}
                                      />
                                      Tous les supports
                                    </label>
                                    <label className="flex items-center gap-1.5 cursor-pointer">
                                      <Checkbox
                                        className="h-3.5 w-3.5"
                                        checked={optionPartout('fixations')}
                                        onCheckedChange={v => cocherOption('fixations', v === true)}
                                      />
                                      Toutes les fixations
                                    </label>
                                    <span className="text-muted-foreground">
                                      {lignesEnsemble.length} ensemble(s) de police
                                    </span>
                                  </div>
                                </div>
                              );
                            })()}
                          </div>
                        )}

                        {/* FRAIS DE TRANSPORT — produits plastique STI.
                            Le barème est au département de LIVRAISON, pas de
                            facturation : un client facturé à Porcheville peut
                            se faire livrer ailleurs, et le tarif change. */}
                        <div className="space-y-1 pt-1">
                          <Label className="text-xs">Livraison et transport</Label>
                          <div className="flex items-center gap-2 text-[11px]">
                            <span className="shrink-0">Département :</span>
                            <input
                              className="w-16 rounded border px-1 py-0.5 text-[11px]"
                              value={dptLivraison || livraison.dpt}
                              placeholder="ex. 78"
                              onChange={e => setDptLivraison(e.target.value.replace(/[^0-9AaBb]/g, '').slice(0, 3).toUpperCase())}
                            />
                            {livraison.origine && (
                              <span className={`truncate ${livraison.origine.includes('à défaut') ? 'text-warning' : 'text-muted-foreground'}`}>
                                {livraison.origine}
                              </span>
                            )}
                            {dptLivraison && (
                              <button
                                onClick={() => setDptLivraison('')}
                                className="text-warning hover:underline shrink-0"
                                title="Revenir à ce que le document indique"
                              >↺</button>
                            )}
                          </div>
                          {!livraison.dpt ? (
                            <p className="text-[11px] text-warning">
                              Sans département de livraison, le transport ne se chiffre pas.
                            </p>
                          ) : transport ? (
                            <div className="rounded border border-primary/30 bg-primary/5 p-1.5 space-y-0.5 text-[11px]">
                              {transport.detail.map(d => (
                                <div key={d.texte} className="flex gap-2" title={d.explication}>
                                  <span className="font-mono text-[10px] truncate flex-1">{d.texte}</span>
                                  <span className="font-semibold shrink-0">{formatMontant(d.montant)}</span>
                                </div>
                              ))}
                              {transport.isosign && (
                                <div className="flex gap-2" title={transport.isosign.explication}>
                                  <span className="flex-1 truncate">
                                    Port ISOSIGN{transport.isosign.avecSupport ? ' (avec support)' : ''}
                                  </span>
                                  <span className="font-semibold shrink-0">
                                    {transport.isosign.offert
                                      ? 'offert'
                                      : formatMontant(transport.isosign.montant)}
                                  </span>
                                </div>
                              )}
                              {transport.gammes.map(g => (
                                <div key={g.explication} className="flex gap-2" title={g.explication}>
                                  <span className="flex-1 truncate">
                                    Port {g.gamme}{g.explication.startsWith('H2') ? ' H2 (usine)' : g.gamme === 'ISOMARK' ? ' H1' : ''}
                                    <span className="text-muted-foreground"> · {String(Math.round(g.poids * 10) / 10).replace('.', ',')} kg</span>
                                    {g.poidsIncomplet && (
                                      <span className="text-warning"
                                        title="Un article de l'envoi n'a pas de poids : renseignez-le sur sa fiche (pavés : poids d'un m²).">
                                        {' '}· poids partiel
                                      </span>
                                    )}
                                  </span>
                                  <span className="font-semibold shrink-0">
                                    {g.offert ? 'offert' : formatMontant(g.montant)}
                                  </span>
                                </div>
                              ))}
                              <div className="flex gap-2 border-t border-primary/20 pt-0.5">
                                <span className="flex-1 font-medium">Transport</span>
                                <span className="font-bold">{formatMontant(transport.total)}</span>
                              </div>
                              <p className="text-[10px] text-muted-foreground">
                                Des expéditions distinctes, additionnées : le plastique part
                                de chez STI — messagerie ou affrètement, le moins cher — les
                                panneaux et supports de chez ISOSIGN, au forfait, ISOMARK H2
                                de son usine, ISOFLOOR au poids, franco à deux tonnes hors
                                granulats.
                              </p>
                            </div>
                          ) : (
                            <p className="text-[11px] text-muted-foreground">
                              Aucun produit plastique STI dans cette demande : rien à chiffrer
                              avec ce barème.
                            </p>
                          )}
                        </div>

                        {/* Lignes demandées : quantité et choix de l'article.
                            Un client écrit « J11 » ; le catalogue en compte
                            plusieurs déclinaisons — c'est à vous de trancher. */}
                        {(result?.lignes ?? []).length > 0 && (
                          <div className="space-y-2 pt-1">
                            <Label className="text-xs">
                              Articles demandés
                              {/* Le sablier. Tant qu'Odoo cherche, les lignes
                                  ci-dessous sont incomplètes par construction :
                                  le dire évite de corriger à la main ce qui
                                  allait arriver seul. */}
                              {tarificationEnCours && (
                                <span className="ml-2 inline-flex items-center gap-1 font-normal text-primary">
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                  Recherche des articles et des prix chez Odoo…
                                </span>
                              )}
                            </Label>
                            {/* ── LE SYSTÈME DU DOCUMENT ───────────────────
                                Nommé une fois, en tête de la demande ; les
                                lignes de tracé en sont les zones. Un seul
                                chiffrage, comme le devis Odoo : primaire,
                                quartz, résine, charge et finition pour tout
                                le chantier, un pigment par teinte. */}
                            {panneauxPlan && (
                              <PanneauxPlanEncart
                                panneaux={panneauxPlan.panneaux}
                                premier={panneauxPlan.premier}
                                annonce={panneauxPlan.annonce}
                                codeLigne={i => {
                                  const l = result?.lignes?.[i];
                                  return l ? codeDansTexte(texteDemande(l, i))?.code ?? null : null;
                                }}
                                onChoisir={(i, code) => setLibelleManuel(pr => ({
                                  ...pr, [i]: libellePanneauPlan(code, i - panneauxPlan.premier + 1),
                                }))}
                                onVoirLigne={i => document.getElementById(`ligne-demande-${i}`)
                                  ?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
                              />
                            )}
                            {planKadri && (
                              <PlanDirectionnelEncart
                                ensembles={planKadri.ensembles}
                                onRelire={planKadri.fichier ? () => { void relirePlanImage(); } : undefined}
                                relecture={relecturePlan}
                                gammes={gammesKadri}
                                onGamme={choisirGammeKadri}
                                regroupement={regroupementPlan}
                                onRegroupement={r => reconstruirePlan(gammesKadri, r, classePlan)}
                                classe={classePlan}
                                onClasse={c => reconstruirePlan(gammesKadri, regroupementPlan, c)}
                                matsNeufs={matsNeufsPlan}
                                onVoirPage={urlPlan
                                  ? page => window.open(`${urlPlan}#page=${page}`, '_blank', 'noopener')
                                  : undefined}
                                designationLigne={i => libelleManuel[i] || choixOdoo[i]?.designation || null}
                                onMatsNeufs={m => reconstruirePlan(gammesKadri, regroupementPlan, classePlan, m)}
                                onVoirLigne={i => {
                                  document.getElementById(`ligne-demande-${i}`)
                                    ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                  setLigneEnVue(i);
                                  window.setTimeout(() => setLigneEnVue(v => (v === i ? null : v)), 2500);
                                }}
                                tauxPal={tauxPal}
                                onTauxPal={setTauxPal}
                                lignes={lignesPlan}
                                niveau={niveauRemise}
                                prixLigne={i => {
                                  const odoo = choixOdoo[i];
                                  const pu = puDeLigne(i);
                                  if (!(pu > 0)) return null;
                                  if (prixManuel[`d${i}`] !== undefined) return { prix: pu, source: 'saisi' };
                                  const pal = prixPal(i);
                                  if (pal) {
                                    return { prix: pu, source: `PAL ${pal.taux.toLocaleString('fr-FR')} €/m² × ${
                                      pal.surface.toLocaleString('fr-FR')} m² (${pal.origine})` };
                                  }
                                  if (odoo) return { prix: pu, source: `Odoo ${odoo.reference}` };
                                  const g = prixGrillePlan(i);
                                  return { prix: pu, source: g ? `grille ${niveauRemise}` : 'catalogue' };
                                }}
                              />
                            )}
                            {systemeDocument && (() => {
                              const { rap } = systemeDocument;
                              const sys = systemeDuDocument;
                              const facultatifs = (sys?.composants ?? [])
                                .filter(c => !c.obligatoire && !/\bpigments?\b/i.test(`${c.role} ${c.libelle}`));
                              return (
                                <div className="rounded-lg border border-primary/40 bg-primary/5 p-2 space-y-1.5 text-[11px]">
                                  <div className="flex flex-wrap items-center gap-2 text-xs">
                                    <span className="px-1.5 py-0.5 rounded text-[10px] bg-primary/15 text-primary">système</span>
                                    {/* Le système se choisit : « Marquage sur existant »
                                        pour des hachures sur un sol déjà revêtu. */}
                                    <SelecteurSysteme
                                      value={rap.nom}
                                      noms={nomsSystemes}
                                      onChange={v => {
                                        setSystemeDocumentManuel(v === systemeDocument.nomme ? '' : v);
                                        setVarianteDocument('');
                                      }}
                                      className="w-72 text-xs font-medium"
                                    />
                                    <span className="text-muted-foreground">
                                      {rap.nom === systemeDocument.nomme ? 'nommé dans la demande' : 'choisi à la main'} · {systemeDocument.zones.size} zone(s) · {surfaceDocument.toLocaleString('fr-FR')} m² peints
                                    </span>
                                    {rap.variantes.length > 1 && (
                                      <Select value={sys?.id ?? ''} onValueChange={setVarianteDocument}>
                                        <SelectTrigger className="ml-auto h-7 w-56 text-[11px]">
                                          <SelectValue placeholder="— variante à choisir —" />
                                        </SelectTrigger>
                                        <SelectContent>
                                          {rap.variantes.map(v => (
                                            <SelectItem key={v.id} value={v.id}>{v.variante || v.nom}</SelectItem>
                                          ))}
                                        </SelectContent>
                                      </Select>
                                    )}
                                  </div>

                                  {!sys ? (
                                    <p className="text-warning">Choisissez la variante : les dosages en dépendent.</p>
                                  ) : (
                                    <>
                                      {facultatifs.length > 0 && (
                                        <div className="flex flex-wrap gap-x-3 gap-y-1">
                                          {facultatifs.map(c => (
                                            <label key={c.id} className="flex items-center gap-1 cursor-pointer">
                                              <input
                                                type="checkbox"
                                                checked={!!optionsSysteme[`doc:${c.id}`]}
                                                onChange={e => setOptionsSysteme(pr => ({
                                                  ...pr, [`doc:${c.id}`]: e.target.checked,
                                                }))}
                                              />
                                              <span title={c.condition || c.phraseSource}>
                                                {c.libelle}{c.consommation != null ? ` · ${c.consommation} kg/m²` : ''}
                                              </span>
                                            </label>
                                          ))}
                                        </div>
                                      )}

                                      <div className="space-y-1">
                                        {chiffrageDocument.map(ls => {
                                          const p = produitDocument(ls);
                                          const cle = `doc:${ls.cle}`;
                                          const q = quantiteDocument(ls);
                                          const pu = prixDe(p, undefined, cle, q);
                                          return (
                                            <div key={ls.cle} className="flex items-center gap-1.5">
                                              <span
                                                className="flex-1 min-w-0 truncate"
                                                title={[ls.composant.role, ls.composant.phraseSource, ls.explication]
                                                  .filter(Boolean).join('\n')}
                                              >
                                                <span className="text-muted-foreground">{ls.composant.role} · </span>
                                                {p ? <LienFiche produit={p} /> : ls.libelle}
                                              </span>
                                              {choixConditionnement(cle, ls.composant)}
                                              {/* La teinte d'un pigment, hors du libellé tronqué. */}
                                              {ls.zone && (ls.zone.couleur && estPigment(ls.composant) ? (
                                                <ChampRalTeinte
                                                  couleur={ls.zone.couleur}
                                                  zone={chiffrageDocument.some(x => x.zone && x.zone.id !== ls.zone!.id
                                                    && x.zone.couleur === ls.zone!.couleur && estPigment(x.composant))
                                                    ? ls.zone.libelle : undefined}
                                                  ral={ralDeTeinte(`doc:${ls.zone.id}`, ls.zone.couleur)}
                                                  onChange={v => setRalTeinte(pr => ({ ...pr, [`doc:${ls.zone!.id}`]: v }))}
                                                />
                                              ) : (
                                                <span className="shrink-0 rounded bg-primary/10 px-1 text-primary">
                                                  {ls.zone.couleur ?? ls.zone.libelle}
                                                </span>
                                              ))}
                                              <span className="w-48 shrink-0 truncate text-right text-muted-foreground" title={ls.explication}>
                                                {ls.kits ? `${ls.kits} kit(s) · ` : ''}{ls.quantiteKg ? `${ls.quantiteKg} ${libelleUnite(ls.composant.unite)}` : '—'}
                                              </span>
                                              <InputNombre
                                                decimales={3} value={q}
                                                onChange={v => setQuantiteManuelle(pr => ({ ...pr, [cle]: Math.max(0, v) }))}
                                                className="h-6 w-14 shrink-0 text-[11px]"
                                              />
                                              <span className="w-16 shrink-0 text-muted-foreground">
                                                {p?.poids ? `× ${p.poids} kg` : ls.composant.conditionnementKg ? `× ${ls.composant.conditionnementKg} kg` : 'kg'}
                                              </span>
                                              <span className="w-44 shrink-0 text-right">
                                                {p
                                                  ? <>{formatMontant(pu)} → <strong className="text-foreground">{formatMontant(pu * q)}</strong></>
                                                  : <span className="text-destructive">sans article — prix à saisir</span>}
                                              </span>
                                              <button
                                                type="button"
                                                title="Retirer cette ligne du devis"
                                                className="shrink-0 rounded p-0.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                                onClick={() => setComposantsRetires(pr => ({
                                                  ...pr,
                                                  [cle]: `${ls.composant.role} · ${p ? designationProduit(p) : ls.libelle}${ls.zone ? ` (${ls.zone.couleur ?? ls.zone.libelle})` : ''}`,
                                                }))}
                                              >
                                                <X className="h-3.5 w-3.5" />
                                              </button>
                                            </div>
                                          );
                                        })}
                                        {(() => {
                                          const retires = Object.entries(composantsRetires).filter(([k]) => k.startsWith('doc:'));
                                          if (!retires.length) return null;
                                          return (
                                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-muted-foreground">
                                              <span>Retiré{retires.length > 1 ? 's' : ''} :</span>
                                              {retires.map(([k, libelle]) => (
                                                <button
                                                  key={k}
                                                  type="button"
                                                  title="Rétablir cette ligne"
                                                  className="line-through decoration-muted-foreground/60 hover:text-primary hover:no-underline"
                                                  onClick={() => setComposantsRetires(pr => { const n = { ...pr }; delete n[k]; return n; })}
                                                >
                                                  {libelle}
                                                </button>
                                              ))}
                                              <span className="text-[10px]">(clic = rétablir)</span>
                                            </div>
                                          );
                                        })()}
                                      </div>

                                      <div className="flex items-center justify-between border-t border-primary/20 pt-1">
                                        <span className="text-muted-foreground">
                                          {chiffrageDocument.length} ligne(s) · {surfaceDocument.toLocaleString('fr-FR')} m²
                                          {systemeDocument && [...systemeDocument.zones.values()].some(z => z.maximum)
                                            && ' · logos comptés au rectangle (maximum)'}
                                        </span>
                                        <span>
                                          <strong className="text-foreground">{formatMontant(totalDocument)}</strong>
                                          {surfaceDocument > 0 && <> — {formatMontant(totalDocument / surfaceDocument)}/m²</>}
                                        </span>
                                      </div>
                                    </>
                                  )}
                                </div>
                              );
                            })()}

                            {(result?.lignes ?? []).map((l, i) => {
                              /* Une zone du système du document : sa surface,
                                 rien d'autre — le chiffrage est au-dessus. */
                              const zone = systemeDocument?.zones.get(i);
                              if (zone) {
                                const surface = surfaceSysteme[i] ?? zone.surfaceM2;
                                const kits = systemeDuDocument
                                  ? kitsPour(systemeDuDocument, surface, zone.bande) : undefined;
                                return (
                                  <div key={i} className="rounded-lg border border-primary/20 p-2 flex flex-wrap items-center gap-2 text-xs">
                                    <span className="px-1.5 py-0.5 rounded text-[10px] bg-primary/10 text-primary">zone</span>
                                    <span className="font-medium">
                                      {libelleManuel[i] || [l.reference, l.description].filter(Boolean).join(' ')}
                                    </span>
                                    {surfaceSysteme[i] == null && (
                                      <span className="text-muted-foreground">
                                        {zone.calcul}{zone.maximum ? ' (maximum)' : ''}
                                      </span>
                                    )}
                                    {zone.signaletique && surfaceSysteme[i] == null && (
                                      <ChampsSignaletique elements={zone.signaletique}
                                        onChange={(g, t) => setTailleSignaletique(pr => ({ ...pr, [`${i}:${g}`]: t }))} />
                                    )}
                                    {zone.signaletique && lienPaireSignaletique(i, zone.signaletique.length > 1)}
                                    {/* Flèches et pictogrammes : blanc sans couleur
                                        écrite, teinte au choix — elle fait le pigment. */}
                                    {!zone.hachure && (zone.signaletique || zone.couleurParDefaut) && (
                                      <span className="flex items-center gap-1">
                                        <span className="text-muted-foreground">en</span>
                                        <Select
                                          value={couleurZone[i] ?? zone.couleur ?? 'blanc'}
                                          onValueChange={v => setCouleurZone(pr => ({ ...pr, [i]: v }))}
                                        >
                                          <SelectTrigger className={`h-7 w-auto min-w-[6.5rem] text-[11px] ${couleurZone[i] == null && zone.couleurParDefaut ? 'border-warning' : ''}`}>
                                            <SelectValue />
                                          </SelectTrigger>
                                          <SelectContent>
                                            {['blanc', 'jaune', 'noir', 'bleu', 'rouge', 'vert', 'gris', 'orange'].map(c => (
                                              <SelectItem key={c} value={c} className="text-xs">
                                                {c}{c === 'blanc' && zone.couleurParDefaut ? ' (défaut)' : ''}
                                              </SelectItem>
                                            ))}
                                          </SelectContent>
                                        </Select>
                                      </span>
                                    )}
                                    {/* UN SYSTÈME PROPRE À LA ZONE, comme sur une ligne
                                        système (passages piétons) : choisi ici, la
                                        ligne quitte le chiffrage commun et a le sien ;
                                        « aucun » sur cette ligne l'y ramène. */}
                                    {nomsSystemes.length > 0 && (
                                      <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
                                        <span>Chiffrer en système :</span>
                                        <SelecteurSysteme
                                          value="__document__"
                                          noms={nomsSystemes}
                                          speciales={[{
                                            value: '__document__',
                                            label: `${systemeDuDocument?.nom ?? 'système du document'} (commun)`,
                                          }]}
                                          onChange={v => {
                                            if (v === '__document__') return;
                                            setSystemeManuel(pr => ({ ...pr, [i]: v }));
                                            setVarianteSysteme(pr => { const n = { ...pr }; delete n[i]; return n; });
                                          }}
                                          className="w-56"
                                        />
                                      </span>
                                    )}
                                    {/* HACHURES À DEUX TEINTES : deux poses au choix. */}
                                    {zone.hachure && (() => {
                                      const [a, b] = zone.hachure;
                                      const mode = modeHachure[i] ?? 'superpose';
                                      const fr2 = (n: number) => String(Math.round(n * 1000) / 1000).replace('.', ',');
                                      const s = surface;
                                      return (
                                        <Select value={mode} onValueChange={v => setModeHachure(pr => ({ ...pr, [i]: v as ModeHachure }))}>
                                          <SelectTrigger className="h-7 w-auto min-w-[17rem] text-[11px]">
                                            <SelectValue />
                                          </SelectTrigger>
                                          <SelectContent>
                                            <SelectItem value="superpose" className="text-xs">
                                              {a} sur {fr2(s)} m² + {b} par-dessus sur {fr2(s / 2)} m²
                                            </SelectItem>
                                            <SelectItem value="moitie" className="text-xs">
                                              {a} sur {fr2(s / 2)} m² + {b} sur {fr2(s / 2)} m² (moitié chacun)
                                            </SelectItem>
                                          </SelectContent>
                                        </Select>
                                      );
                                    })()}
                                    <span className="ml-auto flex items-center gap-1">
                                      <InputNombre
                                        decimales={3} value={surface}
                                        onChange={v => setSurfaceSysteme(pr => ({ ...pr, [i]: Math.max(0, v) }))}
                                        className="h-7 w-24 text-xs"
                                      />
                                      <span className="text-muted-foreground">m²</span>
                                      {kits ? (
                                        <span className="text-primary">
                                          · {kits} petit{kits > 1 ? 's' : ''} mélange{kits > 1 ? 's' : ''}{zone.bande ? ' (bande)' : ''}
                                        </span>
                                      ) : null}
                                    </span>
                                  </div>
                                );
                              }
                              /* LIGNE RETIRÉE : grisée, hors total et hors
                                 devis, jamais effacée — un clic la rétablit.
                                 Retirée par la mémoire, elle le dit. */
                              if (ligneRetiree(i)) {
                                const parMemoire = retraitLigne[i] == null;
                                return (
                                  <div key={i} id={`ligne-demande-${i}`}
                                    className="rounded-lg border border-dashed border-border p-2 flex items-center gap-2 text-xs text-muted-foreground">
                                    <span className="px-1.5 py-0.5 rounded text-[10px] bg-muted">retirée</span>
                                    <span className="flex-1 min-w-0 truncate line-through">
                                      {libelleManuel[i] || [l.reference, l.description].filter(Boolean).join(' ')}
                                      {l.quantite ? ` × ${l.quantite}` : ''}
                                    </span>
                                    {parMemoire && <span className="text-[11px]">déjà retirée sur une demande identique</span>}
                                    <button type="button" onClick={() => basculerRetrait(i, false)}
                                      className="flex items-center gap-1 rounded px-1.5 py-0.5 text-primary hover:bg-primary/10">
                                      <RotateCcw className="w-3 h-3" />Rétablir
                                    </button>
                                  </div>
                                );
                              }
                              const candidats = candidatsPour(i);
                              const retenu = produitDeLigne(i);
                              const rap = rapprochements.get(i);
                              const sysRap = systemesDetectes.get(i);
                              return (
                                <div key={i} id={`ligne-demande-${i}`}
                                  className={`rounded-lg border p-2 space-y-1.5 scroll-mt-4 transition-shadow ${
                                    ligneEnVue === i ? 'border-warning ring-2 ring-warning' : 'border-border'}`}>
                                  <div className="flex items-center gap-2 text-xs">
                                    <span className={`px-1.5 py-0.5 rounded text-[10px] ${sysRap
                                      ? 'bg-primary/15 text-primary'
                                      : 'bg-muted text-muted-foreground'}`}>
                                      {sysRap ? 'système' : 'demandé'}
                                    </span>
                                    {/* LE LIBELLÉ SE CORRIGE SUR PLACE.
                                        « Flowshield confort » sans épaisseur,
                                        une référence mal lue : plutôt que de
                                        relancer l'analyse pour un mot, on
                                        rectifie ici et tout suit. Champ non
                                        contrôlé, validé à la sortie ou par
                                        Entrée — le rapprochement balaie 22 634
                                        articles, il ne peut pas le faire à
                                        chaque touche. */}
                                    <input
                                      /* La clé suit le libellé corrigé : un code
                                         choisi dans l'encart du plan remonte ici. */
                                      key={`lib-${i}-${libelleManuel[i] ?? ''}`}
                                      defaultValue={libelleManuel[i]
                                        ?? [l.reference, l.description].filter(Boolean).join(' ').trim()}
                                      onBlur={e => {
                                        const v = e.target.value.trim();
                                        const origine = [l.reference, l.description]
                                          .filter(Boolean).join(' ').trim();
                                        setLibelleManuel(pr => {
                                          const n = { ...pr };
                                          if (!v || v === origine) delete n[i]; else n[i] = v;
                                          return n;
                                        });
                                      }}
                                      onKeyDown={e => {
                                        if (e.key === 'Enter') e.currentTarget.blur();
                                        if (e.key === 'Escape') {
                                          e.currentTarget.value = libelleManuel[i]
                                            ?? [l.reference, l.description].filter(Boolean).join(' ').trim();
                                          e.currentTarget.blur();
                                        }
                                      }}
                                      title="Corrigez le libellé si le système ou l'article n'est pas reconnu"
                                      className="flex-1 min-w-0 rounded border border-transparent bg-transparent px-1 py-0.5
                                                 font-medium hover:border-border focus:border-primary focus:bg-background
                                                 focus:outline-none"
                                    />
                                    {/* Dire ce qui a été compris de la demande, et
                                        ce qui n'a pas été trouvé. Un « à choisir »
                                        explicite vaut mieux qu'un article retenu
                                        au hasard et chiffré avec assurance. */}
                                    {!sysRap && !choixProduit[i] && rap && rap.confiance !== 'sure'
                                      && !(l.referenceImposee && retenu) && (
                                      <span className="ml-auto text-[11px] text-destructive">
                                        à choisir — {rap.pourquoi}
                                      </span>
                                    )}
                                    {!sysRap && !choixProduit[i] && rap?.confiance === 'sure' && candidats.length > 1 && (
                                      <span className="ml-auto text-[11px] text-warning">
                                        {rap.pourquoi} · {candidats.length} candidats
                                        {retenu && rap.meilleur && retenu.id !== rap.meilleur.id
                                          && ` · ${rap.meilleur.reference} → ${retenu.reference} (classe et gamme de l’écran)`}
                                      </span>
                                    )}
                                    {sysRap && (
                                      <span className="ml-auto text-[11px] text-primary">
                                        {sysRap.pourquoi}
                                      </span>
                                    )}
                                    {/* Retirer la ligne : elle sort du devis, et
                                        la même demande arrivera retirée la
                                        prochaine fois (`IGNORER_DEMANDE`). */}
                                    {!planKadri && (
                                      <button type="button" onClick={() => basculerRetrait(i, true)}
                                        title="Retirer cette ligne du devis (retenu pour une demande identique)"
                                        className="shrink-0 rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive">
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                  </div>

                                  {/* LE SYSTÈME SE CHOISIT AUSSI À LA MAIN.
                                      La reconnaissance exige le nom du système
                                      dans la demande ; « pavé rustique jaune »
                                      ne le porte pas. Un clic le désigne, et la
                                      variante, la surface et les options se
                                      lisent ensuite dans la demande comme si
                                      elle l'avait nommé. Discret tant qu'on n'en
                                      veut pas : trente panneaux de police n'ont
                                      pas à porter trente sélecteurs ouverts. */}
                                  {/* PLUSIEURS SYSTÈMES RÉPONDENT : ON LAISSE CHOISIR.
                                      Le plus précis est retenu d'office, mais
                                      « Peran STB » et « Peran STB Compact »
                                      répondent tous deux à la même demande ;
                                      rien ne dit lequel est voulu. Les noms
                                      sont proposés, un clic tranche. */}
                                  {(() => {
                                    const cands = nomsCandidats(texteDemande(l, i), systemes);
                                    if (cands.length < 2) return null;
                                    const actuel = systemeManuel[i] ?? sysRap?.nom ?? cands[0];
                                    return (
                                      <div className="rounded border border-warning/40 bg-warning/5 px-2 py-1.5 space-y-1">
                                        <p className="text-[11px] font-medium">
                                          {cands.length} systèmes possibles pour cette ligne — lequel ?
                                        </p>
                                        <div className="flex flex-wrap gap-1">
                                          {cands.map(n => (
                                            <button
                                              key={n}
                                              type="button"
                                              onClick={() => {
                                                setSystemeManuel(pr => ({ ...pr, [i]: n }));
                                                setVarianteSysteme(pr => { const m = { ...pr }; delete m[i]; return m; });
                                              }}
                                              className={`rounded-full border px-2 py-0.5 text-[11px] ${
                                                n === actuel
                                                  ? 'bg-primary text-primary-foreground border-primary'
                                                  : 'border-input hover:bg-primary/10'}`}
                                            >{n}</button>
                                          ))}
                                        </div>
                                      </div>
                                    );
                                  })()}

                                  {nomsSystemes.length > 0 && (sysRap || systemeManuel[i] !== undefined ? (
                                    <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                                      <span className="shrink-0">Chiffrer en système :</span>
                                      <SelecteurSysteme
                                        value={systemeManuel[i] ?? sysRap?.nom ?? SANS_SYSTEME}
                                        noms={nomsSystemes}
                                        speciales={[
                                          { value: SANS_SYSTEME, label: 'aucun — chiffrer en article' },
                                          ...(systemeDocumentBase ? [{
                                            value: DANS_DOCUMENT,
                                            label: 'nouvelle zone du système du document (comptée dans sa surface)',
                                          }] : []),
                                        ]}
                                        onChange={v => {
                                          setSystemeManuel(pr => ({ ...pr, [i]: v }));
                                          setVarianteSysteme(pr => { const n = { ...pr }; delete n[i]; return n; });
                                        }}
                                        className="h-6 w-64"
                                      />
                                      {(() => {
                                        const nom = systemeManuel[i] ?? sysRap?.nom;
                                        if (!nom || nom === SANS_SYSTEME || nom === DANS_DOCUMENT) return null;
                                        if ((result?.lignes?.length ?? 0) < 2) return null;
                                        return (
                                          <button
                                            type="button"
                                            className="shrink-0 rounded border border-primary/40 px-1.5 py-0.5 text-primary hover:bg-primary/10"
                                            title={`Chiffrer toutes les lignes de la demande en ${nom} (variante comprise) — chaque ligne garde son sélecteur pour revenir en arrière`}
                                            onClick={() => appliquerSystemeATout(i, nom)}
                                          >
                                            ↧ toutes les lignes
                                          </button>
                                        );
                                      })()}
                                      {marquagesSurExistant.has(i) && (
                                        <span className="text-primary" title="Le marquage se pose sur le sol du système du document : il n'en prend ni primaire, ni masse, ni finition.">
                                          posé sur le sol de {systemeDocumentBase?.rap.retenu?.nom ?? 'système du document'} — hors de sa surface
                                        </span>
                                      )}
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      className="text-[11px] text-muted-foreground underline-offset-2 hover:text-primary hover:underline"
                                      onClick={() => setSystemeManuel(pr => ({ ...pr, [i]: SANS_SYSTEME }))}
                                    >
                                      chiffrer en système…
                                    </button>
                                  ))}

                                  {!sysRap && systemesManquants.has(i) && rap?.confiance !== 'sure' && (
                                    <SystemeIntrouvable
                                      texte={texteDemande(l, i)}
                                      systemes={systemes}
                                      produits={produits}
                                      onImporte={rechargerSystemes}
                                    />
                                  )}

                                  {/* ── LA DEMANDE NOMME UN SYSTÈME ─────────
                                      Pas un article : une mise en œuvre, qui
                                      se décline en primaire, couche de masse
                                      et finition. On chiffre les composants,
                                      chacun au dosage de sa fiche, et on
                                      convertit les kilogrammes en contenants
                                      — on n'achète pas huit dixièmes de
                                      seau. */}
                                  {sysRap && (() => {
                                    const sys = systemeDeLigne(i);
                                    const surface = surfaceDeLigne(i, l.quantite);
                                    const declinees = lignesSystemeDe(i, l.quantite);
                                    const totalHT = declinees.reduce((s, ls) => {
                                      const p = ls.composant.produitId
                                        ? produitParId(produits, ls.composant.produitId) : undefined;
                                      const cle = `d${i}:${ls.composant.id}`;
                                      return s + quantiteComposant(i, ls) * prixDe(p, undefined, cle, quantiteComposant(i, ls));
                                    }, 0);
                                    const facultatifs = (sys?.composants ?? []).filter(c => !c.obligatoire);
                                    return (
                                      <div className="rounded border border-primary/30 bg-primary/5 p-1.5 space-y-1.5 text-[11px]">
                                        <div className="flex items-center gap-2">
                                          <span className="shrink-0 text-muted-foreground">Surface :</span>
                                          <InputNombre
                                            decimales={3} value={surface}
                                            onChange={v => setSurfaceSysteme(pr => ({ ...pr, [i]: Math.max(0, v) }))}
                                            className="h-7 w-24 text-xs"
                                          />
                                          <span className="text-muted-foreground">m²</span>
                                          {surfaceSysteme[i] == null && (() => {
                                            const lin = lineaireDeLigne(i, l.quantite);
                                            return lin ? (
                                              <span className="text-primary"
                                                title="La demande donne une longueur : la bande se chiffre sur le plus petit côté du format.">
                                                {lin.calcul} (bande de {String(lin.largeurM).replace('.', ',')} m)
                                              </span>
                                            ) : null;
                                          })()}
                                          {sysRap.trace && surfaceSysteme[i] == null && (
                                            <span
                                              className="text-muted-foreground"
                                              title={sysRap.trace.nombre > 1
                                                ? 'Surface du rectangle qui contient chaque tracé : un maximum, la surface peinte est plus petite.'
                                                : undefined}
                                            >
                                              {sysRap.trace.calcul}
                                              {sysRap.trace.nombre > 1 && ' (maximum)'}
                                            </span>
                                          )}
                                          {sys && (() => {
                                            const etroite = estBandeEtroite(i, l.quantite);
                                            /* Des hachures superposées font plus de mélanges que la
                                               surface : on compte ceux du chiffrage. */
                                            /* Le chiffrage compte les mélanges — hachures
                                               superposées et petits mélanges compris. */
                                            const kits = declinees.find(ls => ls.kits)?.kits
                                              ?? kitsPour(sys, surface, enKits(i, l.quantite));
                                            const taille = tailleMelangeDe(i) ?? sys.surfaceKitM2;
                                            /* Au-delà du plafond de la fiche, le grand mélange au kilo reste au choix. */
                                            const kiloPossible = !etroite && !!sys.surfaceKitM2
                                              && sys.kitSurfaceMaxM2 != null && surface > sys.kitSurfaceMaxM2;
                                            /* Sur une bande, le mélange se compte en mètres
                                               linéaires : 5 m² ÷ 0,08 m = 62,5 ml. */
                                            const largeur = surfaceSysteme[i] == null
                                              ? bandeDeLigne(i, l.quantite)?.largeurM ?? sysRap.trace?.largeurM : undefined;
                                            const ml = (m2: number) => largeur
                                              ? ` · ${String(Math.round(m2 / largeur * 10) / 10).replace('.', ',')} ml` : '';
                                            const tailles = taillesDeMelange(sys);
                                            if (!kits && !(kiloPossible && auKilo[i])) return null;
                                            /* DES KITS PLUS GRANDS OU PLUS PETITS : 40 à 0,5 m², un sachet
                                               SNLC dosé par kit ; ou le grand mélange au kilo. */
                                            /* LE NOMBRE DE KITS PAR TEINTE (03/12) : d'office sur des
                                               hachures, au choix ailleurs. */
                                            const parTeinte = kitsParTeinte(i, l.quantite);
                                            const effacer = <T,>(set: React.Dispatch<React.SetStateAction<Record<number, T>>>) =>
                                              set(pr => { const n = { ...pr }; delete n[i]; return n; });
                                            const choix = (
                                              <Select
                                                value={kiloPossible && auKilo[i] ? 'kilo' : parTeinte ? 'nombre' : String(taille)}
                                                onValueChange={v => {
                                                  if (v === 'kilo') { setAuKilo(pr => ({ ...pr, [i]: true })); return; }
                                                  effacer(setAuKilo);
                                                  if (v === 'nombre') {
                                                    effacer(setTailleMelange);
                                                    setKitsAuChoix(pr => ({ ...pr, [i]: true }));
                                                    return;
                                                  }
                                                  setKitsAuChoix(pr => ({ ...pr, [i]: false }));
                                                  setTailleMelange(pr => ({ ...pr, [i]: Number(v) }));
                                                }}
                                              >
                                                <SelectTrigger className="h-6 w-auto min-w-[9rem] text-[11px] font-medium">
                                                  <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                  <SelectItem value="nombre" className="text-xs">
                                                    nombre de kits {hachureDeLigne(i) ? 'par teinte' : 'au choix'}
                                                  </SelectItem>
                                                  {tailles.map(t => (
                                                    <SelectItem key={t} value={String(t)} className="text-xs">
                                                      {String(t).replace('.', ',')} m² à réaliser par kit{ml(t)}{t === sys.surfaceKitM2 ? ' (fiche)' : ''}
                                                    </SelectItem>
                                                  ))}
                                                  {kiloPossible && (
                                                    <SelectItem value="kilo" className="text-xs">au kilo (grand mélange)</SelectItem>
                                                  )}
                                                </SelectContent>
                                              </Select>
                                            );
                                            if (!kits) {
                                              return <span className="flex flex-wrap items-center gap-1 text-primary">Chiffré {choix}</span>;
                                            }
                                            if (parTeinte) {
                                              const fr3 = (n: number) => String(Math.round(n * 100) / 100).replace('.', ',');
                                              return (
                                                <span className="flex flex-wrap items-center gap-1 text-primary">
                                                  {kits} kit{kits > 1 ? 's' : ''} ·
                                                  {choix}
                                                  {parTeinte.map(z => (
                                                    <span key={z.id} className="flex items-center gap-1 rounded bg-primary/10 px-1">
                                                      {z.couleur ?? 'kits'} {z.couleur ? `(${fr3(z.surfaceM2)} m²)` : ''} :
                                                      <InputNombre
                                                        decimales={0} value={z.kits}
                                                        onChange={v => setKitsZone(pr => ({ ...pr, [`${i}:${z.id}`]: Math.max(1, Math.round(v)) }))}
                                                        className="h-6 w-12 text-xs"
                                                      />
                                                      kit{z.kits > 1 ? 's' : ''} de <strong>{fr3(z.surfaceKitM2)} m²</strong>
                                                      {largeur ? <span>({fr3(z.surfaceKitM2 / largeur)} ml)</span> : null}
                                                    </span>
                                                  ))}
                                                </span>
                                              );
                                            }
                                            return (
                                              <span className="flex flex-wrap items-center gap-1 text-primary">
                                                {kits} kit{kits > 1 ? 's' : ''}{etroite ? ' (bande)' : ''} de
                                                {choix}
                                                {largeur && taille ? <strong>{ml(taille).replace(' · ', '')} par kit</strong> : null}
                                              </span>
                                            );
                                          })()}
                                          {/* HACHURES À DEUX TEINTES : deux poses au choix. */}
                                          {hachureDeLigne(i) && (() => {
                                            const [a, b] = hachureDeLigne(i)!;
                                            const fr2 = (n: number) => String(Math.round(n * 1000) / 1000).replace('.', ',');
                                            return (
                                              <Select value={modeHachure[i] ?? 'superpose'}
                                                onValueChange={v => setModeHachure(pr => ({ ...pr, [i]: v as ModeHachure }))}>
                                                <SelectTrigger className="h-7 w-auto min-w-[17rem] text-[11px]">
                                                  <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                  <SelectItem value="superpose" className="text-xs">
                                                    {a} sur {fr2(surface)} m² + {b} par-dessus sur {fr2(surface / 2)} m²
                                                  </SelectItem>
                                                  <SelectItem value="moitie" className="text-xs">
                                                    {a} sur {fr2(surface / 2)} m² + {b} sur {fr2(surface / 2)} m² (moitié chacun)
                                                  </SelectItem>
                                                </SelectContent>
                                              </Select>
                                            );
                                          })()}
                                          {sysRap.variantes.length > 1 && (
                                            <select
                                              className="ml-auto rounded border bg-background px-1 py-0.5 text-[11px]"
                                              value={sys?.id ?? ''}
                                              onChange={e => setVarianteSysteme(pr => ({ ...pr, [i]: e.target.value }))}
                                            >
                                              <option value="">— variante à choisir —</option>
                                              {sysRap.variantes.map(v => (
                                                <option key={v.id} value={v.id}>{v.variante || v.nom}</option>
                                              ))}
                                            </select>
                                          )}
                                        </div>

                                        {/* Flèches et piétons comptés sans cote : 1 m par défaut, taille au choix. */}
                                        {surfaceSysteme[i] == null && (() => {
                                          const s = signaletiqueDeLigne(i, l.quantite);
                                          return s ? (
                                            <div className="flex flex-wrap items-center gap-2 rounded px-1 py-0.5">
                                              <ChampsSignaletique elements={s.elements}
                                                onChange={(g, t) => setTailleSignaletique(pr => ({ ...pr, [`${i}:${g}`]: t }))} />
                                              {lienPaireSignaletique(i, s.elements.length > 1)}
                                            </div>
                                          ) : null;
                                        })()}

                                        {/* ── UNE BANDE DONT LA LARGEUR RESTE À DÉFINIR ──
                                            « Bandes de délimitation · 400 » : la quantité
                                            est une longueur. Largeur saisie, jamais
                                            supposée : 400 ml × 0,08 m = 32 m². */}
                                        {ligneDeBande(i) && (() => {
                                          const b = bandeDeLigne(i, l.quantite);
                                          return (
                                            <div className={`flex flex-wrap items-center gap-2 rounded px-1 py-0.5 ${b ? '' : 'bg-warning/10'}`}>
                                              <span className="shrink-0 text-muted-foreground">Largeur de bande :</span>
                                              <InputNombre
                                                decimales={2}
                                                value={largeurBande[i] != null ? Math.round(largeurBande[i] * 10000) / 100 : null}
                                                placeholder="ex. 8"
                                                onChange={v => {
                                                  setLargeurBande(pr => ({ ...pr, [i]: Math.max(0, v) / 100 }));
                                                  /* Une surface tapée à la main masquerait la bande. */
                                                  setSurfaceSysteme(pr => { const n = { ...pr }; delete n[i]; return n; });
                                                }}
                                                onVide={() => setLargeurBande(pr => { const n = { ...pr }; delete n[i]; return n; })}
                                                className="h-7 w-16 text-xs"
                                              />
                                              <span className="text-muted-foreground">cm</span>
                                              {b ? (
                                                <span className="text-primary">{b.calcul}</span>
                                              ) : (
                                                <span className="text-warning">
                                                  la demande donne une longueur ({l.quantite} ml) : saisissez la largeur — sans elle, la quantité est prise pour des m²
                                                </span>
                                              )}
                                            </div>
                                          );
                                        })()}

                                        {!sys ? (
                                          <p className="text-warning">
                                            Choisissez la variante : les dosages en dépendent.
                                          </p>
                                        ) : (
                                          <>
                                            {/* Les composants facultatifs — primaire au
                                                choix, finition en option — ne sont cochés
                                                d'office que si la demande les nomme par
                                                leur rôle (« avec la silice ») : la fiche
                                                les propose, le chantier les décide. */}
                                            {facultatifs.length > 0 && (
                                              <div className="flex flex-wrap gap-x-3 gap-y-1 pt-0.5">
                                                {facultatifs.map(c => (
                                                  <label key={c.id} className="flex items-center gap-1 cursor-pointer">
                                                    <input
                                                      type="checkbox"
                                                      checked={optionRetenue(i, c.role)(c)}
                                                      onChange={e => setOptionsSysteme(pr => ({
                                                        ...pr, [`${i}:${c.id}`]: e.target.checked,
                                                      }))}
                                                    />
                                                    <span title={c.condition || c.phraseSource}>
                                                      {c.libelle}
                                                      {c.consommation != null ? ` · ${c.consommation} ${libelleUnite(c.unite)}/m²` : ''}
                                                    </span>
                                                  </label>
                                                ))}
                                              </div>
                                            )}

                                            {sys.composants.some(c => c.unite === 'm2') && (
                                              <div className="flex items-center gap-2 pt-0.5">
                                                <span className="shrink-0 text-muted-foreground">Note sous les {
                                                  (sys.composants.find(c => c.unite === 'm2')!.libelle.split(/\s+/)[0] || '').toLowerCase()}&nbsp;:</span>
                                                <Input
                                                  value={noteDeSysteme(i, sys)}
                                                  placeholder="ex. Pavé rustique couleur Jaune clair"
                                                  onChange={e => setNoteSysteme(pr => ({ ...pr, [i]: e.target.value }))}
                                                  className="h-7 text-xs"
                                                />
                                              </div>
                                            )}

                                            <div className="space-y-1 pt-0.5">
                                              {declinees.map((ls) => {
                                                const p = ls.composant.produitId
                                                  ? produitParId(produits, ls.composant.produitId) : undefined;
                                                const cle = `d${i}:${ls.composant.id}`;
                                                const q = quantiteComposant(i, ls);
                                                const pu = prixDe(p, undefined, cle, q);
                                                return (
                                                  <div key={ls.composant.id} className="flex items-center gap-1.5">
                                                    <span
                                                      className="flex-1 min-w-0 truncate"
                                                      title={[
                                                        `${ls.composant.role} — ${p ? designationProduit(p) : ls.composant.libelle}`,
                                                        ls.composant.condition,
                                                        ls.composant.phraseSource,
                                                      ].filter(Boolean).join('\n')}
                                                    >
                                                      <span className="text-muted-foreground">{ls.composant.role} · </span>
                                                      {p ? <LienFiche produit={p} /> : ls.composant.libelle}
                                                    </span>
                                                    {choixConditionnement(`${i}:${ls.composant.id}`, ls.composant)}
                                                    {ls.couleur && (
                                                      <ChampRalTeinte
                                                        couleur={ls.couleur}
                                                        ral={ralDeTeinte(`${i}:${ls.couleur}`, ls.couleur!, texteDemande(l, i))}
                                                        onChange={v => setRalTeinte(pr => ({ ...pr, [`${i}:${ls.couleur}`]: v }))}
                                                      />
                                                    )}
                                                    <span className="w-20 shrink-0 text-right text-muted-foreground" title={ls.explication}>
                                                      {ls.quantiteKg ? `${ls.quantiteKg} ${libelleUnite(ls.composant.unite)}` : '—'}
                                                    </span>
                                                    <InputNombre
                                                      decimales={3} value={q}
                                                      onChange={v => setQuantiteManuelle(pr => ({ ...pr, [cle]: Math.max(0, v) }))}
                                                      className="h-6 w-14 shrink-0 text-[11px]"
                                                    />
                                                    <span className="w-16 shrink-0 text-muted-foreground">
                                                      {/* Sans article, des sacs comptés à la fiche (ou à la dose du
                                                          kit) restent des sacs : « 2 » n'est pas 2 kg. */}
                                                      {ls.composant.unite === 'm2' ? 'm²'
                                                        : p?.poids ? `× ${p.poids} kg`
                                                        : ls.contenants && ls.composant.conditionnementKg && q === ls.contenants
                                                          ? `sac × ${String(ls.composant.conditionnementKg).replace('.', ',')} kg` : 'kg'}
                                                    </span>
                                                    <span className="w-44 shrink-0 text-right">
                                                      {p
                                                        ? <>{formatMontant(pu)} → <strong className="text-foreground">{formatMontant(pu * q)}</strong></>
                                                        : <span className="text-destructive">absent du catalogue — prix à saisir</span>}
                                                    </span>
                                                    <button
                                                      type="button"
                                                      title="Retirer cette ligne du devis"
                                                      className="shrink-0 rounded p-0.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                                      onClick={() => setComposantsRetires(pr => ({
                                                        ...pr,
                                                        [`${i}:${ls.composant.id}`]: `${ls.composant.role} · ${p ? designationProduit(p) : ls.composant.libelle}`,
                                                      }))}
                                                    >
                                                      <X className="h-3.5 w-3.5" />
                                                    </button>
                                                  </div>
                                                );
                                              })}
                                              {(() => {
                                                const retires = Object.entries(composantsRetires)
                                                  .filter(([k]) => k.startsWith(`${i}:`));
                                                if (!retires.length) return null;
                                                return (
                                                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-muted-foreground">
                                                    <span>Retiré{retires.length > 1 ? 's' : ''} :</span>
                                                    {retires.map(([k, libelle]) => (
                                                      <button
                                                        key={k}
                                                        type="button"
                                                        title="Rétablir cette ligne"
                                                        className="line-through decoration-muted-foreground/60 hover:text-primary hover:no-underline"
                                                        onClick={() => setComposantsRetires(pr => { const n = { ...pr }; delete n[k]; return n; })}
                                                      >
                                                        {libelle}
                                                      </button>
                                                    ))}
                                                    <span className="text-[10px]">(clic = rétablir)</span>
                                                  </div>
                                                );
                                              })()}
                                            </div>

                                            <div className="flex items-center justify-between border-t border-primary/20 pt-1">
                                              <span className="text-muted-foreground">
                                                {declinees.length} composant(s) · {surface} m²
                                                {(() => {
                                                  /* LE POIDS DE L'ENVOI, pavés compris : c'est lui
                                                     qui choisit la tranche du port. Un composant dont
                                                     ni la fiche ni le libellé ne disent le poids est
                                                     nommé, pas deviné. */
                                                  let kg = 0;
                                                  const sansPoids: string[] = [];
                                                  for (const ls of declinees) {
                                                    const p = ls.composant.produitId
                                                      ? produitParId(produits, ls.composant.produitId) : undefined;
                                                    if (!p) continue;
                                                    const u = poidsUnitaireDe(p);
                                                    if (u == null) { sansPoids.push(ls.composant.role); continue; }
                                                    kg += u * quantiteComposant(i, ls);
                                                  }
                                                  return (
                                                    <>
                                                      {' · '}<span className="text-foreground font-medium">{String(Math.round(kg * 10) / 10).replace(".", ",")} kg</span>
                                                      {sansPoids.length > 0 && (
                                                        <span className="text-warning"
                                                          title="Renseignez le poids sur la fiche article (pour des pavés : le poids d'un m²).">
                                                          {' '}+ {sansPoids.join(', ')} sans poids
                                                        </span>
                                                      )}
                                                    </>
                                                  );
                                                })()}
                                              </span>
                                              <span>
                                                <strong className="text-foreground">{formatMontant(totalHT)}</strong>
                                                {surface > 0 && <> — {formatMontant(totalHT / surface)}/m²</>}
                                              </span>
                                            </div>
                                          </>
                                        )}
                                      </div>
                                    );
                                  })()}
                                  {/* La quantité et le prix restent modifiables
                                      même quand l'article vient d'Odoo et non du
                                      catalogue local : ce sont justement ces
                                      lignes-là qu'on veut pouvoir ajuster. */}
                                  {(retenu || choixOdoo[i] || (planKadri && String(l.reference || '').trim())) && (() => {
                                    const cle = `d${i}`;
                                    const odoo = choixOdoo[i];
                                    const pal = prixPal(i);
                                    const grillePlan = planKadri && !odoo && !retenu ? prixGrillePlan(i) : null;
                                    const qte = quantiteDe(cle, l.quantite || 1);
                                    const d = odoo
                                      ? prixOdoo(odoo)
                                      : prixDetail(retenu, undefined, qte);
                                    const pu = puDeLigne(i);
                                    return (
                                      <>
                                        <div className="flex items-center gap-1.5 text-[11px]">
                                          <span className="text-muted-foreground">Qté</span>
                                          <InputNombre
                                            decimales={3} value={qte}
                                            onChange={v => setQuantiteManuelle(p => ({ ...p, [cle]: Math.max(0, v) }))}
                                            className="h-7 w-16 text-xs"
                                          />
                                          <span className="text-muted-foreground ml-1">P.U.</span>
                                          <InputNombre
                                            decimales={2} value={pu}
                                            onChange={v => setPrixManuel(p => ({ ...p, [cle]: Math.max(0, v) }))}
                                            className="h-7 w-24 text-xs"
                                          />
                                          <span className="text-muted-foreground">
                                            € = <strong className="text-foreground">{formatMontant(pu * qte)}</strong>
                                          </span>
                                          {prixManuel[cle] !== undefined && (
                                            <button
                                              onClick={() => setPrixManuel(p => { const n = { ...p }; delete n[cle]; return n; })}
                                              className="text-warning hover:underline"
                                            >↺</button>
                                          )}
                                        </div>
                                        <div className="text-[11px] text-muted-foreground">
                                          {prixManuel[cle] !== undefined
                                            ? 'prix saisi à la main'
                                            : !pal && prixApprisDeLigne(i)
                                              ? <span className="text-primary">prix appris de {prixApprisDeLigne(i)!.numeroOffre ?? 'l’offre'} (offre envoyée à ce client)</span>
                                            : pal
                                              ? `PAL ${pal.taux.toLocaleString('fr-FR')} €/m² × ${pal.surface.toLocaleString('fr-FR')} m² (${pal.origine})`
                                            : grillePlan
                                              ? `grille ${niveauRemise} — ${grillePlan.gabarit}`
                                            : planKadri && !odoo && !retenu
                                              ? <span className="text-destructive">prix à saisir — absent de la grille et d’Odoo</span>
                                            : d.remise
                                              ? <>{d.remise.libelle} — <strong className="text-foreground">{(d.remise.remise * 100).toFixed(0)} %</strong> sur {formatMontant(d.remise.public)} public → <strong className="text-foreground">{formatMontant(d.remise.prix)}</strong>{d.contrat != null && Math.abs(d.contrat - d.remise.prix) >= 0.01 ? <> — contrat Odoo {formatMontant(d.contrat)}</> : null}</>
                                              : d.source === 'absent'
                                                  ? <span className="text-destructive">prix à saisir — la fiche Odoo n’est pas tarifée</span>
                                                  : contratOdoo ? `contrat ${contratOdoo.contrat}` : 'tarif catalogue'}
                                        </div>
                                      </>
                                    );
                                  })()}
                                  {/* Une ligne système ne se choisit pas dans le
                                      catalogue : c'est le bloc ci-dessus qui la
                                      chiffre, composant par composant. */}
                                  {!sysRap && (
                                    <ProduitCombobox
                                      produits={produits}
                                      suggestions={candidats}
                                      value={retenu?.id ?? ''}
                                      onSelect={(id) => choisirArticle(i, l, id)}
                                    />
                                  )}
                                  {/* Le souvenir d'une correction faite sur la
                                      même demande : il se voit, et s'oublie. */}
                                  {!sysRap && !choixProduit[i] && memoireDeLigne.get(i) && (() => {
                                    const memo = memoireDeLigne.get(i)!;
                                    const applique = retenu
                                      ? (retenu.referenceOdoo || retenu.reference).toUpperCase() === memo.reference.toUpperCase()
                                        || retenu.id === memo.produitId
                                      : choixOdoo[i]?.reference?.toUpperCase() === memo.reference.toUpperCase();
                                    return (
                                      <p className="text-[11px] text-primary flex flex-wrap items-baseline gap-x-1.5">
                                        <span>
                                          {applique ? 'Retenu de mémoire' : 'En mémoire'} :{' '}
                                          <span className="font-mono">{memo.reference}</span>
                                          {' — '}{memo.origine === 'devis_realise' ? 'corrigé d’après un devis réalisé' : 'choisi à la main'}
                                          {' le '}{new Date(memo.updatedAt).toLocaleDateString('fr-FR')}
                                          {memo.nb > 1 ? ` (${memo.nb} fois)` : ''}
                                          {!applique && ' — variante ajustée à la classe/gamme de l’écran ou article non trouvé'}
                                        </span>
                                        <button
                                          type="button"
                                          className="underline text-muted-foreground hover:text-destructive"
                                          onClick={() => { void oublierDemande(texteDemande(l, i)); }}
                                        >oublier</button>
                                      </p>
                                    );
                                  })()}
                                  {/* Cet avertissement ne parle que du catalogue
                                      LOCAL. Depuis qu'un article Odoo peut être
                                      retenu d'office, l'afficher à côté de
                                      « Retenu d'office : PLASTOBLOC24GM » se
                                      contredisait : la ligne a bien un article
                                      et un prix, ils viennent d'ailleurs. */}
                                  {/* LIGNE DE PLAN AVEC SA RÉFÉRENCE : l'article
                                      est établi par le plan — code, cotes,
                                      gamme, classe — et chiffré. On ne le
                                      redemande pas. */}
                                  {!sysRap && !retenu && !choixOdoo[i] && planKadri && String(l.reference || '').trim() ? (
                                    <p className="text-[11px] text-success">
                                      Article du plan : <span className="font-mono">{l.reference}</span>
                                    </p>
                                  ) : !sysRap && !retenu && !choixOdoo[i] && (
                                    <p className={`text-[11px] ${tarificationEnCours ? 'text-muted-foreground' : 'text-warning'}`}>
                                      {tarificationEnCours
                                        ? <><Loader2 className="inline w-3 h-3 mr-1 animate-spin" />Recherche en cours chez Odoo…</>
                                        : candidats.length
                                        ? `Aucun candidat ne correspond assez pour être retenu d’office — ${candidats.length} proposition(s) ci-dessus.`
                                        : 'Aucun article trouvé — choisissez-en un ci-dessus.'}
                                    </p>
                                  )}

                                  {/* Chiffrage à la grille R4 quand la demande
                                      cite un code IISR. C'est le cas de « B14
                                      « 30 » » : aucune référence, mais une
                                      forme, une gamme et une classe suffisent
                                      à donner le prix — et à savoir ce qui
                                      l'accompagne. */}
                                  {(() => {
                                    /* Une ligne de plan Kadri n'est pas un
                                       panneau de police : « …C2.ST… » y
                                       ferait lire un carré C2. */
                                    if (planKadri) return null;
                                    const texte = texteDemande(l, i);
                                    const trouve = codeDansTexte(texte);
                                    if (!trouve) return null;

                                    /* Les panneaux d'agglomération se traitent
                                       avant tout le reste : ils ne se
                                       dimensionnent pas comme les autres. Le
                                       fabricant compte les caractères du nom au
                                       lieu de mesurer le texte, d'où un bloc
                                       dédié et un nom saisissable — le client
                                       ne l'écrit presque jamais dans sa
                                       demande. */
                                    const typeEB = typeAgglomeration(trouve.code);
                                    if (typeEB) {
                                      const cle = `d${i}`;
                                      const lu = nomAgglomerationDansTexte(texte, trouve.code);
                                      const nom = nomAgglo[cle] ?? lu ?? '';
                                      const hc = hcAgglo[cle] ?? HC_AGGLO_DEFAUT;
                                      const mention = mentionAgglo[cle] ?? '';
                                      const p = nom.trim()
                                        ? dimensionnerAgglomerationAuto(nom, {
                                          type: typeEB, hc, mention,
                                        }) : null;
                                      const qte = quantiteDe(cle, l.quantite || 1);
                                      return (
                                        <div className="rounded border border-primary/30 bg-primary/5 p-1.5 space-y-1 text-[11px]">
                                          <p className="font-medium text-primary">
                                            {typeEB === 'EB10' ? 'Entrée' : 'Sortie'} d’agglomération {trouve.code}
                                          </p>
                                          <div className="flex items-center gap-2">
                                            <span className="shrink-0">Nom porté :</span>
                                            <input
                                              className="flex-1 rounded border px-1 py-0.5 text-[11px] uppercase"
                                              value={nom}
                                              placeholder="ex. MOULIGNON"
                                              onChange={e => setNomAgglo(pr => ({
                                                ...pr, [cle]: e.target.value.toUpperCase(),
                                              }))}
                                            />
                                          </div>
                                          <div className="flex items-center gap-2">
                                            <span className="shrink-0">Hauteur de lettre :</span>
                                            <select
                                              className="rounded border px-1 py-0.5 text-[11px]"
                                              value={hc}
                                              onChange={e => setHcAgglo(pr => ({
                                                ...pr, [cle]: Number(e.target.value),
                                              }))}
                                            >
                                              <option value={100}>100 mm — jusqu’à 70 km/h</option>
                                              <option value={125}>125 mm — 80 km/h</option>
                                            </select>
                                          </div>
                                          <div className="flex items-center gap-2">
                                            <span className="shrink-0">Mention commune :</span>
                                            <input
                                              className="flex-1 rounded border px-1 py-0.5 text-[11px]"
                                              value={mention}
                                              placeholder="facultatif — ex. c°ne de QUINCY-VOISINS"
                                              onChange={e => setMentionAgglo(pr => ({
                                                ...pr, [cle]: e.target.value,
                                              }))}
                                            />
                                          </div>
                                          {!nom.trim() ? (
                                            <p className="text-warning">
                                              Saisissez le nom : c’est sa longueur qui donne le format.
                                            </p>
                                          ) : !p ? (
                                            <p className="text-destructive">
                                              {[...nom.trim()].length} signes : trop long, même
                                              composé sur deux lignes. À traiter à la main.
                                            </p>
                                          ) : (
                                            <>
                                              <div className="flex gap-2">
                                                <span className="flex-1 truncate" title={p.explication}>
                                                  {p.largeur} × {p.hauteur} mm · {p.caracteres} signes
                                                  {p.lignes > 1 ? ` · ${p.lignes} lignes` : ''}
                                                  {p.mention ? ' · + mention' : ''}
                                                </span>
                                              </div>
                                              {p.largeurAConfirmer && (
                                                <p className="text-warning">
                                                  C’est la mention, plus longue que le nom, qui
                                                  impose ce format. Son équivalence en signes n’est
                                                  calée que sur deux plans : à vérifier.
                                                </p>
                                              )}
                                              <div className="flex gap-2 border-t border-primary/20 pt-0.5">
                                                <span className="flex-1">× {qte}</span>
                                                <span className="text-muted-foreground">
                                                  réf. à retenir ci-dessus
                                                </span>
                                              </div>
                                              {(() => {
                                                /* Panneau P50 : ses colliers, une par rail et par support. */
                                                const f = colliersAgglo(i);
                                                if (!f) return null;
                                                return (
                                                  <div className="flex flex-wrap items-center gap-2 border-t border-primary/20 pt-0.5">
                                                    <label className="flex items-center gap-1.5 cursor-pointer">
                                                      <Checkbox
                                                        className="h-3.5 w-3.5"
                                                        checked={f.coche}
                                                        disabled={f.nombre == null}
                                                        onCheckedChange={v => setOptionsEnsemble(pr => ({
                                                          ...pr, [`${cle}:colliers`]: v === true,
                                                        }))}
                                                      />
                                                      Fixations P50 {f.reference}
                                                    </label>
                                                    <span className="flex items-center gap-1">
                                                      sur
                                                      <input
                                                        type="number" min={1} step={1}
                                                        className="w-10 rounded border px-1 py-0.5 text-[11px]"
                                                        value={f.supports}
                                                        onChange={e => setSupportsAgglo(pr => ({
                                                          ...pr, [cle]: Math.max(1, Math.round(Number(e.target.value) || 1)),
                                                        }))}
                                                      />
                                                      support(s)
                                                    </span>
                                                    {f.nombre == null ? (
                                                      <span className="text-warning">
                                                        rails inconnus pour {f.hauteur} de haut — hauteur absente de la table Lapérouse
                                                      </span>
                                                    ) : (
                                                      <span className="ml-auto text-muted-foreground">
                                                        {f.rails} rail(s) × {f.supports} = {f.nombre} × {qte}
                                                        {' · '}{f.prix != null
                                                          ? `${formatMontant(f.prix)} l’unité`
                                                          : <span className="text-warning">prix de grille absent</span>}
                                                      </span>
                                                    )}
                                                  </div>
                                                );
                                              })()}
                                            </>
                                          )}
                                        </div>
                                      );
                                    }

                                    const forme = formeDeCode(trouve.code);
                                    if (!forme) return null;

                                    /* Une ligne QUI EST un panonceau se chiffre
                                       d'après le panneau qui la précède : les
                                       clients écrivent le panneau puis son
                                       panonceau, et c'est la gamme du panneau
                                       qui donne la largeur. Sans cette remontée,
                                       ces lignes ne recevaient rien du tout. */
                                    if (forme === FORME_PANONCEAU) {
                                      const porteur = porteurDeLigne(i);
                                      if (!porteur) {
                                        return (
                                          <p className="text-[11px] text-warning">
                                            {trouve.code} : aucun panneau au-dessus — sa taille
                                            dépend de celui qu’il accompagne.
                                          </p>
                                        );
                                      }
                                      const p = panonceauPour(trouve.code, porteur, {
                                        taille: gammePanneau, classe: classePanneau,
                                        niveau: niveauRemise,
                                        mention: l.description || '',
                                      });
                                      if (!p) return null;
                                      const qte = quantiteDe(`d${i}`, l.quantite || 1);
                                      return (
                                        <div className="rounded border border-primary/30 bg-primary/5 p-1.5 space-y-0.5 text-[11px]">
                                          <p className="font-medium text-primary">
                                            Panonceau {trouve.code} sous {porteur}
                                          </p>
                                          <div className="flex gap-2">
                                            <span className="flex-1 truncate" title={p.explication}>
                                              {p.dimension} · classe {classePanneau}
                                            </span>
                                            <span className="font-semibold">{formatMontant(p.prix)}</span>
                                          </div>
                                          <div className="flex gap-2 border-t border-primary/20 pt-0.5">
                                            <span className="flex-1">× {qte}</span>
                                            <span className="font-bold">{formatMontant(p.prix * qte)}</span>
                                          </div>
                                        </div>
                                      );
                                    }

                                    /* Le niveau vient du contrat cadre Odoo :
                                       « TARIF R4 » y est écrit noir sur blanc.
                                       R4 à défaut, c'est le cas courant. */
                                    const ens = ensembleDeLigne(i);
                                    if (!ens) {
                                      return (
                                        <p className="text-[11px] text-destructive">
                                          {trouve.code} en gamme {gammePanneau} classe {classePanneau} :
                                          cette taille n’existe pas au tarif.
                                        </p>
                                      );
                                    }
                                    const { panneau: pan, panonceau: pano, support: sup, fixations: fix } = ens;
                                    const qte = quantiteDe(`d${i}`, l.quantite || 1);
                                    /* CE QUI EST COCHÉ, ET RIEN D'AUTRE.
                                       Le total annonçait mât et colliers alors
                                       que le devis ne les portait pas : il
                                       promettait 91,33 € pour une ligne à
                                       36,01 €. Il ne compte plus que ce qui
                                       partira effectivement. */
                                    const prisSup = !!optionsEnsemble[`d${i}:support`];
                                    const prisFix = !!optionsEnsemble[`d${i}:fixations`];
                                    /* Demandé sur la ligne : coché par défaut. */
                                    const prisPano = ens.panonceauSurLaLigne && !!pano
                                      && (optionsEnsemble[`d${i}:pano`] ?? true);
                                    const total = (pan.prix
                                      + (prisPano && pano ? pano.prix : 0)
                                      + (prisSup && sup ? sup.prix : 0)
                                      + (prisFix ? (fix.prix ?? 0) : 0)) * qte;

                                    return (
                                      <div className="rounded border border-primary/30 bg-primary/5 p-1.5 space-y-0.5 text-[11px]">
                                        <p className="font-medium text-primary">
                                          Tarif {niveauRemise} — {trouve.code}{trouve.valeur ? ` « ${trouve.valeur} »` : ''}
                                          {niveauDepuisContrat(contratOdoo?.contrat)
                                            ? <span className="font-normal opacity-70"> (contrat cadre)</span>
                                            : <span className="font-normal opacity-70"> (défaut — le contrat ne le précise pas)</span>}
                                        </p>
                                        <div className="flex gap-2 pl-5">
                                          <span className="flex-1 truncate">Panneau {pan.dimension}</span>
                                          <span className="font-semibold">{formatMontant(pan.prix)}</span>
                                        </div>

                                        {/* ── LE PANONCEAU DEMANDÉ ─────────
                                            On n'en propose aucun. Écrit sur
                                            la ligne du panneau, il part avec
                                            l'ensemble ; écrit à la ligne
                                            suivante, il y a déjà sa place et
                                            ne paraît ici, en gris, que parce
                                            qu'il pèse sur le mât et les brides. */}
                                        {pano && ens.panonceauSurLaLigne && (
                                          <label className="flex items-center gap-2 cursor-pointer">
                                            <Checkbox
                                              className="h-3.5 w-3.5"
                                              checked={prisPano}
                                              onCheckedChange={v =>
                                                cocherOption('pano', v === true, [i])}
                                            />
                                            <span className="flex-1 truncate" title={pano.explication}>
                                              Panonceau {ens.codePanonceau} {pano.dimension}
                                              <span className="text-muted-foreground"> — demandé sur la ligne</span>
                                            </span>
                                            <span className="font-semibold">{formatMontant(pano.prix)}</span>
                                          </label>
                                        )}
                                        {pano && !ens.panonceauSurLaLigne && (
                                          <div className="flex gap-2 pl-5 text-muted-foreground">
                                            <span className="flex-1 truncate">
                                              Panonceau {ens.codePanonceau} {pano.dimension} — demandé, déjà en ligne
                                            </span>
                                            <span>{formatMontant(pano.prix)}</span>
                                          </div>
                                        )}

                                        {/* ── LE SUPPORT ───────────────────
                                            Sa section vient du sélecteur
                                            général : un chantier se pose sur
                                            une section, pas sur six. */}
                                        {sup && (
                                          <label className="flex items-center gap-2 cursor-pointer">
                                            <Checkbox
                                              className="h-3.5 w-3.5"
                                              checked={prisSup}
                                              onCheckedChange={v =>
                                                cocherOption('support', v === true, [i])}
                                            />
                                            <span className="flex-1 truncate" title={sup.explication}>
                                              {sup.libelle} {sup.longueur} m
                                              {!sup.prixExact && (
                                                <span className="text-warning"> — prix prolongé au ml</span>
                                              )}
                                            </span>
                                            <span className="font-semibold">{formatMontant(sup.prix)}</span>
                                          </label>
                                        )}

                                        {/* ── LES FIXATIONS — UNE PAR RAIL ──
                                            Le nombre se LIT dans la table du
                                            catalogue. Une cote absente se
                                            signale au lieu de se deviner. */}
                                        <label className={`flex items-center gap-2 ${fix.prix == null ? 'opacity-60' : 'cursor-pointer'}`}>
                                          <Checkbox
                                            className="h-3.5 w-3.5"
                                            checked={prisFix && fix.prix != null}
                                            disabled={fix.prix == null}
                                            onCheckedChange={v =>
                                              cocherOption('fixations', v === true, [i])}
                                          />
                                          <span className="flex-1 truncate" title={fix.explication}>
                                            {fix.nombre != null
                                              ? `${fix.nombre} × ${fix.nom}`
                                              : `${fix.nom} — nombre de rails absent de la table`}
                                          </span>
                                          <span className="font-semibold">
                                            {fix.prix != null ? formatMontant(fix.prix) : '—'}
                                          </span>
                                        </label>
                                        {fix.aVerifier.length > 0 && (
                                          <p className="pl-5 text-[10px] text-warning">
                                            À vérifier — {fix.aVerifier
                                              .map(v => `${v.famille ?? '?'}${v.cote ? ` ${v.cote}` : ''} : ${v.raison}`)
                                              .join(' · ')}
                                          </p>
                                        )}

                                        {/* ── HAUTEUR SOUS PANNEAU ─────────
                                            2,10 m partout, sauf en pose basse
                                            — B21 et J5 bordent l'obstacle
                                            qu'ils signalent, ils ne
                                            surplombent pas un trottoir. */}
                                        {ens.poseBasse && (
                                          <div className="flex items-center gap-1.5 pl-5">
                                            <span className="text-muted-foreground shrink-0">HSP</span>
                                            <Select
                                              value={ens.hauteurLibre === ens.hauteurPanneau
                                                ? 'panneau'
                                                : ens.hauteurLibre === POSE.hauteurLibre ? 'standard' : 'libre'}
                                              onValueChange={v => setHauteurSousPanneau(pr => ({
                                                ...pr,
                                                [`d${i}`]: v === 'panneau' ? ens.hauteurPanneau
                                                  : v === 'standard' ? POSE.hauteurLibre
                                                  : ens.hauteurLibre,
                                              }))}
                                            >
                                              <SelectTrigger className="h-6 w-52 text-[10px]"><SelectValue /></SelectTrigger>
                                              <SelectContent>
                                                <SelectItem value="panneau">
                                                  hauteur du panneau — {Math.round(ens.hauteurPanneau * 1000)} mm
                                                </SelectItem>
                                                <SelectItem value="standard">2,10 m — règle commune</SelectItem>
                                                <SelectItem value="libre">valeur saisie</SelectItem>
                                              </SelectContent>
                                            </Select>
                                            <input
                                              type="number" step="0.05" min="0"
                                              className="w-16 rounded border px-1 py-0.5 text-[10px]"
                                              value={ens.hauteurLibre}
                                              onChange={e => setHauteurSousPanneau(pr => ({
                                                ...pr, [`d${i}`]: Number(e.target.value),
                                              }))}
                                            />
                                            <span className="text-muted-foreground">m</span>
                                          </div>
                                        )}

                                        <div className="flex gap-2 border-t border-primary/20 pt-0.5">
                                          <span className="flex-1">Ensemble × {qte}</span>
                                          <span className="font-bold">{formatMontant(total)}</span>
                                        </div>
                                        {sup && (
                                          <p className="text-[10px] text-muted-foreground">{sup.explication}</p>
                                        )}
                                      </div>
                                    );
                                  })()}

                                  {/* Ce qu'Odoo propose quand le catalogue de
                                      MonCRM ne suffit pas. C'est là que se
                                      trouvent les articles absents de la copie
                                      locale, et surtout leurs vrais prix : le
                                      bordereau du client. */}
                                  {(() => {
                                    /* Deux sources, dans cet ordre :
                                       la fiche lue par RÉFÉRENCE EXACTE — celle
                                       de l'article retenu — puis ce que la
                                       recherche par mots a ramené. La première
                                       est certaine, la seconde approchée ; les
                                       mélanger sans les ordonner laissait un
                                       ARCEAU trouvé par similitude passer devant
                                       l'AK5.1000.C2.BTR.IS.BRUT demandé. */
                                    /* Rien à proposer pour une ligne système :
                                       ses composants ont leurs propres
                                       références, et le mot « système » ne
                                       ramène d'Odoo que des homonymes. */
                                    if (sysRap) return null;
                                    const refRetenue = retenu
                                      ? (retenu.referenceOdoo || retenu.reference)
                                      : '';
                                    const exacte = refRetenue ? fichesOdoo[refRetenue] : undefined;
                                    /* ODOO CHERCHE LARGE, ET RAMENAIT D'AUTRES
                                       PRODUITS.
                                       Sur « Plots bordure Incol D100 360° », sa
                                       recherche par mots proposait un COUSSIN
                                       BERLINOIS ROUGE EN 6 ÉLÉMENTS — et le
                                       filtrage du catalogue local, lui, ne
                                       s'appliquait pas ici. Ces propositions
                                       passent maintenant par le même contrôle :
                                       pas un mot en commun, pas le même
                                       produit. La fiche lue par référence
                                       EXACTE, elle, n'a rien à prouver. */
                                    /* Ligne de plan avec sa référence : rien à
                                       choisir. Les voisines qu'Odoo ramène (un
                                       D3.4200.2250 pour un 4200 × 2550) ne
                                       feraient qu'induire en erreur. */
                                    if (planKadri && String(l.reference || '').trim()) return null;
                                    const demandeTexte = texteDemande(l, i);
                                    const cherchees = (trouvaillesOdoo[texteRechercheOdoo(l, i)] || [])
                                      .filter(t => memeFamille(
                                        demandeTexte, `${t.reference} ${t.designation || ''}`));
                                    const props = [
                                      ...(exacte ? [exacte] : []),
                                      ...cherchees.filter(t => t.reference !== exacte?.reference),
                                    ];
                                    if (!props.length) return null;
                                    // Odoo est la source : ses propositions
                                    // s'affichent même quand un article local a
                                    // été retenu, pour qu'on puisse comparer.
                                    return (
                                      <div className="rounded border border-primary/30 bg-primary/5 p-1.5 space-y-1">
                                        <p className="text-[10px] font-medium text-primary">
                                          {retenu ? 'Aussi dans Odoo' : 'Trouvé dans Odoo'}
                                          {' '}— tarifé au bordereau du client
                                        </p>
                                        {props.slice(0, 5).map(t => {
                                          const actif = choixOdoo[i]?.reference === t.reference;
                                          const aussi = (choixOdooPlus[i] || []).some(x => x.reference === t.reference);
                                          return (
                                            <div key={t.reference} className="flex items-baseline gap-1">
                                            {/* « + » : retient cet article EN PLUS du choix principal (kit flash avec ses panneaux). */}
                                            <button
                                              type="button"
                                              disabled={actif || !choixOdoo[i]}
                                              onClick={() => setChoixOdooPlus(prev => {
                                                const liste = prev[i] || [];
                                                const suite = aussi ? liste.filter(x => x.reference !== t.reference) : [...liste, t];
                                                const n = { ...prev };
                                                if (suite.length) n[i] = suite; else delete n[i];
                                                return n;
                                              })}
                                              className={`shrink-0 w-5 h-5 rounded border text-[11px] leading-none ${
                                                aussi ? 'bg-primary text-primary-foreground border-primary' : 'border-input text-muted-foreground hover:bg-primary/10'} disabled:opacity-30 disabled:cursor-not-allowed`}
                                              title={actif ? 'Article déjà retenu' : !choixOdoo[i] ? 'Retenez d’abord un article principal' : aussi ? 'Retirer des articles ajoutés' : 'Ajouter aussi cet article au devis (même quantité)'}
                                            >{aussi ? '✓' : '+'}</button>
                                            <button
                                              type="button"
                                              onClick={() => {
                                                const retire = choixOdoo[i]?.reference === t.reference;
                                                /* Le clic se retient pour la demande suivante
                                                   identique ; le retrait l'oublie. */
                                                if (retire) void oublierDemande(demandeTexte);
                                                else void retenirArticle(demandeTexte, {
                                                  produitId: produitParReference(produits, t.reference)?.id,
                                                  reference: t.reference, designation: t.designation,
                                                }).then(erreur => { if (erreur) toast.error('Correction non mémorisée', { description: erreur }); });
                                                // Cliqué : le choix ne suit plus l'écran.
                                                odooDOfficeRef.current.delete(i);
                                                setChoixOdoo(prev => {
                                                  const n = { ...prev };
                                                  // Un second clic retire le choix.
                                                  if (retire) delete n[i]; else n[i] = t;
                                                  return n;
                                                });
                                                /* Mémoriser le retrait, sinon la
                                                   sélection d'office le rétablit. */
                                                setRefusOdoo(prev => {
                                                  const n = new Set(prev);
                                                  if (retire) n.add(i); else n.delete(i);
                                                  return n;
                                                });
                                              }}
                                              className={`flex w-full items-baseline gap-2 text-[11px] rounded px-1 py-0.5 text-left transition-colors ${
                                                actif ? 'bg-primary/20 ring-1 ring-primary' : 'hover:bg-primary/10'}`}
                                              title={actif ? 'Cliquez pour retirer ce choix' : 'Cliquez pour retenir cet article'}
                                            >
                                              <Check className={`w-3 h-3 shrink-0 ${actif ? 'opacity-100 text-primary' : 'opacity-0'}`} />
                                              <span className="font-mono text-[10px]">{t.reference}</span>
                                              <span className="truncate flex-1" title={t.designation}>
                                                {t.designation}
                                              </span>
                                              {/* Ce qu'Odoo a en magasin, et ce qu'il prévoit
                                                  d'avoir une fois les réceptions attendues
                                                  entrées et les sorties réservées parties.
                                                  Le prévu ne s'affiche que s'il diffère :
                                                  répéter le même nombre n'apprend rien. */}
                                              {t.stockDispo !== undefined && (
                                                <span
                                                  className={`shrink-0 text-[10px] ${
                                                    t.stockDispo > 0 ? 'text-muted-foreground' : 'text-warning'}`}
                                                  title={`Stock Odoo : ${t.stockDispo} disponible`
                                                    + `, ${t.stockPrevu ?? t.stockDispo} prévu`}
                                                >
                                                  {t.stockDispo > 0 ? `${t.stockDispo} dispo` : 'rupture'}
                                                  {t.stockPrevu !== undefined && t.stockPrevu !== t.stockDispo
                                                    && ` · ${t.stockPrevu} prévu`}
                                                </span>
                                              )}
                                              <span className="font-semibold shrink-0">
                                                {t.contrat != null
                                                  ? formatMontant(t.contrat)
                                                  : <span className="text-warning">hors barème</span>}
                                              </span>
                                            </button>
                                            </div>
                                          );
                                        })}
                                        {(() => {
                                          const ch = choixOdoo[i];
                                          if (!ch) {
                                            return (
                                              <p className="text-[10px] text-muted-foreground">
                                                {retenu
                                                  ? 'Le catalogue local a retenu un autre article : cliquez pour lui préférer celui-ci.'
                                                  : 'Cliquez pour retenir un article. Il n’est pas dans MonCRM : la ligne partira en libre.'}
                                              </p>
                                            );
                                          }
                                          /* Retenu d'office ou à la main ? L'utilisateur doit
                                             pouvoir faire la différence : ce que l'appli a
                                             décidé seule mérite un coup d'œil, ce qu'il a
                                             choisi lui-même, non. */
                                          const dOffice = !refusOdoo.has(i)
                                            && ch.reference === props[0]?.reference;
                                          const sur = (ch.certitude ?? 1) >= CERTITUDE_ACQUISE;
                                          /* Une classe de film différente de celle
                                             demandée n'est pas une nuance : c'est un
                                             autre produit, à un autre prix. On le dit
                                             en toutes lettres plutôt que de laisser
                                             lire un avertissement générique. */
                                          if (ch.classeDemandee && ch.classe
                                              && ch.classe !== ch.classeDemandee) {
                                            return (
                                              <p className="text-[10px] text-destructive">
                                                Retenu : {ch.reference} — mais c’est du{' '}
                                                <strong>{ch.classe}</strong>, or la demande
                                                porte du <strong>{ch.classeDemandee}</strong>.
                                                Cette variante n’est pas au catalogue Odoo :
                                                vérifiez avant de chiffrer.
                                              </p>
                                            );
                                          }
                                          return (
                                            <>
                                              <p className={`text-[10px] ${dOffice && !sur ? 'text-warning' : 'text-muted-foreground'}`}>
                                                {dOffice
                                                  ? (sur
                                                      ? `Retenu d’office : ${ch.reference} — la ligne partira au devis avec ce prix.`
                                                      : `Retenu d’office : ${ch.reference}, mais la demande ne le désigne qu’en partie — vérifiez, ou cliquez-en un autre.`)
                                                  : `Retenu : ${ch.reference} — la ligne partira au devis avec ce prix.`}
                                              </p>
                                              {/* D'OÙ VIENT LE PRIX.
                                                  Un montant négocié au bordereau et un montant
                                                  reconstruit depuis la liste de prix s'affichaient
                                                  à l'identique. Sur le devis AF035816 c'est
                                                  précisément ce qui rendait l'écart indiagnosticable :
                                                  impossible de savoir si la grille avait répondu ou
                                                  si l'on regardait un prix calculé. */}
                                              {ch.source === 'contrat' ? (
                                                <p className="text-[10px] text-muted-foreground">
                                                  Prix du bordereau{ch.gabarit ? <> — ligne <code>{ch.gabarit}</code></> : null}
                                                </p>
                                              ) : ch.source === 'grille' ? (
                                                /* Le bordereau du client ne cote pas tout : le
                                                   bouchon et les fourreaux platine n'y sont pas.
                                                   La grille de SON niveau les cote, et c'est un
                                                   vrai tarif — pas un prix reconstruit. Le dire
                                                   autrement que « prix du bordereau », parce que
                                                   ce n'est pas la même source. */
                                                <p className="text-[10px] text-muted-foreground">
                                                  Prix de la grille {ch.niveauGrille || ''} — cet article
                                                  n’est pas au bordereau, son niveau le cote
                                                  {ch.gabarit ? <> (ligne <code>{ch.gabarit}</code>)</> : null}
                                                </p>
                                              ) : ch.source === 'liste' ? (
                                                <p className="text-[10px] text-warning">
                                                  Prix reconstruit depuis la liste de prix : cet article
                                                  n’est pas au bordereau du client.
                                                </p>
                                              ) : null}
                                            </>
                                          );
                                        })()}
                                      </div>
                                    );
                                  })()}
                                </div>
                              );
                            })}

                            {/* ── BRIDES — UNE PAR RAIL ─────────────────────
                                ⚠️ **LA DEMANDE DIT « AVEC BRIDES 80X40 », PAS
                                COMBIEN.** C'est au chiffrage de les compter, et
                                sur le devis AF036911 il en fallait 38 pour les
                                panneaux et 6 pour les ensembles — un oubli se
                                paie au chantier, un excès se facture au client.

                                Le compte se fait sur l'ARTICLE RETENU quand il
                                y en a un, local ou Odoo, et sur la demande à
                                défaut : c'est ce qui partira au devis.

                                Le nombre de rails se LIT dans la table du
                                catalogue (`bridesDevis.ts`), famille par
                                famille et cote par cote. Rien n'est deviné :
                                une ligne hors table est signalée et n'entre pas
                                dans le total. */}
                            {(() => {
                              /* Le plan directionnel porte ses propres
                                 fixations : la table des rails est celle de
                                 la police, elle signalerait chaque
                                 directionnel « à vérifier ». */
                              if (planKadri) return null;
                              const comptage = compterBrides(
                                (result?.lignes || []).map((l, i) => {
                                  /* Une ligne système est chiffrée par ses
                                     composants : ses panneaux y sont déjà. */
                                  if (estLigneSysteme(i) || ligneRetiree(i)) return null;
                                  const p = produitDeLigne(i);
                                  const odoo = choixOdoo[i];
                                  const texte = p
                                    ? `${p.reference} ${designationProduit(p)}`
                                    : odoo
                                      ? `${odoo.reference} ${odoo.designation}`
                                      : texteDemande(l, i);
                                  return { texte, quantite: quantiteDe(`d${i}`, l.quantite || 1) };
                                }).filter((x): x is { texte: string; quantite: number } => x !== null),
                              );
                              if (!comptage.brides && !comptage.aVerifier.length) return null;

                              return (
                                <div className="rounded-lg border border-border bg-muted/30 p-2 space-y-1.5">
                                  <div className="flex items-center justify-between">
                                    <p className="text-[11px] font-medium">Brides</p>
                                    <p className="text-[11px]">
                                      <span className="font-semibold">{comptage.brides}</span>
                                      <span className="text-muted-foreground"> — une par rail</span>
                                    </p>
                                  </div>
                                  {/* Ce compte porte sur TOUTE la demande, y
                                      compris les lignes sans ensemble de
                                      police. Ce qui part au devis, ce sont les
                                      fixations cochées ligne à ligne — mêmes
                                      rails, même table. */}
                                  <p className="text-[10px] text-muted-foreground">
                                    Compte de contrôle sur toute la demande. Ce qui part au devis,
                                    c’est la case « fixations » de chaque ensemble.
                                  </p>

                                  {comptage.lignes.length > 0 && (
                                    <div className="space-y-0.5 text-[10px] text-muted-foreground">
                                      {comptage.lignes.map((b, k) => (
                                        <div key={k} className="flex gap-2">
                                          <span className="flex-1 truncate" title={b.texte}>
                                            {b.famille}{b.cote !== '—' ? ` ${b.cote}` : ''} — {b.quantite} × {b.railsUnitaires} rail{b.railsUnitaires > 1 ? 's' : ''}
                                          </span>
                                          <span className="font-medium text-foreground">{b.brides}</span>
                                        </div>
                                      ))}
                                    </div>
                                  )}

                                  {comptage.aVerifier.length > 0 && (
                                    <div className="space-y-0.5 border-t border-border pt-1 text-[10px] text-warning">
                                      <p className="font-medium">
                                        À vérifier — {comptage.aVerifier.length} ligne(s) hors table, non comptée(s) :
                                      </p>
                                      {comptage.aVerifier.map((v, k) => (
                                        <div key={k} className="truncate" title={v.texte}>
                                          {v.famille}{v.cote ? ` ${v.cote}` : ''} — {v.raison}
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              );
                            })()}

                            {accompagnements.length > 0 && (
                              <div className="rounded-lg border border-primary/30 bg-primary/5 p-2 space-y-1">
                                <p className="text-[11px] font-medium text-primary">
                                  Ajoutés par les règles
                                </p>
                                {accompagnements.map((a, k) => {
                                  const p = produits.find(x => x.id === a.produitId);
                                  return (
                                    <div key={k} className="space-y-0.5">
                                      <div className="flex items-center gap-2 text-xs">
                                        <span className="bg-primary/15 text-primary px-1.5 py-0.5 rounded text-[10px]">
                                          accompagnement
                                        </span>
                                        <span>{p?.description || a.produitMatch}</span>
                                        {a.detail && (
                                          <span className="ml-auto text-[11px] text-muted-foreground">
                                            {a.detail}
                                          </span>
                                        )}
                                      </div>
                                      {(() => {
                                        const cle = `a${a.regleId}`;
                                        const d = prixDetail(p, a.prixImpose, quantiteDe(`a${a.regleId}`, a.quantite));
                                        const qte = quantiteDe(cle, a.quantite);
                                        const pu = prixDe(p, a.prixImpose, cle, quantiteDe(cle, a.quantite));
                                        return (
                                          <>
                                            <div className="flex items-center gap-1.5 text-[11px]">
                                              <span className="text-muted-foreground">Qté</span>
                                              <InputNombre
                                                decimales={3} value={qte}
                                                onChange={v => setQuantiteManuelle(pr => ({ ...pr, [cle]: Math.max(0, v) }))}
                                                className="h-7 w-16 text-xs"
                                              />
                                              <span className="text-muted-foreground ml-1">P.U.</span>
                                              <InputNombre
                                                decimales={2} value={pu}
                                                onChange={v => setPrixManuel(pr => ({ ...pr, [cle]: Math.max(0, v) }))}
                                                className="h-7 w-24 text-xs"
                                              />
                                              <span className="text-muted-foreground">
                                                € = <strong className="text-foreground">{formatMontant(pu * qte)}</strong>
                                              </span>
                                            </div>
                                            <div className="text-[11px] text-muted-foreground">
                                              {a.prixImpose === 0
                                                ? <span className="text-warning">règle — compris dans l'enduit</span>
                                                : d.remise
                                                  ? <>{d.remise.libelle} — <strong className="text-foreground">{(d.remise.remise * 100).toFixed(0)} %</strong> sur {formatMontant(d.remise.public)} public → <strong className="text-foreground">{formatMontant(d.remise.prix)}</strong></>
                                                  : d.source === 'absent'
                                                  ? <span className="text-destructive">prix à saisir — la fiche Odoo n’est pas tarifée</span>
                                                  : contratOdoo ? `contrat ${contratOdoo.contrat}` : 'tarif catalogue'}
                                            </div>
                                          </>
                                        );
                                      })()}
                                    </div>
                                  );
                                })}
                              </div>
                            )}

                            {/* UNE LIGNE QUE LA DEMANDE N'A PAS ÉCRITE.
                                « Pavé rustique avec la colle » : la colle
                                n'a pas de ligne à elle, et rien ne permettait
                                de l'ajouter avant de créer le devis. La ligne
                                ajoutée est une ligne de demande comme les
                                autres : son libellé se tape dans le champ, le
                                rapprochement, la recherche Odoo et le choix
                                d'article (ou de système) suivent. */}
                            <button
                              type="button"
                              onClick={ajouterLigneDemande}
                              className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed
                                         border-border py-1.5 text-xs text-muted-foreground hover:border-primary hover:text-primary"
                            >
                              <PlusCircle className="w-3.5 h-3.5" />
                              Ajouter une ligne
                            </button>

                            {(() => {
                              /* LE TOTAL COMPTE CE QUI PARTIRA AU DEVIS.
                               *
                               * Il ne regardait que l'article LOCAL : une ligne
                               * tarifée par Odoo était comptée au prix du
                               * catalogue, et une ligne SYSTÈME — qui ne retient
                               * aucun article — ne comptait pas du tout. Un
                               * chantier de résine à 3 912 € s'affichait donc à
                               * 0,00 €. */
                              const totalDemande = (result?.lignes ?? []).reduce((t, l, i) => {
                                if (ligneRetiree(i)) return t;
                                if (systemesDetectes.has(i)) return t + totalSystemeDe(i, l.quantite);
                                if (systemeDocument?.zones.has(i)) return i === premiereZone ? t + totalDocument : t;
                                const cle = `d${i}`;
                                /* Les accessoires cochés partent au devis même
                                   quand la ligne n'a retenu aucun article : ils
                                   tiennent leur prix de la grille, pas d'une
                                   fiche. Les omettre ici ferait mentir un total
                                   qui promet de compter ce qui partira. */
                                const options = totalOptionsDe(i, quantiteDe(cle, l.quantite || 1));
                                if (!choixOdoo[i] && !produitDeLigne(i)) {
                                  /* Panneau de police sans article : il part
                                     au prix de la grille, le total aussi. */
                                  const ens = ensembleDeLigne(i);
                                  const panneau = ens
                                    ? (prixManuel[cle] ?? ens.panneau.prix) * quantiteDe(cle, l.quantite || 1)
                                    : 0;
                                  return t + options + panneau;
                                }
                                return t + puDeLigne(i) * quantiteDe(cle, l.quantite || 1) + options;
                              }, 0);
                              const totalAcc = accompagnements.reduce((t, a) => {
                                const p = produits.find(x => x.id === a.produitId);
                                const cle = `a${a.regleId}`;
                                return t + prixDe(p, a.prixImpose, cle, quantiteDe(cle, a.quantite)) * quantiteDe(cle, a.quantite);
                              }, 0);
                              const total = totalDemande + totalAcc;
                              return total > 0 ? (
                                <div className="flex items-center justify-between rounded-lg bg-muted px-2 py-1.5 text-xs font-semibold">
                                  <span>TOTAL H.T.</span>
                                  <span className="text-primary">{formatMontant(total)}</span>
                                </div>
                              ) : null;
                            })()}
                          </div>
                        )}
                      </div>
                    )}
                    <Button onClick={() => showCreerDevis ? handleCreerDevis() : setShowCreerDevis(true)} className="w-full" size="sm">
                      <PlusCircle className="w-4 h-4 mr-2" />{showCreerDevis ? 'Confirmer la création' : 'Créer le devis'}
                    </Button>
                  </div>
                )}

                {/* ═══ ACTION : commande client ═══ */}
                {isCC && (
                  <div className="rounded-xl border border-success/30 bg-success/5 p-3 sm:p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-success/15 flex items-center justify-center shrink-0">
                          <PlusCircle className="w-4 h-4 text-success" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold">Créer la commande client</p>
                          <p className="text-[11px] text-muted-foreground">Enregistrer dans les ventes</p>
                        </div>
                      </div>
                      <button onClick={() => setShowCreerCC(v => !v)} className="text-xs text-success hover:underline shrink-0">{showCreerCC ? 'Masquer' : 'Configurer'}</button>
                    </div>
                    {showCreerCC && (
                      <div className="space-y-2 pt-1">
                        <div className="grid grid-cols-2 gap-2">
                          <div className="space-y-1"><Label className="text-xs">Client *</Label>
                            <Select value={creerCCClientId} onValueChange={setCreerCCClientId}>
                              <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Sélectionner…" /></SelectTrigger>
                              <SelectContent>{clients.map(c => <SelectItem key={c.id} value={c.id}>{c.societe || c.nom}</SelectItem>)}</SelectContent>
                            </Select>
                          </div>
                          {suggestionsClient(setCreerCCClientId)}
                          {rechercheOdoo('commande')}
                          <div className="space-y-1"><Label className="text-xs">N° commande *</Label><Input className="h-8 text-xs" value={creerCCNumero} onChange={e => setCreerCCNumero(e.target.value)} /></div>
                          <div className="space-y-1"><Label className="text-xs">Date *</Label><Input className="h-8 text-xs" type="date" value={creerCCDate} onChange={e => setCreerCCDate(e.target.value)} /></div>
                          <div className="space-y-1"><Label className="text-xs">Livraison prévue</Label><Input className="h-8 text-xs" type="date" value={creerCCDateLivraison} onChange={e => setCreerCCDateLivraison(e.target.value)} /></div>
                        </div>
                        <div className="space-y-1"><Label className="text-xs">Notes</Label><Input className="h-8 text-xs" value={creerCCNotes} onChange={e => setCreerCCNotes(e.target.value)} /></div>
                      </div>
                    )}
                    <Button onClick={() => showCreerCC ? handleCreerCC() : setShowCreerCC(true)} className="w-full bg-success hover:bg-success/90 text-white" size="sm">
                      <PlusCircle className="w-4 h-4 mr-2" />{showCreerCC ? 'Confirmer la création' : 'Créer la commande client'}
                    </Button>
                  </div>
                )}

                {/* ═══ Facture ═══ */}
                {/* ═══ Devis fournisseur → reprise des prix d'achat ═══ */}
                {isDevisFournisseur && (
                  <div className="rounded-xl border border-info/30 bg-info/5 p-3 sm:p-4 space-y-3">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-info/15 flex items-center justify-center shrink-0">
                        <Truck className="w-4 h-4 text-info" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold">Offre de prix reçue</p>
                        <p className="text-xs text-muted-foreground">
                          Ces prix sont ceux qu'on paie. Cochez ce qui doit être repris.
                        </p>
                      </div>
                    </div>

                    <div>
                      <Label className="text-xs">Fournisseur</Label>
                      <Select value={dfFournisseurId} onValueChange={setDfFournisseurId}>
                        <SelectTrigger className="h-9 mt-1">
                          <SelectValue placeholder="Choisir le fournisseur…" />
                        </SelectTrigger>
                        <SelectContent>
                          {fournisseurs.map(f => (
                            <SelectItem key={f.id} value={f.id}>{f.nom}{f.societe ? ` — ${f.societe}` : ''}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {!dfFournisseurId && (() => {
                        const nomLu = result ? nomDuFournisseur(result) : undefined;
                        return (
                          <div className="mt-1.5 space-y-1.5">
                            {nomLu && (
                              <p className="text-xs text-warning flex items-center gap-1">
                                <AlertTriangle className="w-3 h-3 shrink-0" />
                                « {nomLu} » n'est pas dans vos fournisseurs.
                              </p>
                            )}
                            {/* Le fichier partenaires d'Odoo en sait plus que
                                notre liste : la fiche y existe souvent déjà. */}
                            {/* Déjà CLIENT ? Un client peut aussi être
                                fournisseur : sa fiche a les coordonnées. */}
                            {(() => {
                              const vus = new Set<string>();
                              const candidats: ClientCandidatFournisseur[] = [];
                              for (const t of [nomLu, odooCible === 'fournisseur' ? odooTerme : '']) {
                                if (!t) continue;
                                for (const c of clientsPourFournisseur(t, clients)) {
                                  if (!vus.has(c.client.id)) { vus.add(c.client.id); candidats.push(c); }
                                }
                              }
                              if (!candidats.length) return null;
                              return (
                                <div className="rounded border border-primary/30 bg-primary/5 p-1.5 space-y-1">
                                  <p className="text-[11px] text-muted-foreground">
                                    Déjà client dans MonCRM ? Le créer aussi en fournisseur, avec ses coordonnées :
                                  </p>
                                  <div className="flex flex-wrap gap-1">
                                    {candidats.slice(0, 6).map(({ client: c, mots }) => (
                                      <button
                                        key={c.id}
                                        type="button"
                                        title={`retrouvé sur « ${mots.join(' ')} » — ${[c.codePostal, c.ville, c.email].filter(Boolean).join(' · ') || 'aucune coordonnée'}`}
                                        className="px-1.5 py-0.5 rounded bg-background border text-[11px] hover:bg-primary/10 text-left"
                                        onClick={() => creerFournisseurDepuisClient(c)}
                                      >
                                        <span className="font-medium">{c.societe || c.nom}</span>
                                        {c.ville && <span className="text-muted-foreground"> — {c.ville}</span>}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              );
                            })()}
                            <div className="grid grid-cols-2">{rechercheOdoo('fournisseur', nomLu)}</div>
                            {nomLu && odooCible !== 'fournisseur' && (
                              <button
                                type="button"
                                className="text-[11px] text-primary underline underline-offset-2"
                                onClick={() => creerFournisseurDepuisDocument(nomLu)}
                              >
                                Ou créer « {nomLu} » directement, sans passer par Odoo
                              </button>
                            )}
                          </div>
                        );
                      })()}
                      {/* La fiche Odoo du fournisseur ne sert qu'à lire ses codes
                          articles déjà enregistrés : on ne la devine pas. */}
                      <div className="mt-1.5 text-[11px] text-muted-foreground">
                        {dfOdooEtat === 'enCours' ? (
                          <span className="flex items-center gap-1"><Loader2 className="w-3 h-3 animate-spin" />Lecture d'Odoo…</span>
                        ) : dfOdooEtat ? (
                          <span className="text-warning">Odoo n'a pas répondu ({dfOdooEtat}) : seul le catalogue MonCRM est rapproché.</span>
                        ) : dfOdoo?.partenaire ? (
                          <>Fiche Odoo du fournisseur : <span className="text-foreground">{dfOdoo.partenaire.nom}</span> (#{dfOdoo.partenaire.id})</>
                        ) : dfOdoo?.ambigus.length ? (
                          <div className="space-y-0.5">
                            <p>Plusieurs fiches Odoo portent ce nom — laquelle ?</p>
                            <div className="flex flex-wrap gap-1">
                              {dfOdoo.ambigus.map(a => (
                                <button
                                  key={a.id} type="button"
                                  className="px-1.5 py-0.5 rounded bg-background border hover:bg-primary/10"
                                  onClick={() => setDfOdooPartenaire(a.id)}
                                >{a.nom}{a.ville ? ` — ${a.ville}` : ''}</button>
                              ))}
                            </div>
                          </div>
                        ) : dfOdoo ? (
                          <>Fournisseur absent du fichier Odoo : les articles sont rapprochés par leur référence et leurs mots.</>
                        ) : null}
                      </div>
                      <datalist id="df-categories">
                        {categoriesCatalogue.map(c => <option key={c} value={c} />)}
                      </datalist>
                      <datalist id="df-unites">
                        {['u', 'kg', 'm²', 'ml', 'l', 'lot', 'rouleau', 'forfait'].map(u => <option key={u} value={u} />)}
                      </datalist>
                    </div>

                    {coefsDoc.length > 0 && (
                      <p className="text-xs rounded-lg border border-info/30 bg-info/5 px-2 py-1.5">
                        <span className="font-medium text-info">Tarif de revente conseillé lu sur le devis : </span>
                        {coefsDoc.map(c => `${c.libelle} × ${String(c.coef).replace('.', ',')}`).join(' · ')}
                        <span className="text-muted-foreground"> — appliqué au prix d'achat de chaque article créé.</span>
                      </p>
                    )}

                    {!dfFournisseurId ? (
                      <p className="text-xs text-muted-foreground">
                        Le fournisseur décide de quelle fiche de prix il s'agit : rien ne peut
                        être proposé avant qu'il soit choisi.
                      </p>
                    ) : (
                      <div className="overflow-x-auto -mx-1">
                        <table className="w-full text-xs">
                          <thead>
                            <tr className="text-muted-foreground border-b">
                              <th className="text-left font-medium py-1.5 px-1">Ligne du document</th>
                              <th className="text-right font-medium py-1.5 px-1 whitespace-nowrap" title="Prix conseillé (brut avant remise) et remise lus sur le document">Conseillé</th>
                              <th className="text-right font-medium py-1.5 px-1 whitespace-nowrap" title="Prix unitaire NET : le prix d'achat">Prix net</th>
                              <th className="text-right font-medium py-1.5 px-1 w-28 hidden sm:table-cell">Aujourd'hui</th>
                              <th className="text-center font-medium py-1.5 px-1 w-20">Fiche fourn.</th>
                              <th className="text-center font-medium py-1.5 px-1 w-20" title="Le prix net devient le prix d'achat de l'article">Prix achat</th>
                              <th className="text-center font-medium py-1.5 px-1 w-20" title="Le prix conseillé devient le prix public de l'article">Prix public</th>
                            </tr>
                          </thead>
                          <tbody>
                            {(result?.lignes ?? []).map((l, i) => {
                              const prop = propositionsFournisseur.get(i);
                              const article = prop?.produit;
                              const prix = dfPrixDeLigne(i);
                              const ecart = prop?.ecartLien ?? prop?.ecartArticle;
                              const referenceActuelle = prop?.prixLien ?? prop?.prixArticle;
                              const applicable = !!article && prix != null;
                              /* La vente d'un article EXISTANT : prix actuels, prix au
                                 kilo, et le revendeur recalculé au coefficient. */
                              const venteExistant = article && !dfCreer[i] && prix != null ? (() => {
                                const achat = prixConditionnement(prix, article, { designation: l.description, quantite: l.quantite, unite: l.unite });
                                const coefRev = coefRevDeLigne(i);
                                const nouveau = prixVenteParCoef({ prixAchat: achat, prixHT: article.prixHT, coeffRevendeur: coefRev });
                                return { achat, coefRev, nouveau, poids: poidsUnitaireDe(article) };
                              })() : null;
                              const kgDe = (v: number | undefined, poids: number | null | undefined) => {
                                const k = prixAuKg(v, poids);
                                return k != null ? <span className="text-muted-foreground"> ({formatMontant(k)}/kg)</span> : null;
                              };

                              return (
                                <Fragment key={i}>
                                <tr className={`align-top ${venteExistant ? '' : 'border-b border-border/50'}`}>
                                  <td className="py-1.5 px-1 min-w-[260px]">
                                    {/* La ligne telle que lue, corrigeable : une lecture
                                        fautive ne doit pas obliger à relancer l'analyse. */}
                                    <div className="flex flex-wrap items-center gap-1">
                                      <span className="text-[10px] text-muted-foreground tabular-nums w-4">{i + 1}.</span>
                                      <ChampLigne
                                        className="w-24 font-mono" placeholder="Réf. fourn."
                                        valeur={l.reference || ''}
                                        onValider={v => corrigerLigneDf(i, { reference: v.trim() })}
                                      />
                                      <ChampLigne
                                        className="flex-1 min-w-[140px] font-medium" placeholder="Désignation"
                                        valeur={l.description || ''}
                                        onValider={v => corrigerLigneDf(i, { description: v })}
                                      />
                                      <ChampLigne
                                        className="w-14 text-right tabular-nums" placeholder="Qté" nombre
                                        valeur={l.quantite != null ? String(l.quantite) : ''}
                                        onValider={v => {
                                          const q = parseFloat(v.replace(',', '.'));
                                          corrigerLigneDf(i, { quantite: isNaN(q) ? 0 : q });
                                        }}
                                      />
                                      <span className="text-[10px] text-muted-foreground">{uniteArticle(l.unite) || l.unite || 'u'}</span>
                                    </div>
                                    {blocKit(i, l)}
                                    {article ? (
                                      <div className="mt-1 space-y-1">
                                        <div className={dfCreer[i] ? 'opacity-50' : ''}>
                                          <ProduitCombobox
                                            produits={produits}
                                            suggestions={candidatsPour(i)}
                                            value={article.id}
                                            onSelect={(id) => {
                                              dfTouche.current = true;
                                              setDfCreer(prev => ({ ...prev, [i]: false }));
                                              setChoixProduit(prev => ({ ...prev, [i]: id }));
                                            }}
                                          />
                                        </div>
                                        {ecartDouteux(ecart) && !dfCreer[i] && (
                                          <p className="text-warning flex items-center gap-1">
                                            <AlertTriangle className="w-3 h-3 shrink-0" />
                                            Écart de {ecart! > 0 ? '+' : ''}{Math.round(ecart!)} % avec le prix connu : est-ce bien cet article ?
                                          </p>
                                        )}
                                        {/* Le rapprochement peut se tromper d'article : on doit
                                            alors pouvoir créer le bon, sans toucher à l'autre. */}
                                        <label className="flex items-center gap-1.5 cursor-pointer">
                                          <input
                                            type="checkbox"
                                            className="rounded"
                                            checked={!!dfCreer[i]}
                                            onChange={e => {
                                              dfTouche.current = true;
                                              const oui = e.target.checked;
                                              setDfCreer(prev => ({ ...prev, [i]: oui }));
                                              setDfVersLien(prev => ({ ...prev, [i]: oui }));
                                              setDfVersArticle(prev => ({ ...prev, [i]: false }));
                                              setDfVersPublic(prev => ({ ...prev, [i]: false }));
                                            }}
                                          />
                                          <span>Ce n'est pas cet article : créer un nouvel article dans MonCRM</span>
                                        </label>
                                        {dfCreer[i] && comparablesAchat(i)}
                                        {dfCreer[i] && ficheArticleAchat(i)}
                                        {blocOdooAchat(i)}
                                      </div>
                                    ) : (
                                      <div className="mt-1 space-y-1">
                                        <p className="text-destructive">
                                          Absent du catalogue — créez-le ci-dessous, ou choisissez un article existant.
                                        </p>
                                        <ProduitCombobox
                                          produits={produits}
                                          suggestions={candidatsPour(i)}
                                          value=""
                                          onSelect={(id) => {
                                            dfTouche.current = true;
                                            setChoixProduit(prev => ({ ...prev, [i]: id }));
                                            setDfCreer(prev => ({ ...prev, [i]: false }));
                                            setDfVersLien(prev => ({ ...prev, [i]: true }));
                                          }}
                                        />
                                        {comparablesAchat(i)}
                                        <label className="flex items-center gap-1.5 cursor-pointer">
                                          <input
                                            type="checkbox"
                                            className="rounded"
                                            checked={!!dfCreer[i]}
                                            onChange={e => {
                                              dfTouche.current = true;
                                              setDfCreer(prev => ({ ...prev, [i]: e.target.checked }));
                                              setDfVersLien(prev => ({ ...prev, [i]: e.target.checked }));
                                            }}
                                          />
                                          <span>Créer l'article dans MonCRM</span>
                                          {estFraisAnnexe(l) && !dfCreer[i] && (
                                            <span className="text-muted-foreground">(ligne de frais : non proposée d'office)</span>
                                          )}
                                        </label>
                                        {dfCreer[i] && ficheArticleAchat(i)}
                                        {blocOdooAchat(i)}
                                      </div>
                                    )}
                                  </td>

                                  <td className="py-1.5 px-1 text-right tabular-nums space-y-1">
                                    <ChampLigne
                                      className="ml-auto text-right tabular-nums" placeholder="—" nombre ajuste
                                      valeur={l.prixConseille != null ? String(l.prixConseille) : ''}
                                      onValider={v => {
                                        const p = parseFloat(v.replace(',', '.'));
                                        corrigerLigneDf(i, { prixConseille: isNaN(p) || p <= 0 ? undefined : p });
                                      }}
                                    />
                                    {l.remise != null && <div className="text-muted-foreground">− {l.remise} %</div>}
                                  </td>

                                  <td className="py-1.5 px-1 text-right">
                                    {/* La cellule suit le chiffre : « 1180,57 » se lisait « 1180,5 ». */}
                                    <Input
                                      type="number"
                                      step="0.01"
                                      style={{ width: `${Math.max(8, String(prix ?? '').length + 5)}ch` }}
                                      className="ml-auto h-7 text-xs text-right tabular-nums"
                                      value={prix ?? ''}
                                      onChange={e => {
                                        dfTouche.current = true;
                                        const v = parseFloat(e.target.value);
                                        setDfPrix(prev => ({ ...prev, [i]: isNaN(v) ? 0 : v }));
                                      }}
                                    />
                                  </td>

                                  <td className="py-1.5 px-1 text-right tabular-nums hidden sm:table-cell">
                                    {dfCreer[i] ? (
                                      <span className="text-muted-foreground">nouvel article</span>
                                    ) : referenceActuelle != null ? (
                                      <>
                                        <div>{formatMontant(referenceActuelle)}</div>
                                        {ecart != null && Math.abs(ecart) >= 0.5 && (
                                          <div className={ecart > 0 ? 'text-destructive' : 'text-success'}>
                                            {ecart > 0 ? '+' : ''}{ecart.toFixed(1)} %
                                          </div>
                                        )}
                                        {prop?.action === 'inchange' && (
                                          <div className="text-muted-foreground">inchangé</div>
                                        )}
                                      </>
                                    ) : (
                                      <span className="text-muted-foreground">
                                        {article ? 'jamais acheté ici' : '—'}
                                      </span>
                                    )}
                                  </td>

                                  <td className="py-1.5 px-1 text-center">
                                    <input
                                      type="checkbox"
                                      className="rounded"
                                      disabled={!applicable && !dfCreer[i]}
                                      checked={!!dfVersLien[i]}
                                      onChange={e => {
                                        dfTouche.current = true;
                                        setDfVersLien(prev => ({ ...prev, [i]: e.target.checked }));
                                      }}
                                    />
                                  </td>

                                  <td className="py-1.5 px-1 text-center">
                                    <input
                                      type="checkbox"
                                      className="rounded"
                                      disabled={!applicable && !dfCreer[i]}
                                      checked={!!dfVersArticle[i]}
                                      onChange={e => {
                                        dfTouche.current = true;
                                        setDfVersArticle(prev => ({ ...prev, [i]: e.target.checked }));
                                      }}
                                    />
                                  </td>

                                  <td className="py-1.5 px-1 text-center">
                                    {/* Un article créé prend le prix conseillé par sa fiche ;
                                        un article existant, seulement sur demande. */}
                                    {article && !dfCreer[i] && l.prixConseille != null ? (
                                      <label className="flex flex-col items-center gap-0.5 cursor-pointer">
                                        <input
                                          type="checkbox"
                                          className="rounded"
                                          checked={!!dfVersPublic[i]}
                                          onChange={e => {
                                            dfTouche.current = true;
                                            setDfVersPublic(prev => ({ ...prev, [i]: e.target.checked }));
                                          }}
                                        />
                                        <span className="text-[10px] text-muted-foreground tabular-nums" title="Prix public actuel">
                                          {article.prixHT > 0 ? formatMontant(article.prixHT) : 'aucun'}
                                        </span>
                                      </label>
                                    ) : dfCreer[i] && l.prixConseille != null ? (
                                      <span className="text-[10px] text-muted-foreground">par la fiche</span>
                                    ) : <span className="text-muted-foreground">—</span>}
                                  </td>
                                </tr>
                                {venteExistant && article && (
                                  <tr className="border-b border-border/50">
                                    <td colSpan={7} className="pb-2 px-1">
                                      <div className="rounded border border-border bg-background/60 px-2 py-1 text-[11px] flex flex-wrap items-center gap-x-4 gap-y-1 tabular-nums">
                                        <span>
                                          <span className="text-muted-foreground">Achat </span>
                                          {formatMontant(venteExistant.achat)}{kgDe(venteExistant.achat, venteExistant.poids)}
                                        </span>
                                        <span>
                                          <span className="text-muted-foreground">Public actuel </span>
                                          {article.prixHT > 0 ? <>{formatMontant(article.prixHT)}{kgDe(article.prixHT, venteExistant.poids)}</> : 'aucun'}
                                        </span>
                                        <span>
                                          <span className="text-muted-foreground">Revendeur actuel </span>
                                          {article.prixRevendeur > 0 ? <>{formatMontant(article.prixRevendeur)}{kgDe(article.prixRevendeur, venteExistant.poids)}</> : 'aucun'}
                                        </span>
                                        <label className="flex items-center gap-1 cursor-pointer">
                                          <input
                                            type="checkbox" className="rounded"
                                            checked={!!dfVersRevendeur[i]}
                                            onChange={e => {
                                              dfTouche.current = true;
                                              setDfVersRevendeur(prev => ({ ...prev, [i]: e.target.checked }));
                                            }}
                                          />
                                          <span className="text-muted-foreground">Nouveau revendeur = achat ×</span>
                                        </label>
                                        <Input
                                          className="h-6 w-14 text-[11px] text-right tabular-nums" inputMode="decimal"
                                          title="Coefficient revendeur sur le prix d'achat"
                                          value={dfCoefRev[i] ?? String(venteExistant.coefRev).replace('.', ',')}
                                          onChange={e => {
                                            dfTouche.current = true;
                                            setDfCoefRev(prev => ({ ...prev, [i]: e.target.value }));
                                          }}
                                        />
                                        <span className="font-medium">
                                          = {formatMontant(venteExistant.nouveau.prixRevendeur)}{kgDe(venteExistant.nouveau.prixRevendeur, venteExistant.poids)}
                                        </span>
                                        {article.prixHT > 0 && venteExistant.nouveau.prixRevendeur >= article.prixHT && (
                                          <span className="text-warning">au-dessus du public</span>
                                        )}
                                      </div>
                                    </td>
                                  </tr>
                                )}
                                </Fragment>
                              );
                            })}
                          </tbody>
                        </table>
                        {!(result?.lignes?.length) && (
                          <p className="mt-2 px-1 text-xs text-warning flex items-start gap-1">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                            Aucune ligne lue sur le document. Vérifiez la pièce analysée
                            (« Voir le document ») ou saisissez les lignes à la main.
                          </p>
                        )}
                        <Button
                          type="button" variant="outline" size="sm" className="mt-2 h-7 text-xs"
                          onClick={ajouterLigneDf}
                        >
                          <PlusCircle className="w-3.5 h-3.5 mr-1" />Ajouter une ligne
                        </Button>
                      </div>
                    )}

                    <p className="text-[11px] text-muted-foreground leading-relaxed">
                      <strong>Fiche fournisseur</strong> : le prix de ce fournisseur pour cet
                      article, sans effet sur les devis. <strong>Prix achat</strong> : le prix NET
                      devient le prix d'achat de l'article, qui commande toutes les marges de
                      l'application. <strong>Prix public</strong> : le prix CONSEILLÉ du fournisseur
                      devient le prix public (le revendeur suit la remise de l'article). Les deux
                      sont datés — le plus récent l'emporte — et leur historique est conservé dans
                      l'onglet « Prix » du produit.
                    </p>

                    <div className="flex items-center gap-2">
                      <Button
                        onClick={() => void handleAppliquerPrixAchat()}
                        disabled={dfEnCours || !dfFournisseurId}
                        className="flex-1"
                      >
                        {dfEnCours
                          ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Enregistrement…</>
                          : <><Check className="w-4 h-4 mr-2" />Enregistrer le devis et appliquer</>}
                      </Button>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      Le devis est conservé dans Achat → Devis Fournisseurs, même si aucun prix
                      n'est appliqué.
                    </p>
                  </div>
                )}

                {isFact && (
                  <div className="rounded-xl border border-border bg-muted/30 p-4 flex items-start gap-3">
                    <div className="w-7 h-7 rounded-lg bg-muted flex items-center justify-center shrink-0">
                      <Receipt className="w-4 h-4 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold mb-0.5">Facture détectée</p>
                      <p className="text-xs text-muted-foreground">Rapprochez-la manuellement de la commande correspondante dans le CRM.</p>
                    </div>
                  </div>
                )}

                {/* ═══ Devis concurrent → relevé de prix pour la veille ═══ */}
                {isDevisConcurrent && result && (
                  <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 sm:p-4 space-y-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">Devis ou tarif d'un concurrent</p>
                      <p className="text-xs text-muted-foreground">
                        Ces prix ne sont ni les nôtres ni ceux d'un fournisseur : ils sont enregistrés
                        dans la veille concurrence. Corrigez-les si besoin, décochez ce qu'il ne faut pas garder.
                      </p>
                    </div>

                    <div>
                      <Label className="text-xs">Concurrent</Label>
                      <Select
                        value={dcConcurrentId || concurrentPressenti?.id || (result.nomPartenaire ? '__nouveau' : '')}
                        onValueChange={setDcConcurrentId}
                      >
                        <SelectTrigger className="h-9 mt-1"><SelectValue placeholder="Choisir le concurrent…" /></SelectTrigger>
                        <SelectContent>
                          {concurrentsVeille.map(c => <SelectItem key={c.id} value={c.id}>{c.nom}</SelectItem>)}
                          <SelectItem value="__nouveau">+ Nouveau concurrent</SelectItem>
                        </SelectContent>
                      </Select>
                      {(dcConcurrentId === '__nouveau' || (!dcConcurrentId && !concurrentPressenti)) && (
                        <Input
                          className="h-8 text-xs mt-2" placeholder="Nom du concurrent"
                          value={dcNom || result.nomPartenaire || ''}
                          onChange={e => setDcNom(e.target.value)}
                        />
                      )}
                    </div>

                    <div>
                      <Label className="text-xs">Client chez qui ce prix a été rencontré</Label>
                      <Select value={dcClientId} onValueChange={setDcClientId}>
                        <SelectTrigger className="h-9 mt-1"><SelectValue placeholder="Aucun client (facultatif)…" /></SelectTrigger>
                        <SelectContent>
                          {clients.map(c => <SelectItem key={c.id} value={c.id}>{c.societe || c.nom}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      {suggestionsClient(setDcClientId)}
                      {!dcNouveauClient ? (
                        <button
                          type="button"
                          onClick={() => setDcNouveauClient(true)}
                          className="mt-1.5 inline-flex items-center gap-1 text-xs text-primary hover:underline"
                        ><PlusCircle className="w-3.5 h-3.5" />Créer un client</button>
                      ) : (
                        <div className="mt-2 rounded-lg border border-border bg-background/60 p-2 space-y-2">
                          <div className="grid grid-cols-2 gap-2">
                            <Input className="h-8 text-xs" placeholder="Société / nom *" value={dcNouveauSociete}
                              onChange={e => setDcNouveauSociete(e.target.value)} />
                            <Input className="h-8 text-xs" placeholder="E-mail" value={dcNouveauEmail}
                              onChange={e => setDcNouveauEmail(e.target.value)} />
                          </div>
                          <div className="flex gap-2">
                            <Button size="sm" className="h-7 text-xs" onClick={handleCreerClientConcurrent}>Créer et choisir</Button>
                            <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => setDcNouveauClient(false)}>Annuler</Button>
                          </div>
                        </div>
                      )}
                      <p className="text-[11px] text-muted-foreground mt-1.5">
                        {dcClientId
                          ? 'Les articles se cherchent aussi dans Odoo, tarifés pour ce client.'
                          : 'Choisissez un client pour chercher aussi les articles dans Odoo.'}
                      </p>
                    </div>

                    <div className="space-y-2.5">
                      {result.lignes.map((l, i) => {
                        const article = produitDeLigne(i);
                        const equiv = equivalentsPour(`${l.reference || ''} ${l.description || ''}`, indexEquiv);
                        return (
                          <div key={i} className="space-y-1">
                            <div className="flex items-center gap-2 text-xs">
                              <Checkbox
                                checked={!dcExclues[i]}
                                onCheckedChange={v => setDcExclues(prev => ({ ...prev, [i]: !v }))}
                              />
                              <span className="flex-1 min-w-0 truncate" title={l.description}>
                                {l.reference ? <span className="font-mono text-muted-foreground mr-1.5">{l.reference}</span> : null}
                                {l.description}
                              </span>
                              <span className="text-muted-foreground shrink-0">× {l.quantite}{l.unite ? ` ${l.unite}` : ''}</span>
                              <Input
                                className="h-7 w-24 text-xs text-right"
                                inputMode="decimal"
                                value={dcPrix[i] ?? (l.prixUnitaireHT != null ? String(l.prixUnitaireHT) : '')}
                                onChange={e => setDcPrix(prev => ({ ...prev, [i]: e.target.value }))}
                                placeholder="Prix HT"
                              />
                              {l.unite && <span className="text-muted-foreground shrink-0">€/{l.unite.toLowerCase()}</span>}
                            </div>
                            {/* Notre article équivalent : c'est lui qui permet de comparer
                                notre prix au leur dans le chiffrage (useVeilleParProduit). */}
                            <div className="pl-6">
                              {equiv && equiv.articles.length > 0 && (
                                <div className="mb-1 rounded border border-rose-300/60 bg-background p-1 space-y-0.5">
                                  <p className="text-[10px] font-medium text-rose-600">
                                    Équivalents ISOMARK / ISOFLOOR — {equiv.famille}
                                  </p>
                                  {equiv.articles.map(p => {
                                    const actif = article?.id === p.id;
                                    /* Leur prix est un NET applicateur : on le compare à NOTRE
                                       tarif net applicateur ISOMARK, dans la même unité. */
                                    const app = applicateurPour(p);
                                    const leur = Number((dcPrix[i] ?? String(l.prixUnitaireHT ?? '')).replace(',', '.'));
                                    const ecart = app && uniteComparable(l.unite) === app.unite && Number.isFinite(leur)
                                      ? ecartPrix(app.prixUnite, leur) : undefined;
                                    return (
                                      <button
                                        key={p.id}
                                        type="button"
                                        title={actif ? 'Article retenu' : 'Retenir cet article comme équivalent'}
                                        onClick={() => setChoixProduit(prev => ({ ...prev, [i]: p.id }))}
                                        className={`flex w-full items-baseline gap-2 text-[11px] rounded px-1 py-0.5 text-left ${
                                          actif ? 'bg-rose-100 ring-1 ring-rose-400 dark:bg-rose-950' : 'hover:bg-rose-50 dark:hover:bg-rose-950/40'}`}
                                      >
                                        <Check className={`w-3 h-3 shrink-0 ${actif ? 'text-rose-600' : 'opacity-0'}`} />
                                        <span className="font-mono text-[10px]">{p.reference}</span>
                                        <span className="truncate flex-1" title={designationProduit(p)}>{designationProduit(p)}</span>
                                        {app ? (
                                          <span
                                            className="shrink-0 tabular-nums text-muted-foreground"
                                            title={`${app.nom} — ${app.conditionnement} ${app.prixConditionnement.toFixed(2)} € net (${app.source})`}
                                          >
                                            applicateur <span className="font-medium text-foreground">{app.prixUnite.toFixed(2).replace('.', ',')} €/{app.unite}</span>
                                            <span className="text-[10px]"> ({app.conditionnement} {app.prixConditionnement.toFixed(2).replace('.', ',')} €)</span>
                                          </span>
                                        ) : (
                                          <span className="shrink-0 text-[10px] italic text-muted-foreground" title="Absent du tarif net applicateur ISOMARK du 15/07/2026 : aucun prix n'est supposé.">
                                            hors tarif applicateur
                                          </span>
                                        )}
                                        {ecart != null && (
                                          <span
                                            className={`shrink-0 w-12 text-right tabular-nums font-medium ${ecart > 0 ? 'text-destructive' : 'text-emerald-600'}`}
                                            title={ecart > 0 ? 'Nous sommes plus chers que leur prix net' : 'Nous sommes moins chers que leur prix net'}
                                          >
                                            {ecart > 0 ? '+' : ''}{Math.round(ecart * 100)} %
                                          </span>
                                        )}
                                      </button>
                                    );
                                  })}
                                </div>
                              )}
                              <ProduitCombobox
                                produits={produits}
                                suggestions={equiv?.articles.length
                                  ? [...equiv.articles, ...candidatsPour(i).filter(c => !equiv.articles.some(a => a.id === c.id))]
                                  : candidatsPour(i)}
                                value={article?.id ?? ''}
                                onSelect={(id) => setChoixProduit(prev => ({ ...prev, [i]: id }))}
                              />
                              {(() => {
                                /* Odoo : la référence exacte d'abord, puis la recherche par mots,
                                   avec le même contrôle de famille que l'écran des devis. */
                                const brute = String(l.reference || '').trim().toUpperCase();
                                const exacte = brute ? fichesOdoo[brute] : undefined;
                                const props = [
                                  ...(exacte ? [exacte] : []),
                                  ...(trouvaillesOdoo[texteRechercheOdoo(l, i)] || [])
                                    .filter(t => t.reference !== exacte?.reference
                                      && memeFamille(texteDemande(l, i), `${t.reference} ${t.designation || ''}`)),
                                ].slice(0, 4);
                                const choisi = choixOdoo[i];
                                return (
                                  <>
                                    {props.length > 0 && (
                                      <div className="mt-1 rounded border border-primary/30 bg-primary/5 p-1 space-y-0.5">
                                        <p className="text-[10px] font-medium text-primary">Trouvé dans Odoo</p>
                                        {props.map(t => {
                                          const actif = choisi?.reference === t.reference;
                                          return (
                                            <button
                                              key={t.reference}
                                              type="button"
                                              title={actif ? 'Cliquez pour retirer ce choix' : 'Cliquez pour retenir cet article'}
                                              onClick={() => {
                                                odooDOfficeRef.current.delete(i);
                                                setChoixOdoo(prev => {
                                                  const n = { ...prev };
                                                  if (actif) delete n[i]; else n[i] = t;
                                                  return n;
                                                });
                                                setRefusOdoo(prev => {
                                                  const n = new Set(prev);
                                                  if (actif) n.add(i); else n.delete(i);
                                                  return n;
                                                });
                                              }}
                                              className={`flex w-full items-baseline gap-2 text-[11px] rounded px-1 py-0.5 text-left ${
                                                actif ? 'bg-primary/20 ring-1 ring-primary' : 'hover:bg-primary/10'}`}
                                            >
                                              <Check className={`w-3 h-3 shrink-0 ${actif ? 'text-primary' : 'opacity-0'}`} />
                                              <span className="font-mono text-[10px]">{t.reference}</span>
                                              <span className="truncate flex-1" title={t.designation}>{t.designation}</span>
                                            </button>
                                          );
                                        })}
                                      </div>
                                    )}
                                    {!article && !choisi && (
                                      <p className="text-[11px] text-muted-foreground mt-0.5">
                                        Aucun article rapproché : le prix sera enregistré sans équivalent ISOSIGN.
                                      </p>
                                    )}
                                  </>
                                );
                              })()}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {documentAnalyse && (
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <Checkbox
                          id="dc-joindre"
                          checked={dcJoindre || dcDocClasse}
                          disabled={dcDocClasse}
                          onCheckedChange={v => setDcJoindre(!!v)}
                        />
                        <label htmlFor="dc-joindre" className="flex-1 min-w-0 truncate cursor-pointer">
                          {dcDocClasse
                            ? <>« {documentAnalyse.name} » est classé sur la fiche du concurrent (onglet Documents)</>
                            : <>Classer « {documentAnalyse.name} » sur la fiche du concurrent</>}
                        </label>
                        {!dcDocClasse && (
                          <Button variant="outline" size="sm" className="h-7 text-xs" disabled={dcEnCours} onClick={handleClasserDocumentSeul}>
                            Classer le document seul
                          </Button>
                        )}
                      </div>
                    )}

                    <Button onClick={handleEnregistrerDevisConcurrent} disabled={dcEnCours} className="w-full" size="sm">
                      {dcEnCours ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <PlusCircle className="w-4 h-4 mr-2" />}
                      Enregistrer les prix concurrent{dcJoindre && documentAnalyse && !dcDocClasse ? ' et classer le document' : ''}
                    </Button>
                  </div>
                )}

                {/* ═══ Autre document → import contact inline ═══ */}
                {isAutre && !contactToSave && (
                  <div className="rounded-xl border border-primary/30 bg-primary/5 p-3 sm:p-4 space-y-3">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-primary/15 flex items-center justify-center shrink-0">
                        <Mail className="w-4 h-4 text-primary" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold">Importer le contact</p>
                        <p className="text-[11px] text-muted-foreground">L'IA extrait les coordonnées depuis le texte</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button className="flex-1" size="sm" disabled={extractingContact}
                        onClick={() => handleExtractContact('client')}>
                        {extractingContact && contactSaveType === 'client'
                          ? <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          : <Users className="w-4 h-4 mr-2" />}
                        Créer client
                      </Button>
                      <Button variant="outline" className="flex-1" size="sm" disabled={extractingContact}
                        onClick={() => handleExtractContact('fournisseur')}>
                        {extractingContact && contactSaveType === 'fournisseur'
                          ? <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          : <Truck className="w-4 h-4 mr-2" />}
                        Créer fournisseur
                      </Button>
                    </div>
                  </div>
                )}

                {/* ═══ Indicateur chargement extraction contact ═══ */}
                {extractingContact && !isAutre && !contactCible && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
                    <Loader2 className="w-4 h-4 animate-spin text-primary" />
                    Extraction des coordonnées en cours…
                  </div>
                )}

                {/* ═══ Formulaire contact extrait ═══ */}
                {contactToSave && !contactCible && (
                  <div className="rounded-xl border border-primary/30 bg-primary/5 p-3 sm:p-4 space-y-3">
                    <div className="flex items-center gap-2 mb-1">
                      <Sparkles className="w-4 h-4 text-primary shrink-0" />
                      <p className="text-sm font-semibold text-primary">
                        Coordonnées extraites — vérifiez et corrigez
                      </p>
                    </div>
                    {champsContact()}
                    <div className="flex gap-2 pt-1">
                      <Button variant="outline" size="sm" onClick={() => setContactToSave(null)}>
                        ← Retour
                      </Button>
                      <Button size="sm" className="flex-1"
                        onClick={() => handleContactExtracted(contactToSave)}>
                        <CheckCircle2 className="w-4 h-4 mr-2" />
                        Créer le {contactSaveType}
                      </Button>
                    </div>
                  </div>
                )}

                </>)}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <TransportFournisseurDialog fournisseurId={ficheTransportId} onClose={() => setFicheTransportId(null)} />
      {matchedCF && (
        <ReceptionCommandeDialog
          open={receptionOpen}
          onOpenChange={setReceptionOpen}
          commande={matchedCF}
          fournisseur={fournisseurMatch}
          initialQuantitesRecues={result ? buildQuantitesRecues() : undefined}
          initialDateLivraison={result?.dateLivraisonPrevue ?? undefined}
          onConfirm={handleReception}
        />
      )}

    </>
  );
}
