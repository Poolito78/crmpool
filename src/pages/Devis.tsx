import { prochainNumero, prochainNumeroDevis } from '@/lib/numeroDevis';
import { kitsParGroupe, kitsEnHtml } from '@/lib/kitsMiseEnOeuvre';
import { contenantsCouche, TITRE_CONTENANTS_COUCHE } from '@/lib/contenantsCouche';
import { useSocietes } from '@/hooks/useSocietes';
import { societeDuDocument } from '@/lib/societes';
import SocieteDocumentDialog from '@/components/SocieteDocumentDialog';
import { useState, useEffect, useRef, useCallback, useMemo, Fragment, type ReactNode } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useCRM } from '@/lib/StoreContext';
import { designationProduit, poidsDeLaFiche, generateId, calculerTotalDevis, calculerTotalLigne, totalPourMemoire, calculerFraisPort, calculerFraisPortBareme, BAREMES_TRANSPORT, getStandardBareme, formatMontant, formatDate, formatDateISO, getPrixPourQuantite, forfaitCommandeLigne, couvertureM2, consoPourSurface, consoFiche, libelleSurface, uniteDeLigne, surfaceDeLigne, consoDeLigne, changerUniteDevis, type UniteSurface, useCrmActions, RAISON_ARCHIVE, TYPE_CRM_ACTION, STATUT_CRM_ACTION, type Devis as DevisType, type DevisOdooLie, type LigneDevis, type TransporteurType, type CommandeClient, type FactureClient, type Produit, type RaisonArchive, type ConcurrentProduit } from '@/lib/store';
import { Building2, MoveHorizontal, Plus, Search, Eye, EyeOff, Trash2, FileText, Pencil, Copy, ExternalLink, Download, User, Mail, ShoppingCart, ArrowUp, ArrowDown, Package, Bot, MessageSquare, StickyNote, Paperclip, Receipt, Undo2, FolderPlus, GripVertical, Layers, Send, TrendingUp, Zap, Archive, CalendarClock, RotateCcw, MapPin, LayoutList, Table2, BarChart3, Filter, ChevronUp, ChevronDown, ChevronRight, ChevronsUpDown, RefreshCw, X as XIcon, Settings, Check, Mic, MicOff, BellRing, Phone, HardHat, FilePlus } from 'lucide-react';
import { demandeDepuisLigne, memoriserDemandeFiche, prendreLiaison, lierLigneAuProduit } from '@/lib/ficheDepuisLigne';
import { genererScriptOdoo, promptOdooPartnerName, getOdooPartnerId, setOdooPartnerId, buildOdooPayload, envoyerVersOdoo, coutChantier, coutChantierLigne, coutChantierParGroupe, lignesResineConsommee, type OdooPayload } from '@/lib/odooSync';
import { dimensionTeinte, teinteDeReference } from '@/lib/referenceTeinte';
import { delaiDeTeinte } from '@/lib/nuancierFlowcrete';
import { motsRechercheOdoo, classerClientsOdoo, natureFicheOdoo, type CandidatOdoo } from '@/lib/clientOdoo';
import { compterBrides } from '@/lib/bridesDevis';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { NIVEAUX_TARIF, LIBELLE_NIVEAU, estNiveauTarif, prixAuNiveau, type NiveauTarif, type GrilleTarif } from '@/lib/grilleTarif';
import { prixGamme } from '@/lib/remiseGammes';
import { prixClientDeProduit, useMemoirePrix } from '@/lib/memoirePrix';
import { chargerFichiersDevis, copierFichiersDevis, type FichierDevis } from '@/lib/piecesJointesDevis';
import DocumentsDevis from '@/components/DocumentsDevis';
import { chargerGrille } from '@/lib/grilleTarif.charger';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuCheckboxItem } from '@/components/ui/dropdown-menu';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import CorrectionsAgentEncart from '@/components/CorrectionsAgentEncart';
import { souvenirsAEcrire, type ChiffrageAnalyse } from '@/lib/correctionsDevis';
import { retenirArticle, souvenirDe } from '@/lib/memoireArticles';
import { exportToExcel } from '@/lib/exportExcel';
import { logHistorique } from '@/lib/historique';
import { produitParId } from '@/lib/indexProduits';
import { estLignePigment, quantitesChantier, remplacerPigments } from '@/lib/demandeTeintes';
import { useVeilleParProduit } from '@/lib/concurrents';
import { comparerAuConcurrent } from '@/lib/veilleComparaison';
import DevisPreview, { parseImgPct } from '@/components/DevisPreview';
import NoteEditable from '@/components/NoteEditable';
import { noteEnHtml, noteEnTexte } from '@/lib/noteRiche';
import ProduitCombobox from '@/components/ProduitCombobox';
import ClientCombobox from '@/components/ClientCombobox';
import PastilleOdoo from '@/components/PastilleOdoo';
import DevisEmailDialog, { type PreviewOptions } from '@/components/DevisEmailDialog';
import RelanceDevisDialogs, { DateRelanceInput, type ModeRelanceOuvert } from '@/components/RelanceDevisDialogs';
import { estRelance, etatRelance, prochaineRelance, devisARelancer, derniereRelance, ajouterJours, RELANCE_AVANT_REALISATION_JOURS } from '@/lib/relanceDevis';
import OptionsArticleDialog, { type OptionChoisie } from '@/components/OptionsArticleDialog';
import { quantiteOption, quantitePourTeinte } from '@/lib/optionsQuantite';
import TeintesCompoDialog from '@/components/TeintesCompoDialog';
import DetailCompoLigne from '@/components/DetailCompoLigne';
import ChampSysteme from '@/components/ChampSysteme';
import { InputNombre } from '@/components/InputNombre';
import {
  calculerCatalyse, estCatalyseur, ligneDuTableau, LIBELLE_FAMILLE, contenanceCatalyseur, repartirCatalyseur,
  TEMPERATURES_CATALYSE, TEMPERATURE_PAR_DEFAUT,
} from '@/lib/catalyseur';
import VarianteCompoDialog from '@/components/VarianteCompoDialog';
import EpaisseurInput from '@/components/EpaisseurInput';
import ConsoRelativePopover from '@/components/ConsoRelativePopover';
import { calculerConsoRelative, libelleDosage, noteAvecDosage, phraseDosage } from '@/lib/consoRelative';
import {
  ajoutsCharge, calculerDosage, consoGranulat, consoMlEpaisseur, consoProduitRatio, copierLignes, dosagePourRatio, ratioRetenu, epaisseurMinimale, kgGranulat, libelleGranulat, libelleGranulatAuto, palierPour, quantiteGranulat, usageEpaisseur,
  type AjoutDosage,
} from '@/lib/dosageEpaisseur';
import {
  CLE_COMPO, achatVarianteCompo, designationAvecVariante, prixVarianteCompo, valeursVisibles, sansClesInternes,
  varianteDeLigne, type VarianteCompo,
  cleSousCompo, sousVariantesRetenues, prixLigneCompo, detailCompo, prixForces, PREFIXE_PRIX, CLE_COMPOSANTS,
  composantsPersonnalises, composantsVisibles,
  dimensionsDesComposants, type DimensionDeComposant,
  nomsDimensionsArticle, groupesPropresAuxComposants, avecDimensionsSuivies,
} from '@/lib/variantesCompo';
import { DELAI_REGLEMENT_OPTIONS } from '@/pages/Clients';
import CommandeFournisseurDialog from '@/components/CommandeFournisseurDialog';
import TransportFournisseurDialog from '@/components/TransportFournisseurDialog';
import DevisAssistantDialog from '@/components/DevisAssistantDialog';
import DevisVoiceAssistantDialog, { type VoiceDevis } from '@/components/DevisVoiceAssistantDialog';
import { useAssistantVocal } from '@/hooks/useAssistantVocal';
import { useOnglet, useTitreOnglet } from '@/hooks/useOnglet';
import DevisChatter from '@/components/DevisChatter';
import DevisArchiveDialog from '@/components/DevisArchiveDialog';
import CRMActionDialog from '@/components/CRMActionDialog';
import { supabase } from '@/integrations/supabase/client';
import { rafraichirStockOdoo } from '@/lib/stockOdoo';
import { getRalInfo, libelleTeinte } from '@/lib/ralColors';
import VarianteSelect from '@/components/VarianteSelect';
import { PRESETS_MOQUETTE, presetEnCours, presetRenseigne, roleMoquette } from '@/lib/moquettePierre';
import { tagACandidat, ajouterTag, oublierTag, useProduitTags, vocabulaireCatalogue } from '@/lib/produitTags';

// ── Colonnes du tableau liste devis ───────────────────────────────────────────
import { DEVIS_TABLE_COLS_DEF, DEFAULT_DEVIS_TABLE_COLS, type DevisTableColKey } from '@/lib/devisTableConfig';
import { useTableColumns } from '@/hooks/useTableColumns';
import ColResizeHandle from '@/components/ColResizeHandle';
import PageHeaderSlot from '@/components/PageHeaderSlot';
import AnalyseCroisee from '@/components/AnalyseCroisee';
import RowActionsMenu from '@/components/RowActionsMenu';
import TableGearMenu from '@/components/TableGearMenu';
import FilterSuggestInput from '@/components/FilterSuggestInput';
import FilterChoiceInput, { parseChoiceFilter } from '@/components/FilterChoiceInput';
import FilterDateInput, { matchDateFilter } from '@/components/FilterDateInput';
import FilterAmountInput, { matchAmountFilter } from '@/components/FilterAmountInput';
import RichTextEditor from '@/components/RichTextEditor';
import { useCurrentUser } from '@/hooks/useAuth';
import { useCommercials } from '@/hooks/useCommercials';
import { moFichesSupported, ensureMoFolder, findMoFiches, type MoFiche } from '@/lib/moFiches';
import { generatePdfFromElement, writeFileToFolder } from '@/lib/pdfFolder';
import { portReelParFournisseur, destinationDuDevis, LIBELLE_SOURCE_PORT } from '@/lib/portReel';

// ── Colonnes optionnelles (toujours disponibles) ──────────────────────────────
const LIGNE_COLS = [
  { key: 'surface', label: 'Surface (m²)' },
  { key: 'conso',   label: 'Conso. (kg/m²)' },
  { key: 'lineaire', label: 'Linéaire (ml)' },
  { key: 'consoMl', label: 'Conso. (kg/ml)' },
  { key: 'poids',   label: 'Poids (kg)' },
  { key: 'prixht',  label: 'Prix HT' },
  { key: 'remise',  label: 'Rem. %' },
  { key: 'netht',   label: 'Net HT' },
  { key: 'marge',   label: 'Marge / Coeff' },
] as const;
type LigneColKey = typeof LIGNE_COLS[number]['key'];

// ── Vue tableau éditable : colonnes redimensionnables + déplaçables ───────────
// (les colonnes optionnelles surface/conso/poids/remise/netht/marge ne sont
//  rendues que si présentes dans visibleLigneCols)
type TLCKey = 'ref' | 'description' | 'surface' | 'conso' | 'lineaire' | 'consoMl' | 'poids' | 'qte' | 'unite' | 'prixht' | 'remise' | 'netht' | 'marge' | 'total';
const TABLE_LIGNE_COLS: { key: TLCKey; label: string; width: number; optional?: LigneColKey; align?: 'right' }[] = [
  { key: 'ref',         label: 'Réf.',          width: 192 },
  { key: 'description', label: 'Description',   width: 320 },
  { key: 'surface',     label: 'Surface m²',    width: 80,  optional: 'surface' },
  { key: 'conso',       label: 'Conso. kg/m²',  width: 96,  optional: 'conso' },
  { key: 'lineaire',    label: 'Linéaire ml',   width: 80,  optional: 'lineaire' },
  { key: 'consoMl',     label: 'Conso. kg/ml',  width: 96,  optional: 'consoMl' },
  { key: 'poids',       label: 'Poids kg',      width: 64,  optional: 'poids' },
  { key: 'qte',         label: 'Qté',           width: 64 },
  { key: 'unite',       label: 'Unité',         width: 56 },
  { key: 'prixht',      label: 'Prix HT',       width: 96,  optional: 'prixht' },
  { key: 'remise',      label: 'Rem. %',        width: 64,  optional: 'remise' },
  { key: 'netht',       label: 'Net HT',        width: 96,  optional: 'netht' },
  { key: 'marge',       label: 'Marge / Coeff', width: 96,  optional: 'marge', align: 'right' },
  { key: 'total',       label: 'Total HT',      width: 96,  align: 'right' },
];
const DEFAULT_LIGNE_COLS: LigneColKey[] = ['surface', 'conso', 'prixht', 'remise', 'netht'];

const statutColors: Record<string, string> = {
  brouillon: 'bg-muted text-muted-foreground',
  envoyé: 'bg-info/10 text-info',
  accepté: 'bg-success/10 text-success',
  refusé: 'bg-destructive/10 text-destructive',
  expiré: 'bg-muted text-muted-foreground',
  système: 'bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400',
  archivé: 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400',
};
/* « Relancé » n'est pas un statut (voir relanceDevis.ts) : un devis envoyé et
   relancé garde `statut: 'envoyé'`, il n'en change que l'affichage. */
const couleurStatut = (d: DevisType) => estRelance(d) ? 'bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-400' : statutColors[d.statut];
/** Statuts absents de la liste tant que le filtre de statut ne les sélectionne pas. */
const STATUTS_MASQUES: DevisType['statut'][] = ['accepté', 'expiré', 'archivé', 'système'];
/** Le filtre de statut connaît deux valeurs de plus que le statut : « relancé » et « à relancer ». */
/**
 * Coût chantier CONSOMMÉ d'un système, au prix revendeur, ramené au m² (ou ml)
 * sur `surf` m² : la matière réellement mise en œuvre, pas les conditionnements
 * arrondis. Quantité de chaque ligne recalculée pour `surf` :
 *  - avec une conso (ligne, sinon fiche) : surf × conso, en kg / m² / unités ;
 *  - sans conso : la quantité du modèle mise à l'échelle de sa surface de
 *    référence (celle de la ligne, sinon celle du modèle).
 * Prix = revendeur de la fiche au palier de la quantité (comme le tarif d'un
 * modèle, voir prixDeBase), à défaut celui de la ligne. Une ligne
 * qu'on ne sait pas chiffrer (ni conso ni surface de référence, pas de prix)
 * n'est pas devinée : elle est comptée dans `aVerifier`.
 */
function simCoutRevientM2(
  d: Pick<DevisType, 'lignes' | 'uniteSurface' | 'surfaceGlobaleM2'>,
  tousLesProduits: Produit[],
  surf = 100,
): { parUnite: number; aVerifier: number } | null {
  const unite: UniteSurface = d.uniteSurface ?? 'm2';
  let total = 0;
  let aVerifier = 0;
  for (const l of d.lignes) {
    if (l.type === 'groupe' || l.type === 'soustotal' || l.type === 'texte') continue;
    const prod = l.produitId ? produitParId(tousLesProduits, l.produitId) : undefined;
    const qModele = Number(l.quantite) || 0;
    if (!prod) { if (qModele > 0) aVerifier++; continue; }
    const conso = Number(consoDeLigne(l, unite)) || Number(consoFiche(prod, unite)) || 0;
    const poids = Number(prod.poids) || 0;
    const couv = unite === 'ml' ? null : couvertureM2(prod);
    // Unités consommées pour `surf`.
    let unites: number | null = null;
    if (conso > 0 && l.unite && /^m(²|2)$/i.test(l.unite.trim())) unites = surf * conso;
    else if (couv && couv > 0) unites = surf * (conso > 0 ? conso : 1) / couv;
    else if (conso > 0 && poids > 0) unites = surf * conso / poids;
    else {
      const sRef = Number(l.surfaceM2) || Number(d.surfaceGlobaleM2) || 0;
      if (qModele > 0 && sRef > 0) unites = qModele * surf / sRef;
    }
    if (unites == null) { if (qModele > 0) aVerifier++; continue; }
    if (unites <= 0) continue;
    // Prix revendeur de la fiche au palier ; le prix de la ligne en repli.
    const rev = getPrixPourQuantite(prod, Math.ceil(unites - 1e-9)).prixRevendeur;
    const prix = rev > 0 ? rev : (Number(l.prixUnitaireHT) || 0) * (1 - (Number(l.remise) || 0) / 100);
    if (!prix || prix <= 0) { aVerifier++; continue; }
    total += unites * prix;
  }
  if (total <= 0) return null;
  return { parUnite: Math.round(total / surf * 100) / 100, aVerifier };
}

function statutCorrespond(d: DevisType, s: string, aujourdhui: string): boolean {
  if (s === 'relancé') return estRelance(d);
  if (s === 'à relancer') { const e = etatRelance(d, aujourdhui); return e === 'en_retard' || e === 'aujourdhui'; }
  return d.statut === s;
}

export default function Devis() {
  const { devis, numerosLiberes, updateDevis, clients, updateClients, produits, updateProduits, assurerProduits, fournisseurs, produitFournisseurs, commandesFournisseur, updateCommandesFournisseur, commandesClient, updateCommandesClient, facturesClient, updateFacturesClient } = useCRM();
  const { serieDe, societes } = useSocietes();
  /** Le client « SYSTEME » (revendeur) : celui des devis modèles. */
  const clientSystemeCRM = useMemo(
    () => clients.find(c => [c.societe, c.nom].some(v => (v || '').normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toUpperCase() === 'SYSTEME')),
    [clients],
  );
  /** Odoo ne concerne que les sociétés qui y sont reliées (ISOSIGN). */
  const odooPermis = (d?: { societeId?: string } | null) => societeDuDocument(d, societes)?.odoo ?? true;
  const [societeDoc, setSocieteDoc] = useState<DevisType | null>(null);
  /** Fournisseur dont l'onglet Transport est ouvert depuis le détail du port (`TransportFournisseurDialog`). */
  const [transportFournisseurId, setTransportFournisseurId] = useState<string | null>(null);
  const { canAchat, isAdmin, userId } = useCurrentUser();
  const { commercials, nameOf } = useCommercials();
  /* Les mots du client déjà retenus sur un article — pour ne pas réapprendre
     ce qu'on sait déjà, et pour que la recherche d'article les voie. */
  const { tagsDe } = useProduitTags();
  /* Prix spécifiques des clients (`memoirePrix.ts`) : chargés dès l'ouverture
     de la page, pour qu'un article choisi trouve celui de son client. */
  useMemoirePrix();

  /* Ces deux listes dérivent du catalogue, pas de la saisie. Sans mémoire,
     elles étaient reconstruites — 22 634 objets pour la première — à chaque
     caractère tapé dans n'importe quel champ du devis, alors que le dialogue
     CRM est le plus souvent fermé et la liste des kits repliée. */
  const produitsPourCrm = useMemo(
    () => produits.map(p => ({ id: p.id, reference: p.reference, description: designationProduit(p) })),
    [produits],
  );
  const kitsDisponibles = useMemo(
    () => produits.filter(p => p.typeKit).sort((a, b) => a.reference.localeCompare(b.reference)),
    [produits],
  );

  /* Ce que les concurrents pratiquent sur nos articles, quand on l'a relevé.
     Affiché sous le prix de la ligne : le moment où l'on fixe un prix est
     celui où l'information sert, pas trois clics plus loin dans la veille. */
  const veilleParProduit = useVeilleParProduit();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(() => searchParams.get('search') || '');
  /* Lu UNE fois. Sans mémoire, cette lecture de `localStorage` et son
     `JSON.parse` repartaient à chaque rendu de la page — donc à chaque
     caractère tapé dans le devis — alors que ces filtres ne servent qu'au
     premier rendu, pour initialiser les états ci-dessous. */
  const _savedFilters = useMemo(() => {
    try { const s = localStorage.getItem('crm_devis_filters'); return s ? JSON.parse(s) : {}; }
    catch { return {}; }
  }, []);
  /* Plus aucun écran ne règle ce filtre : relu du stockage, une ancienne valeur
     (« archivé ») resterait collée sans moyen de l'enlever. Le statut se
     filtre dans la colonne Statut. */
  const [filterStatut, setFilterStatut] = useState<string>('tous');
  const [filterClient, setFilterClient] = useState<string>(_savedFilters.filterClient ?? 'tous');
  const [filterProduit, setFilterProduit] = useState<string>('');
  const [searchMode, setSearchMode] = useState<'global' | 'produit'>('global');
  const [filterPeriode, setFilterPeriode] = useState<string>(_savedFilters.filterPeriode ?? 'tous');
  const [sortBy, setSortBy] = useState<string>(_savedFilters.sortBy ?? 'date_desc');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [previewDevis, setPreviewDevis] = useState<DevisType | null>(null);
  const [surchargeDetailOpen, setSurchargeDetailOpen] = useState(false);
  const [zoomImage, setZoomImage] = useState<string | null>(null);
  const [surchargePctOverrides, setSurchargePctOverrides] = useState<Record<string, number>>({});
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [reinitOpen, setReinitOpen] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [emailDevis, setEmailDevis] = useState<DevisType | null>(null);
  const [relance, setRelance] = useState<{ devis: DevisType; mode: ModeRelanceOuvert } | null>(null);
  const pdfContainerRef = useRef<HTMLDivElement>(null);
  // Mémorise la valeur précédente de surfaceGlobaleM2 pour éviter de l'écraser à l'ouverture du formulaire
  const prevSurfaceGlobaleRef = useRef<number>(0);
  const [previewOptions, setPreviewOptions] = useState<PreviewOptions>(() => {
    try {
      const saved = localStorage.getItem('crm_devis_preview_opts');
      if (saved) return { showConso: false, showRemise: false, showComposants: false, showKgRecap: true, showLiens: false, ...JSON.parse(saved) };
    } catch {}
    return { showConso: false, showRemise: false, showComposants: false, showKgRecap: true, showLiens: false };
  });
  useEffect(() => { try { localStorage.setItem('crm_devis_preview_opts', JSON.stringify(previewOptions)); } catch {} }, [previewOptions]);
  const [commandeDevis, setCommandeDevis] = useState<DevisType | null>(null);
  const [commandeConfirmDevis, setCommandeConfirmDevis] = useState<DevisType | null>(null);
  const [chatterDevis, setChatterDevis] = useState<DevisType | null>(null);
  const [chatterMode, setChatterMode] = useState<'note' | 'fichier' | null>(null);
  /* Les documents joints de chaque devis, montrés sur sa carte (`piecesJointesDevis.ts`).
     Relus à la fermeture du devis ou de « Notes & Fichiers » : c'est là qu'on en ajoute. */
  const [fichiersParDevis, setFichiersParDevis] = useState<Map<string, FichierDevis[]>>(new Map());
  const [sidebarPjs, setSidebarPjs] = useState<Array<{ id: string; type: string; contenu?: string; fichierNom?: string; fichierUrl?: string; fichierTaille?: number; fichierMime?: string; confidentiel?: boolean; date: string }>>([]);
  // Images collées dans les notes de ligne : ligneId → [{url, name, taille}] (taille = % largeur impression)
  const [lineImages, setLineImages] = useState<Record<string, { url: string; name: string; taille?: number }[]>>({});
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [voiceAssistantOpen, setVoiceAssistantOpen] = useState(false);
  /* Dictée métier, prêtée à l'assistant vocal (`useAssistantVocal`) : il n'y
     a qu'un micro, celui de l'assistant. Le champ visé est celui qui a le
     focus (`data-voice`). Ce que ce gestionnaire ne traite pas (`false`) est
     écrit par la dictée ordinaire de l'assistant, au curseur. */
  const assistantVocal = useAssistantVocal();
  const dicteeDevis = (texte: string, cible: HTMLElement | null): boolean => {
    const v = cible?.dataset?.voice;
    const clean = texte.trim();
    if (!v || !clean) return false;
    const parseNum = (s: string) => { const n = parseFloat(s.replace(',', '.').replace(/[^\d.]/g, '')); return isNaN(n) ? null : n; };
    switch (v) {
      case 'surface': {
        const n = parseNum(clean);
        if (n == null) { toast.error('Surface non comprise'); return true; }
        setSurfaceGlobaleM2(n); setModeCalcul('surface');
        toast.success(`Surface : ${n} ${libelleSurface(uniteSurface)}`);
        return true;
      }
      case 'adresse': {
        const cl = clients.find(c => c.id === clientId);
        const q = clean.toLowerCase();
        const a = cl?.adressesLivraison?.find(ad => [ad.libelle, ad.ville, ad.adresse, ad.codePostal].filter(Boolean).some(f => f!.toLowerCase().includes(q) || q.includes(f!.toLowerCase())));
        if (a) { setAdresseLivraisonId(a.id); toast.success(`Adresse : ${a.libelle}`); } else toast.error('Adresse de livraison non trouvée');
        return true;
      }
      case 'ligne-desc': {
        /* Un libellé dicté sur une ligne d'ARTICLE encore vide d'article
           cherche d'abord l'article au catalogue. Une ligne qui a déjà son
           article, une note ou un groupe reçoit le texte tel quel : on ne
           remplace pas un article par une phrase dictée. */
        const ligne = lignes.find(l => l.id === cible?.dataset.ligneId);
        if (!ligne || ligne.produitId || ligne.type === 'groupe' || ligne.type === 'soustotal' || ligne.type === 'texte') return false;
        const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
        const q = norm(clean);
        const qTokens = q.split(' ').filter(w => w.length > 1);
        let best: { p: Produit; score: number } | null = null;
        for (const p of produits) {
          const ref = norm(p.reference || '');
          const desc = norm(designationProduit(p));
          let score = 0;
          if (ref && (ref === q || ref.includes(q) || q.includes(ref))) score += 3;
          if (desc && (desc === q || desc.includes(q) || q.includes(desc))) score += 3;
          // score par mots communs avec la désignation
          if (qTokens.length > 0) {
            const hits = qTokens.filter(w => desc.includes(w) || ref.includes(w)).length;
            score += hits / qTokens.length * 2;
          }
          if (score > (best?.score ?? 0)) best = { p, score };
        }
        if (!best || best.score < 2) return false;
        selectProduit(ligne.id, best.p.id);
        toast.success(`Produit reconnu : ${best.p.reference || designationProduit(best.p)}`);
        return true;
      }
    }
    return false;
  };
  const dicteeDevisRef = useRef(dicteeDevis);
  dicteeDevisRef.current = dicteeDevis;
  useEffect(() => {
    if (!assistantVocal) return;
    assistantVocal.confierDictee((t, cible) => dicteeDevisRef.current(t, cible));
    return () => assistantVocal.confierDictee(null);
  }, [assistantVocal?.confierDictee]); // eslint-disable-line react-hooks/exhaustive-deps
  const [kitPickerOpen, setKitPickerOpen] = useState(false);
  const [kitSearch, setKitSearch] = useState('');
  const kitPickerRef = useRef<HTMLDivElement>(null);

  // ── Vue tableau devis ───────────────────────────────────────────────────────
  const [devisView, setDevisView] = useState<'liste' | 'tableau' | 'analyse'>(() => {
    // L'analyse croisée n'est jamais rouverte d'office : la page s'ouvre sur ses devis.
    try { return localStorage.getItem('devis_view') === 'tableau' ? 'tableau' : 'liste'; } catch { return 'liste'; }
  });
  useEffect(() => { if (devisView === 'analyse') return; try { localStorage.setItem('devis_view', devisView); } catch {} }, [devisView]);
  const [openFilterColsD, setOpenFilterColsD] = useState<Set<DevisTableColKey>>(new Set());
  const [colFiltersD, setColFiltersD] = useState<Partial<Record<DevisTableColKey, string>>>({});
  const [visDevisTableCols, setVisDevisTableCols] = useState<Set<DevisTableColKey>>(() => {
    try {
      const s = localStorage.getItem('devis_table_cols');
      // Fusionne la nouvelle colonne « commercial » pour les utilisateurs existants.
      if (s) {
        const p = JSON.parse(s) as DevisTableColKey[];
        if (Array.isArray(p) && p.length > 0) {
          // Une colonne nouvelle s'ajoute UNE fois (oct. 2026) ; masquée ensuite, elle le reste.
          const nouvelles: DevisTableColKey[] = [];
          for (const col of ['relance', 'chantier', 'coutChantier'] as const) {
            const cle = `devis_table_cols_${col}`;
            if (localStorage.getItem(cle) !== '1') { localStorage.setItem(cle, '1'); nouvelles.push(col); }
          }
          return new Set<DevisTableColKey>([...p, 'commercial', ...nouvelles]);
        }
      }
    } catch {}
    return new Set(DEFAULT_DEVIS_TABLE_COLS);
  });
  useEffect(() => { try { localStorage.setItem('devis_table_cols', JSON.stringify([...visDevisTableCols])); } catch {} }, [visDevisTableCols]);
  const devisCols = useTableColumns<DevisTableColKey>('devis_table', DEVIS_TABLE_COLS_DEF.map(c => c.key));
  /* Coût chantier de chaque devis, au m² (ou ml) : le calcul de l'aperçu (`coutChantier`).
     Un modèle système n'a pas de chantier : son coût consommé sur 100 m² (`simCoutRevientM2`).
     Calculé seulement quand la colonne est affichée ou sert au tri. */
  const coutChantierActif = visDevisTableCols.has('coutChantier') || sortBy.startsWith('coutChantier_');
  const coutChantierParDevis = useMemo(() => {
    const m = new Map<string, number | null>();
    if (!coutChantierActif) return m;
    for (const d of devis) {
      m.set(d.id, d.statut === 'système'
        ? simCoutRevientM2(d, produits)?.parUnite ?? null
        : coutChantier(d.lignes, produits, d.surfaceGlobaleM2 ?? 0, d.uniteSurface).parM2);
    }
    return m;
  }, [devis, produits, coutChantierActif]);
  const coutChantierEl = (d: DevisType) => {
    const v = coutChantierParDevis.get(d.id);
    return v != null ? `${v.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €/${d.uniteSurface === 'ml' ? 'ml' : 'm²'}` : null;
  };
  // Roue de la vue tableau : point d'ancrage de « Ajuster les colonnes » (le menu est en portail).
  const devisGearRef = useRef<HTMLButtonElement>(null);
  // Colonnes de la vue tableau éditable des lignes (resize + ordre persistés)
  const ligneTableCols = useTableColumns<TLCKey>('devis_lignes_table', TABLE_LIGNE_COLS.map(c => c.key));

  function toggleFilterColD(col: DevisTableColKey) {
    setOpenFilterColsD(prev => {
      const n = new Set(prev);
      if (n.has(col)) {
        // Fermeture → on efface aussi le filtre en cours de cette colonne
        n.delete(col);
        setColFiltersD(f => { const nf = { ...f }; delete nf[col]; return nf; });
      } else {
        n.add(col);
      }
      return n;
    });
  }
  function setFilterD(col: DevisTableColKey, val: string) { setColFiltersD(prev => ({ ...prev, [col]: val })); }
  function hasActiveFiltersD() { return Object.values(colFiltersD).some(v => v); }

  const [visibleLigneCols, setVisibleLigneCols] = useState<Set<LigneColKey>>(() => {
    try {
      const s = localStorage.getItem('devis_ligne_cols_v3');
      if (s) {
        const parsed = JSON.parse(s) as LigneColKey[];
        if (Array.isArray(parsed) && parsed.length > 0) return new Set(parsed);
      }
    } catch { /* ignore */ }
    return new Set(DEFAULT_LIGNE_COLS);
  });
  // Affichage des lignes : cartes (défaut) ou tableau compact à colonnes
  const [lignesView, setLignesView] = useState<'cartes' | 'tableau'>(() => {
    try { return (localStorage.getItem('devis_lignes_view') as 'cartes' | 'tableau') || 'cartes'; } catch { return 'cartes'; }
  });
  useEffect(() => { try { localStorage.setItem('devis_lignes_view', lignesView); } catch { /* ignore */ } }, [lignesView]);

  // Auto-open devis editor via ?editDevis=<id> URL param
  /* L'identifiant déjà ouvert par l'URL, pas un simple « déjà fait » : la page
     reste montée quand l'analyse de document crée un devis et y renvoie
     (`/devis?editDevis=…`), et un booléen aurait ignoré ce second devis. */
  const editDevisHandledRef = useRef<string | null>(null);
  // ── Gestion du retour / fermeture du devis ──────────────────────────────────
  // openedViaUrl=true : ouvert depuis une navigation (ex. tableau de bord) → il
  //   existe déjà une vraie entrée d'historique → fermer = revenir en arrière.
  // openedViaUrl=false : ouvert directement depuis la liste (modale sans nav) →
  //   on pousse une entrée factice pour que le bouton « retour » ferme la modale
  //   et reste sur la liste.
  const openedViaUrlRef = useRef(false);
  const returnToRef = useRef<string | null>(null); // destination après fermeture (ex. /dashboard) ; null = liste devis
  const dialogOpenRef = useRef(false);
  const pushedStateRef = useRef(false);
  // Revient à la destination d'origine après ouverture via URL.
  // navigate(-1) n'est PAS fiable après un détour (ex. devis → fiche client → retour devis) :
  // il retomberait sur la page intermédiaire. On cible explicitement returnTo ou la liste /devis.
  const navigateBackFromDevis = () => {
    navigate(returnToRef.current || '/devis');
    returnToRef.current = null;
  };
  const closeDevisDialog = (fromPop = false) => {
    if (!dialogOpenRef.current) return; // déjà fermé (évite la ré-entrance)
    dialogOpenRef.current = false;
    if (!editingId) { const savedId = save(true); if (savedId) toast.info('Brouillon sauvegardé automatiquement', { duration: 3000 }); }
    setDialogOpen(false);
    setEditingId(null);
    if (openedViaUrlRef.current) {
      // Ouvert via navigation → revenir à la destination d'origine (returnTo ou liste devis)
      openedViaUrlRef.current = false;
      if (!fromPop) navigateBackFromDevis();
    } else if (pushedStateRef.current && !fromPop) {
      // Ouvert depuis la liste → retirer l'entrée factice (reste sur la liste)
      pushedStateRef.current = false;
      retirerEntreeFactice();
    }
  };
  /* Onglets : passer à un autre onglet REMPLACE l'entrée courante. Revenu au
     devis, l'entrée factice n'est plus là, et « retour » ramènerait la page
     vue avant dans l'onglet voisin — on ne recule que si elle y est encore. */
  const retirerEntreeFactice = () => {
    if ((window.history.state as { devisDialog?: boolean } | null)?.devisDialog) window.history.back();
  };
  const onglet = useOnglet();
  const ongletActifRef = useRef(true);
  ongletActifRef.current = onglet?.actif ?? true;
  // Deux onglets « Devis » se distinguent par le devis ouvert.
  useTitreOnglet(dialogOpen ? (editingId ? devis.find(d => d.id === editingId)?.numero : 'Nouveau devis') : null);
  useEffect(() => { dialogOpenRef.current = dialogOpen; }, [dialogOpen]);
  const closeRef = useRef(closeDevisDialog);
  closeRef.current = closeDevisDialog;
  // Entrée d'historique factice à l'ouverture — uniquement pour les ouvertures liste
  useEffect(() => {
    if (dialogOpen && !openedViaUrlRef.current && !pushedStateRef.current) {
      pushedStateRef.current = true;
      window.history.pushState({ devisDialog: true }, '');
    }
  }, [dialogOpen]);
  // Bouton « retour » navigateur → ferme le devis si ouvert depuis la liste
  useEffect(() => {
    const onPop = () => {
      // Le « retour » vise l'onglet affiché, pas un devis ouvert dans un onglet caché.
      if (!ongletActifRef.current) return;
      if (dialogOpenRef.current && !openedViaUrlRef.current) {
        pushedStateRef.current = false;
        closeRef.current(true);
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  useEffect(() => {
    const editDevisId = searchParams.get('editDevis');
    if (!editDevisId || editDevisHandledRef.current === editDevisId) return;
    if (devis.length === 0) return; // wait for data
    const d = devis.find(dv => dv.id === editDevisId);
    if (d) {
      const returnTo = searchParams.get('returnTo');
      openEdit(d);
      openedViaUrlRef.current = true; // après openEdit (qui réinitialise les refs)
      returnToRef.current = returnTo ? `/${returnTo}` : null; // ex. returnTo=dashboard → /dashboard ; sinon liste devis
      editDevisHandledRef.current = editDevisId;
      // Nettoie le paramètre d'URL sans ajouter d'entrée d'historique (navigate(-1) reste valide)
      setSearchParams({}, { replace: true });
    }
  }, [devis, searchParams]); // eslint-disable-line react-hooks/exhaustive-deps
  /* `?commandeDevis=<id>` : retour de la fiche produit (« Ajouter fournisseur »)
     à la commande fournisseur du devis, sans rouvrir le devis lui-même. */
  useEffect(() => {
    const id = searchParams.get('commandeDevis');
    if (!id || devis.length === 0) return;
    const d = devis.find(dv => dv.id === id);
    if (d) setCommandeDevis(d);
    setSearchParams({}, { replace: true });
  }, [devis, searchParams]); // eslint-disable-line react-hooks/exhaustive-deps
  /* `?nouveau=1` : « nouveau devis » dit à l'assistant vocal ouvre un devis vierge. */
  useEffect(() => {
    if (searchParams.get('nouveau') !== '1') return;
    openNew();
    setSearchParams({}, { replace: true });
  }, [searchParams]); // eslint-disable-line react-hooks/exhaustive-deps

  const [clientId, setClientId] = useState('');
  const [contactId, setContactId] = useState('');
  const [dateCreation, setDateCreation] = useState(new Date().toISOString().split('T')[0]);
  const [dateValidite, setDateValidite] = useState('');
  const [statut, setStatut] = useState<DevisType['statut']>('brouillon');
  const [dateEnvoi, setDateEnvoi] = useState('');
  const [referenceAffaire, setReferenceAffaire] = useState('');
  const [chantier, setChantier] = useState('');
  /* Niveau de tarif du devis : pré-rempli depuis la fiche client, modifiable.
     '' = prix de la fiche article. Voir `grilleTarif.ts`. */
  const [niveauTarif, setNiveauTarif] = useState<NiveauTarif | ''>('');
  const [grilles, setGrilles] = useState<Partial<Record<NiveauTarif, GrilleTarif>>>({});
  /* Numéro du dernier changement de niveau demandé — voir `appliquerNiveauTarif`. */
  const appelNiveauRef = useRef(0);
  const [systeme, setSysteme] = useState('');
  /** Teinte en cours de modification dans l'info-ligne : `${ligneId}:${clé de variante}`. */
  const [teinteEdit, setTeinteEdit] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [conditions, setConditions] = useState('Paiement à 45 jours fin de mois à compter de la date de facturation.');
  const [moContent, setMoContent] = useState('');
  // Pont Odoo : devis déposé, en attente du clic sur le marque-page
  /** Ce que l'écran doit montrer de l'envoi vers Odoo, à chaque étape. */
  interface EtatOdoo {
    numero: string;
    etat: 'envoi' | 'cree' | 'verifie' | 'client' | 'echec';
    message?: string;
    url?: string;
    numeroOdoo?: string;
    /** Identifiant de la commande Odoo créée (`sale.order`). */
    orderId?: number;
    montantHT?: number;
    lignes?: number;
    erreurs?: string[];
    negoce?: string[];
    /* Ce qu'est devenu le contact de l'affaire chez Odoo. */
    contact?: { etat: 'aucun' | 'trouve' | 'a-creer' | 'cree' | 'champ-absent' | 'echec'; nom?: string; message?: string; champ?: string };
    /* Ce qu'est devenue la case Chantier chez Odoo. */
    chantier?: { etat: 'aucun' | 'a-ecrire' | 'ecrit' | 'champ-absent' | 'echec'; valeur?: string; champ?: string; message?: string };
    /* Les références qu'Odoo n'a pas su rattacher, avec ce qu'il propose. */
    aRattacher?: {
      ref: string;
      desc: string;
      propositions: { code: string; nom: string; note: number; ecart?: string }[];
    }[];
    candidats?: CandidatOdoo[];
    /* Pour retenir la fiche cliquée, et relancer comme l'envoi d'origine
       (une vérification reste une vérification). */
    clientId?: string;
    dryRun?: boolean;
    payload?: OdooPayload;
    /* Chemin de secours : dépôt pour le pont, et script console. */
    transport?: string;
    script?: string;
  }
  const [odooInfo, setOdooInfo] = useState<EtatOdoo | null>(null);
  /** Références déjà rattachées depuis cet écran : ref du CRM → code Odoo. */
  const [odooRattache, setOdooRattache] = useState<Record<string, string>>({});

  /**
   * RETENIR UNE FOIS, ET NE PLUS JAMAIS PARTIR EN NÉGOCE.
   *
   * Les articles du catalogue métier ISOFLOOR — FLOWFAST319, QUARTZ0308,
   * SNLFILLER — n'ont pas de `reference_odoo` : leurs lignes partaient en
   * « GE NEGOCE SH ISO » devis après devis, alors qu'Odoo porte l'article. On
   * n'a pas voulu le deviner à la place de l'utilisateur — un seau de 20 kg
   * n'est pas un fût de 180 kg. Un clic écrit la correspondance sur l'article,
   * et l'export suivant la trouve par code exact.
   */
  const rattacherOdoo = useCallback((ref: string, code: string) => {
    const cible = produits.find(p =>
      String(p.reference || '').toUpperCase() === ref.toUpperCase());
    if (!cible) {
      /* Une référence de teinte (PIGMENT2KG.L7037) n'est pas une fiche : la
         teinte se choisit sur la ligne, la fiche garde une seule référence. */
      toast.error(teinteDeReference(ref)
        ? `${ref} est la référence d'une teinte : elle se déduit de la teinte choisie sur la ligne. Si Odoo ne la porte pas, créez la variante dans Odoo.`
        : `Article « ${ref} » introuvable dans le catalogue local.`);
      return;
    }
    updateProduits(prev => prev.map(p =>
      p.id === cible.id ? { ...p, referenceOdoo: code } : p));
    setOdooRattache(prev => ({ ...prev, [ref]: code }));
    toast.success(`${ref} → ${code}`, {
      description: 'Enregistré sur l’article. Le prochain envoi partira sous cette référence.',
    });
  }, [produits, updateProduits]);

  /**
   * Crée le devis DANS Odoo, sans marque-page ni presse-papiers.
   *
   * L'ancien chemin demandait trois gestes : déposer le devis, ouvrir Odoo,
   * cliquer un favori qui injectait un pont dans la page. Il fallait avoir
   * installé ce favori, et rien de tout cela ne marchait depuis un
   * téléphone. La fonction `odoo-devis` fait maintenant le travail côté
   * serveur, avec le compte Odoo qui sert déjà aux prix.
   *
   * Le chemin d'avant reste entier, en secours : si le serveur échoue —
   * droits d'écriture refusés, Odoo indisponible — le devis est déposé pour
   * le pont comme avant, et l'écran le dit.
   */
  const lancerOdoo = useCallback(async (
    payload: OdooPayload,
    scriptSecours: string,
    options?: { partnerId?: number; dryRun?: boolean; clientId?: string },
  ) => {
    setOdooInfo({ numero: payload.numero, etat: 'envoi', payload, script: scriptSecours });
    try {
      const { data, error } = await supabase.functions.invoke('odoo-devis', {
        body: {
          payload, dryRun: !!options?.dryRun, partnerId: options?.partnerId,
          /* Si le nom entier n'est pas chez Odoo, ses mots y sont cherchés. */
          motsClient: motsRechercheOdoo(payload.client),
        },
      });
      if (error) throw new Error(error.message || 'Appel refusé');
      if (data?.erreur) throw new Error(data.erreur);

      if (data?.etat === 'client-ambigu' || data?.etat === 'client-introuvable' || data?.etat === 'client-proche') {
        /* Plusieurs sociétés portent ce nom, ou aucune. On ne devine pas à
           la place de l'utilisateur : la liste s'affiche, il tranche. Sans
           le nom exact, les fiches qui portent ses mots sont classées. */
        const proches = data.etat === 'client-proche'
          ? classerClientsOdoo(data.cherche || payload.client, data.candidats || [])
          : [];
        setOdooInfo({
          numero: payload.numero, etat: 'client', payload, script: scriptSecours,
          clientId: options?.clientId, dryRun: !!options?.dryRun,
          candidats: data.etat === 'client-proche' ? proches : data.candidats || [],
          message: data.etat === 'client-ambigu'
            ? `Plusieurs fiches répondent à « ${data.cherche} ».`
            : proches.length
              ? `Aucune société « ${data.cherche} » dans Odoo. Ces fiches portent ses mots — laquelle est la bonne ?`
              : `Aucune société « ${data.cherche} » dans Odoo.`,
        });
        return;
      }

      if (data?.etat === 'verifie') {
        setOdooInfo({
          numero: payload.numero, etat: 'verifie', payload, script: scriptSecours,
          negoce: data.rapport?.negoce || [],
          aRattacher: data.rapport?.aRattacher || [],
          contact: data.rapport?.contact,
          chantier: data.rapport?.chantier,
          message: `${data.rapport?.client?.nom} — `
            + `${(data.rapport?.articles || []).length} article(s) reconnu(s) `
            + `sur ${data.rapport?.lignes} ligne(s). Rien n'a été écrit.`,
        });
        return;
      }

      setOdooInfo({
        numero: payload.numero, etat: 'cree', payload, script: scriptSecours,
        url: data?.url, numeroOdoo: data?.numero, orderId: data?.orderId ? Number(data.orderId) : undefined, montantHT: data?.montantHT,
        lignes: data?.lignes, erreurs: data?.erreurs || [],
        negoce: data?.rapport?.negoce || [],
        aRattacher: data?.rapport?.aRattacher || [],
        contact: data?.rapport?.contact,
        chantier: data?.rapport?.chantier,
      });
      /* Le devis du CRM retient son devis Odoo : le mail d'envoi cite
         « DEV-… / AF… » et joint le PDF d'Odoo (`devisOdooEnvoi.ts`). */
      if (data?.numero) {
        const lien: DevisOdooLie = {
          numero: String(data.numero),
          ...(data.orderId ? { id: Number(data.orderId) } : {}),
          ...(typeof data.montantHT === 'number' ? { montantHT: data.montantHT } : {}),
          le: new Date().toISOString(),
        };
        updateDevis(prev => prev.map(d => d.numero === payload.numero ? { ...d, odoo: lien } : d));
      }
      if (data?.url) window.open(data.url, '_blank', 'noopener');
    } catch (e) {
      let transport = '';
      try { transport = await envoyerVersOdoo(payload); } catch { /* ni serveur ni presse-papiers */ }
      setOdooInfo({
        numero: payload.numero, etat: 'echec', payload, script: scriptSecours,
        transport, message: (e as Error).message,
      });
    }
  }, [updateDevis]);
  const [moFiches, setMoFiches] = useState<MoFiche[]>([]);
  const [moFolderName, setMoFolderName] = useState<string | null>(null);
  const [moSearching, setMoSearching] = useState(false);
  const [probabiliteReussite, setProbabiliteReussite] = useState<number>(0);
  const [dateRealisation, setDateRealisation] = useState('');
  const [moGenerating, setMoGenerating] = useState(false);
  const moPrintRef = useRef<HTMLDivElement>(null);
  const [lignes, setLignes] = useState<LigneDevis[]>([]);

  /* UN ARTICLE CITÉ PAR LE DEVIS DOIT S'AFFICHER, CATALOGUE COMPLET OU NON.
     Le devis DEV-2026-096 montrait « — Libre — » sur ses six lignes : leurs
     articles existaient, mais la plage du catalogue qui les portait avait
     été refusée par une base surchargée. On les lit alors un par un. */
  useEffect(() => {
    const manquants = lignes
      .map(l => l.produitId)
      .filter((id): id is string => !!id && !produitParId(produits, id));
    if (manquants.length) void assurerProduits(manquants);
  }, [lignes, produits, assurerProduits]);
  // Idem pour les articles des systèmes : leur coût chantier en a besoin.
  useEffect(() => {
    const manquants = devis
      .filter(d => d.statut === 'système')
      .flatMap(d => d.lignes.map(l => l.produitId))
      .filter((id): id is string => !!id && !produitParId(produits, id));
    if (manquants.length) void assurerProduits(manquants);
  }, [devis, produits, assurerProduits]);
  const [undoStack, setUndoStack] = useState<LigneDevis[][]>([]);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [selectedLignes, setSelectedLignes] = useState<Set<string>>(new Set());
  function toggleLigneSelection(id: string) {
    setSelectedLignes(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  }
  const lignesRef = useRef<LigneDevis[]>([]);
  lignesRef.current = lignes;
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  // Synchronisation du défilement horizontal en-tête ↔ lignes (vue tableau)
  const ligneHeaderScrollRef = useRef<HTMLDivElement>(null);
  const ligneBodyScrollRef = useRef<HTMLDivElement>(null);
  const dragScrollRafRef = useRef<number | null>(null);
  const dragClientYRef = useRef<number>(0);
  const [dialogTab, setDialogTab] = useState<'devis' | 'comparatif' | 'mo' | 'crm' | 'notes'>('devis');
  const [selectedFournisseurPerLigne, setSelectedFournisseurPerLigne] = useState<Record<string, string>>({});
  // Comparatif — édition manuelle du PU Achat
  const [portAchatManuel, setPortAchatManuel] = useState<number | null>(null);
  /** Transport choisi par fournisseur dans le détail du port (« affretement:2 ») : son prix fait le coût du port. */
  const [choixTransport, setChoixTransport] = useState<Record<string, string>>({});
  const [compaEditingId, setCompaEditingId] = useState<string | null>(null); // ligneId ou '__transport__'
  const [compaEditingField, setCompaEditingField] = useState<'achat' | 'vente' | 'coeff'>('achat');
  const [compaEditVal, setCompaEditVal] = useState('');
  const [fraisPortHT, setFraisPortHT] = useState(0);
  const [fraisPortTVA, setFraisPortTVA] = useState(20);
  const [fraisPortAuto, setFraisPortAuto] = useState(true);
  const [transporteur, setTransporteur] = useState<TransporteurType>('standard');
  const [coeffTransport, setCoeffTransport] = useState(1.4);
  const [expressJ1, setExpressJ1] = useState(false);
  const [coeffExpress, setCoeffExpress] = useState(1.8);
  const [modeCalcul, setModeCalcul] = useState<'standard' | 'surface'>('standard');
  const [surfaceGlobaleM2, setSurfaceGlobaleM2] = useState(0);
  /* Ce que mesure la surface globale : m² ou mètres linéaires. Au ml, les
     quantités se calculent avec la conso au ml des articles (kg/ml). */
  const [uniteSurface, setUniteSurface] = useState<UniteSurface>('m2');
  const prevUniteSurfaceRef = useRef<UniteSurface>('m2');
  /* Écrite seulement au ml, ou pour revenir au m² un devis qui était au ml :
     tant que la colonne `unite_surface` manque, l'envoyer ferait rejeter la
     ligne entière par PostgREST. */
  const uniteSurfaceAEcrire: UniteSurface | undefined =
    uniteSurface === 'ml' || devis.find(d => d.id === editingId)?.uniteSurface ? uniteSurface : undefined;
  /* Une ligne peut porter sa propre unité (sol au m², joints au ml) : sinon celle du devis.
     Sa surface ne reprend la globale que si les deux unités concordent. */
  const uniteL = (l: Pick<LigneDevis, 'uniteSurface'>) => uniteDeLigne(l, uniteSurface);
  const surfaceL = (l: Pick<LigneDevis, 'surfaceM2' | 'uniteSurface'>) => surfaceDeLigne(l, surfaceGlobaleM2, uniteSurface);
  /* Sans colonnes « Linéaire » / « Conso. kg/ml », Surface et Conso. suivent l'unité du devis ;
     avec elles, chaque colonne garde son unité et la ligne se lit dans celle de la sienne. */
  const libelleColonne = (key: TLCKey, label: string) =>
    uniteSurface !== 'ml' ? label
      : key === 'surface' && !visibleLigneCols.has('lineaire') ? 'Linéaire ml'
      : key === 'conso' && !visibleLigneCols.has('consoMl') ? 'Conso. kg/ml' : label;
  const [adresseLivraisonId, setAdresseLivraisonId] = useState('');
  const [contactLivraisonId, setContactLivraisonId] = useState('');

  /**
   * Relit le stock Odoo des SEULS articles présents dans le devis ouvert.
   *
   * Au moment de chiffrer, savoir ce qu'il reste en magasin change la
   * réponse qu'on donne au client. Mais on ne relit que les quelques lignes
   * du devis, jamais le catalogue : `qty_available` est un champ calculé chez
   * Odoo, et le demander en masse ralentirait l'ouverture de l'écran — ce
   * qu'on vient justement de corriger ailleurs.
   */
  useEffect(() => {
    if (!dialogOpen || !lignes.length) return;
    const refs = lignes
      .map(l => {
        const p = produitParId(produits, l.produitId);
        return l.referenceOdoo || p?.referenceOdoo || p?.reference || '';
      })
      .filter(Boolean);
    if (!refs.length) return;
    let annule = false;
    rafraichirStockOdoo(refs).then(stocks => {
      if (annule || !Object.keys(stocks).length) return;
      const lu = new Date().toISOString();
      updateProduits(prev => prev.map(x => {
        const v = stocks[String(x.referenceOdoo || x.reference).toUpperCase()];
        return v ? { ...x, stockOdoo: v.dispo, stockOdooPrevu: v.prevu, stockOdooMaj: lu } : x;
      }));
    });
    return () => { annule = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dialogOpen]);

  /**
   * Rassemble le devis en cours et l'envoie à Odoo.
   *
   * `verifier` n'écrit rien : il ne fait que résoudre le client et les
   * articles, et rendre son compte rendu.
   */
  const preparerOdoo = useCallback(async (verifier: boolean) => {
    try {
      if (!editingId) return;
      save(true);
      const selectedClient = clients.find(c => c.id === clientId);
      if (!selectedClient) { toast.error('Client introuvable'); return; }
      const defaultName = selectedClient.societe || selectedClient.nom;
      const odooNom = promptOdooPartnerName(clientId, defaultName);
      if (odooNom === null) return;
      const contact = (selectedClient.contacts || []).find(ct => ct.id === contactId);
      const contactNom = contact ? [contact.prenom, contact.nom].filter(Boolean).join(' ') : undefined;
      const enregistre = devis.find(d => d.id === editingId);
      const current: DevisType = {
        id: editingId, numero: enregistre?.numero || editingId,
        clientId, contactId: contactId || undefined,
        dateCreation, dateValidite, statut, lignes, referenceAffaire, chantier,
        systeme: systeme || undefined, notes, conditions, fraisPortHT, fraisPortTVA, modeCalcul,
        /* Le mode d'expédition (« FRAIS DE PORT SH DE 26 A 100KG ») vit sur le
           devis enregistré, pas dans le formulaire : l'oublier ici envoyait
           le port sous l'article générique [PORT]. */
        ...(fraisPortHT > 0 && enregistre?.fraisPortLibelle ? { fraisPortLibelle: enregistre.fraisPortLibelle } : {}),
        surfaceGlobaleM2: modeCalcul === 'surface' ? surfaceGlobaleM2 : undefined,
        uniteSurface,
      };
      const opts = { surface: surfaceGlobaleM2 || 0, contactNom, contact, odooPartnerName: odooNom };
      await lancerOdoo(
        buildOdooPayload(current, selectedClient, produits, opts),
        genererScriptOdoo(current, selectedClient, produits, opts),
        { dryRun: verifier, clientId, partnerId: getOdooPartnerId(clientId, odooNom) },
      );
    } catch (err) {
      toast.error('Erreur lors de la préparation du devis Odoo');
      console.error(err);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingId, clientId, contactId, clients, devis, produits, dateCreation, dateValidite,
      statut, lignes, referenceAffaire, chantier, systeme, notes, conditions, fraisPortHT, fraisPortTVA,
      modeCalcul, surfaceGlobaleM2, uniteSurface]);

  /**
   * Crée dans Odoo un devis de la LISTE, sans l'ouvrir.
   *
   * `preparerOdoo` lit le formulaire ouvert : depuis la liste il n'y en a pas,
   * c'est donc le devis ENREGISTRÉ qui part — ses lignes, son client, son
   * contact. Même envoi (`lancerOdoo`), même dialogue de suivi, rendu au
   * niveau de la page.
   */
  const creerDevisOdooDepuisListe = useCallback(async (d: DevisType) => {
    try {
      const client = clients.find(c => c.id === d.clientId);
      if (!client) { toast.error('Client introuvable'); return; }
      const odooNom = promptOdooPartnerName(client.id, client.societe || client.nom);
      if (odooNom === null) return;
      const contact = (client.contacts || []).find(ct => ct.id === d.contactId);
      const contactNom = contact ? [contact.prenom, contact.nom].filter(Boolean).join(' ') : undefined;
      const opts = { surface: d.surfaceGlobaleM2 || 0, contactNom, contact, odooPartnerName: odooNom };
      await lancerOdoo(
        buildOdooPayload(d, client, produits, opts),
        genererScriptOdoo(d, client, produits, opts),
        { dryRun: false, clientId: client.id, partnerId: getOdooPartnerId(client.id, odooNom) },
      );
    } catch (err) {
      toast.error('Erreur lors de la préparation du devis Odoo');
      console.error(err);
    }
  }, [clients, produits, lancerOdoo]);


  // Archive
  const [archiveDialogOpen, setArchiveDialogOpen] = useState(false);
  const [archiveTarget, setArchiveTarget] = useState<DevisType | null>(null);
  useEffect(() => {
    try { localStorage.setItem('crm_devis_filters', JSON.stringify({ filterClient, filterPeriode, sortBy })); } catch {}
  }, [filterClient, filterPeriode, sortBy]);

  // CRM tab in devis dialog
  const { actions: crmActions, addAction: addCrmAction } = useCrmActions();
  const [crmActionDialogOpen, setCrmActionDialogOpen] = useState(false);
  const [editingCrmAction, setEditingCrmAction] = useState<import('@/lib/store').CrmAction | null>(null);

  const filtered = devis.filter(d => {
    // Périmètre commercial : un non-admin ne voit que ses propres devis.
    if (!isAdmin && d.userId && d.userId !== userId) return false;
    const client = clients.find(c => c.id === d.clientId);
    const q = search.toLowerCase();
    const matchSearch = [d.numero, client?.nom, client?.societe, d.statut, d.referenceAffaire, d.chantier, d.systeme, d.notes].some(v => v?.toLowerCase().includes(q))
      || d.lignes.some(l => l.variantesChoisies && valeursVisibles(l.variantesChoisies).some(v => v.toLowerCase().includes(q)));
    if (!matchSearch) return false;
    const cs = parseChoiceFilter(colFiltersD.statut || '');
    /* ACCEPTÉS, EXPIRÉS, ARCHIVÉS ET SYSTÈME (MODÈLES) MASQUÉS PAR DÉFAUT — la liste
       montre ce qui reste à faire ; ils ne paraissent que lorsque le filtre de
       statut les sélectionne. Une exclusion (« sauf brouillon ») ne les fait
       pas revenir. Ancien réglage `showArchived` supprimé : sans bouton pour
       l'éteindre, il restait allumé. */
    const statutChoisi = (s: string) => filterStatut === s || cs.only === s;
    if (STATUTS_MASQUES.includes(d.statut) && !statutChoisi(d.statut)) return false;
    if (filterStatut !== 'tous' && d.statut !== filterStatut) return false;
    if (filterClient !== 'tous' && d.clientId !== filterClient) return false;
    if (filterProduit.trim()) {
      const fp = filterProduit.trim().toLowerCase();
      const inLignes = d.lignes.some(l => {
        if (l.description?.toLowerCase().includes(fp)) return true;
        const p = l.produitId ? produitParId(produits, l.produitId) : null;
        return p && (p.reference.toLowerCase().includes(fp) || p.description.toLowerCase().includes(fp));
      });
      if (!inLignes) return false;
    }
    // En vue tableau, la période est gérée par le filtre de la colonne Date
    if (filterPeriode !== 'tous' && devisView !== 'tableau') {
      const now = new Date();
      const dateD = new Date(d.dateCreation);
      if (filterPeriode === 'mois' && (dateD.getMonth() !== now.getMonth() || dateD.getFullYear() !== now.getFullYear())) return false;
      if (filterPeriode === 'trimestre') {
        const qNow = Math.floor(now.getMonth() / 3);
        const qD = Math.floor(dateD.getMonth() / 3);
        if (qD !== qNow || dateD.getFullYear() !== now.getFullYear()) return false;
      }
      if (filterPeriode === 'annee' && dateD.getFullYear() !== now.getFullYear()) return false;
    }
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    const clientA = clients.find(c => c.id === a.clientId);
    const clientB = clients.find(c => c.id === b.clientId);
    switch (sortBy) {
      case 'date_asc':  return a.dateCreation.localeCompare(b.dateCreation);
      case 'date_desc': return b.dateCreation.localeCompare(a.dateCreation);
      case 'total_asc':  return calculerTotalDevis(a.lignes, a.fraisPortHT || 0, a.fraisPortTVA ?? 20).totalHT - calculerTotalDevis(b.lignes, b.fraisPortHT || 0, b.fraisPortTVA ?? 20).totalHT;
      case 'total_desc': return calculerTotalDevis(b.lignes, b.fraisPortHT || 0, b.fraisPortTVA ?? 20).totalHT - calculerTotalDevis(a.lignes, a.fraisPortHT || 0, a.fraisPortTVA ?? 20).totalHT;
      case 'numero_asc':  return a.numero.localeCompare(b.numero);
      case 'numero_desc': return b.numero.localeCompare(a.numero);
      case 'client_asc':  return (clientA?.societe || clientA?.nom || '').localeCompare(clientB?.societe || clientB?.nom || '');
      case 'client_desc': return (clientB?.societe || clientB?.nom || '').localeCompare(clientA?.societe || clientA?.nom || '');
      case 'statut_asc':  return a.statut.localeCompare(b.statut);
      case 'statut_desc': return b.statut.localeCompare(a.statut);
      case 'refAffaire_asc':  return (a.referenceAffaire || '').localeCompare(b.referenceAffaire || '');
      case 'refAffaire_desc': return (b.referenceAffaire || '').localeCompare(a.referenceAffaire || '');
      case 'chantier_asc':  return (a.chantier || '').localeCompare(b.chantier || '');
      case 'chantier_desc': return (b.chantier || '').localeCompare(a.chantier || '');
      case 'systeme_asc':  return (a.systeme || '').localeCompare(b.systeme || '');
      case 'systeme_desc': return (b.systeme || '').localeCompare(a.systeme || '');
      case 'validite_asc':  return a.dateValidite.localeCompare(b.dateValidite);
      case 'validite_desc': return b.dateValidite.localeCompare(a.dateValidite);
      // Sans coût chantier (pas de surface) : toujours en fin de liste.
      case 'coutChantier_asc':  return (coutChantierParDevis.get(a.id) ?? Infinity) - (coutChantierParDevis.get(b.id) ?? Infinity) || 0;
      case 'coutChantier_desc': return (coutChantierParDevis.get(b.id) ?? -Infinity) - (coutChantierParDevis.get(a.id) ?? -Infinity) || 0;
      case 'port_asc':  return (a.fraisPortHT || 0) - (b.fraisPortHT || 0);
      case 'port_desc': return (b.fraisPortHT || 0) - (a.fraisPortHT || 0);
      // Sans relance prévue (devis non envoyé) : toujours en fin de liste.
      case 'relance_asc':  return (prochaineRelance(a) ?? '9999').localeCompare(prochaineRelance(b) ?? '9999');
      case 'relance_desc': return (prochaineRelance(b) ?? '').localeCompare(prochaineRelance(a) ?? '');
      default: return 0;
    }
  });

  // Tableau trié+filtré (colonne sort → remplace le sortBy select en mode tableau)
  // ⚠️ DOIT être déclaré APRÈS `sorted` : cette IIFE lit `sorted` à l'exécution.
  const aujourdhuiISO = formatDateISO(new Date());
  const idsDevis = devis.map(d => d.id).join(',');
  useEffect(() => {
    if (dialogOpen || chatterDevis || !idsDevis) return;
    let annule = false;
    chargerFichiersDevis(idsDevis.split(',')).then(m => { if (!annule) setFichiersParDevis(m); });
    return () => { annule = true; };
  }, [idsDevis, dialogOpen, chatterDevis]);

  // Relances dues, dans le périmètre du commercial (même règle que `filtered`).
  const nbARelancer = devisARelancer(devis.filter(d => isAdmin || !d.userId || d.userId === userId), aujourdhuiISO).length;
  const sortedTable = (() => {
    const NON_VIDE = '!empty';
    let arr = sorted;
    if (hasActiveFiltersD()) {
      arr = arr.filter(d => {
        const cl = clients.find(c => c.id === d.clientId);
        const fNum = colFiltersD.numero || '';
        if (fNum) { const nv = fNum === NON_VIDE; if (nv ? !d.numero?.trim() : !d.numero?.toLowerCase().includes(fNum.toLowerCase())) return false; }
        const cSt = parseChoiceFilter(colFiltersD.statut || '');
        if (cSt.mode === 'only' && !statutCorrespond(d, cSt.only, aujourdhuiISO)) return false;
        if (cSt.mode === 'exclude' && cSt.excluded.some(s => statutCorrespond(d, s, aujourdhuiISO))) return false;
        const fCl = colFiltersD.client || '';
        if (fCl && fCl !== NON_VIDE) {
          const q = fCl.toLowerCase();
          const cn = (cl?.societe || cl?.nom || '').toLowerCase();
          // Recherche aussi dans les contacts du client (nom, prénom, email, tél, fonction)
          const ct = d.contactId ? (cl?.contacts || []).find(c => c.id === d.contactId) : null;
          const inContact = ct
            ? [ct.nom, ct.prenom, ct.email, ct.telephone, ct.telephoneMobile, ct.fonction].some(v => v?.toLowerCase().includes(q))
            : (cl?.contacts || []).some(c => [c.nom, c.prenom, c.email, c.telephone, c.telephoneMobile, c.fonction].some(v => v?.toLowerCase().includes(q)));
          if (!cn.includes(q) && !inContact) return false;
        }
        const fRef = colFiltersD.refAffaire || '';
        if (fRef) { const nv = fRef === NON_VIDE; if (nv ? !d.referenceAffaire?.trim() : !(d.referenceAffaire || '').toLowerCase().includes(fRef.toLowerCase())) return false; }
        const fCh = colFiltersD.chantier || '';
        if (fCh) { const nv = fCh === NON_VIDE; if (nv ? !d.chantier?.trim() : !(d.chantier || '').toLowerCase().includes(fCh.toLowerCase())) return false; }
        const fSys = colFiltersD.systeme || '';
        if (fSys) { const nv = fSys === NON_VIDE; if (nv ? !d.systeme?.trim() : !(d.systeme || '').toLowerCase().includes(fSys.toLowerCase())) return false; }
        const fVal = colFiltersD.validite || '';
        if (fVal) {
          const todayStr = new Date().toISOString().split('T')[0];
          const horsDelai = !!d.dateValidite && d.dateValidite < todayStr;
          if (fVal === 'oui' && !horsDelai) return false;
          if (fVal === 'non' && horsDelai) return false;
        }
        const fDate = colFiltersD.date || '';
        if (fDate && !matchDateFilter(fDate, d.dateCreation)) return false;
        const fTotal = colFiltersD.totalHT || '';
        if (fTotal && !matchAmountFilter(fTotal, calculerTotalDevis(d.lignes, d.fraisPortHT || 0, d.fraisPortTVA ?? 20).totalHT)) return false;
        const fCom = colFiltersD.commercial || '';
        if (fCom && fCom !== nameOf(d.userId)) return false;
        return true;
      });
    }
    return arr;
  })();




  /**
   * ⚠️ **UN DEVIS ENREGISTRÉ GARDE LES PRIX DE SA CONCEPTION** (règle du
   * 21/10/2026). Un nouveau prix vaut pour les devis faits après lui, jamais
   * pour ceux d'avant.
   *
   * DEV-2026-039, réalisé le 11/06 pour 10 493,12 € (tarif revendeur du
   * jour), s'est retrouvé à 11 277,20 € puis affiché bien au-delà : les prix
   * FLOWFAST remis à jour les 19 et 20/10 ont été réappliqués à ses lignes,
   * sans que personne l'ait demandé, puis enregistrés en silence.
   *
   * Les lignes présentes à l'ouverture d'un devis enregistré sont donc
   * FIGÉES : un recalcul de quantité (surface, conso, catalyseur, granulats,
   * paliers) change la quantité, jamais le prix unitaire. Seuls la re-
   * tarification demandée (bouton, niveau, confirmées) et le choix d'un autre
   * article ou d'une autre variante posent le prix du jour. Une ligne AJOUTÉE
   * aujourd'hui prend, elle, le prix d'aujourd'hui.
   */
  const lignesFigeesRef = useRef<Set<string>>(new Set());
  const prixConserve = (l: Pick<LigneDevis, 'id' | 'prixUnitaireHT'>, prixDuJour: number): number =>
    lignesFigeesRef.current.has(l.id) ? l.prixUnitaireHT : prixDuJour;
  /* Les quantités CALCULÉES (catalyseur, granulats d'un mortier) ne bougent
     pas non plus à la seule ouverture : DEV-2026-039 passait de 7 à 5 sacs de
     Catalyst sans qu'on y touche. Elles suivent dès qu'on modifie ce qui les
     commande — résine, mortier, épaisseur, température. */
  const signatureOuvertureRef = useRef('');
  const signatureCalculs = (ls: LigneDevis[]) => JSON.stringify(ls
    .filter(l => l.produitId && !l.granulatDe && l.type !== 'groupe' && l.type !== 'soustotal' && l.type !== 'texte')
    /* Le catalyseur est le RÉSULTAT : seule sa température compte, pas sa quantité. */
    .map(l => estCatalyseur(produitParId(produits, l.produitId))
      ? [l.id, 'catalyseur', l.temperatureCatalyse ?? null]
      /* Ligne dosée en % (pigment) : sa conso et sa quantité sont le RÉSULTAT, seul son dosage compte. */
      : l.consoRelative ? [l.id, l.produitId, 'relative', l.consoRelative, l.surfaceM2 ?? null]
      /* Surface et conso : ce que pèse une résine au chantier, d'où se dosent catalyseur et pigment. */
      : [l.id, l.produitId, l.quantite, l.epaisseurMm ?? null, l.surfaceM2 ?? null, l.consommation ?? null, l.consommationMl ?? null]));
  const calculsAOuverture = (ls: LigneDevis[]) =>
    lignesFigeesRef.current.size > 0 && signatureCalculs(ls) === signatureOuvertureRef.current;
  /* Le PORT non plus : le calcul automatique tournait à chaque ouverture et
     l'enregistrement automatique l'écrivait — DEV-2026-157 perdait ses 178 €
     de port (franco atteint au barème du jour) du seul fait d'être ouvert.
     Empreinte de ce qui commande le port, prise à l'ouverture ; le calcul
     reprend dès qu'elle change (lignes, transporteur, express, case « auto »)
     et ne se refige plus. `null` = devis neuf ou déjà retouché. */
  const portOuvertureRef = useRef<string | null>(null);
  const signaturePort = (ls: LigneDevis[], auto: boolean) => JSON.stringify([
    ls.map(l => [l.id, l.produitId ?? null, l.quantite, l.prixUnitaireHT, l.remise ?? null]),
    auto, transporteur, coeffTransport, expressJ1, coeffExpress,
  ]);
  /** Re-tarifer un devis enregistré aux prix du jour se demande, et se confirme. */
  const accepteRetarif = (): boolean => lignesFigeesRef.current.size === 0
    || window.confirm(`Ce devis a été établi le ${new Date(dateCreation).toLocaleDateString('fr-FR')} : ses prix sont ceux de ce jour-là.\n\nLe re-tarifer aux prix d'aujourd'hui ?`);

  /** Modèles dont les lignes ont été insérées dans un devis pas encore enregistré (`insererLignesSysteme`). */
  const modelesAJoindreRef = useRef<string[]>([]);

  function populateForm(dOuvert: DevisType) {
    modelesAJoindreRef.current = [];
    /* Retour de la fiche article créée depuis une ligne libre : la ligne s'y
       relie avant tout le reste, comme si elle avait été enregistrée ainsi
       (ni port ni catalyseur ne se recalculent pour autant). L'enregistrement
       automatique l'écrit. */
    let d = dOuvert;
    const liaison = prendreLiaison(dOuvert.id);
    if (liaison) {
      const p = produitParId(produits, liaison.produitId);
      const client = clients.find(c => c.id === dOuvert.clientId);
      const niveau = dOuvert.niveauTarif || null;
      if (p && dOuvert.lignes.some(l => l.id === liaison.ligneId)) {
        d = { ...dOuvert, lignes: dOuvert.lignes.map(l => l.id !== liaison.ligneId ? l : lierLigneAuProduit(
          l, p, prixDeBase(p, l.quantite, client?.estRevendeur, niveau, niveau ? grilles[niveau] : undefined, grilles.R4, client?.remisesParCategorie, dOuvert.clientId),
        )) };
        toast.success(`Ligne reliée à l'article ${p.reference}`);
      } else {
        toast.warning('L\'article créé n\'a pas pu être relié à la ligne : choisissez-le dans la ligne.');
      }
    }
    /* Un devis déjà enregistré (il est dans la liste) fige ses lignes ; une
       version restaurée aussi — c'est le même devis. */
    lignesFigeesRef.current = devis.some(x => x.id === d.id)
      ? new Set(d.lignes.map(l => l.id))
      : new Set();
    signatureOuvertureRef.current = signatureCalculs(d.lignes);
    portOuvertureRef.current = lignesFigeesRef.current.size > 0
      ? signaturePort(d.lignes, d.fraisPortAuto ?? !(d.fraisPortHT > 0))
      : null;
    // Un modèle sans client s'ouvre sur le client SYSTEME.
    setClientId(d.clientId || (d.statut === 'système' ? clientSystemeCRM?.id : undefined) || d.clientId);
    setContactId(d.contactId || '');
    setDateCreation(d.dateCreation);
    setDateValidite(d.dateValidite);
    setStatut(d.statut);
    setDateEnvoi(d.dateEnvoi || '');
    setReferenceAffaire(d.referenceAffaire || '');
    setChantier(d.chantier || '');
    /* Un devis sans niveau enregistré le garde : lui imposer celui de la
       fiche client changerait ses prix à l'ouverture, sans que personne
       l'ait demandé. */
    setNiveauTarif(d.niveauTarif || '');
    setSysteme(d.systeme || '');
    setNotes(d.notes || '');
    setConditions(d.conditions || 'Paiement à 45 jours fin de mois à compter de la date de facturation.');
    setMoContent(d.moContent || '');
    setProbabiliteReussite(d.probabiliteReussite ?? 0);
    setDateRealisation(d.dateRealisation || '');
    setLignes(d.lignes.map(l => {
      const estArticle = (!l.type || l.type === 'ligne') && !!l.produitId;
      const prod = estArticle ? produitParId(produits, l.produitId) : undefined;
      let maj: Partial<LigneDevis> = {};

      /* LES DEVIS D'AVANT L'IMPORT DES DÉSIGNATIONS.
         Leurs lignes portent « IS KC1M », « IS POINT DE RASSEMBLEMENT » — la
         désignation du MODÈLE, la même pour toutes les déclinaisons — parce
         que c'est tout ce qu'on avait à l'époque. On la remplace par celle de
         la déclinaison, mais SEULEMENT si le libellé enregistré est
         exactement celui du modèle : c'est la preuve qu'il a été posé
         automatiquement et jamais retouché. Un libellé écrit ou corrigé à la
         main ne bouge pas. */
      if (prod) {
        const voulue = designationProduit(prod);
        if (voulue && (l.description || '').trim() === (prod.description || '').trim()
            && voulue !== (prod.description || '').trim()) {
          maj = { ...maj, description: voulue };
        }
      }

      /* ⚠️ Plus de re-tarification à l'ouverture. Les lignes à variante
         (prixDiff) étaient recalculées ici « pour corriger les valeurs sauvées
         avant le +prixDiff » — au prix du JOUR : ouvrir un devis de juin le
         re-tarifait aux prix d'octobre. Le prix enregistré fait foi. */

      return { ...l, ...maj, id: l.id };
    }));
    setFraisPortHT(d.fraisPortHT || 0);
    setFraisPortTVA(d.fraisPortTVA ?? 20);
    setFraisPortAuto(d.fraisPortAuto ?? !(d.fraisPortHT > 0));
    setAdresseLivraisonId(d.adresseLivraisonId || '');
    setContactLivraisonId(d.contactLivraisonId || '');
    setModeCalcul(d.modeCalcul || 'standard');
    prevSurfaceGlobaleRef.current = d.surfaceGlobaleM2 || 0;
    setSurfaceGlobaleM2(d.surfaceGlobaleM2 || 0);
    prevUniteSurfaceRef.current = d.uniteSurface === 'ml' ? 'ml' : 'm2';
    setUniteSurface(d.uniteSurface === 'ml' ? 'ml' : 'm2');
    setUniteEnAttente(null);
    prevClientIdRef.current = d.clientId;
    setDialogTab('devis');
    const fInit: Record<string, string> = {};
    for (const l of d.lignes) {
      if (!l.produitId) continue;
      const pfs = produitFournisseurs.filter(pf => pf.produitId === l.produitId);
      const prio = pfs.find(pf => pf.estPrioritaire) || pfs[0];
      // Le choix enregistré sur la ligne prime, tant que ce fournisseur vend encore l'article.
      const choisi = l.fournisseurId && pfs.some(pf => pf.fournisseurId === l.fournisseurId) ? l.fournisseurId : undefined;
      if (choisi) fInit[l.id] = choisi;
      else if (prio) fInit[l.id] = prio.fournisseurId;
    }
    setSelectedFournisseurPerLigne(fInit);
    setPortAchatManuel(d.portAchatManuel ?? null);
    setChoixTransport(d.choixTransport ?? {});
    setCompaEditingId(null);
    setUndoStack([]);
  }

  function openNew() {
    modelesAJoindreRef.current = [];
    lignesFigeesRef.current = new Set();   // devis neuf : prix du jour
    portOuvertureRef.current = null;       // et port calculé
    openedViaUrlRef.current = false;
    returnToRef.current = null;
    setEditingId(null);
    setClientId('');
    setContactId('');
    setDateCreation(new Date().toISOString().split('T')[0]);
    setDateValidite(new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0]);
    setStatut('brouillon');
    setDateEnvoi('');
    setReferenceAffaire('');
    setNiveauTarif('');
    setSysteme('');
    setNotes('');
    setConditions('Paiement à 45 jours fin de mois à compter de la date de facturation.');
    setMoContent('');
    setProbabiliteReussite(0);
    setDateRealisation('');
    setLignes([{ id: generateId(), description: '', quantite: 1, unite: 'pièce', prixUnitaireHT: 0, tva: 20, remise: 0 }]);
    setFraisPortHT(0);
    setFraisPortTVA(20);
    setFraisPortAuto(true);
    setTransporteur('standard');
    setCoeffTransport(1.4);
    setExpressJ1(false);
    setCoeffExpress(1.8);
    setModeCalcul('standard');
    prevSurfaceGlobaleRef.current = 0;
    setSurfaceGlobaleM2(0);
    prevUniteSurfaceRef.current = 'm2';
    setUniteSurface('m2');
    setUniteEnAttente(null);
    prevClientIdRef.current = '';
    setDialogTab('devis');
    setSelectedFournisseurPerLigne({});
    setPortAchatManuel(null);
    setChoixTransport({});
    setCompaEditingId(null);
    setAdresseLivraisonId('');
    setUndoStack([]);
    setDialogOpen(true);
  }

  function openEdit(d: DevisType) {
    openedViaUrlRef.current = false; // ouverture directe (liste)
    returnToRef.current = null;
    setEditingId(d.id);
    populateForm(d);
    setDialogOpen(true);
  }

  function createProforma(d: DevisType) {
    const prefix = serieDe('PRO', d.societeId);
    const numero = prochainNumero(facturesClient, prefix);
    const client = clients.find(c => c.id === d.clientId);
    const total = calculerTotalDevis(d.lignes, d.fraisPortHT || 0, d.fraisPortTVA ?? 20);
    const proforma: FactureClient = {
      id: generateId(),
      numero,
      clientId: d.clientId,
      devisId: d.id,
      dateCreation: new Date().toISOString().split('T')[0],
      statut: 'brouillon',
      lignes: d.lignes,
      totalHT: total.totalHT,
      totalTVA: total.totalTVA,
      totalTTC: total.totalTTC,
      fraisPortHT: d.fraisPortHT || 0,
      referenceAffaire: d.referenceAffaire,
      estProforma: true,
    };
    updateFacturesClient(prev => [...prev, proforma]);
    toast.success(`Proforma ${numero} créée`, {
      action: { label: 'Voir', onClick: () => navigate('/factures-client?search=' + encodeURIComponent(numero)) },
    });
  }

  // Copie les pièces jointes (notes + fichiers, dont le PDF Mise en œuvre) d'un devis vers un autre
  async function copyDevisPiecesJointes(srcId: string, newId: string): Promise<number> {
    const { data: pjs } = await supabase
      .from('devis_pieces_jointes')
      .select('*')
      .eq('devis_id', srcId)
      .order('date', { ascending: true });
    if (!pjs || pjs.length === 0) return 0;
    const newPjs: any[] = [];
    for (const pj of pjs) {
      const newPjId = generateId();
      if (pj.type === 'fichier' && pj.fichier_url) {
        const pathMatch = (pj.fichier_url as string).match(/\/devis-pj\/([^?]+)/);
        if (pathMatch) {
          const oldPath = decodeURIComponent(pathMatch[1]);
          const newPath = oldPath.replace(srcId, newId);
          const { error: copyErr } = await supabase.storage.from('devis-pj').copy(oldPath, newPath);
          if (!copyErr) {
            const { data: { publicUrl } } = supabase.storage.from('devis-pj').getPublicUrl(newPath);
            newPjs.push({ ...pj, id: newPjId, devis_id: newId, fichier_url: publicUrl });
          }
        }
      } else {
        newPjs.push({ ...pj, id: newPjId, devis_id: newId });
      }
    }
    if (newPjs.length > 0) await supabase.from('devis_pieces_jointes').insert(newPjs);
    return newPjs.length;
  }

  async function duplicate(d: DevisType) {
    // La copie reste dans la société de l'original (le spread copie societeId).
    const numero = prochainNumeroDevis(devis, undefined, numerosLiberes, serieDe('DEV', d.societeId, false));
    const newId = generateId();
    const newDevis: DevisType = {
      ...d,
      id: newId,
      numero,
      dateCreation: new Date().toISOString().split('T')[0],
      dateValidite: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
      statut: 'brouillon',
      lignes: copierLignes(d.lignes, generateId),
    };
    updateDevis(prev => [...prev, newDevis]);
    const n = await copyDevisPiecesJointes(d.id, newId);
    toast.success(n > 0 ? `Devis dupliqué avec ${n} pièce${n > 1 ? 's jointes' : ' jointe'}` : 'Devis dupliqué');
  }

  // Duplique un modèle « système » puis le remplit avec les infos dictées (client, chantier, surface…)
  async function duplicateSystemeEtRemplir(sysDevis: DevisType, opts: {
    client?: typeof clients[number]; chantier?: string; systeme?: string; surf: number; dictees: LigneDevis[];
    /** Demande par teinte (`demandeTeintes.ts`) : un pigment par teinte, à la place de celui du modèle. */
    teintes?: LigneDevis[];
    /** Les zones de la demande et leur calcul, en note de tête. */
    noteZones?: string;
  }) {
    const numero = prochainNumeroDevis(devis, undefined, numerosLiberes, serieDe('DEV', undefined, false));
    const newId = generateId();
    const surf = opts.surf;
    /* Lignes du modèle (nouveaux ids) + lignes dictées : quantités recalculées à la surface,
       et TOUTE ligne d'article re-tarifée pour le client — le modèle porte des prix publics
       (Gabarit BA0 à 561,86 € au lieu des 393,30 € de la remise ACCESSOIRES du client). */
    const unite: UniteSurface = sysDevis.uniteSurface ?? 'm2';
    const applySurface = (l: LigneDevis): LigneDevis => {
      if (l.type && l.type !== 'ligne') return l;
      const prod = l.produitId ? produitParId(produits, l.produitId) : null;
      if (!prod) return l;
      // Une ligne du modèle dans l'autre unité garde sa quantité : la surface dictée ne la concerne pas.
      const quantite = surf > 0 && uniteDeLigne(l, sysDevis.uniteSurface) === unite && consoPourSurface(prod, consoDeLigne(l, unite), unite) != null
        ? calcQuantiteSurface(prod, surf, consoDeLigne(l, unite), undefined, unite)
        : l.quantite;
      const prix = getPrixLigne(prod, quantite, l.variantesChoisies, opts.client?.estRevendeur, opts.client?.niveauTarif ?? null, opts.client?.remisesParCategorie, opts.client?.id ?? null);
      /* Une ligne qui portait la surface du MODÈLE (215 m²) porte celle du chantier :
         sinon elle affiche 215 m² en face d'une quantité calculée pour 637. */
      const suitLeChantier = surf > 0 && l.surfaceM2 != null && l.surfaceM2 === sysDevis.surfaceGlobaleM2;
      return { ...l, quantite, prixUnitaireHT: prix, ...(suitLeChantier ? { surfaceM2: surf } : {}) };
    };
    const article = (id: string | undefined) => produitParId(produits, id);
    /* La remise du MODÈLE tombe sur une ligne re-tarifée : le prix du client est déjà
       net (voir `insererLignesSysteme`). Une remise dictée, elle, reste. */
    let duModele = copierLignes(sysDevis.lignes, generateId).map(l => {
      const r = applySurface(l);
      return r !== l ? { ...r, remise: 0 } : r;
    });
    /* « Qté chantier » : les couches d'un même article s'arrondissent une fois
       au conditionnement (0,4 + 0,6 kg/m² de SF41 Blank = 46 kits, pas 19 + 28). */
    const chantier = unite === 'm2' ? quantitesChantier(duModele, surf, id => article(id)?.poids) : new Map<string, number>();
    if (chantier.size) {
      duModele = duModele.map((l) => {
        const q = chantier.get(l.id);
        const prod = article(l.produitId);
        if (q == null || !prod) return l;
        return { ...l, quantite: q, ...(q > 0 ? { prixUnitaireHT: getPrixLigne(prod, q, l.variantesChoisies, opts.client?.estRevendeur, opts.client?.niveauTarif ?? null, opts.client?.remisesParCategorie, opts.client?.id ?? null) } : {}) };
      });
    }
    /* Demande par teinte : le pigment unique du modèle laisse la place à un pigment par teinte. */
    if (opts.teintes?.length) duModele = remplacerPigments(duModele, opts.teintes, l => estLignePigment(l, article));
    const lignes: LigneDevis[] = [
      ...(opts.noteZones?.trim()
        ? [{ id: generateId(), type: 'texte' as const, description: opts.noteZones.trim(), quantite: 0, unite: '', prixUnitaireHT: 0, tva: 20, remise: 0 }]
        : []),
      ...duModele,
      ...opts.dictees.map(applySurface),
    ];
    const newDevis: DevisType = {
      ...sysDevis,
      id: newId,
      // Le modèle est un gabarit : le devis rempli va dans la société active.
      societeId: undefined,
      marque: undefined,
      numero,
      dateCreation: new Date().toISOString().split('T')[0],
      dateValidite: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
      statut: 'brouillon',
      clientId: opts.client?.id ?? '',
      contactId: undefined,
      contactLivraisonId: undefined,
      adresseLivraisonId: undefined,
      referenceAffaire: opts.chantier || '',
      systeme: opts.systeme || sysDevis.systeme,
      modeCalcul: surf > 0 ? 'surface' : (sysDevis.modeCalcul || 'standard'),
      surfaceGlobaleM2: surf > 0 ? surf : sysDevis.surfaceGlobaleM2,
      probabiliteReussite: 0,
      dateRealisation: undefined,
      dateEnvoi: undefined,
      lignes,
    };
    updateDevis(prev => [...prev, newDevis]);
    openEdit(newDevis); // ouvre la copie persistée pour vérification / enregistrement
    const n = await copyDevisPiecesJointes(sysDevis.id, newId);
    toast.success(`Modèle « ${sysDevis.systeme || sysDevis.numero} » dupliqué${n > 0 ? ` (+ ${n} pièce${n > 1 ? 's' : ''})` : ''} et pré-rempli`);
  }

  /**
   * Ajoute au devis ouvert les lignes d'un modèle de système (« + lignes » du
   * champ Système) : nouveaux identifiants, quantités et prix recalculés à la
   * surface du devis et au tarif de son client — la règle de
   * `duplicateSystemeEtRemplir`, sans créer de nouveau devis. Les lignes vides
   * du devis (aucun article, aucun texte) cèdent la place.
   */
  function insererLignesSysteme(id: string) {
    const sys = devis.find(d => d.id === id);
    if (!sys) return;
    const client = clients.find(c => c.id === clientId);
    const surf = surfaceGlobaleM2 > 0 ? surfaceGlobaleM2 : (sys.surfaceGlobaleM2 || 0);
    // La surface du devis garde son unité ; reprise du modèle, elle prend la sienne.
    const unite: UniteSurface = surfaceGlobaleM2 > 0 ? uniteSurface : (sys.uniteSurface ?? 'm2');
    let auPrixClient = 0;
    const nouvelles = copierLignes(sys.lignes, generateId).map(l => {
      if (l.type && l.type !== 'ligne') return l;
      const prod = l.produitId ? produitParId(produits, l.produitId) : null;
      if (!prod) return l;
      /* Toute ligne d'article prend le tarif du client du devis, pas le prix (public) du
         modèle : seules les lignes chiffrées à la surface étaient re-tarifées. Le prix
         spécifique du client (fiche client → Tarifs) passe avant tout (`prixDeBase`).
         ⚠️ La REMISE du modèle tombe : le prix du client est déjà net, la garder
         l'appliquait deux fois (SYS Flowfast 215 2mm Quartz collor, 4 lignes remisées). */
      const quantite = surf > 0 && uniteDeLigne(l, sys.uniteSurface) === unite && consoPourSurface(prod, consoDeLigne(l, unite), unite) != null
        ? calcQuantiteSurface(prod, surf, consoDeLigne(l, unite), undefined, unite)
        : l.quantite;
      if (clientId && prixClientDeProduit(clientId, prod)) auPrixClient++;
      return { ...l, quantite, remise: 0, prixUnitaireHT: getPrixLigne(prod, quantite, l.variantesChoisies, client?.estRevendeur) };
    });
    saveSnapshot();
    if (surf > 0 && !(surfaceGlobaleM2 > 0)) { setSurfaceGlobaleM2(surf); prevUniteSurfaceRef.current = unite; setUniteSurface(unite); setModeCalcul('surface'); }
    setLignes(prev => [
      ...prev.filter(l => !((!l.type || l.type === 'ligne') && !l.produitId && !(l.description || '').trim())),
      ...nouvelles,
    ]);
    toast.success(`${nouvelles.length} ligne(s) du système « ${sys.systeme || sys.numero} » ajoutée(s)${surf > 0 ? ` — recalculées pour ${surf} ${libelleSurface(unite)}` : ''}${auPrixClient ? `, dont ${auPrixClient} au prix spécifique du client` : ''}.`);
    /* Les fichiers du modèle (fiche récap, fiche produit…) suivent ses lignes :
       tout de suite sur un devis enregistré, au 1er enregistrement sinon. */
    if (editingId) void joindreFichiersModeles([id], editingId);
    else if (!modelesAJoindreRef.current.includes(id)) modelesAJoindreRef.current.push(id);
  }

  async function joindreFichiersModeles(modeles: string[], devisId: string) {
    const joints: string[] = [];
    try {
      for (const m of modeles) joints.push(...await copierFichiersDevis(m, devisId));
    } catch (e) {
      toast.error(`Fichiers du modèle non joints : ${e instanceof Error ? e.message : String(e)}`);
      return;
    }
    if (!joints.length) return;
    toast.success(`${joints.length} fichier${joints.length > 1 ? 's' : ''} du modèle joint${joints.length > 1 ? 's' : ''} au devis`, { description: joints.join(' · ') });
    if (devisId === editingId) {
      const { data } = await supabase.from('devis_pieces_jointes')
        .select('id, type, contenu, fichier_nom, fichier_url, fichier_taille, fichier_mime, confidentiel, date')
        .eq('devis_id', devisId).order('date', { ascending: false });
      setSidebarPjs((data ?? []).map(r => ({
        id: r.id, type: r.type, contenu: r.contenu ?? undefined,
        fichierNom: r.fichier_nom ?? undefined, fichierUrl: r.fichier_url ?? undefined,
        fichierTaille: r.fichier_taille ?? undefined, fichierMime: r.fichier_mime ?? undefined,
        confidentiel: r.confidentiel ?? false, date: r.date,
      })));
    }
  }

  const [newLigneId, setNewLigneId] = useState<string | null>(null);

  function saveSnapshot() {
    setUndoStack(prev => [...prev.slice(-29), lignesRef.current]);
  }

  function undo() {
    setUndoStack(prev => {
      if (prev.length === 0) return prev;
      setLignes(prev[prev.length - 1]);
      return prev.slice(0, -1);
    });
  }

  /* Une ligne à VARIANTE COMPOSÉE garde toujours sa teinte (RAL…) inscrite : celle que
     l'écran montrait par défaut (la première option) n'était pas enregistrée sur certaines
     lignes, et le choix « sautait » dès qu'une autre ligne était ajoutée. On l'inscrit une
     fois : le prix ne change pas (la première option est déjà celle du calcul). */
  useEffect(() => {
    const manque = (l: LigneDevis) => {
      if (!l.produitId || !l.variantesChoisies?.[CLE_COMPO]) return false;
      const dims = produitParId(produits, l.produitId)?.variantes ?? [];
      return dims.some(d => d.options.length > 0 && !l.variantesChoisies?.[d.id]);
    };
    if (!lignes.some(manque)) return;
    setLignes(prev => prev.map(l => {
      if (!manque(l)) return l;
      const dims = produitParId(produits, l.produitId!)?.variantes ?? [];
      return {
        ...l,
        variantesChoisies: {
          ...Object.fromEntries(dims.filter(d => d.options.length > 0 && !l.variantesChoisies?.[d.id]).map(d => [d.id, d.options[0].label])),
          ...l.variantesChoisies,
        },
      };
    }));
  }, [lignes, produits]);

  /* LE CATALYSEUR SE CALCULE (catalyseur.ts) : la résine Flowfast du devis ×
     le dosage à la température de la ligne → contenants entiers. Recalculé à
     chaque changement de résine ou de température, sauf quantité forcée à la
     main (`catalyseManuelle`). Rien n'est réécrit quand aucune résine n'a pu
     être comptée : un 0 « calculé » sur un devis à vérifier serait faux. */
  useEffect(() => {
    if (calculsAOuverture(lignes)) return;   // devis rouvert, rien touché : il reste tel quel
    const r = repartitionCatalyse(lignes);
    if (!r) return;
    let change = false;
    const suivantes = lignes.map(l => {
      const q = r.quantites[l.id];
      if (q == null || l.catalyseManuelle || q === l.quantite) return l;
      change = true;
      return { ...l, quantite: q };
    });
    if (change) setLignes(suivantes);
  }, [lignes, produits, surfaceGlobaleM2, uniteSurface]); // eslint-disable-line react-hooks/exhaustive-deps

  /* LES GRANULATS D'UN MORTIER DOSÉ SUIVENT SES KITS (dosageEpaisseur.ts) :
     kits de la ligne du mortier × kg par kit du mélange de son épaisseur. Une
     quantité forcée à la main (`qteMode: 'manuel'`) n'est plus réécrite.
     SA CONSO SUIT CELLE DU KIT (`consoGranulat`), même forcée : elle s'affiche
     sur la ligne et compte au coût chantier. */
  useEffect(() => {
    if (calculsAOuverture(lignes)) return;   // devis rouvert, rien touché : il reste tel quel
    let change = false;
    const estRev = clients.find(c => c.id === clientId)?.estRevendeur;
    const suivantes = lignes.map(l => {
      if (!l.granulatDe) return l;
      const a = ajoutDeGranulat(lignes, l);
      const parent = lignes.find(x => x.id === l.granulatDe!.ligneId);
      if (!a || !parent) return l;
      const kitKg = parent.produitId ? produitParId(produits, parent.produitId)?.poids : undefined;
      const conso = consoGranulat(parent, a.kgParKit, kitKg);
      const consoChange = conso.consommation !== l.consommation || conso.consommationMl !== l.consommationMl;
      const art = l.produitId ? produitParId(produits, l.produitId) : undefined;
      const q = l.qteMode === 'manuel' ? l.quantite : quantiteGranulat(parent.quantite, a, art?.poids);
      if (q === l.quantite && !consoChange) return l;
      change = true;
      return {
        ...l, consommation: conso.consommation, consommationMl: conso.consommationMl, quantite: q,
        ...(q !== l.quantite && art && q > 0 ? { prixUnitaireHT: prixConserve(l, getPrixLigne(art, q, l.variantesChoisies, estRev)) } : {}),
      };
    });
    if (change) setLignes(suivantes);
  }, [lignes, produits]); // eslint-disable-line react-hooks/exhaustive-deps

  /* UNE OPTION RÉGLÉE PAR KIT OU PAR TEINTE SUIT SON ARTICLE (optionsQuantite.ts) :
     quantité de l'article × quantité par kit, celle de la teinte choisie sur la
     ligne s'il y en a une. Forcée à la main, elle n'est plus réécrite. */
  useEffect(() => {
    if (calculsAOuverture(lignes)) return;
    let change = false;
    const suivantes = lignes.map(l => {
      if (!l.optionDe || l.qteMode === 'manuel') return l;
      const parent = lignes.find(x => x.id === l.optionDe!.ligneId);
      if (!parent) return l;
      const q = quantiteOption(l.optionDe, l.variantesChoisies, parent.quantite);
      if (q === l.quantite) return l;
      change = true;
      return { ...l, quantite: q };
    });
    if (change) setLignes(suivantes);
  }, [lignes]); // eslint-disable-line react-hooks/exhaustive-deps

  /* UNE CONSO DOSÉE EN % D'AUTRES LIGNES (consoRelative.ts) : pigment à 10 %
     du poids de la résine Flowfast consommée au-dessus. Kilos des sources ×
     pourcentage → conso de la ligne (÷ sa surface) et quantité (÷ son poids,
     au conditionnement supérieur). Forcée à la main (`qteMode: 'manuel'`),
     la quantité n'est plus réécrite ; en « Qté chantier », `recalcChantier`
     la porte avec les autres lignes du même article. */
  /** Les lignes dosées en % recalculées (conso et quantité) ; le même tableau si rien ne change. */
  function recalcConsoRelative(ls: LigneDevis[]): LigneDevis[] {
    if (!ls.some(l => l.consoRelative)) return ls;
    const estRev = clients.find(c => c.id === clientId)?.estRevendeur;
    let change = false;
    const suivantes = ls.map(l => {
      if (!l.consoRelative || !l.produitId) return l;
      const art = produitParId(produits, l.produitId);
      const calc = calculerConsoRelative(ls, l.id, produits, surfaceGlobaleM2, uniteSurface);
      if (!art || !calc) return l;
      let suite = l;
      const u = uniteL(l);
      const surf = surfaceL(l);
      // Kilos de la ligne : surface × conso arrondie quand il y a une surface — le calcul de `calcQuantiteSurface`.
      let kgLigne = calc.kg;
      if (surf > 0) {
        const conso = Math.round(calc.kg / surf * 10000) / 10000;
        kgLigne = surf * conso;
        if (consoDeLigne(l, u) !== conso) {
          suite = { ...suite, ...(u === 'ml' ? { consommationMl: conso } : { consommation: conso, consoUsage: undefined }) };
        }
      }
      if (l.qteMode !== 'manuel' && l.qteMode !== 'chantier' && art.poids && art.poids > 0) {
        const q = Math.ceil(kgLigne / art.poids - 1e-9);
        if (q !== l.quantite) {
          suite = { ...suite, quantite: q, ...(q > 0 ? { prixUnitaireHT: prixConserve(l, getPrixLigne(art, q, l.variantesChoisies, estRev)) } : {}) };
        }
      }
      /* La phrase de dosage suit, en note sous l'article (le texte saisi reste). */
      const phrase = phraseDosage(l.consoRelative, calc);
      if (phrase !== (l.noteDosage || '') || (phrase && !(l.note || '').includes(phrase))) {
        const { note: _n, noteDosage: _d, ...sansNote } = suite;
        suite = { ...sansNote, ...noteAvecDosage(l.note, l.noteDosage, phrase) };
      }
      if (suite !== l) change = true;
      return suite;
    });
    return change ? recalcChantier(suivantes) : ls;
  }

  useEffect(() => {
    if (calculsAOuverture(lignes)) return;
    const suivantes = recalcConsoRelative(lignes);
    if (suivantes !== lignes) setLignes(suivantes);
  }, [lignes, produits, surfaceGlobaleM2, uniteSurface]); // eslint-disable-line react-hooks/exhaustive-deps

  /**
   * Applique (ou réapplique) le dosage en % d'une ligne, ou le retire (`null`).
   * Le calcul se fait AUSSITÔT, devis rouvert compris, et une quantité forcée
   * à la main repasse en automatique : réappliquer, c'est redemander le calcul.
   */
  function changerConsoRelative(id: string, r: LigneDevis['consoRelative'] | null) {
    saveSnapshot();
    setLignes(prev => {
      const out = prev.map(l => {
        if (l.id !== id) return l;
        if (r) return { ...l, consoRelative: r, ...(l.qteMode === 'manuel' ? { qteMode: 'surface' as const } : {}) };
        /* Dosage retiré : sa phrase quitte la note, le texte saisi reste. */
        const { consoRelative: _r, note: _n, noteDosage: _d, ...reste } = l;
        return { ...reste, ...noteAvecDosage(l.note, l.noteDosage, '') };
      });
      return r ? recalcConsoRelative(out) : out;
    });
  }

  /** Le granulat du tableau que porte cette ligne, au mélange de l'épaisseur de son mortier — ou la charge de son ratio. */
  function ajoutDeGranulat(ls: LigneDevis[], l: LigneDevis): AjoutDosage | undefined {
    const parent = l.granulatDe ? ls.find(x => x.id === l.granulatDe!.ligneId) : undefined;
    const mortier = parent?.produitId ? produitParId(produits, parent.produitId) : undefined;
    const d = mortier?.dosageEpaisseur;
    if (!d || !parent) return undefined;
    const charge = ajoutsCharge(d, parent.ratioCharge, mortier.poids).find(a => a.libelle === l.granulatDe!.libelle);
    if (charge) return charge;
    if (!parent.epaisseurMm) return undefined;
    return palierPour(d, parent.epaisseurMm)?.ajouts.find(a => a.libelle === l.granulatDe!.libelle);
  }

  /** Une ligne de granulat sous un mortier : l'article s'il est désigné, sinon ligne libre en kg, prix à saisir. */
  function ligneGranulat(parent: LigneDevis, a: AjoutDosage, epaisseurMm: number): LigneDevis {
    const art = a.produitId ? produitParId(produits, a.produitId) : undefined;
    const quantite = quantiteGranulat(parent.quantite, a, art?.poids);
    const estRev = clients.find(c => c.id === clientId)?.estRevendeur;
    return {
      id: generateId(),
      ...(art ? { produitId: art.id } : { gamme: 'ISOFLOOR' }),
      description: art ? designationProduit(art) : libelleGranulat(a, epaisseurMm),
      quantite,
      unite: art ? art.unite : 'kg',
      prixUnitaireHT: art ? getPrixLigne(art, quantite, undefined, estRev) : 0,
      tva: 20,
      remise: 0,
      granulatDe: { ligneId: parent.id, libelle: a.libelle },
    };
  }

  /**
   * L'ÉPAISSEUR DU MORTIER change : conso du kit au mélange de cette épaisseur
   * (quantité recalculée à la surface), granulats que ce mélange ne demande
   * plus retirés, ceux qu'il demande ajoutés sous la ligne — sauf ceux que
   * l'on a décochés. Un granulat qui reste (le 2-8 de 25 à 50 mm) garde sa
   * ligne et son prix ; seuls sa quantité et son libellé automatique suivent.
   */
  /** `ratioCharge` : le ratio de charge choisi (1:5…) ; absent, la ligne garde le sien. */
  function changerEpaisseur(id: string, epaisseurMm: number | undefined, ratioCharge?: string) {
    saveSnapshot();
    const estRev = clients.find(c => c.id === clientId)?.estRevendeur;
    setLignes(prev => {
      const l = prev.find(x => x.id === id);
      const mortier = l?.produitId ? produitParId(produits, l.produitId) : undefined;
      const base = mortier?.dosageEpaisseur;
      if (!l || !mortier || !base) return prev;
      // Ratio de charge : celui choisi, sinon celui de la ligne, sinon le premier de la fiche.
      const ratio = ratioRetenu(base, ratioCharge ?? l.ratioCharge)?.libelle;
      const d = dosagePourRatio(base, ratio);
      const calc = epaisseurMm ? calculerDosage(d, mortier.poids, epaisseurMm) : null;
      const consoMl = epaisseurMm ? consoMlEpaisseur(d, epaisseurMm) : null;
      let parent: LigneDevis = { ...l, epaisseurMm, ratioCharge: ratio };
      if (calc) parent = { ...parent, consommation: calc.consoKitKgM2, consoUsage: usageEpaisseur(calc, ratio) };
      if (consoMl != null) parent = { ...parent, consommationMl: consoMl };
      // Seule la conso de l'unité de la ligne (m² ou ml) recalcule la quantité, comme `appliquerConso`.
      const u = uniteL(l);
      const consoLigne = u === 'ml' ? consoMl : calc?.consoKitKgM2;
      const surface = surfaceL(l);
      if (consoLigne != null && surface > 0) {
        const quantite = calcQuantiteSurface(mortier, surface, consoLigne, l.unite, u);
        parent = { ...parent, quantite, prixUnitaireHT: prixConserve(l, getPrixLigne(mortier, quantite, l.variantesChoisies, estRev)), ...(l.qteMode === 'manuel' ? { qteMode: 'surface' as const } : {}) };
      }
      // Granulats du palier + charge du ratio (poids du kit × parts) : les deux suivent les kits.
      const ajouts = [...(calc?.ajouts ?? []), ...ajoutsCharge(base, ratio, mortier.poids)];
      const exclus = new Set(l.granulatsExclus ?? []);
      const lies = (x: LigneDevis) => x.granulatDe?.ligneId === id;
      let out = prev
        .filter(x => !lies(x) || ajouts.some(a => a.libelle === x.granulatDe!.libelle))
        .map(x => {
          if (x.id === id) return parent;
          const a = lies(x) ? ajouts.find(y => y.libelle === x.granulatDe!.libelle) : undefined;
          return a && libelleGranulatAuto(x.description, a) ? { ...x, description: libelleGranulat(a, epaisseurMm ?? 0) } : x;
        });
      const manquants = ajouts.filter(a => !exclus.has(a.libelle) && !out.some(x => lies(x) && x.granulatDe!.libelle === a.libelle));
      if (manquants.length) {
        const nouvelles = manquants.map(a => ligneGranulat(parent, a, epaisseurMm ?? 0));
        const dernier = out.reduce((k, x, i) => (x.id === id || lies(x) ? i : k), -1);
        out = [...out.slice(0, dernier + 1), ...nouvelles, ...out.slice(dernier + 1)];
      }
      return recalcChantier(out);
    });
  }

  /** Coche / décoche un granulat du mélange : la ligne entre ou sort du devis, le choix est retenu sur le mortier. */
  function basculerGranulat(id: string, a: AjoutDosage, coche: boolean) {
    saveSnapshot();
    setLignes(prev => {
      const l = prev.find(x => x.id === id);
      if (!l) return prev;
      const exclus = new Set(l.granulatsExclus ?? []);
      if (coche) exclus.delete(a.libelle); else exclus.add(a.libelle);
      const parent = { ...l, granulatsExclus: exclus.size ? [...exclus] : undefined };
      let out = prev.map(x => (x.id === id ? parent : x));
      const lie = (x: LigneDevis) => x.granulatDe?.ligneId === id && x.granulatDe.libelle === a.libelle;
      if (!coche) return out.filter(x => !lie(x));
      if (out.some(lie)) return out;
      const dernier = out.reduce((k, x, i) => (x.id === id || x.granulatDe?.ligneId === id ? i : k), -1);
      out = [...out.slice(0, dernier + 1), ligneGranulat(parent, a, l.epaisseurMm ?? 0), ...out.slice(dernier + 1)];
      return out;
    });
  }

  /**
   * UN SEUL BESOIN DE CATALYSEUR POUR TOUT LE DEVIS, réparti entre ses
   * conditionnements (sac 2 kg, sac 400 g, dose 150 g : `repartirCatalyseur`).
   * La température est celle de la première ligne de catalyseur — elles la
   * partagent (la changer sur l'une la change sur toutes). `null` : rien à
   * calculer (pas de catalyseur, sous 0 °C, ou aucune résine comptée).
   */
  function repartitionCatalyse(ls: LigneDevis[]) {
    const trouver = (id: string) => produitParId(produits, id);
    const cata = ls.filter(l => l.produitId && l.type !== 'groupe' && l.type !== 'soustotal' && l.type !== 'texte'
      && estCatalyseur(trouver(l.produitId)));
    if (!cata.length) return null;
    const tSaisie = cata[0].temperatureCatalyse ?? TEMPERATURE_PAR_DEFAUT;
    const t = ligneDuTableau(tSaisie);
    if (t == null) return null;
    // La résine CONSOMMÉE sur le chantier (surface × conso), pas les seaux vendus.
    const calc = calculerCatalyse(lignesResineConsommee(ls, produits, surfaceGlobaleM2, uniteSurface), trouver, t, undefined);
    if (!calc.resines.length) return null;
    const contenants = cata.flatMap(l => {
      const kg = contenanceCatalyseur(trouver(l.produitId!));
      return kg ? [{ id: l.id, kg, ...(l.catalyseManuelle ? { fixe: l.quantite } : {}) }] : [];
    });
    return {
      calc, tSaisie, contenants,
      quantites: repartirCatalyseur(calc.kgCatalyseur, contenants),
      sansContenance: cata.filter(l => !contenants.some(c => c.id === l.id)).map(l => l.description),
    };
  }

  /* LE DÉTAIL IMPRIMÉ d'une ligne dépliée (`detailImprime`) suit la ligne : il
     est chiffré ici, avec le tarif du devis, parce que l'aperçu et le PDF —
     ouverts aussi depuis le CRM — ne le connaissent pas. Repliée, la ligne le
     perd. Comparé en texte : il n'est réécrit que s'il a changé. */
  useEffect(() => {
    const estRev = clients.find(c => c.id === clientId)?.estRevendeur;
    const resoudre = resoudrePrixComposant(estRev);
    const trouver = (id: string) => produitParId(produits, id);
    let change = false;
    const suivantes = lignes.map(l => {
      /* Imprimé : ligne dépliée, OU composition modifiée (toujours montrée) — sauf œil fermé. */
      const imprimer = (l.detailCompo || !!composantsPersonnalises(l.variantesChoisies)) && !l.detailMasque;
      const p = imprimer && l.produitId ? trouver(l.produitId) : undefined;
      const v = p ? varianteDeLigne(p, l.variantesChoisies) : undefined;
      if (!v) {
        if (!l.detailImprime) return l;
        change = true;
        const { detailImprime: _d, ...reste } = l;
        return reste;
      }
      const visibles = composantsVisibles(v, resoudre, trouver, l.variantesChoisies);
      const imprime = detailCompo(v, resoudre, trouver, l.variantesChoisies, prixForces(l.variantesChoisies)).map((d, i) => {
        /* La teinte du composant (la sienne, sinon celle de la ligne) part À PART : l'aperçu
           l'imprime en pastille sur la sous-ligne — deux pigments, deux RAL, chacun à sa place. */
        const teinte = (d.composant as { teinte?: string }).teinte
          || (d.produit?.variantes ?? []).map(dim => l.variantesChoisies?.[dim.id]).find(Boolean);
        return {
        designation: d.produit ? designationProduit(d.produit) : (d.composant.description || 'Composant'),
        ...(teinte ? { teinte } : {}),
        quantite: Math.round(d.quantite * 1e6) / 1e6,
        unite: d.composant.unite || d.produit?.unite || '',
        prixUnitaire: Math.round(d.prixUnitaire * d.facteurRemise * 1e4) / 1e4,
        // Gardé dans la copie (il compte dans le prix, donc dans le contrôle), mais non imprimé.
        // Par défaut, seuls les composants modifiés s'impriment (composantsVisibles).
        ...(!visibles[i] ? { masque: true } : {}),
        };
      });
      if (JSON.stringify(imprime) === JSON.stringify(l.detailImprime)) return l;
      change = true;
      return { ...l, detailImprime: imprime };
    });
    if (change) setLignes(suivantes);
  }, [lignes, produits, clients, clientId]); // eslint-disable-line react-hooks/exhaustive-deps

  /* LA TEINTE DE L'ARTICLE FAIT FOI SUR SES COMPOSANTS (`avecDimensionsSuivies`) :
     PIGMENT porte sa Teinte, son sachet de 1 kg (PIGMENTKG) aussi. Le choix de la
     ligne est recopié sur le composant — détail et impression le lisent là —, y
     compris sur une ligne enregistrée avant cette règle. */
  useEffect(() => {
    const trouver = (id: string) => produitParId(produits, id);
    let change = false;
    const suivantes = lignes.map(l => {
      const p = l.produitId && l.type !== 'groupe' && l.type !== 'soustotal' && l.type !== 'texte' ? trouver(l.produitId) : undefined;
      const v = p?.variantes?.length ? varianteDeLigne(p, l.variantesChoisies) : undefined;
      if (!p || !v) return l;
      const vc = avecDimensionsSuivies(l.variantesChoisies, dimensionsDesComposants(v, trouver, l.variantesChoisies), p);
      if (!vc) return l;
      change = true;
      return { ...l, variantesChoisies: vc };
    });
    if (change) setLignes(suivantes);
  }, [lignes, produits]); // eslint-disable-line react-hooks/exhaustive-deps

  /* L'INTITULÉ D'UNE LIGNE À VARIANTE COMPOSÉE suit sa composition — tant qu'il
     est automatique (`intituleCompo` ne réécrit jamais un intitulé saisi) : un
     pigment modifié qui passe en sous-ligne sort de l'intitulé, et y revient si
     on le masque. */
  useEffect(() => {
    let change = false;
    const suivantes = lignes.map(l => {
      const p = l.produitId && l.type !== 'groupe' && l.type !== 'soustotal' && l.type !== 'texte' ? produitParId(produits, l.produitId) : undefined;
      const v = p ? varianteDeLigne(p, l.variantesChoisies) : undefined;
      if (!p || !v) return l;
      const vc = l.variantesChoisies ?? {};
      // Saisi à la main : on n'y touche pas, et on ne le retient pas comme automatique.
      if (!intituleEstAuto(l, p, v, vc)) return l;
      const d = intituleCompo(l, p, v, vc);
      if (d === l.description && l.intituleAuto === d) return l;
      change = true;
      return { ...l, description: d, intituleAuto: d };
    });
    if (change) setLignes(suivantes);
  }, [lignes, produits]); // eslint-disable-line react-hooks/exhaustive-deps

  function addLigne() {
    saveSnapshot();
    const id = generateId();
    setLignes(prev => [...prev, { id, description: '', quantite: 1, unite: 'pièce', prixUnitaireHT: 0, tva: 20, remise: 0 }]);
    setNewLigneId(id);
  }

  function addGroupe() {
    saveSnapshot();
    const grpId = generateId();
    const subId = generateId();
    setLignes(prev => [
      ...prev,
      { id: grpId, type: 'groupe',    description: 'Nouveau groupe', quantite: 0, unite: '', prixUnitaireHT: 0, tva: 20, remise: 0 },
      { id: subId, type: 'soustotal', description: '',               quantite: 0, unite: '', prixUnitaireHT: 0, tva: 20, remise: 0 },
    ]);
    setNewLigneId(grpId);
  }

  /* Réinitialiser le devis : les lignes d'article partent, avec les groupes et
     sous-totaux qui n'auraient plus rien à porter. Les notes (lignes « Note »
     et champ Notes) restent ou partent au choix. Annulable par Ctrl+Z pour les
     lignes ; le champ Notes, hors pile d'annulation, n'est vidé que sur demande. */
  function reinitialiserDevis(supprimerNotes: boolean) {
    saveSnapshot();
    setLignes(prev => supprimerNotes ? [] : prev.filter(l => l.type === 'texte'));
    if (supprimerNotes) setNotes('');
    setReinitOpen(false);
    toast.success(supprimerNotes ? 'Devis réinitialisé, notes comprises' : 'Devis réinitialisé — notes conservées');
  }

  function addTexte() {
    saveSnapshot();
    const id = generateId();
    setLignes(prev => [
      ...prev,
      { id, type: 'texte', description: '', quantite: 0, unite: '', prixUnitaireHT: 0, tva: 20, remise: 0 },
    ]);
    setNewLigneId(id);
  }

  // ─── Surcharge énergie par catégorie de produit (hausse de prix) ──────────────
  // Pourcentages de hausse par catégorie (sinon « tous les autres produits »).
  const HAUSSE_PCT_PAR_CATEGORIE: Record<string, number> = {
    'mma': 18, 'puma': 18, 'mma & puma': 18, 'mma et puma': 18,
    'mousses pu': 13, 'mousse pu': 13, 'pu': 13,
    'solutions coupe-feu': 9, 'coupe-feu': 9, 'coupe feu': 9,
    'silicones & mastics hybrides': 9, 'silicone': 9, 'silicones': 9, 'mastic hybride': 9, 'mastics hybrides': 9,
    'mastics acryliques': 9, 'mastic acrylique': 9, 'acrylique': 9, 'acryliques': 9,
  };
  const HAUSSE_PCT_DEFAUT = 7;
  function pctHausseCategorie(prod: Produit): number {
    const cat = (prod.categorie || '').toLowerCase().trim();
    if (cat && HAUSSE_PCT_PAR_CATEGORIE[cat] != null) return HAUSSE_PCT_PAR_CATEGORIE[cat];
    for (const [k, v] of Object.entries(HAUSSE_PCT_PAR_CATEGORIE)) {
      if (cat && (cat.includes(k) || k.includes(cat))) return v;
    }
    return HAUSSE_PCT_DEFAUT;
  }
  // Exclusions : pas de hausse sur les pigments (QRM) ni les charges SNL Road
  function estExcluHausse(prod: Produit): boolean {
    const txt = `${prod.reference || ''} ${prod.description || ''}`.toLowerCase();
    const cat = (prod.categorie || '').toLowerCase();
    const isSnlRoad = txt.includes('snl') && txt.includes('road');
    // Pigment = catégorie PIGMENTS (et non « unpigmented » dans une désignation Flowfast)
    const isPigment = cat.includes('pigment');
    return isSnlRoad || isPigment;
  }
  // Détail du calcul de la surcharge énergie, ligne par ligne (achat + vente).
  // `overrides` : pourcentage forcé par ligne (édition manuelle dans la fenêtre détail).
  function computeSurchargeEnergieDetail(overrides: Record<string, number> = {}) {
    const rows: Array<{ id: string; description: string; categorie: string; pct: number; exclu: boolean; baseAchat: number; baseVente: number; surchargeAchat: number; surchargeVente: number }> = [];
    let totalAchat = 0, totalVente = 0;
    for (const l of lignes) {
      if ((l.type && l.type !== 'ligne') || l.pourMemoire) continue;
      if (!l.produitId) continue;
      const prod = produitParId(produits, l.produitId);
      if (!prod) continue;
      const exclu = estExcluHausse(prod);
      const defaultPct = exclu ? 0 : pctHausseCategorie(prod);
      const pct = overrides[l.id] !== undefined ? overrides[l.id] : defaultPct;
      const coeff = 1 - (l.remise || 0) / 100;
      const baseVente = l.quantite * l.prixUnitaireHT * coeff;
      const baseAchat = getPrixPourQuantite(prod, l.quantite).prixAchat * l.quantite * coeff;
      const surchargeVente = baseVente * pct / 100;
      const surchargeAchat = baseAchat * pct / 100;
      totalAchat += surchargeAchat;
      totalVente += surchargeVente;
      rows.push({ id: l.id, description: l.description || prod.reference || '—', categorie: prod.categorie || '—', pct, exclu: exclu && overrides[l.id] === undefined, baseAchat, baseVente, surchargeAchat, surchargeVente });
    }
    return { rows, totalAchat, totalVente };
  }
  function applySurchargeEnergie(totalAchat: number, totalVente: number) {
    saveSnapshot();
    const montantVente = Math.round(totalVente * 100) / 100;
    const montantAchat = Math.round(totalAchat * 100) / 100;
    setLignes(prev => {
      const idx = prev.findIndex(l => (!l.type || l.type === 'ligne') && (l.description || '').toUpperCase().includes('SURCHARGE ENERGIE'));
      if (idx >= 0) return prev.map((l, i) => i === idx ? { ...l, quantite: 1, prixUnitaireHT: montantVente, prixAchatLigne: montantAchat } : l);
      const id = generateId();
      setNewLigneId(id);
      return [...prev, { id, description: 'SURCHARGE ENERGIE', quantite: 1, unite: 'forfait', prixUnitaireHT: montantVente, prixAchatLigne: montantAchat, tva: 20, remise: 0 }];
    });
    toast.success(`Surcharge énergie : achat ${montantAchat.toFixed(2)} € · vente ${montantVente.toFixed(2)} €`);
  }
  function addSurchargeEnergieCategories() {
    const { rows, totalAchat, totalVente } = computeSurchargeEnergieDetail();
    if (rows.length === 0) { toast.warning('Aucun produit éligible à la surcharge énergie.'); return; }
    applySurchargeEnergie(totalAchat, totalVente);
  }

  useEffect(() => {
    if (!kitPickerOpen) return;
    function handleClick(e: MouseEvent) {
      if (kitPickerRef.current && !kitPickerRef.current.contains(e.target as Node)) {
        setKitPickerOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [kitPickerOpen]);

  useEffect(() => {
    localStorage.setItem('devis_ligne_cols_v3', JSON.stringify([...visibleLigneCols]));
  }, [visibleLigneCols]);

  /* Options de l'article saisi : la fenêtre à cocher s'ouvre, les lignes choisies
     sont insérées juste sous la ligne de l'article. */
  const [optionsPour, setOptionsPour] = useState<{ ligneId: string; produit: Produit } | null>(null);
  /* `racine` renseignée = choix EN CASCADE : `produit` est un composant (SNLR)
     de la variante retenue sur l'article `racine` (319R), et son choix se range
     sur la ligne de la racine (voir `cleSousCompo`). */
  const [variantePour, setVariantePour] = useState<{ ligneId: string; produit: Produit; racine?: Produit } | null>(null);
  /** Composants à variantes encore à demander pour la ligne en cours, et ceux déjà demandés (anti-boucle). */
  const fileSousVariantes = useRef<Produit[]>([]);
  const sousDeplies = useRef(new Set<string>());
  /** `variantesChoisies` de la ligne en cours de saisie, tel que la dernière fenêtre l'a laissé. */
  const vcEnCours = useRef<Record<string, string> | null>(null);
  const [teintesPour, setTeintesPour] = useState<{
    ligneId: string; racine: Produit; groupes: DimensionDeComposant<Produit>[]; valeurs: Record<string, string>;
  } | null>(null);

  /* OPTIONS EN CHAÎNE. Une option insérée peut être elle-même un article à
     variantes composées ou à options (le catalyseur propose son durcisseur) :
     sa fenêtre s'ouvre à son tour, une à la fois, en profondeur d'abord — les
     options d'une option se rangent juste sous elle. `dejaProposes` coupe les
     boucles (A propose B qui propose A) : un article n'est proposé qu'une fois
     par saisie. */
  const fileOptions = useRef<{ ligneId: string; produit: Produit }[]>([]);
  const dejaProposes = useRef(new Set<string>());
  function ouvrirChoix(ligneId: string, produit: Produit): boolean {
    if (produit.typeVariantesCompo && (produit.variantesCompo?.length ?? 0) > 0) { ouvrirVariante({ ligneId, produit }); return true; }
    if (produit.typeOptions && (produit.lignesOptions?.length ?? 0) > 0) { setOptionsPour({ ligneId, produit }); return true; }
    return false;
  }
  /** Ouvre la fenêtre du prochain article de la chaîne, s'il en reste. */
  function choixSuivant() {
    while (fileOptions.current.length) {
      const { ligneId, produit } = fileOptions.current.shift()!;
      if (ouvrirChoix(ligneId, produit)) return;
    }
  }
  /** Début d'une saisie : la chaîne repart de cet article. */
  function demarrerChoix(ligneId: string, produit: Produit) {
    fileOptions.current = [];
    dejaProposes.current = new Set([produit.id]);
    ouvrirChoix(ligneId, produit);
  }
  function fermerOptions() {
    setOptionsPour(null);
    choixSuivant();
  }

  /** Clé de comparaison d'un nom de dimension (« Teinte » = « teinte »). */
  const cleDimension = (nom?: string) => (nom || 'Variante').trim().toLowerCase();
  /** Les dimensions que l'article partage avec les composants de ses variantes composées (PIGMENT : « teinte »). */
  function nomsPartagesAvecComposants(p: Produit): Set<string> {
    const article = nomsDimensionsArticle(produitParId(produits, p.id) ?? p);
    const out = new Set<string>();
    for (const v of p.variantesCompo ?? []) {
      for (const g of dimensionsDesComposants(v, id => produitParId(produits, id))) {
        if (article.has(cleDimension(g.nom))) out.add(cleDimension(g.nom));
      }
    }
    return out;
  }

  /* La variante choisie devient UNE ligne : désignation de l'article + nom de la
     variante, prix = somme des composants, coût d'achat = celui des composants. */
  /** Les composants d'une variante qui sont eux-mêmes des articles à variantes composées, pas encore demandés. */
  function composantsADeplier(v: VarianteCompo): Produit[] {
    const out: Produit[] = [];
    for (const c of v.composants) {
      const p = c.produitId ? produitParId(produits, c.produitId) : undefined;
      if (!p || sousDeplies.current.has(p.id)) continue;
      if (!p.typeVariantesCompo || !(p.variantesCompo?.length)) continue;
      sousDeplies.current.add(p.id);
      out.push(p);
    }
    return out;
  }

  /**
   * L'intitulé d'une ligne à variante composée dont on retouche le détail.
   *
   * Il garde la mention de la variante et des sous-variantes (« - 8 Kits de
   * 5,66 kg -SNLR 8 sacs… ») ; les composants modifiés — les pigments — ont
   * leurs sous-lignes et n'y entrent pas. On ne le reconstitue QUE s'il est
   * réduit au nom seul de l'article (article re-sélectionné sur la ligne) : un
   * intitulé écrit ou retouché à la main ne bouge jamais.
   */
  function intituleCompo(l: LigneDevis, racine: Produit, v: VarianteCompo, vc: Record<string, string>): string {
    const trouver = (id: string) => produitParId(produits, id);
    const base = designationProduit(racine);
    const sous = sousVariantesRetenues(v, trouver, vc).map(s => ({ article: designationProduit(s.produit), nom: s.variante.nom }));
    const complet = designationAvecVariante(base, v, sous);

    /* Un composant IMPRIMÉ À PART (sous-ligne : pigment modifié) sort de l'intitulé :
       dans « 8 Kits de 5,66 kg - SNLR (8 x 2,91 kg) - Pigment (8 x 0,25 kg) », le
       morceau « Pigment … » part, « SNLR … » (inchangé, sans sous-ligne) reste. Un
       morceau se reconnaît à son premier mot, cherché dans la désignation des
       composants imprimés. */
    const perso = composantsPersonnalises(vc);
    let filtre = complet;
    // Œil de la ligne fermé : rien n'est imprimé à part, l'intitulé garde tout.
    if (perso && !l.detailMasque) {
      const visibles = composantsVisibles(v, resoudrePrixComposant(clients.find(c => c.id === clientId)?.estRevendeur), trouver, vc);
      const imprimes = perso.filter((_, i) => visibles[i])
        .map(c => (c.produitId ? designationProduit(trouver(c.produitId) ?? { description: c.description } as Produit) : c.description).toLowerCase());
      const garde = (morceau: string) => {
        const mot = noteEnTexte(morceau).match(/[\p{L}]{3,}/u)?.[0]?.toLowerCase();
        return !mot || !imprimes.some(d => d.includes(mot));
      };
      const epure = (nom: string) => nom.split(/\s+-\s+/).filter(garde).join(' - ');
      filtre = designationAvecVariante(base, { nom: epure(v.nom) }, sous.map(s => ({ ...s, nom: epure(s.nom) })));
    }

    /* On ne réécrit qu'un intitulé posé automatiquement : le nom seul de l'article
       (article re-sélectionné), l'intitulé complet ou épuré, ou le DERNIER posé
       (`intituleAuto` — il suit ainsi un nom de variante renommé sur la fiche). Un
       intitulé écrit ou retouché à la main ne bouge jamais. */
    const actuel = noteEnTexte(l.description).trim();
    const auto = [base, complet, filtre, l.intituleAuto ?? ''].map(t => noteEnTexte(t).trim()).filter(Boolean);
    return auto.includes(actuel) ? filtre : l.description;
  }

  /** L'intitulé est-il automatique (donc à suivre) ? Mêmes critères que `intituleCompo`. */
  function intituleEstAuto(l: LigneDevis, racine: Produit, v: VarianteCompo, vc: Record<string, string>): boolean {
    const d = intituleCompo(l, racine, v, vc);
    return d !== l.description || noteEnTexte(l.description).trim() === noteEnTexte(l.intituleAuto ?? '').trim()
      || noteEnTexte(l.description).trim() === noteEnTexte(d).trim() && intituleCompo({ ...l, description: designationProduit(racine) }, racine, v, vc) === d;
  }

  /** Prix, coût d'achat et intitulé d'une ligne à variante composée, sous-variantes comprises. */
  function ligneAvecCompo(l: LigneDevis, racine: Produit): LigneDevis {
    const v = varianteDeLigne(racine, l.variantesChoisies);
    if (!v) return l;
    const trouver = (id: string) => produitParId(produits, id);
    const sous = sousVariantesRetenues(v, trouver, l.variantesChoisies);
    const intitule = designationAvecVariante(designationProduit(racine), v,
      sous.map(s => ({ article: designationProduit(s.produit), nom: s.variante.nom })));
    return {
      ...l,
      description: intitule,
      // Posé automatiquement : il suivra la composition tant qu'on n'y touche pas.
      intituleAuto: intitule,
      unite: 'ens.',
      prixUnitaireHT: prixLigneCompo(v, resoudrePrixComposant(clients.find(c => c.id === clientId)?.estRevendeur), trouver, l.variantesChoisies),
      prixAchatLigne: achatVarianteCompo(v, produits, l.variantesChoisies) ?? 0,
    };
  }

  /**
   * Ouvre le choix de variante — SAUF s'il n'y a rien à choisir : un article
   * sans prix de base (0,00 € HT) ne se vend pas « seul », et s'il n'a qu'UNE
   * variante, c'est elle. Elle est alors retenue directement, sans fenêtre.
   */
  function ouvrirVariante(c: { ligneId: string; produit: Produit; racine?: Produit }) {
    const variantes = c.produit.variantesCompo ?? [];
    if (!(c.produit.prixHT > 0) && variantes.length === 1) { appliquerVarianteCompo(variantes[0], c); return; }
    setVariantePour(c);
  }

  function appliquerVarianteCompo(v: VarianteCompo | null, cibleImposee?: { ligneId: string; produit: Produit; racine?: Produit }) {
    const cible = cibleImposee ?? variantePour;
    setVariantePour(null);
    if (!cible) return;
    const racine = cible.racine ?? cible.produit;

    if (cible.racine) {
      /* Sous-variante d'un composant : elle se range sur la ligne de la racine.
         « Article seul » retire un choix antérieur — le composant reprend le
         prix de son article. */
      const cle = cleSousCompo(cible.produit.id);
      /* Le choix est calculé ICI, sur la ligne telle qu'affichée : la suite (teintes
         des composants) doit le connaître sans attendre le rendu suivant. */
      const vc = { ...(vcEnCours.current ?? lignes.find(l => l.id === cible.ligneId)?.variantesChoisies ?? {}) };
      if (v) vc[cle] = v.id; else delete vc[cle];
      vcEnCours.current = vc;
      setLignes(prev => prev.map(l => l.id !== cible.ligneId ? l : ligneAvecCompo({ ...l, variantesChoisies: vc }, racine)));
      // Ses propres composants à variantes passent en tête : en profondeur d'abord.
      if (v) fileSousVariantes.current = [...composantsADeplier(v), ...fileSousVariantes.current];
    } else if (v) {
      saveSnapshot();
      fileSousVariantes.current = [];
      sousDeplies.current = new Set([racine.id]);
      const avant = lignes.find(l => l.id === cible.ligneId)?.variantesChoisies ?? {};
      /* Les dimensions de variantes de l'article (RAL, granulométrie…) restent
         proposées : celles que la ligne n'a pas encore reprennent leur première
         option, et la variante composée s'ajoute sans rien retirer. Les
         sous-variantes d'un choix précédent, elles, tombent. */
      // Prix forcés et composition propre suivent la composition : une autre variante les efface.
      const anciennes = Object.fromEntries(Object.entries(avant).filter(([k]) =>
        !k.startsWith(`${CLE_COMPO}/`) && !k.startsWith(PREFIXE_PRIX) && k !== CLE_COMPOSANTS));
      // Une dimension partagée avec les composants (teinte du pigment) se demande : pas de première d'office.
      const partages = nomsPartagesAvecComposants(racine);
      const vc: Record<string, string> = {
        ...Object.fromEntries(
          (produitParId(produits, racine.id)?.variantes ?? racine.variantes ?? [])
            .filter(d => d.options.length > 0 && !avant[d.id] && !partages.has(cleDimension(d.nom)))
            .map(d => [d.id, d.options[0].label]),
        ),
        ...anciennes,
        [CLE_COMPO]: v.id,
      };
      vcEnCours.current = vc;
      setLignes(prev => prev.map(l => l.id !== cible.ligneId ? l : ligneAvecCompo({ ...l, variantesChoisies: vc }, racine)));
      fileSousVariantes.current = composantsADeplier(v);
      if (!fileSousVariantes.current.length && achatVarianteCompo(v, produits) === undefined) {
        toast.warning('Coût d\'achat de la variante inconnu : un composant n\'est pas au catalogue — marge à vérifier.');
      }
    } else {
      vcEnCours.current = null;
    }

    // Le composant suivant à déplier, s'il en reste : SNLR après 319R.
    const suivant = fileSousVariantes.current.shift();
    if (suivant) { ouvrirVariante({ ligneId: cible.ligneId, produit: suivant, racine }); return; }

    /* LA TEINTE DES COMPOSANTS AVANT LES OPTIONS : le pigment du kit porte les
       220 RAL, l'article de la ligne aucun (voir `dimensionsDesComposants`). */
    const vc = vcEnCours.current;
    const retenue = vc ? varianteDeLigne(racine, vc) : undefined;
    if (vc && retenue) {
      /* Une teinte que l'article porte DÉJÀ choisie (sachet changé sur une ligne en RAL 7037)
         n'est pas redemandée : elle descend sur le composant (effet `avecDimensionsSuivies`). */
      const choisies = new Set((produitParId(produits, racine.id)?.variantes ?? racine.variantes ?? [])
        .filter(d => vc[d.id]).map(d => cleDimension(d.nom)));
      const groupes = dimensionsDesComposants(retenue, id => produitParId(produits, id), vc)
        .filter(g => !choisies.has(cleDimension(g.nom)));
      if (groupes.length) { setTeintesPour({ ligneId: cible.ligneId, racine, groupes, valeurs: vc }); return; }
    }
    ouvrirOptionsDe(cible.ligneId, racine);
  }

  /** Les options de l'article de la ligne, sinon la suite de la chaîne. */
  function ouvrirOptionsDe(ligneId: string, racine: Produit) {
    if (racine.typeOptions && (racine.lignesOptions?.length ?? 0) > 0) setOptionsPour({ ligneId, produit: racine });
    else choixSuivant();
  }

  /** Teintes des composants choisies (ou « Plus tard » : `null`) → puis les options. */
  function appliquerTeintes(choix: Record<string, string> | null) {
    const cible = teintesPour;
    setTeintesPour(null);
    if (!cible) return;
    if (choix && Object.keys(choix).length) {
      /* La teinte choisie une fois vaut aussi pour l'article quand il porte la même
         dimension (PIGMENT et son sachet PIGMENTKG) : un seul choix, deux places. */
      const deLArticle: Record<string, string> = {};
      for (const d of produitParId(produits, cible.racine.id)?.variantes ?? cible.racine.variantes ?? []) {
        const g = cible.groupes.find(x => cleDimension(x.nom) === cleDimension(d.nom));
        const label = g ? g.dimensions.map(x => choix[x.id]).find(Boolean) : undefined;
        if (label) deLArticle[d.id] = label;
      }
      setLignes(prev => prev.map(l => l.id !== cible.ligneId ? l
        : { ...l, variantesChoisies: { ...(l.variantesChoisies ?? {}), ...choix, ...deLArticle } }));
    }
    ouvrirOptionsDe(cible.ligneId, cible.racine);
  }

  function insererOptions(ligneId: string, choisies: OptionChoisie[]) {
    if (choisies.length === 0) { fermerOptions(); return; }
    saveSnapshot();
    /* Deux façons de prendre une option :
       - LIGNE EN PLUS : une ligne chiffrée sous l'article ;
       - INCLUSE À LA LIGNE : non chiffrée, elle complète la désignation de l'article.
       La teinte choisie dans la fenêtre (pigment) suit l'option : en variante de
       la ligne en plus, en clair dans la désignation de l'option incluse. */
    const enPlus = choisies.filter(lk => !lk.inclusALaLigne);
    const incluses = choisies.filter(lk => lk.inclusALaLigne);
    /* QUANTITÉ PAR KIT ET PAR TEINTE (optionsQuantite.ts) : 1 kg de pigment par kit,
       2 kg en RAL 1023. La règle reste sur la ligne : elle suit l'article et la teinte. */
    const qteArticle = lignes.find(l => l.id === ligneId)?.quantite ?? 1;
    const nouvelles: LigneDevis[] = enPlus.map(lk => {
      const prod = lk.produitId ? produitParId(produits, lk.produitId) : undefined;
      const diff = prod && lk.variantesChoisies ? getVarianteDiff(prod, lk.variantesChoisies) : 0;
      const regle = lk.parUnite || lk.quantitesParTeinte?.length
        ? { ligneId, quantite: lk.quantite, ...(lk.parUnite ? { parUnite: true } : {}), ...(lk.quantitesParTeinte?.length ? { quantitesParTeinte: lk.quantitesParTeinte } : {}) }
        : undefined;
      return {
        id: generateId(),
        produitId: lk.produitId || undefined,
        description: lk.description,
        quantite: quantiteOption(lk, lk.variantesChoisies, qteArticle),
        ...(regle ? { optionDe: regle } : {}),
        unite: lk.unite,
        prixUnitaireHT: Math.round((lk.prixUnitaireHT + diff) * 100) / 100,
        tva: 20,
        remise: lk.remise,
        consommation: lk.consommation || undefined,
        note: lk.note,
        ...(lk.variantesChoisies ? { variantesChoisies: lk.variantesChoisies } : {}),
      };
    });
    const libelleInclus = (o: OptionChoisie) =>
      [o.description, ...valeursVisibles(o.variantesChoisies)].filter(Boolean).join(' ');
    setLignes(prev => {
      const complete = incluses.length > 0
        ? prev.map(l => l.id === ligneId ? { ...l, description: `${l.description} + ${incluses.map(libelleInclus).join(' + ')}` } : l)
        : prev;
      const i = complete.findIndex(l => l.id === ligneId);
      if (i < 0) return [...complete, ...nouvelles];
      return [...complete.slice(0, i + 1), ...nouvelles, ...complete.slice(i + 1)];
    });
    /* Les options insérées qui proposent à leur tour quelque chose passent EN
       TÊTE de la file : leurs propres options se rangent sous elles avant de
       passer à l'option suivante. Une option incluse à la ligne n'a pas de
       ligne à elle : elle n'enchaîne pas. */
    const aSuivre = nouvelles.flatMap(l => {
      const p = l.produitId ? produitParId(produits, l.produitId) : undefined;
      if (!p || dejaProposes.current.has(p.id)) return [];
      const propose = (p.typeVariantesCompo && (p.variantesCompo?.length ?? 0) > 0)
        || (p.typeOptions && (p.lignesOptions?.length ?? 0) > 0);
      if (!propose) return [];
      dejaProposes.current.add(p.id);
      return [{ ligneId: l.id, produit: p }];
    });
    fileOptions.current = [...aSuivre, ...fileOptions.current];
    fermerOptions();
    const morceaux = [
      enPlus.length > 0 ? `${enPlus.length} ligne${enPlus.length > 1 ? 's' : ''} chiffrée${enPlus.length > 1 ? 's' : ''}` : '',
      incluses.length > 0 ? `${incluses.length} incluse${incluses.length > 1 ? 's' : ''} à la ligne` : '',
    ].filter(Boolean).join(' et ');
    toast.success(`Options ajoutées : ${morceaux}.`);
  }

  function insertKit(kitProd: Produit) {
    saveSnapshot();
    const grpId = generateId();
    const subId = generateId();
    const newLignes: LigneDevis[] = [
      { id: grpId, type: 'groupe', description: kitProd.description, quantite: 0, unite: '', prixUnitaireHT: 0, tva: 20, remise: 0 },
      ...(kitProd.lignesKit || []).map(lk => ({
        id: generateId(),
        produitId: lk.produitId || undefined,
        description: lk.description,
        quantite: lk.quantite,
        unite: lk.unite,
        prixUnitaireHT: lk.prixUnitaireHT,
        tva: 20,
        remise: lk.remise,
        consommation: lk.consommation || undefined,
        /* Ligne au ml (kit fissure) : son unité, sa conso kg/ml et son
           linéaire suivent — sinon elle tomberait au m² du devis. */
        ...(lk.uniteSurface ? { uniteSurface: lk.uniteSurface } : {}),
        ...(lk.consommationMl ? { consommationMl: lk.consommationMl } : {}),
        ...(lk.surfaceM2 ? { surfaceM2: lk.surfaceM2 } : {}),
        note: lk.note,
      })),
      { id: subId, type: 'soustotal', description: '', quantite: 0, unite: '', prixUnitaireHT: 0, tva: 20, remise: 0 },
    ];
    setLignes(prev => [...prev, ...newLignes]);
    setKitPickerOpen(false);
    setKitSearch('');
  }

  function updateLigne(id: string, field: string, value: any) {
    setLignes(prev => {
      /* UNE REMISE SUIT L'ARTICLE : le même article sur une autre ligne reprend la
         remise saisie, pour que son tarif soit identique dans tout le devis. */
      const cible = field === 'remise' ? prev.find(l => l.id === id) : undefined;
      const memeArticle = (l: LigneDevis) => !!cible?.produitId && l.produitId === cible.produitId && (!l.type || l.type === 'ligne');
      return prev.map(l => {
      if (l.id !== id) return memeArticle(l) ? { ...l, remise: value as number } : l;
      const updated = { ...l, [field]: value };
      // Recalcule le prix si la quantité change et que le produit a des paliers
      if (field === 'quantite' && l.produitId) {
        const p = produitParId(produits, l.produitId);
        if (p && p.paliersPrix && p.paliersPrix.length > 0 && !varianteDeLigne(p, l.variantesChoisies)) {
          const client = clients.find(c => c.id === clientId);
          updated.prixUnitaireHT = prixConserve(l, prixDeBase(p, value as number, client?.estRevendeur));
        }
      }
      return updated;
      });
    });
  }

  /**
   * ↻ à côté du Net HT : la ligne reprend le prix du jour (palier de sa
   * quantité, variantes, niveau et remises du client) et SE DÉFIGE — ses
   * changements de quantité suivront désormais les paliers, comme une ligne
   * ajoutée aujourd'hui. Les autres lignes du devis gardent leur prix.
   */
  function rafraichirPrixLigne(id: string) {
    const l = lignes.find(x => x.id === id);
    const p = l?.produitId ? produitParId(produits, l.produitId) : undefined;
    if (!l || !p) return;
    saveSnapshot();
    lignesFigeesRef.current.delete(id);
    const estRev = clients.find(c => c.id === clientId)?.estRevendeur;
    const prix = getPrixLigne(p, l.quantite || 1, l.variantesChoisies, estRev);
    setLignes(prev => prev.map(x => x.id === id ? { ...x, prixUnitaireHT: prix } : x));
    toast.success(`Prix mis à jour : ${formatMontant(prix)} (ligne défigée)`);
  }

  function removeLigne(id: string) {
    saveSnapshot();
    // Les granulats d'un mortier dosé sont sa charge : ils partent avec lui.
    setLignes(prev => prev.filter(l => l.id !== id && l.granulatDe?.ligneId !== id));
  }

  function moveLigne(id: string, direction: 'up' | 'down') {
    saveSnapshot();
    setLignes(prev => {
      const idx = prev.findIndex(l => l.id === id);
      if (idx < 0) return prev;
      const newIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (newIdx < 0 || newIdx >= prev.length) return prev;
      const next = [...prev];
      [next[idx], next[newIdx]] = [next[newIdx], next[idx]];
      return next;
    });
  }

  function duplicateLigne(id: string) {
    saveSnapshot();
    setLignes(prev => {
      const idx = prev.findIndex(l => l.id === id);
      if (idx < 0) return prev;
      const copy = { ...prev[idx], id: generateId() };
      const next = [...prev];
      next.splice(idx + 1, 0, copy);
      return next;
    });
  }

  function startDragScroll() {
    if (dragScrollRafRef.current !== null) return;
    const ZONE = 80;
    const SPEED = 12;
    function loop() {
      const el = scrollContainerRef.current;
      if (!el) { dragScrollRafRef.current = null; return; }
      const { top, bottom } = el.getBoundingClientRect();
      const y = dragClientYRef.current;
      if (y - top < ZONE) el.scrollTop -= SPEED * (1 - (y - top) / ZONE);
      else if (bottom - y < ZONE) el.scrollTop += SPEED * (1 - (bottom - y) / ZONE);
      dragScrollRafRef.current = requestAnimationFrame(loop);
    }
    dragScrollRafRef.current = requestAnimationFrame(loop);
  }

  function stopDragScroll() {
    if (dragScrollRafRef.current !== null) {
      cancelAnimationFrame(dragScrollRafRef.current);
      dragScrollRafRef.current = null;
    }
  }

  function dropLigne(targetId: string) {
    if (!draggedId) { setDragOverId(null); return; }
    // Bloc à déplacer : la sélection si la ligne tirée en fait partie, sinon juste elle
    const movingIds = selectedLignes.has(draggedId) && selectedLignes.size > 1
      ? lignes.filter(l => selectedLignes.has(l.id)).map(l => l.id)
      : [draggedId];
    if (movingIds.includes(targetId)) { setDraggedId(null); setDragOverId(null); return; }
    saveSnapshot();
    setLignes(prev => {
      const movingSet = new Set(movingIds);
      const block = prev.filter(l => movingSet.has(l.id)); // conserve l'ordre d'origine
      const rest = prev.filter(l => !movingSet.has(l.id));
      const to = rest.findIndex(l => l.id === targetId);
      if (to < 0) return prev;
      const next = [...rest];
      next.splice(to, 0, ...block); // insère le bloc avant la ligne cible
      return next;
    });
    setDraggedId(null);
    setDragOverId(null);
  }

  /** `metre` : unité de la surface (celle du devis ouvert par défaut). Au ml, conso en kg/ml. */
  function calcQuantiteSurface(produit: typeof produits[0], surface: number, consoOverride?: number, unite?: string, metre: UniteSurface = uniteSurface): number {
    const conso = consoOverride || consoFiche(produit, metre);
    /* Une ligne vendue au m² (pavés d'un système) : conso en m²/m², pas en
       kg — le poids de la fiche est celui d'un m². Commandée au m² entier. */
    if (unite && /^m(²|2)$/i.test(unite.trim()) && conso && conso > 0) {
      return Math.ceil(surface * conso - 1e-9);
    }
    /* Consommation au m² (toile de verre) : une unité couvre `surfaceUniteM2` m². */
    const couverture = metre === 'ml' ? null : couvertureM2(produit);
    if (couverture) return Math.ceil(surface * (conso && conso > 0 ? conso : 1) / couverture - 1e-9);
    if (!conso || conso <= 0 || !produit.poids || produit.poids <= 0) return 1;
    const kgNeeded = surface * conso;
    return Math.ceil(kgNeeded / produit.poids);
  }

  /**
   * Quantités des lignes en mode « Qté chantier » : le besoin en kg de TOUTES
   * les lignes d'un même article est arrondi une seule fois au conditionnement,
   * et porté par la première ligne en mode chantier. Les autres passent à 0 :
   * l'article est déjà disponible sur une autre ligne. Ce que portent les
   * lignes qui ne sont pas en mode chantier est déduit du besoin.
   */
  function recalcChantier(ls: LigneDevis[]): LigneDevis[] {
    const client = clients.find(c => c.id === clientId);
    const qtes = new Map<string, number>();
    const traites = new Set<string>();
    for (const l of ls) {
      if (l.qteMode !== 'chantier' || !l.produitId || traites.has(l.produitId)) continue;
      traites.add(l.produitId);
      const p = produitParId(produits, l.produitId);
      const parUnite = (uniteL(l) === 'ml' ? null : couvertureM2(p)) ?? p?.poids;
      if (!p || !parUnite || parUnite <= 0 || /^m(²|2)$/i.test((l.unite || '').trim())) continue;
      const memes = ls.filter(x => x.produitId === l.produitId);
      let kg = 0;
      for (const x of memes) {
        const s = surfaceL(x);
        const c = consoPourSurface(p, consoDeLigne(x, uniteL(x)), uniteL(x));
        if (s > 0 && c != null) kg += s * c;
      }
      if (kg <= 0) continue;
      const besoin = Math.ceil(kg / parUnite - 1e-9);
      const ailleurs = memes.filter(x => x.qteMode !== 'chantier').reduce((s, x) => s + (x.quantite || 0), 0);
      let reste = Math.max(0, besoin - ailleurs);
      for (const x of memes.filter(x => x.qteMode === 'chantier')) { qtes.set(x.id, reste); reste = 0; }
    }
    if (!qtes.size) return ls;
    return ls.map(l => {
      const q = qtes.get(l.id);
      if (q == null || q === l.quantite) return l;
      const p = l.produitId ? produitParId(produits, l.produitId) : null;
      return { ...l, quantite: q, ...(p && q > 0 ? { prixUnitaireHT: prixConserve(l, getPrixLigne(p, q, l.variantesChoisies, client?.estRevendeur)) } : {}) };
    });
  }

  /** Clic sur « Qté auto » : recalcul à la surface, puis au besoin du chantier, en alternance. */
  function basculerQteAuto(id: string) {
    saveSnapshot();
    setLignes(prev => {
      const cur = prev.find(l => l.id === id);
      const p = cur?.produitId ? produitParId(produits, cur.produitId) : null;
      if (!cur || !p) return prev;
      if (cur.qteMode === 'surface') {
        // Toutes les lignes de cet article passent en mode chantier d'un coup.
        return recalcChantier(prev.map(l => l.produitId === cur.produitId ? { ...l, qteMode: 'chantier' as const } : l));
      }
      // Retour à la surface : idem pour toutes les lignes de l'article.
      const client = clients.find(c => c.id === clientId);
      return recalcChantier(prev.map(l => {
        if (l.produitId !== cur.produitId) return l;
        const surface = surfaceL(l);
        if (!(surface > 0 && consoPourSurface(p, consoDeLigne(l, uniteL(l)), uniteL(l)) != null)) return { ...l, qteMode: 'surface' as const };
        const quantite = calcQuantiteSurface(p, surface, consoDeLigne(l, uniteL(l)), l.unite, uniteL(l));
        return { ...l, qteMode: 'surface' as const, quantite, prixUnitaireHT: prixConserve(l, getPrixLigne(p, quantite, l.variantesChoisies, client?.estRevendeur)) };
      }));
    });
  }

  /**
   * TOUT LE DEVIS EN « QTÉ CHANTIER », OU TOUT EN « QTÉ AUTO » (03/12) : le
   * bouton en tête du devis bascule d'un geste les lignes dont la quantité se
   * calcule (article, surface et conso). Une quantité forcée à la main, un
   * granulat ou une option qui suit sa ligne, le catalyseur dosé à la
   * température ne bougent pas.
   */
  const ligneQteBasculable = (l: LigneDevis): boolean => {
    if (!l.produitId || l.type === 'groupe' || l.type === 'soustotal' || l.type === 'texte') return false;
    if (l.qteMode === 'manuel' || l.granulatDe || l.optionDe) return false;
    const p = produitParId(produits, l.produitId);
    if (!p || estCatalyseur(p)) return false;
    return surfaceL(l) > 0 && consoPourSurface(p, consoDeLigne(l, uniteL(l)), uniteL(l)) != null;
  };

  function basculerToutChantier(chantier: boolean) {
    saveSnapshot();
    const client = clients.find(c => c.id === clientId);
    setLignes(prev => recalcChantier(prev.map(l => {
      if (!ligneQteBasculable(l)) return l;
      if (chantier) return l.qteMode === 'chantier' ? l : { ...l, qteMode: 'chantier' as const };
      if (l.qteMode !== 'chantier') return l;
      const p = produitParId(produits, l.produitId!)!;
      const quantite = calcQuantiteSurface(p, surfaceL(l), consoDeLigne(l, uniteL(l)), l.unite, uniteL(l));
      return { ...l, qteMode: 'surface' as const, quantite, prixUnitaireHT: prixConserve(l, getPrixLigne(p, quantite, l.variantesChoisies, client?.estRevendeur)) };
    })));
  }

  /** Somme des prixDiff des variantes choisies sur une ligne */
  function getVarianteDiff(produit: typeof produits[0], variantesChoisies?: Record<string, string>): number {
    if (!produit.variantes?.length || !variantesChoisies) return 0;
    return produit.variantes.reduce((sum, d) => {
      const chosenLabel = variantesChoisies[d.id] ?? d.options[0]?.label;
      const o = d.options.find(x => x.label === chosenLabel);
      return sum + (o?.prixDiff ?? 0);
    }, 0);
  }

  /** Prix unitaire HT final = palier + diff variantes */
  /* Les composants d'une variante suivent le prix COURANT de leur article, au tarif
     du devis (client revendeur, niveau). */
  function resoudrePrixComposant(isRevendeur?: boolean, niveau: NiveauTarif | '' | null = niveauTarif) {
    return (c: { produitId?: string; quantite: number }) => {
      const p = c.produitId ? produitParId(produits, c.produitId) : undefined;
      return p ? prixDeBase(p, c.quantite, isRevendeur, niveau || null) : undefined;
    };
  }

  function getPrixLigne(produit: typeof produits[0], quantite: number, variantesChoisies?: Record<string, string>, isRevendeur?: boolean, niveau: NiveauTarif | '' | null = niveauTarif, remises?: Record<string, number>, idClient: string | null = clientId || null): number {
    // Une variante composée fixe le prix : somme de ses composants.
    const compo = varianteDeLigne(produit, variantesChoisies);
    // Sous-variantes ET prix forcés dans le détail (`__prix/…` de variantesChoisies).
    if (compo) return prixLigneCompo(compo, resoudrePrixComposant(isRevendeur, niveau), id => produitParId(produits, id), variantesChoisies);
    const base = prixDeBase(produit, quantite, isRevendeur, niveau || null, undefined, undefined, remises, idClient);
    const diff = getVarianteDiff(produit, variantesChoisies);
    return Math.round((base + diff) * 100) / 100;
  }

  /**
   * Prix unitaire de base d'un article, variantes non comprises.
   *
   * Le NIVEAU DE TARIF du devis passe d'abord (grille Odoo pour la
   * signalisation ISOSIGN, barème STI pour le plastique) ; ce qu'il ne tarife
   * pas garde le prix de la fiche article, palier et revendeur compris.
   * Le prix spécifique du client passe avant tout le reste.
   * Seul point de vérité : chaque recalcul de prix du devis passe ici.
   */
  function prixDeBase(
    produit: typeof produits[0],
    quantite: number,
    isRevendeur?: boolean,
    niveau: NiveauTarif | null = niveauTarif || null,
    grille: GrilleTarif | undefined = niveau ? grilles[niveau] : undefined,
    grilleR4: GrilleTarif | undefined = grilles.R4,
    /** Remises par famille du client — celui du devis ouvert par défaut. */
    remises: Record<string, number> | undefined = clients.find(c => c.id === clientId)?.remisesParCategorie,
    /** Client dont on cherche le prix spécifique — celui du devis ouvert par défaut. */
    idClient: string | null = clientId || null,
  ): number {
    /* PRIX SPÉCIFIQUE DU CLIENT (fiche client → Tarifs, ou appris d'une offre
       Odoo) : convenu pour cet article, il passe avant le niveau, la gamme et
       le palier. Pas sur un modèle système, qui n'a pas de client. Voir
       `memoirePrix.ts`. */
    if (statut !== 'système') {
      const specifique = prixClientDeProduit(idClient, produit);
      if (specifique) return specifique.prix;
    }
    if (niveau) {
      const r = prixAuNiveau(produit, niveau, grille, grilleR4);
      if (r) return r.prix;
    }
    /* UN MODÈLE (statut système) SE TARIFE AU PRIX REVENDEUR DE LA FICHE, palier
       compris — exception voulue (22/10) à la règle de gamme ci-dessous, qui
       vaut pour les devis clients : FLOWFAST31920 doit sortir à 275 €, pas à
       343,49 − 30 % = 240,44 €. */
    if (statut === 'système') {
      const rev = getPrixPourQuantite(produit, quantite).prixRevendeur;
      if (rev > 0) return rev;
    }
    /* ISOMARK / ISOFLOOR : prix public de la fiche, moins la remise du client
       (ou la remise de gamme pour un revendeur) — jamais le prix revendeur
       recopié d'Odoo, jamais `prixTarif`. Voir `prixGamme`. Le public est
       celui du PALIER de la quantité (`publicPourQuantite`). */
    const gamme = prixGamme(produit, remises, isRevendeur, quantite);
    if (gamme) return gamme.prix;
    const palier = getPrixPourQuantite(produit, quantite);
    return isRevendeur ? palier.prixRevendeur : palier.prixHT;
  }

  /* La grille du niveau courant se charge dès que le devis s'ouvre : un
     article choisi ensuite doit la trouver déjà là. */
  useEffect(() => {
    if (!dialogOpen || !niveauTarif) return;
    /* En R0, la police se déduit de R4 : il faut les deux grilles. */
    const aCharger: NiveauTarif[] = niveauTarif === 'R0' ? ['R0', 'R4'] : [niveauTarif];
    for (const n of aCharger) {
      if (grilles[n]) continue;
      chargerGrille(n)
        .then(g => setGrilles(prev => (prev[n] ? prev : { ...prev, [n]: g })))
        .catch(e => toast.error(`Grille ${n} illisible : ${(e as Error).message}`));
    }
  }, [dialogOpen, niveauTarif, grilles]);

  /**
   * Change le niveau de tarif du devis et re-tarife ses lignes d'article.
   *
   * La grille est attendue AVANT de toucher aux lignes : re-tarifer sans elle
   * rendrait le prix fiche aux articles ISOSIGN, puis les laisserait ainsi.
   * Ce que le niveau ne tarife pas est compté et annoncé — un prix fiche
   * resté sur une ligne ne se voit pas sur le total.
   */
  async function appliquerNiveauTarif(
    n: NiveauTarif | '',
    estRevendeur: boolean | undefined,
    opts: { remiseAZero?: boolean; silencieux?: boolean } = {},
  ) {
    setNiveauTarif(n);
    /* ⚠️ **SEUL LE DERNIER CHANGEMENT DEMANDÉ RE-TARIFE.** La grille se charge
       en asynchrone : choisir le client (niveau R2 de sa fiche) puis R3 au
       sélecteur lançait deux appels, et celui dont la grille arrivait EN
       DERNIER écrivait les prix. DEV-2026-093 affichait « R3 » avec ses 18
       lignes au prix R2 — l'AB3A à 41,55 € au lieu de 38,78 €. */
    const jeton = ++appelNiveauRef.current;
    const niveau = n || null;
    let grille: GrilleTarif | undefined;
    let grilleR4: GrilleTarif | undefined = grilles.R4;
    if (niveau) {
      try {
        grille = await chargerGrille(niveau);
        const g = grille;
        setGrilles(prev => (prev[niveau] ? prev : { ...prev, [niveau]: g }));
        if (niveau === 'R4') grilleR4 = grille;
        else if (niveau === 'R0' && !grilleR4) {
          const g4 = await chargerGrille('R4');
          grilleR4 = g4;
          setGrilles(prev => (prev.R4 ? prev : { ...prev, R4: g4 }));
        }
      } catch (e) {
        toast.error(`Grille ${niveau} illisible : ${(e as Error).message} — seul le plastique STI est tarifé au niveau`);
      }
    }
    if (jeton !== appelNiveauRef.current) return;   // un choix plus récent a pris la main
    const estArticle = (l: LigneDevis) =>
      !!l.produitId && l.type !== 'groupe' && l.type !== 'soustotal' && l.type !== 'texte';
    let auNiveau = 0;
    let horsNiveau = 0;
    for (const l of lignes) {
      if (!estArticle(l)) continue;
      const p = produitParId(produits, l.produitId!);
      if (!p) continue;
      if (niveau && prixAuNiveau(p, niveau, grille, grilleR4)) auNiveau++; else horsNiveau++;
    }
    setLignes(prev => prev.map(l => {
      if (!estArticle(l)) return l;
      const p = produitParId(produits, l.produitId!);
      if (!p) return l;
      const compo = varianteDeLigne(p, l.variantesChoisies);
      const base = compo ? 0 : prixDeBase(p, l.quantite, estRevendeur, niveau, grille, grilleR4);
      const prixUnitaireHT = compo ? prixLigneCompo(compo,
        c => { const pc = c.produitId ? produitParId(produits, c.produitId) : undefined; return pc ? prixDeBase(pc, c.quantite, estRevendeur, niveau, grille, grilleR4) : undefined; },
        id => produitParId(produits, id), l.variantesChoisies) : Math.round((base + getVarianteDiff(p, l.variantesChoisies)) * 100) / 100;
      return { ...l, prixUnitaireHT, ...(opts.remiseAZero ? { remise: 0 } : {}) };
    }));
    if (!opts.silencieux && niveau && auNiveau + horsNiveau > 0) {
      const msg = `Niveau ${niveau} : ${auNiveau} ligne(s) tarifée(s)`
        + (horsNiveau ? `, ${horsNiveau} hors grille au prix fiche — à vérifier` : '');
      if (horsNiveau) toast.warning(msg); else toast.success(msg);
    }
  }

  /**
   * Retient le mot du CLIENT quand on choisit un article à la main.
   *
   * ⚠️ **C'EST ICI, ET NULLE PART AILLEURS, QUE LE MOT EXISTE ENCORE.** La
   * suite de `selectProduit` écrase `description` par la désignation du
   * catalogue : « cycliste » devient « Homme à vélo » et le mot tapé est
   * perdu pour de bon. Le lire après le choix ne rendrait que la désignation,
   * et le CRM apprendrait l'article à partir de lui-même.
   *
   * Un ou deux mots retenus : c'est un synonyme, on l'inscrit sans rien
   * demander (avec de quoi revenir en arrière). Au-delà, c'est une phrase de
   * circonstance qui ne servira plus au devis suivant : on la propose.
   */
  function apprendreTagDeLaSaisie(ligneId: string, p: typeof produits[0]) {
    const demande = lignes.find(l => l.id === ligneId)?.description ?? '';
    if (!demande.trim()) return;
    const candidat = tagACandidat(demande, p, tagsDe(p.id), vocabulaireCatalogue(produits));
    if (!candidat) return;

    const { tag, automatique } = candidat;
    if (!automatique) {
      /* ⚠️ Même raison qu'au dialogue d'analyse : une proposition de tag qui
         s'évanouit en dix secondes n'est jamais retenue, et l'utilisateur
         croit avoir tagué. Elle attend désormais qu'on tranche. */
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
  }

  /* Moquette de pierre : les lignes Flowbind et marbre du devis, et le choix d'épaisseur en cours. */
  const lignesMoquette = lignes.filter(l => l.produitId && roleMoquette(produitParId(produits, l.produitId)?.reference));
  const presetMoquette = presetEnCours(lignesMoquette.map(l => l.consoUsage));

  function appliquerPresetMoquette(presetId: string) {
    const preset = PRESETS_MOQUETTE.find(p => p.id === presetId);
    if (!preset || !presetRenseigne(preset)) return;
    saveSnapshot();
    const client = clients.find(c => c.id === clientId);
    setLignes(prev => recalcChantier(prev.map(l => {
      const prod = l.produitId ? produitParId(produits, l.produitId) : undefined;
      const role = roleMoquette(prod?.reference);
      if (!prod || !role) return l;
      const conso = role === 'flowbind' ? preset.flowbindKgM2! : preset.granulatKgM2!;
      const surface = surfaceL(l);
      // Le préréglage est en kg/m² : une ligne au ml garde sa quantité.
      const quantite = surface > 0 && uniteL(l) === 'm2' ? calcQuantiteSurface(prod, surface, conso, l.unite, 'm2') : l.quantite;
      const prixUnitaireHT = prixConserve(l, getPrixLigne(prod, quantite, l.variantesChoisies, client?.estRevendeur));
      return { ...l, consommation: conso, consoUsage: preset.label, quantite, ...(l.qteMode === 'manuel' ? { qteMode: 'surface' as const } : {}), prixUnitaireHT };
    })));
    toast.success(`${preset.label} : ${lignesMoquette.length} ligne(s) Flowbind / marbre recalculée(s)`);
  }

  /* LE CHOIX DE TEINTE DOIT ÊTRE INSTANTANÉ. Un article dont les variantes (RAL…) manquent
     en mémoire — modifié en base pendant que la page était ouverte — les reçoit par le canal
     temps réel, parfois bien plus tard. On les lit donc en base à la saisie : le sélecteur
     et la teinte par défaut apparaissent tout de suite. */
  async function rafraichirVariantes(produitId: string, ligneId: string) {
    const { data } = await supabase.from('produits').select('variantes').eq('id', produitId).maybeSingle();
    const dims = (data as unknown as { variantes?: unknown } | null)?.variantes;
    if (!Array.isArray(dims) || dims.length === 0) return;
    const variantes = dims as NonNullable<Produit['variantes']>;
    updateProduits(prev => prev.map(x => (x.id === produitId ? { ...x, variantes } : x)));
    setLignes(prev => prev.map(l => l.id !== ligneId ? l : {
      ...l,
      variantesChoisies: {
        ...Object.fromEntries(variantes.filter(d => d.options.length > 0 && !l.variantesChoisies?.[d.id]).map(d => [d.id, d.options[0].label])),
        ...(l.variantesChoisies ?? {}),
      },
    }));
  }

  /* Ligne libre → fiche article NEUVE pré-remplie (page Produits). Le devis
     s'enregistre d'abord : c'est par lui qu'on revient, et la ligne s'y relie
     à l'article créé (`populateForm`, `prendreLiaison`). */
  function creerFicheDepuisLigne(l: LigneDevis) {
    const devisId = save(true) || editingId;
    if (!devisId) { toast.error('Choisissez d\'abord le client : le devis doit être enregistré pour y revenir.'); return; }
    const client = clients.find(c => c.id === clientId);
    memoriserDemandeFiche(demandeDepuisLigne(devisId, l, !!client?.estRevendeur));
    navigate(`/produits?depuisLigne=1&returnDevis=${devisId}`);
  }

  function selectProduit(ligneId: string, produitId: string) {
    const p = produitParId(produits, produitId);
    if (!p) return;
    if (!p.variantes?.length) void rafraichirVariantes(produitId, ligneId);
    apprendreTagDeLaSaisie(ligneId, p);
    // Si c'est un kit : supprimer la ligne vide et insérer le groupe
    if (p.typeKit) {
      setLignes(prev => prev.filter(l => l.id !== ligneId));
      insertKit(p);
      return;
    }
    if (p) {
      const client = clients.find(c => c.id === clientId);
      setLignes(prev => prev.map(l => {
        if (l.id !== ligneId) return l;
        /* La ligne garde son unité : dans celle du devis elle reprend la surface globale,
           dans l'autre elle garde son propre linéaire (ou sa surface). */
        const memeUnite = uniteL(l) === uniteSurface;
        const surfaceLigne = memeUnite ? surfaceGlobaleM2 : (l.surfaceM2 || 0);
        const autoQuantite = (surfaceLigne > 0 && consoPourSurface(p, undefined, uniteL(l)) != null)
          ? calcQuantiteSurface(p, surfaceLigne, undefined, undefined, uniteL(l))
          : null;
        // Le même article déjà remisé sur une autre ligne : sa remise est reprise (même tarif dans tout le devis).
        const remiseReprise = prev.find(x => x.id !== ligneId && x.produitId === p.id && (!x.type || x.type === 'ligne') && (x.remise || 0) > 0)?.remise ?? 0;
        const quantite = autoQuantite !== null ? autoQuantite : l.quantite;
        const prix = prixDeBase(p, quantite, client?.estRevendeur);
        /* Initialise les variantes : première option de chaque dimension — sauf celle
           que l'article partage avec ses composants (teinte de PIGMENT), demandée à la
           suite : on n'impose pas le RAL 1000 d'office. */
        const variantesChoisies: Record<string, string> = {};
        const partages = nomsPartagesAvecComposants(p);
        if (p.variantes) {
          p.variantes.forEach(dim => {
            if (dim.options.length > 0 && !partages.has(cleDimension(dim.nom))) variantesChoisies[dim.id] = dim.options[0].label;
          });
        }
        /* Dosé en % d'autres articles sur sa fiche (pigment à 10 % de la résine) : la ligne
           le reprend, et sa conso / sa quantité se calculent aussitôt (`recalcConsoRelative`). */
        const consoRelative = p.consoRelative?.pct
          ? { pct: p.consoRelative.pct, ...(p.consoRelative.mode ? { mode: p.consoRelative.mode } : {}), ...(p.consoRelative.produits?.length ? { produits: [...p.consoRelative.produits] } : {}) }
          : undefined;
        return { ...l, fournisseurId: undefined, produitId: p.id, description: designationProduit(p), prixUnitaireHT: prix, tva: p.tva, unite: p.unite, remise: remiseReprise, quantite, surfaceM2: surfaceLigne > 0 ? surfaceLigne : undefined, consommation: undefined, consoRelative, qteMode: consoRelative && l.qteMode === 'manuel' ? undefined : l.qteMode, variantesChoisies: Object.keys(variantesChoisies).length > 0 ? variantesChoisies : undefined };
      }));
      // Initialise le fournisseur prioritaire pour cette ligne dans le comparatif
      const pfs = produitFournisseurs.filter(pf => pf.produitId === produitId);
      const prio = pfs.find(pf => pf.estPrioritaire) || pfs[0];
      if (prio) setSelectedFournisseurPerLigne(prev => ({ ...prev, [ligneId]: prio.fournisseurId }));
      /* Les VARIANTES d'abord (une combinaison de produits sur la ligne), puis les
         options à cocher une fois la variante choisie. */
      demarrerChoix(ligneId, p);
    }
  }

  // Recalculer les prix quand le client change (revendeur / remises par catégorie)
  const prevClientIdRef = useRef(clientId);
  const prevDialogOpenRef = useRef(dialogOpen);
  const prevEditingIdRef = useRef(editingId);
  useEffect(() => {
    /* ⚠️ L'OUVERTURE d'un devis charge son client d'un coup (populateForm) : ce
       n'est pas un changement de client. Sans cette garde, la réouverture
       re-tarifait les lignes et remettait toutes les remises à 0. Passer d'un
       devis à un autre, dialogue ouvert (retour de fiche produit, lien du
       CRM), n'en est pas un non plus. */
    const venaitDOuvrir = dialogOpen && !prevDialogOpenRef.current;
    const autreDevis = editingId !== prevEditingIdRef.current;
    prevDialogOpenRef.current = dialogOpen;
    prevEditingIdRef.current = editingId;
    if (!dialogOpen || venaitDOuvrir || autreDevis || clientId === prevClientIdRef.current) {
      prevClientIdRef.current = clientId;
      return;
    }
    prevClientIdRef.current = clientId;
    const client = clients.find(c => c.id === clientId);
    /* UN DEVIS ENREGISTRÉ GARDE SES PRIX (règle du 21/10) : changer son client
       ne le re-tarifie plus d'office — on le propose, un clic l'applique. */
    if (lignesFigeesRef.current.size > 0) {
      toast.info('Client changé : les prix du devis sont conservés.', {
        duration: 10000,
        action: {
          label: 'Re-tarifer pour ce client',
          onClick: () => { saveSnapshot(); void appliquerNiveauTarif(client?.niveauTarif || '', client?.estRevendeur, { remiseAZero: true }); },
        },
      });
      return;
    }
    /* Le niveau de la fiche client pré-remplit celui du devis ; le sélecteur
       de l'en-tête permet ensuite de le changer pour ce devis seulement. */
    void appliquerNiveauTarif(client?.niveauTarif || '', client?.estRevendeur, { remiseAZero: true });
  }, [clientId, dialogOpen, editingId, clients, produits]);

  /**
   * Un devis créé par l'analyse de document : l'article que le commercial a
   * mis à la place de celui proposé est appris pour la demande du client
   * (`correctionsDevis.ts`). À chaque enregistrement, automatique compris —
   * rien n'est réécrit tant que la mémoire dit déjà la même chose.
   */
  function apprendreCorrections(chiffrage: ChiffrageAnalyse, lignesFinales: LigneDevis[]) {
    const aEcrire = souvenirsAEcrire(chiffrage, lignesFinales, produits, d => souvenirDe(d)?.reference);
    if (!aEcrire.length) return;
    void Promise.all(aEcrire.map(a =>
      retenirArticle(a.demande, { produitId: a.produitId, reference: a.reference, designation: a.designation }, 'choix')))
      .then(erreurs => {
        const echec = erreurs.find(Boolean);
        if (echec) { toast.error(`Correction non retenue par l'agent : ${echec}`); return; }
        toast.success(`L'agent retient ${aEcrire.length > 1 ? `${aEcrire.length} corrections` : 'votre correction'}`, {
          description: aEcrire.map(a => `« ${a.demande} » → ${a.reference}`).join(' · '),
        });
      });
  }

  function save(silent = false): string | null {
    if (!clientId && statut !== 'système') { if (!silent) toast.error('Sélectionnez un client'); return null; }
    if (lignes.length === 0) { if (!silent) toast.error('Ajoutez au moins une ligne'); return null; }

    /* Un modèle n'a pas de numéro DEV- et revient TOUJOURS au client SYSTEME
       (revendeur, sans niveau de grille) : un autre client ne sert qu'un temps,
       à voir ses prix. Ses lignes sont re-tarifées au prix revendeur SYSTEME,
       que la liste des systèmes et leur coût chantier affichent. */
    const estModele = statut === 'système';
    const clientSysteme = estModele ? clientSystemeCRM : undefined;
    if (estModele && !clientSysteme && !silent) toast.warning('Client « SYSTEME » introuvable : le modèle garde le client choisi.');
    const clientIdASauver = estModele ? (clientSysteme?.id ?? (clientId || undefined)) : clientId;
    const niveauASauver = estModele && clientSysteme ? (clientSysteme.niveauTarif || null) : (niveauTarif || null);
    const retourSysteme = !!clientSysteme && clientSysteme.id !== clientId;
    const lignesASauver = estModele && !niveauASauver
      ? lignes.map(l => {
          if (!l.produitId || l.type === 'groupe' || l.type === 'soustotal' || l.type === 'texte') return l;
          const p = produitParId(produits, l.produitId);
          if (!p) return l;
          const compo = varianteDeLigne(p, l.variantesChoisies);
          // prixDeBase rend le prix revendeur de la fiche pour un modèle.
          const prixUnitaireHT = compo
            ? prixLigneCompo(compo,
                c => { const pc = c.produitId ? produitParId(produits, c.produitId) : undefined; return pc ? prixDeBase(pc, c.quantite, true, null, undefined, undefined, undefined) : undefined; },
                id => produitParId(produits, id), l.variantesChoisies)
            : Math.round((prixDeBase(p, l.quantite, true, null, undefined, undefined, undefined) + getVarianteDiff(p, l.variantesChoisies)) * 100) / 100;
          return { ...l, prixUnitaireHT, ...(retourSysteme ? { remise: 0 } : {}) };
        })
      : lignes;

    let savedId = editingId;
    if (editingId) {
      const existing = devis.find(d => d.id === editingId);
      if (existing?.chiffrageAnalyse) apprendreCorrections(existing.chiffrageAnalyse, lignesASauver);
      updateDevis(prev => prev.map(d => d.id === editingId ? {
        ...d,
        numero: estModele ? ('SYS - ' + (systeme || referenceAffaire || 'MODÈLE')) : d.numero,
        clientId: clientIdASauver, contactId: retourSysteme ? undefined : contactId || undefined, dateCreation, dateValidite, statut, dateEnvoi: dateEnvoi || undefined, lignes: lignesASauver, referenceAffaire, chantier, niveauTarif: niveauASauver, systeme: systeme || undefined, notes, conditions, moContent: moContent || undefined, probabiliteReussite, dateRealisation: dateRealisation || undefined, fraisPortHT, fraisPortTVA, fraisPortAuto, ...(portAchatManuel != null || d.portAchatManuel != null ? { portAchatManuel } : {}), ...(Object.keys(choixTransport).length || d.choixTransport ? { choixTransport } : {}), adresseLivraisonId: retourSysteme ? undefined : adresseLivraisonId || undefined, contactLivraisonId: retourSysteme ? undefined : contactLivraisonId || undefined, modeCalcul: 'standard', surfaceGlobaleM2: surfaceGlobaleM2 || undefined, uniteSurface: uniteSurfaceAEcrire
      } : d));
      if (!silent) {
        toast.success('Devis modifié');
        logHistorique({ entiteType: 'devis', entiteId: editingId, entiteNumero: existing?.numero ?? editingId, action: 'modification', details: { client: clients.find(c => c.id === clientId)?.nom, referenceAffaire: referenceAffaire || undefined, snapshot: existing ?? null } });
      }
    } else {
      const numero = estModele ? ('SYS - ' + (systeme || referenceAffaire || 'MODÈLE')) : prochainNumeroDevis(devis, undefined, numerosLiberes, serieDe('DEV', undefined, false));
      savedId = generateId();
      const newDevis: DevisType = {
        id: savedId, numero, clientId: clientIdASauver, contactId: retourSysteme ? undefined : contactId || undefined, adresseLivraisonId: retourSysteme ? undefined : adresseLivraisonId || undefined, contactLivraisonId: retourSysteme ? undefined : contactLivraisonId || undefined, dateCreation,
        dateValidite, statut, dateEnvoi: dateEnvoi || undefined, lignes: lignesASauver, referenceAffaire, chantier, niveauTarif: niveauASauver, systeme: systeme || undefined, notes, conditions, moContent: moContent || undefined, probabiliteReussite, dateRealisation: dateRealisation || undefined, fraisPortHT, fraisPortTVA, fraisPortAuto, ...(portAchatManuel != null ? { portAchatManuel } : {}), ...(Object.keys(choixTransport).length ? { choixTransport } : {}), modeCalcul: 'standard', surfaceGlobaleM2: surfaceGlobaleM2 || undefined, uniteSurface: uniteSurfaceAEcrire
      };
      updateDevis(prev => [...prev, newDevis]);
      if (!silent) {
        toast.success('Devis créé');
        logHistorique({ entiteType: 'devis', entiteId: savedId!, entiteNumero: numero || systeme || savedId!, action: 'creation', details: { client: clients.find(c => c.id === clientId)?.nom, referenceAffaire: referenceAffaire || undefined } });
      }
    }
    // Devis neuf : uploader les images collées avant le 1er enregistrement (le paste ne pouvait pas, sans id)
    if (!editingId && savedId) uploadPendingLineImages(savedId);
    if (!editingId && savedId && modelesAJoindreRef.current.length) {
      const modeles = modelesAJoindreRef.current;
      modelesAJoindreRef.current = [];
      void joindreFichiersModeles(modeles, savedId);
    }
    if (!silent) {
      dialogOpenRef.current = false; // évite la ré-entrance via popstate
      setDialogOpen(false);
      setEditingId(null);
      if (openedViaUrlRef.current) { openedViaUrlRef.current = false; navigateBackFromDevis(); }
      else if (pushedStateRef.current) { pushedStateRef.current = false; retirerEntreeFactice(); }
    }
    return savedId;
  }

  /** Impression depuis l'aperçu du formulaire : le devis à l'écran s'enregistre
   *  d'abord, et l'aperçu prend son id — `DevisPreview` le relit ensuite en base
   *  et n'imprime que le numéro du serveur (règle du 05/12, `devisEnBase.ts`). */
  function enregistrerFormulaireAvantImpression(): string | null {
    const id = save(true);
    if (!id) {
      toast.error('Impression annulée : le devis doit d\'abord être enregistré', { description: 'Choisissez un client et ajoutez au moins une ligne.' });
      return null;
    }
    // Devis neuf : le formulaire le suit désormais (sinon un nouvel enregistrement le dupliquerait).
    if (!editingId) setEditingId(id);
    setPreviewDevis(prev => prev && prev.id !== id ? { ...prev, id } : prev);
    return id;
  }

  // ── Mise en œuvre (MO) ──────────────────────────────────────────────────────
  const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  // Construit le récap HTML depuis groupes, notes (texte) et lignes (description + note de ligne)
  function buildMoRecap(): string {
    const parts: string[] = [];
    /* LES KITS À PRÉPARER (03/12) : par groupe, zones d'environ 20 m² ou petits
       mélanges du marquage, dose de chaque article par kit — sans aucun prix. */
    const kits = kitsEnHtml(kitsParGroupe(lignes, {
      surfaceGlobale: surfaceGlobaleM2, uniteDevis: uniteSurface,
      article: id => { const p = produitParId(produits, id); return p ? { reference: p.reference, poids: p.poids } : undefined; },
    }));
    if (kits) parts.push(kits, '<h2 style="color:#dc2626">Mise en œuvre</h2>');
    for (const l of lignes) {
      if (l.type === 'groupe') {
        parts.push(`<h2 style="color:#dc2626">${escapeHtml(l.description || 'Groupe')}</h2>`);
      } else if (l.type === 'texte') {
        if (l.description?.trim()) parts.push(`<p>${escapeHtml(l.description)}</p>`);
      } else if (l.type === 'soustotal') {
        // ignoré dans la MO
      } else {
        // ligne produit : description du produit puis note de ligne
        const prod = l.produitId ? produitParId(produits, l.produitId) : null;
        const titre = prod?.description || l.description || prod?.reference || '';
        if (titre.trim()) parts.push(`<p><strong>${escapeHtml(titre)}</strong></p>`);
        if (l.note?.trim()) parts.push(`<p>${noteEnHtml(l.note)}</p>`);
      }
    }
    if (parts.length === 0) return '<p></p>';
    return parts.join('\n');
  }
  function regenerateMo() {
    if (moContent.trim() && !window.confirm('Régénérer le récapitulatif écrasera le contenu actuel de la Mise en œuvre. Continuer ?')) return;
    setMoContent(buildMoRecap());
    toast.success('Récapitulatif Mise en œuvre généré');
  }
  async function exportMoPdf() {
    if (!moPrintRef.current) return;
    // S'assure que le devis est enregistré (pour disposer d'un id auquel rattacher la PJ)
    const devisId = editingId || save(true);
    setMoGenerating(true);
    try {
      const numero = (devisId ? devis.find(d => d.id === devisId)?.numero : '') || 'devis';
      const fileName = `MO_${numero}${systeme ? '_' + systeme.replace(/[^\w-]+/g, '_') : ''}.pdf`;
      const base64 = await generatePdfFromElement(moPrintRef.current, { docTitle: `Mise en œuvre — ${numero}` });
      const bytes = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
      const blob = new Blob([bytes], { type: 'application/pdf' });
      const blobUrl = URL.createObjectURL(blob);
      window.open(blobUrl, '_blank');
      setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
      // Enregistre dans le même dossier que les devis
      const res = await writeFileToFolder(fileName, bytes, false);
      // Joint le PDF aux Notes & Fichiers du devis (CRM)
      let attached = false;
      if (devisId) {
        try {
          const { data: { user } } = await supabase.auth.getUser();
          const uid = user?.id;
          if (uid) {
            const path = `${uid}/${devisId}/${Date.now()}_${fileName}`;
            const { error: upErr } = await supabase.storage.from('devis-pj').upload(path, blob, { upsert: false, contentType: 'application/pdf' });
            if (!upErr) {
              const { data: signedData } = await supabase.storage.from('devis-pj').createSignedUrl(path, 60 * 60 * 24 * 365 * 10);
              const url = signedData?.signedUrl ?? path;
              const { error: dbErr } = await supabase.from('devis_pieces_jointes').insert({
                user_id: uid, devis_id: devisId, type: 'fichier',
                fichier_nom: fileName, fichier_url: url, fichier_taille: bytes.length, fichier_mime: 'application/pdf',
              });
              attached = !dbErr;
            }
          }
        } catch (e) { console.error('[MO PJ]', e); }
      }
      const suffix = attached ? ' · ajouté aux Notes & Fichiers' : '';
      if (res.ok) toast.success(`PDF Mise en œuvre sauvegardé dans "${res.folderName}"${suffix}`, { description: fileName, duration: 6000 });
      else toast.success(`PDF Mise en œuvre généré${suffix}`, { description: fileName, duration: 4000 });
    } catch (err) {
      console.error(err);
      toast.error('Erreur lors de la génération du PDF Mise en œuvre');
    } finally {
      setMoGenerating(false);
    }
  }

  // ── Recherche d'une fiche MO dans le dossier local (par système) ───────────
  async function runMoSearch(interactive: boolean) {
    if (!systeme.trim()) { if (interactive) toast.error('Renseignez d\'abord le système du devis.'); return; }
    setMoSearching(true);
    try {
      const handle = await ensureMoFolder(interactive);
      if (!handle) { if (interactive) toast.error('Dossier « Fiches MO » non sélectionné ou inaccessible.'); return; }
      setMoFolderName(handle.name);
      const matches = await findMoFiches(handle, systeme);
      setMoFiches(matches);
      if (interactive) {
        if (matches.length) toast.success(`${matches.length} fiche(s) trouvée(s) pour « ${systeme} »`);
        else toast(`Aucune fiche trouvée pour « ${systeme} »`);
      }
    } catch (e) {
      if (interactive && !(e instanceof DOMException && e.name === 'AbortError')) toast.error('Recherche impossible.');
    } finally {
      setMoSearching(false);
    }
  }

  async function openMoFiche(handle: FileSystemFileHandle) {
    try {
      const file = await handle.getFile();
      const url = URL.createObjectURL(file);
      window.open(url, '_blank');
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch { toast.error('Impossible d\'ouvrir la fiche.'); }
  }

  async function attachMoFiche(fiche: MoFiche) {
    let did = editingId;
    if (!did) { const saved = save(true); did = saved || editingId; }
    if (!did) { toast.error('Enregistrez le devis d\'abord.'); return; }
    const name = fiche.name.split('/').pop() || fiche.name;
    try {
      const file = await fiche.handle.getFile();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const path = `${user.id}/${did}/${Date.now()}_${name}`;
      const { error: upErr } = await supabase.storage.from('devis-pj').upload(path, file, { upsert: false });
      if (upErr) { toast.error('Erreur upload : ' + upErr.message); return; }
      const { data: signed } = await supabase.storage.from('devis-pj').createSignedUrl(path, 60 * 60 * 24 * 365 * 10);
      const signedUrl = signed?.signedUrl ?? path;
      const { error: insErr } = await supabase.from('devis_pieces_jointes').insert({
        user_id: user.id, devis_id: did, type: 'fichier',
        fichier_nom: name, fichier_url: signedUrl, fichier_taille: file.size, fichier_mime: file.type || 'application/octet-stream',
      });
      if (insErr) { toast.error('Fiche non jointe : ' + insErr.message); return; }
      toast.success('Fiche jointe au devis : ' + name);
      const { data } = await supabase.from('devis_pieces_jointes')
        .select('id, type, contenu, fichier_nom, fichier_url, fichier_taille, fichier_mime, confidentiel, date')
        .eq('devis_id', did).order('date', { ascending: false });
      setSidebarPjs((data ?? []).map(r => ({
        id: r.id, type: r.type, contenu: r.contenu ?? undefined,
        fichierNom: r.fichier_nom ?? undefined, fichierUrl: r.fichier_url ?? undefined,
        fichierTaille: r.fichier_taille ?? undefined, fichierMime: r.fichier_mime ?? undefined,
        confidentiel: r.confidentiel ?? false, date: r.date,
      })));
    } catch { toast.error('Erreur lors du rattachement de la fiche.'); }
  }

  // Recherche silencieuse à l'ouverture de l'onglet MO (si dossier déjà autorisé).
  useEffect(() => {
    if (dialogOpen && dialogTab === 'mo' && systeme.trim() && moFichesSupported()) runMoSearch(false);
    else if (!systeme.trim()) setMoFiches([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dialogOpen, dialogTab, systeme]);

  /**
   * Ouvre le mail d'envoi du devis ouvert, tel qu'à l'écran (enregistré
   * d'abord). `odoo` : le devis Odoo à citer et joindre — celui qu'on vient
   * de créer, sinon celui déjà retenu sur le devis.
   */
  const ouvrirMailDuFormulaire = (odoo?: DevisOdooLie) => {
    if (!editingId) return;
    save(true);
    const existing = devis.find(d => d.id === editingId);
    const lien = odoo ?? existing?.odoo;
    setEmailDevis({
      id: editingId, numero: existing?.numero || editingId,
      clientId, contactId: contactId || undefined, adresseLivraisonId: adresseLivraisonId || undefined,
      dateCreation, dateValidite, statut, dateEnvoi: dateEnvoi || undefined, lignes, referenceAffaire, chantier,
      systeme: systeme || undefined, notes, conditions, fraisPortHT, fraisPortTVA, modeCalcul,
      surfaceGlobaleM2: modeCalcul === 'surface' ? surfaceGlobaleM2 : undefined, uniteSurface,
      ...(lien ? { odoo: lien } : {}),
    });
  };

  /**
   * LE DEVIS ODOO À PEINE CRÉÉ PART AU CLIENT D'UN CLIC : mail préparé avec
   * « DEV-… / AF… », PDF Odoo joint, montants comparés (`DevisEmailDialog`).
   * Devis ouvert : tel qu'à l'écran ; depuis la liste : tel qu'enregistré.
   */
  const envoyerApresOdoo = (numeroCrm: string, lien: DevisOdooLie) => {
    setOdooInfo(null);
    const ouvert = editingId ? devis.find(d => d.id === editingId) : undefined;
    if (ouvert && ouvert.numero === numeroCrm) { ouvrirMailDuFormulaire(lien); return; }
    const enregistre = devis.find(d => d.numero === numeroCrm);
    if (!enregistre) { toast.error(`Devis ${numeroCrm} introuvable`); return; }
    setEmailDevis({ ...enregistre, odoo: lien });
  };

  // Auto-save en temps réel pour les devis en édition
  const autoSaveRef = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => {
    if (!editingId || !dialogOpen) return;
    clearTimeout(autoSaveRef.current);
    autoSaveRef.current = setTimeout(() => {
      if ((clientId || statut === 'système') && lignes.length > 0) {
        updateDevis(prev => prev.map(d => d.id === editingId ? {
          ...d, clientId, contactId: contactId || undefined, dateCreation, dateValidite, statut, dateEnvoi: dateEnvoi || undefined, lignes, referenceAffaire, chantier, niveauTarif: niveauTarif || null, systeme: systeme || undefined, notes, conditions, moContent: moContent || undefined, probabiliteReussite, dateRealisation: dateRealisation || undefined, fraisPortHT, fraisPortTVA, fraisPortAuto, ...(portAchatManuel != null || d.portAchatManuel != null ? { portAchatManuel } : {}), ...(Object.keys(choixTransport).length || d.choixTransport ? { choixTransport } : {}), adresseLivraisonId: adresseLivraisonId || undefined, contactLivraisonId: contactLivraisonId || undefined, modeCalcul: 'standard', surfaceGlobaleM2: surfaceGlobaleM2 || undefined, uniteSurface: uniteSurfaceAEcrire
        } : d));
      }
    }, 500);
    return () => clearTimeout(autoSaveRef.current);
  }, [clientId, dateCreation, dateValidite, statut, dateEnvoi, lignes, referenceAffaire, chantier, niveauTarif, notes, conditions, moContent, probabiliteReussite, dateRealisation, fraisPortHT, fraisPortTVA, fraisPortAuto, portAchatManuel, choixTransport, adresseLivraisonId, editingId, dialogOpen, modeCalcul, surfaceGlobaleM2, uniteSurface]);

  // Chargement pièces jointes pour la sidebar
  useEffect(() => {
    if (!editingId || !dialogOpen) { setSidebarPjs([]); return; }
    supabase.from('devis_pieces_jointes')
      .select('id, type, contenu, fichier_nom, fichier_url, fichier_taille, fichier_mime, confidentiel, date')
      .eq('devis_id', editingId)
      .order('date', { ascending: false })
      .then(({ data }) => setSidebarPjs((data ?? []).map(r => ({
        id: r.id, type: r.type, contenu: r.contenu ?? undefined,
        fichierNom: r.fichier_nom ?? undefined, fichierUrl: r.fichier_url ?? undefined,
        fichierTaille: r.fichier_taille ?? undefined, fichierMime: r.fichier_mime ?? undefined,
        confidentiel: r.confidentiel ?? false, date: r.date,
      }))));
  }, [editingId, dialogOpen, chatterDevis]); // rechargé quand le chatter se ferme

  // Recalcul auto des quantités quand surface globale change — s'applique aux lignes ayant surface+conso
  // Ne s'exécute que si surfaceGlobaleM2 a réellement changé (pas à l'ouverture du formulaire)
  useEffect(() => {
    /* ⚠️ Dialogue fermé : le repère NE SE TOUCHE PAS. populateForm / openNew
       le posent à chaque ouverture. Le réécrire ici le remettait à l'ancienne
       valeur quand l'ouverture se fait dans un effet (retour par ?editDevis=,
       page remontée) : cet effet-ci, déclaré plus bas, passait après dans le
       même cycle, dialogue encore fermé — et au cycle suivant la surface
       globale écrasait la surface retouchée de chaque ligne. */
    if (!dialogOpen) return;
    if (surfaceGlobaleM2 <= 0) {
      prevSurfaceGlobaleRef.current = surfaceGlobaleM2;
      return;
    }
    // Évite d'écraser les surfaces individuelles à l'ouverture du formulaire
    if (prevSurfaceGlobaleRef.current === surfaceGlobaleM2) return;
    prevSurfaceGlobaleRef.current = surfaceGlobaleM2;
    appliquerSurfaceGlobale();
  }, [surfaceGlobaleM2, modeCalcul, dialogOpen]);

  /* Passage m² ↔ ml : les lignes se recalculent à la surface globale avec la
     conso de leur nouvelle unité (kg/m² et kg/ml retouchés se gardent tous deux). */
  useEffect(() => {
    // Dialogue fermé : repère laissé à populateForm / openNew (voir l'effet ci-dessus).
    if (!dialogOpen || prevUniteSurfaceRef.current === uniteSurface) return;
    prevUniteSurfaceRef.current = uniteSurface;
    appliquerSurfaceGlobale();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uniteSurface, dialogOpen]);

  /* Le passage m² ↔ ml pose d'abord la question : les consos affichées étaient-elles déjà
     dans la nouvelle unité ? (Un devis de gorges chiffré « 0,28 kg/m² » qui sont des kg/ml.) */
  const [uniteEnAttente, setUniteEnAttente] = useState<UniteSurface | null>(null);
  function changerUniteSurface(u: UniteSurface) {
    setUniteEnAttente(u === uniteSurface ? null : u);
  }
  function confirmerUniteSurface(garderValeurs: boolean) {
    const u = uniteEnAttente;
    setUniteEnAttente(null);
    if (!u || u === uniteSurface) return;
    saveSnapshot();
    if (garderValeurs) {
      // Mêmes valeurs, nouvelle unité : les quantités restent, l'effet de bascule ne recalcule pas.
      const d = changerUniteDevis({ lignes, uniteSurface } as DevisType, u, true, id => produitParId(produits, id));
      prevUniteSurfaceRef.current = u;
      setLignes(d.lignes);
    }
    setUniteSurface(u);
  }

  /**
   * Passage m² ↔ ml demandé dans l'APERÇU — du devis ouvert ou d'un devis de la
   * liste. `garder` : les consos étaient déjà dans la nouvelle unité, rien ne
   * bouge que l'unité ; sinon la conso de la nouvelle unité (ligne, puis fiche)
   * recalcule les quantités des lignes qui suivent l'unité du devis.
   */
  function changerUniteApercu(d: DevisType, u: UniteSurface, garder: boolean) {
    const client = clients.find(c => c.id === d.clientId);
    /* Devis enregistré : ses prix sont ceux de sa conception, seules les quantités suivent. */
    const enregistre = devis.some(x => x.id === d.id);
    let d2 = changerUniteDevis(d, u, garder, id => produitParId(produits, id));
    if (!garder) {
      d2 = { ...d2, lignes: d2.lignes.map(l => {
        if (l.uniteSurface || (l.type && l.type !== 'ligne') || !l.produitId) return l;
        const p = produitParId(produits, l.produitId);
        const surface = surfaceDeLigne(l, d2.surfaceGlobaleM2 || 0, u);
        if (!p || !(surface > 0) || consoPourSurface(p, consoDeLigne(l, u), u) == null) return l;
        const quantite = calcQuantiteSurface(p, surface, consoDeLigne(l, u), l.unite, u);
        return { ...l, quantite, prixUnitaireHT: enregistre ? l.prixUnitaireHT : getPrixLigne(p, quantite, l.variantesChoisies, client?.estRevendeur, d.niveauTarif ?? null) };
      }) };
    }
    setPreviewDevis(d2);
    if (dialogOpen && (editingId === d2.id || d2.id === 'preview')) {
      saveSnapshot();
      prevUniteSurfaceRef.current = u;   // déjà recalculé ici
      setUniteSurface(u);
      setLignes(d2.lignes);
    } else {
      updateDevis(prev => prev.map(x => x.id === d2.id ? { ...x, uniteSurface: d2.uniteSurface, lignes: d2.lignes } : x));
    }
    toast.success(`Devis en ${libelleSurface(u)}${garder ? ' : consos gardées telles quelles' : ' : quantités recalculées'}`);
  }

  /**
   * Passe UNE ligne de m² en ml (ou l'inverse). Sa surface était dans l'autre
   * unité : revenue dans celle du devis, elle reprend la surface globale ;
   * sinon son linéaire (ou sa surface) est à saisir. Ses consos kg/m² et
   * kg/ml retouchées se gardent : c'est l'unité qui choisit laquelle compte.
   */
  function changerUniteLigne(id: string) {
    saveSnapshot();
    const client = clients.find(c => c.id === clientId);
    setLignes(prev => recalcChantier(prev.map(l => {
      if (l.id !== id) return l;
      const u: UniteSurface = uniteL(l) === 'ml' ? 'm2' : 'ml';
      const base: LigneDevis = { ...l, uniteSurface: u, surfaceM2: u === uniteSurface && surfaceGlobaleM2 > 0 ? surfaceGlobaleM2 : undefined };
      const p = l.produitId ? produitParId(produits, l.produitId) : null;
      const surface = surfaceDeLigne(base, surfaceGlobaleM2, uniteSurface);
      if (!p || !(surface > 0) || consoPourSurface(p, consoDeLigne(l, u), u) == null) return base;
      const quantite = calcQuantiteSurface(p, surface, consoDeLigne(l, u), l.unite, u);
      return { ...base, quantite, prixUnitaireHT: prixConserve(l, getPrixLigne(p, quantite, l.variantesChoisies, client?.estRevendeur)) };
    })));
  }

  /**
   * Remet TOUTES les lignes à la surface globale et recalcule leurs quantités.
   * Appelé quand la surface globale change, et par le bouton « Appliquer » :
   * sans lui, retoucher la surface d'une ligne n'avait aucun moyen de revenir
   * à la surface globale tant que celle-ci gardait la même valeur.
   */
  function appliquerSurfaceGlobale() {
    if (surfaceGlobaleM2 <= 0) return;
    const client = clients.find(c => c.id === clientId);
    setLignes(prev => recalcChantier(prev.map(l => {
      if (l.type && l.type !== 'ligne') return l;
      if (!l.produitId) return l;
      // Une ligne dans l'autre unité (joints au ml sous une surface en m²) garde son linéaire.
      if (uniteL(l) !== uniteSurface) return l;
      const p = produitParId(produits, l.produitId);
      const sansManuel = l.qteMode === 'manuel' ? { qteMode: undefined } : {};
      if (!p || consoPourSurface(p, consoDeLigne(l, uniteSurface) || undefined, uniteSurface) == null) return { ...l, ...sansManuel, surfaceM2: surfaceGlobaleM2 };
      const quantite = calcQuantiteSurface(p, surfaceGlobaleM2, consoDeLigne(l, uniteSurface), l.unite);
      const prixUnitaireHT = prixConserve(l, getPrixLigne(p, quantite, l.variantesChoisies, client?.estRevendeur));
      return { ...l, ...sansManuel, quantite, surfaceM2: surfaceGlobaleM2, prixUnitaireHT };
    })));
  }

  // Auto-calcul frais de port basé sur le poids
  useEffect(() => {
    const fige = portOuvertureRef.current;
    if (fige !== null) {
      if (signaturePort(lignes, fraisPortAuto) === fige) return;   // devis rouvert, rien touché : port enregistré
      portOuvertureRef.current = null;
    }
    if (!fraisPortAuto || !dialogOpen) return;
    const poidsTotal = lignes.reduce((acc, l) => {
      if (l.pourMemoire) return acc;
      const prod = l.produitId ? produitParId(produits, l.produitId) : null;
      return acc + poidsDeLaFiche(prod) * l.quantite;
    }, 0);

    if (transporteur !== 'standard' && BAREMES_TRANSPORT[transporteur]) {
      const { prix } = calculerFraisPortBareme(BAREMES_TRANSPORT[transporteur].bareme, poidsTotal);
      const coeffTotal = expressJ1 ? coeffTransport * coeffExpress : coeffTransport;
      if (prix !== null) setFraisPortHT(Math.round(prix * coeffTotal * 100) / 100);
    } else {
      // Franco : si total HT lignes ≥ seuil → port offert
      const totalHTLignes = calculerTotalDevis(lignes, 0, 0).totalHT;
      const std = getStandardBareme();
      if (totalHTLignes >= std.seuilFranco) {
        setFraisPortHT(0);
        return;
      }
      const hasGranulat = lignes.some(l => {
        const prod = l.produitId ? produitParId(produits, l.produitId) : null;
        return prod?.categorie?.toLowerCase().includes('granulat');
      });
      const port = calculerFraisPort(poidsTotal, hasGranulat);
      if (port !== null) setFraisPortHT(port);
    }
  }, [lignes, fraisPortAuto, dialogOpen, produits, transporteur, coeffTransport, expressJ1, coeffExpress]);

  function openArchiveDialog(d: DevisType) {
    setArchiveTarget(d);
    setArchiveDialogOpen(true);
  }

  function confirmArchive(d: DevisType, data: { archiveRaison: RaisonArchive; archiveCommentaire: string; archiveConcurrents: ConcurrentProduit[] }) {
    updateDevis(prev => prev.map(dv => dv.id === d.id ? {
      ...dv,
      statut: 'archivé' as DevisType['statut'],
      archiveDate: new Date().toISOString().split('T')[0],
      archiveRaison: data.archiveRaison,
      archiveCommentaire: data.archiveCommentaire,
      archiveConcurrents: data.archiveConcurrents.length > 0 ? data.archiveConcurrents : undefined,
    } : dv));
    logHistorique({ entiteType: 'devis', entiteId: d.id, entiteNumero: d.numero, action: 'statut', details: { ancienStatut: d.statut, nouveauStatut: 'archivé', raison: data.archiveRaison } });
    toast.success(`Devis ${d.numero} archivé`);
    setArchiveDialogOpen(false);
    setArchiveTarget(null);
  }

  function updateStatut(id: string, newStatut: DevisType['statut']) {
    const d = devis.find(dv => dv.id === id);
    // Ouvrir le dialog d'archivage si passage à 'archivé' ou 'refusé'
    if ((newStatut === 'archivé' || newStatut === 'refusé') && d) {
      openArchiveDialog({ ...d, statut: newStatut });
      return;
    }
    // Passage à 'accepté' → probabilité 100% + date de réalisation = aujourd'hui (si absente)
    const acceptPatch = (newStatut === 'accepté')
      ? { probabiliteReussite: 100, dateRealisation: d?.dateRealisation || new Date().toISOString().split('T')[0] }
      : {};
    updateDevis(prev => prev.map(dv => dv.id === id ? { ...dv, statut: newStatut, ...acceptPatch } : dv));
    toast.success('Statut mis à jour');
    logHistorique({ entiteType: 'devis', entiteId: id, entiteNumero: d?.numero ?? id, action: 'statut', details: { ancienStatut: d?.statut, nouveauStatut: newStatut } });
    if (newStatut === 'accepté' && d) {
      const devisData = { ...d, statut: newStatut as DevisType['statut'] };

      // Création automatique de la commande client si elle n'existe pas encore
      const dejaExistante = commandesClient.some(c => c.devisId === id);
      if (!dejaExistante) {
        const total = calculerTotalDevis(devisData.lignes, devisData.fraisPortHT, devisData.fraisPortTVA);
        const newNumero = prochainNumero(commandesClient, serieDe('CMD', d.societeId), 4);
        const newCmd: CommandeClient = {
          id: generateId(),
          clientId: devisData.clientId,
          devisId: devisData.id,
          numero: newNumero,
          dateCreation: new Date().toISOString().split('T')[0],
          statut: 'a_traiter',
          lignes: devisData.lignes,
          totalHT: total.totalHT,
          totalTVA: total.totalTVA,
          totalTTC: total.totalTTC,
          fraisPortHT: devisData.fraisPortHT || 0,
          referenceAffaire: devisData.referenceAffaire || undefined,
          notes: devisData.notes || undefined,
        };
        updateCommandesClient(prev => [...prev, newCmd]);
        toast.success(`✅ Commande client ${newNumero} créée automatiquement`);
      }

      setCommandeConfirmDevis(devisData);
    }
  }

  function confirmRemove(id: string) {
    setDeleteTargetId(id);
    setDeleteConfirmOpen(true);
  }

  function executeDelete() {
    if (deleteTargetId) {
      updateDevis(prev => prev.filter(d => d.id !== deleteTargetId));
      toast.success('Devis supprimé');
      setDeleteTargetId(null);
      setDeleteConfirmOpen(false);
    }
  }

  const total = calculerTotalDevis(lignes, fraisPortHT, fraisPortTVA);

  /* Coût RÉEL du port : celui des fournisseurs, un port par commande fournisseur (`portReel.ts`). Il remplace
     « achat = vente » pour le transport standard dès qu'un fournisseur a un port connu ; un fournisseur dont la
     fiche ne le dit pas reste « à vérifier » et hors du total. Les autres transporteurs gardent leur barème. */
  const destinationPort = dialogOpen && canAchat ? destinationDuDevis(clients.find(c => c.id === clientId), adresseLivraisonId) : null;
  const calculerPortReel = (choixT: Record<string, string>) => portReelParFournisseur({
    lignes, produitParId: id => produitParId(produits, id), produitFournisseurs, fournisseurs,
    choix: selectedFournisseurPerLigne, dept: destinationPort?.dept, choixTransport: choixT,
    achatDeLigne: l => {
      const prod = l.produitId ? produitParId(produits, l.produitId) : null;
      const pu = l.prixAchatLigne != null ? l.prixAchatLigne : (prod ? getPrixPourQuantite(prod, l.quantite).prixAchat : 0);
      return pu * l.quantite + forfaitCommandeLigne(l, lignes, id => produitParId(produits, id));
    },
  });
  const portReel = dialogOpen && canAchat ? calculerPortReel(choixTransport) : null;
  /* Un transport choisi (ou rendu au calcul) dans le détail du port : son prix fait le COÛT du port, et le
     port VENDU le reprend — total des fournisseurs, refacturé au coûtant. Plus aucun choix : le port vendu
     revient au calcul automatique. Le coût saisi à la main est levé. */
  function choisirTransport(fournisseurId: string, cle: string) {
    const autres = Object.fromEntries(Object.entries(choixTransport).filter(([id]) => id !== fournisseurId));
    const suivant = cle === '__auto' ? autres : { ...autres, [fournisseurId]: cle };
    setChoixTransport(suivant);
    setPortAchatManuel(null);
    if (Object.keys(suivant).length) {
      setFraisPortAuto(false);
      setFraisPortHT(Math.round(calculerPortReel(suivant).total * 100) / 100);
    } else {
      setFraisPortAuto(true);
    }
  }
  const portAchatReelDefaut = portReel?.connu && transporteur === 'standard' ? portReel.total : null;
  const detailPort = portReel && transporteur === 'standard' ? (
    <div className="space-y-0.5 pl-3 text-[11px] text-muted-foreground">
      {destinationPort && <div>Livraison : dépt {destinationPort.dept} ({destinationPort.origine})</div>}
      {portReel.fournisseurs.map(f => (
        <div key={f.fournisseurId} className="flex justify-between gap-2">
          <span className="truncate" title={f.source ? LIBELLE_SOURCE_PORT[f.source] : 'Port non renseigné sur la fiche du fournisseur'}>
            {/* Le nom ouvre l'onglet Transport de la fiche, par-dessus le devis. */}
            {fournisseurs.some(x => x.id === f.fournisseurId)
              ? <button type="button" className="text-primary hover:underline underline-offset-2"
                  title="Ouvrir le transport de la fiche fournisseur"
                  onClick={() => setTransportFournisseurId(f.fournisseurId)}>{f.nom}</button>
              : f.nom} · {f.poidsKg.toFixed(0)} kg · achat {formatMontant(f.montantAchat)}{f.source ? ` · ${LIBELLE_SOURCE_PORT[f.source]}` : ''}
            {f.source === 'affretement'
              ? ` · ${f.palettes} palette${(f.palettes ?? 0) > 1 ? 's' : ''}${f.service ? ` (${f.service})` : ''} · dépt ${f.dept}`
              : f.source === 'messagerie'
                ? ` · zone ${f.zone} · dépt ${f.dept}`
                : f.dept ? ` · tarif relevé pour le dépt ${f.dept}` : ''}
            {f.approximatif ? ' — autre destination : estimation' : ''}
            {f.sansGrille && <span className="block text-amber-600 dark:text-amber-400">{f.sansGrille}</span>}
          </span>
          {/* Transport CHOISI parmi ceux que chiffrent les grilles de la fiche : son prix devient le coût
              du port ET le port vendu (`choisirTransport`), et la marge après port suit. */}
          {f.options.length > 0 && (
            <Select value={f.choisi ?? '__auto'} onValueChange={v => choisirTransport(f.fournisseurId, v)}>
              <SelectTrigger className={`h-6 w-auto min-w-[150px] text-[11px] px-2 shrink-0 ${f.choisi ? 'border-primary text-primary' : ''}`}
                title="Choisir le transport de ce fournisseur">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__auto"><span className="text-xs">Calcul automatique</span></SelectItem>
                {f.options.map(o => (
                  <SelectItem key={o.cle} value={o.cle}><span className="text-xs">{o.libelle} — {formatMontant(o.montant)}</span></SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          {f.montant === null
            ? <button type="button" className="shrink-0 font-medium text-amber-600 dark:text-amber-400 hover:underline underline-offset-2"
                title="Renseigner le port sur la fiche fournisseur"
                onClick={() => setTransportFournisseurId(f.fournisseurId)}>à vérifier</button>
            : <span className={`shrink-0 whitespace-nowrap ${f.approximatif ? 'text-amber-600 dark:text-amber-400' : ''}`}>{f.approximatif ? '≈ ' : ''}{formatMontant(f.montant)}</span>}
        </div>
      ))}
      {portReel.sansFournisseur > 0 && <div>{portReel.sansFournisseur} ligne(s) sans fournisseur : aucun port compté</div>}
      {portReel.incomplet && portReel.connu && <div className="text-amber-600 dark:text-amber-400">Coût partiel : un fournisseur n'a pas de port renseigné (fiche fournisseur)</div>}
      {!portReel.connu && <div>Aucun port fournisseur renseigné : port compté au prix coûtant</div>}
    </div>
  ) : null;

  /* ── Coller image dans note de ligne ── */
  function handleLigneNotePaste(ligneId: string, e: React.ClipboardEvent) {
    const imageItems = Array.from(e.clipboardData.items).filter(i => i.type.startsWith('image/'));
    if (imageItems.length === 0) return;
    e.preventDefault();
    for (const item of imageItems) {
      if (item.kind !== 'file') continue;
      const file = item.getAsFile();
      if (!file) continue;
      const ext = file.type.split('/')[1] || 'png';
      const name = `image_${Date.now()}.${ext}`;
      // Aperçu immédiat avec URL blob locale
      const preview = URL.createObjectURL(file);
      setLineImages(prev => ({ ...prev, [ligneId]: [...(prev[ligneId] || []), { url: preview, name, taille: 100 }] }));
      // Upload + enregistrement (await pour que les requêtes Supabase s'exécutent réellement)
      if (editingId) {
        const did = editingId;
        (async () => {
          try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;
            const path = `${user.id}/${did}/${Date.now()}_${name}`;
            const { error: upErr } = await supabase.storage.from('devis-pj').upload(path, file, { upsert: false });
            if (upErr) { console.error('[img upload]', upErr); toast.error('Erreur upload image'); return; }
            const { data: signed } = await supabase.storage.from('devis-pj').createSignedUrl(path, 60 * 60 * 24 * 365 * 10);
            const signedUrl = signed?.signedUrl ?? path;
            setLineImages(prev => ({ ...prev, [ligneId]: (prev[ligneId] || []).map(img => img.url === preview ? { ...img, url: signedUrl } : img) }));
            URL.revokeObjectURL(preview);
            const { error: insErr } = await supabase.from('devis_pieces_jointes').insert({
              user_id: user.id, devis_id: did, type: 'fichier',
              fichier_nom: name, fichier_url: signedUrl, fichier_taille: file.size, fichier_mime: file.type,
              ligne_id: ligneId,
            });
            if (insErr) { console.error('[img pj insert]', insErr); toast.error('Image non enregistrée : ' + insErr.message); }
          } catch (err) { console.error('[img paste]', err); }
        })();
      }
    }
    toast.success('Image(s) collée(s)');
  }

  // Upload les images encore en blob (collées avant 1er enregistrement) vers le devis enregistré
  async function uploadPendingLineImages(devisId: string) {
    const entries = Object.entries(lineImages);
    if (entries.length === 0) return;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    for (const [ligneId, imgs] of entries) {
      for (const img of imgs) {
        if (!img.url.startsWith('blob:')) continue;
        try {
          const blob = await fetch(img.url).then(r => r.blob());
          const name = img.name || `image_${Date.now()}.png`;
          const path = `${user.id}/${devisId}/${Date.now()}_${name}`;
          const { error: upErr } = await supabase.storage.from('devis-pj').upload(path, blob, { upsert: false });
          if (upErr) continue;
          const { data: signed } = await supabase.storage.from('devis-pj').createSignedUrl(path, 60 * 60 * 24 * 365 * 10);
          const signedUrl = signed?.signedUrl ?? path;
          await supabase.from('devis_pieces_jointes').insert({
            user_id: user.id, devis_id: devisId, type: 'fichier',
            fichier_nom: name, fichier_url: signedUrl, fichier_taille: blob.size, fichier_mime: blob.type || 'image/png',
            ligne_id: ligneId,
          });
          setLineImages(prev => ({ ...prev, [ligneId]: (prev[ligneId] || []).map(x => x.url === img.url ? { ...x, url: signedUrl } : x) }));
        } catch (e) { console.error('[upload pending img]', e); }
      }
    }
  }

  // Fixe la taille d'impression (% de largeur) d'une image collée + persiste (update séparé)
  function applyLineImageTaille(ligneId: string, url: string, taille: number) {
    const next = Math.min(100, Math.max(10, Math.round(taille)));
    setLineImages(prev => ({ ...prev, [ligneId]: (prev[ligneId] || []).map(img => img.url === url ? { ...img, taille: next } : img) }));
    supabase.from('devis_pieces_jointes').update({ image_taille: String(next) } as any).eq('fichier_url', url).then(() => {});
  }
  function zoomLineImage(ligneId: string, url: string, delta: number) {
    const cur = (lineImages[ligneId] || []).find(img => img.url === url)?.taille ?? 100;
    applyLineImageTaille(ligneId, url, cur + delta);
  }

  // Charge les images des lignes du devis à l'ouverture (pour réafficher + régler la taille après rechargement)
  useEffect(() => {
    if (!editingId) { setLineImages({}); return; }
    let cancelled = false;
    supabase.from('devis_pieces_jointes')
      .select('*')
      .eq('devis_id', editingId).eq('type', 'fichier').not('ligne_id', 'is', null)
      .then(({ data }) => {
        if (cancelled || !data) return;
        const map: Record<string, { url: string; name: string; taille?: number }[]> = {};
        for (const row of data as any[]) {
          if (!row.ligne_id || !row.fichier_mime?.startsWith('image/')) continue;
          if (!map[row.ligne_id]) map[row.ligne_id] = [];
          map[row.ligne_id].push({ url: row.fichier_url ?? '', name: row.fichier_nom ?? '', taille: parseImgPct(row.image_taille) });
        }
        setLineImages(map);
      });
    return () => { cancelled = true; };
  }, [editingId]);

  // Contrôle de filtre par colonne (rendu dans un popover ancré à l'icône filtre)
  // onClose : si fermé sans filtre actif → replie la colonne (retour à l'icône seule)
  function renderFilterControl(colKey: DevisTableColKey) {
    const fVal = colFiltersD[colKey] || '';
    const handleClose = () => {
      if (!colFiltersD[colKey]) {
        setOpenFilterColsD(prev => { const n = new Set(prev); n.delete(colKey); return n; });
      }
    };
    if (colKey === 'statut') {
      return <FilterChoiceInput value={fVal} onChange={v => setFilterD('statut', v)} onClose={handleClose} excludable options={[
        { value: '', label: 'Tous' },
        { value: 'brouillon', label: 'Brouillon' },
        { value: 'envoyé', label: 'Envoyé' },
        { value: 'relancé', label: 'Relancé' },
        { value: 'à relancer', label: '🔔 À relancer' },
        { value: 'accepté', label: 'Accepté' },
        { value: 'refusé', label: 'Refusé' },
        { value: 'expiré', label: 'Expiré' },
        { value: 'archivé', label: '🗄 Archivés' },
        { value: 'système', label: 'Système (modèles)' },
      ]} />;
    }
    if (colKey === 'validite') {
      return <FilterChoiceInput value={fVal} onChange={v => setFilterD('validite', v)} onClose={handleClose} options={[
        { value: '', label: 'Tous' },
        { value: 'oui', label: 'Hors délais' },
        { value: 'non', label: 'Dans les délais' },
      ]} />;
    }
    if (colKey === 'date') return <FilterDateInput value={fVal} onChange={v => setFilterD('date', v)} onClose={handleClose} />;
    if (colKey === 'totalHT') return <FilterAmountInput value={fVal} onChange={v => setFilterD('totalHT', v)} onClose={handleClose} />;
    if (colKey === 'commercial') return <FilterChoiceInput value={fVal} onChange={v => setFilterD('commercial', v)} onClose={handleClose} options={[{ value: '', label: 'Tous' }, ...commercials.map(c => ({ value: c.name, label: c.name }))]} />;
    const clientSugg = [
      ...clients.map(c => c.societe || c.nom).filter(Boolean) as string[],
      ...clients.flatMap(c => (c.contacts || []).map(ct => [ct.prenom, ct.nom].filter(Boolean).join(' ')).filter(Boolean)),
    ];
    const suggSource: Record<string, string[]> = {
      client: clientSugg,
      numero: devis.map(d => d.numero).filter(Boolean),
      refAffaire: devis.map(d => d.referenceAffaire).filter(Boolean) as string[],
      chantier: devis.map(d => d.chantier).filter(Boolean) as string[],
      systeme: devis.map(d => d.systeme).filter(Boolean) as string[],
    };
    return <FilterSuggestInput value={fVal} onChange={v => setFilterD(colKey, v)} onClose={handleClose} suggestions={suggSource[colKey] || []} placeholder={colKey === 'client' ? 'Client ou contact…' : 'Filtrer…'} />;
  }

  return (
    <div className="flex flex-col flex-1 min-h-0 gap-2">
      <PageHeaderSlot>
          <div className="relative w-40 sm:w-56 md:w-80">
            {searchMode === 'produit'
              ? <Package className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-primary" />
              : <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />}
            <Input
              placeholder={searchMode === 'produit' ? 'Filtrer par produit…' : 'Rechercher…'}
              value={searchMode === 'produit' ? filterProduit : search}
              onChange={e => (searchMode === 'produit' ? setFilterProduit(e.target.value) : setSearch(e.target.value))}
              className="pl-9 pr-9 h-9"
            />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1 rounded text-muted-foreground hover:text-foreground hover:bg-muted" title="Mode de recherche">
                  <Settings className="w-4 h-4" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuItem onClick={() => setSearchMode('global')}>
                  <Search className="w-4 h-4 mr-2 text-muted-foreground" /> Recherche générale {searchMode === 'global' && <Check className="w-3.5 h-3.5 ml-auto text-primary" />}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setSearchMode('produit')}>
                  <Package className="w-4 h-4 mr-2 text-muted-foreground" /> Filtrer par produit {searchMode === 'produit' && <Check className="w-3.5 h-3.5 ml-auto text-primary" />}
                </DropdownMenuItem>
                {(search || filterProduit) && (
                  <DropdownMenuItem onClick={() => { setSearch(''); setFilterProduit(''); }}>
                    <XIcon className="w-4 h-4 mr-2 text-muted-foreground" /> Tout effacer
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <div className="ml-auto flex gap-2 shrink-0 flex-wrap justify-end items-center">
            {/* Relances dues : un clic filtre la liste sur elles. */}
            {nbARelancer > 0 && (
              <Button
                variant="outline" size="sm"
                className="gap-1.5 shrink-0 text-orange-600 border-orange-300 hover:text-orange-700 dark:border-orange-800"
                title={`${nbARelancer} devis à relancer (relance prévue aujourd'hui ou en retard)`}
                onClick={() => setFilterD('statut', 'à relancer')}
              >
                <BellRing className="w-4 h-4" /> {nbARelancer}<span className="hidden lg:inline"> à relancer</span>
              </Button>
            )}
            {/* Sélecteur de vue (icône, identique à la page Clients) */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="px-2.5 gap-1 shrink-0" title="Changer de vue">
                  {devisView === 'liste' ? <LayoutList className="w-4 h-4" /> : devisView === 'analyse' ? <BarChart3 className="w-4 h-4" /> : <Table2 className="w-4 h-4" />}
                  <ChevronDown className="w-3 h-3 opacity-60" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44">
                <DropdownMenuItem onClick={() => setDevisView('liste')}>
                  <LayoutList className="w-4 h-4 mr-2 text-muted-foreground" /> Vue liste {devisView === 'liste' && <Check className="w-3.5 h-3.5 ml-auto text-primary" />}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setDevisView('tableau')}>
                  <Table2 className="w-4 h-4 mr-2 text-muted-foreground" /> Vue tableau {devisView === 'tableau' && <Check className="w-3.5 h-3.5 ml-auto text-primary" />}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setDevisView('analyse')}>
                  <BarChart3 className="w-4 h-4 mr-2 text-muted-foreground" /> Analyse croisée {devisView === 'analyse' && <Check className="w-3.5 h-3.5 ml-auto text-primary" />}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button variant="outline" size="icon" className="shrink-0" title="Nouveau devis vocal / analyse de mail" onClick={() => { openNew(); setVoiceAssistantOpen(true); }}>
              <Mic className="w-4 h-4" />
            </Button>
            <Button onClick={openNew} className="shrink-0"><Plus className="w-4 h-4 mr-2" /> Nouveau devis</Button>
          </div>
      </PageHeaderSlot>

      {devisView === 'analyse' && <AnalyseCroisee sources={['devis']} cle="devis" />}

      {/* ══ Vue Tableau ══════════════════════════════════════════════════════ */}
      {devisView === 'tableau' && (
        <div className="bg-card overflow-hidden flex flex-col flex-1 min-h-0 rounded-xl border border-border md:rounded-none md:border-0 md:absolute md:inset-0">
          {(hasActiveFiltersD()) && (
            <div className="px-4 py-2 border-b border-border flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Filtres actifs :</span>
              {Object.entries(colFiltersD).filter(([, v]) => v).map(([k, v]) => {
                let display = v;
                if (k === 'statut') {
                  const cs = parseChoiceFilter(v);
                  if (cs.mode === 'exclude') display = `sauf ${cs.excluded.join(', ')}`;
                  else display = cs.only;
                }
                return (
                  <span key={k} className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full flex items-center gap-1">
                    {DEVIS_TABLE_COLS_DEF.find(c => c.key === k)?.label} : {display}
                    <button onClick={() => setFilterD(k as DevisTableColKey, '')}><XIcon className="w-3 h-3" /></button>
                  </span>
                );
              })}
              <button onClick={() => { setColFiltersD({}); setOpenFilterColsD(new Set()); }} className="ml-auto text-xs text-muted-foreground hover:text-foreground flex items-center gap-0.5"><XIcon className="w-3 h-3" /> Effacer</button>
            </div>
          )}
          <div className="flex-1 min-h-0 overflow-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  {devisCols.ordered(DEVIS_TABLE_COLS_DEF, k => visDevisTableCols.has(k) && (canAchat || k !== 'marge')).map(col => {
                    const sortKey = col.key === 'totalHT' ? 'total' : col.key === 'date' ? 'date' : col.key === 'validite' ? 'validite' : col.key === 'marge' ? 'marge' : col.key === 'port' ? 'port' : col.key === 'numero' ? 'numero' : col.key === 'client' ? 'client' : col.key;
                    const isAsc = sortBy === `${sortKey}_asc`;
                    const isDesc = sortBy === `${sortKey}_desc`;
                    const isSorted = isAsc || isDesc;
                    const SI = isSorted ? (isAsc ? ChevronUp : ChevronDown) : ChevronsUpDown;
                    const isFilterable = ['numero', 'statut', 'client', 'refAffaire', 'chantier', 'systeme', 'validite', 'date', 'totalHT'].includes(col.key) || (isAdmin && col.key === 'commercial');
                    const hasFilter = !!(colFiltersD[col.key]);
                    const isFilterOpen = openFilterColsD.has(col.key);
                    const isDragOver = devisCols.dragOverKey === col.key && devisCols.dragKey !== col.key;
                    return (
                      <th key={col.key} {...devisCols.thProps(col.key)} style={devisCols.widthStyle(col.key)} className={`relative px-3 py-2 font-medium text-muted-foreground select-none whitespace-nowrap cursor-grab active:cursor-grabbing sticky top-0 z-10 ${isDragOver ? 'bg-primary/10' : devisCols.dragKey === col.key ? 'bg-muted opacity-40' : 'bg-muted'}`}>
                        {isDragOver && <span className="absolute top-0 left-0 h-full w-0.5 bg-primary z-20" />}
                        <div className={`flex items-center gap-0.5 ${col.align === 'right' ? 'justify-end' : ''}`}>
                          <button onClick={() => { const asc = `${sortKey}_asc`; const desc = `${sortKey}_desc`; setSortBy(isAsc ? desc : asc); }} className="flex items-center gap-1 hover:text-foreground cursor-pointer min-w-0">
                            {col.align === 'right' && <SI className={`w-3 h-3 shrink-0 ${isSorted ? 'text-primary' : 'opacity-40'}`} />}
                            <span className="truncate">{col.label}</span>
                            {col.align !== 'right' && <SI className={`w-3 h-3 shrink-0 ${isSorted ? 'text-primary' : 'opacity-40'}`} />}
                          </button>
                          {isFilterable && (
                            isFilterOpen ? (() => {
                              // Choix fixes : largeur auto. Champs (texte/date/montant) : largeur fixe.
                              const isChoice = col.key === 'statut' || col.key === 'validite';
                              return (
                                <span className="font-normal inline-flex items-center gap-0.5 min-w-0" onClick={e => e.stopPropagation()}>
                                  <span className={isChoice ? 'shrink-0' : 'min-w-0 w-36'}>{renderFilterControl(col.key)}</span>
                                  <button onClick={() => toggleFilterColD(col.key)} title="Fermer le filtre" className="p-0.5 rounded hover:bg-muted/80 text-muted-foreground/60 shrink-0"><XIcon className="w-3 h-3" /></button>
                                </span>
                              );
                            })() : (
                              <button onClick={() => toggleFilterColD(col.key)} className={`p-0.5 rounded hover:bg-muted/80 transition-colors shrink-0 ${hasFilter ? 'text-primary' : 'text-muted-foreground/25 hover:text-muted-foreground/60'}`}>
                                <Filter className="w-3 h-3" />
                              </button>
                            )
                          )}
                        </div>
                        <ColResizeHandle {...devisCols.resizeHandleProps(col.key)} />
                      </th>
                    );
                  })}
                  <th className="px-2 py-2 sticky top-0 z-10 bg-muted text-right whitespace-nowrap">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button ref={devisGearRef} title="Colonnes & export" className="p-1.5 rounded hover:bg-muted-foreground/10 text-muted-foreground hover:text-foreground transition-colors">
                          <Settings className="w-4 h-4" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-52 max-h-[70vh] overflow-y-auto">
                        <p className="px-2 py-1.5 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Colonnes affichées</p>
                        {DEVIS_TABLE_COLS_DEF.filter(c => canAchat || c.key !== 'marge').map(c => (
                          <DropdownMenuCheckboxItem
                            key={c.key}
                            checked={visDevisTableCols.has(c.key)}
                            onSelect={e => e.preventDefault()}
                            onCheckedChange={() => setVisDevisTableCols(prev => { const n = new Set(prev); n.has(c.key) ? n.delete(c.key) : n.add(c.key); return n; })}
                          >
                            {c.label}
                          </DropdownMenuCheckboxItem>
                        ))}
                        <DropdownMenuItem className="border-t border-border mt-1" onClick={() => devisCols.autoFit(devisGearRef.current)}>
                          <MoveHorizontal className="w-4 h-4 mr-2 text-muted-foreground" /> Ajuster les colonnes
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => { exportToExcel(devis.map(d => { const client = clients.find(c => c.id === d.clientId); const totals = calculerTotalDevis(d.lignes, d.fraisPortHT, d.fraisPortTVA); return { Numéro: d.numero, Client: client?.nom || '', Société: client?.societe || '', Date: d.dateCreation, Validité: d.dateValidite, Statut: d.statut, 'Réf. Affaire': d.referenceAffaire || '', 'Total HT': totals.totalHT, 'Total TVA': totals.totalTVA, 'Total TTC': totals.totalTTC, Notes: d.notes || '' }; }), 'devis', 'Devis'); }}>
                          <Download className="w-4 h-4 mr-2 text-muted-foreground" /> Exporter (Excel)
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </th>
                </tr>
              </thead>
              <tbody>
                {sortedTable.map(d => {
                  const client = clients.find(c => c.id === d.clientId);
                  const t = calculerTotalDevis(d.lignes, d.fraisPortHT || 0, d.fraisPortTVA ?? 20);
                  const totalAchat = d.lignes.reduce((acc, l) => {
                    if ((l.type && l.type !== 'ligne') || l.pourMemoire) return acc;
                    const prod = l.produitId ? produitParId(produits, l.produitId) : null;
                    const puA = l.prixAchatLigne != null ? l.prixAchatLigne : (prod ? getPrixPourQuantite(prod, l.quantite).prixAchat : 0);
                    return acc + puA * l.quantite + forfaitCommandeLigne(l, d.lignes, id => produitParId(produits, id));
                  }, 0);
                  const totalHTD = calculerTotalDevis(d.lignes, 0, 0).totalHT;
                  const margeD = totalHTD > 0 ? ((totalHTD - totalAchat) / totalHTD * 100) : 0;
                  const horsDelai = !!d.dateValidite && d.dateValidite < new Date().toISOString().split('T')[0] && !['accepté', 'refusé', 'archivé', 'système'].includes(d.statut);
                  const renderCellD = (key: DevisTableColKey) => {
                    const ws = devisCols.widthStyle(key);
                    const trunc = ws ? ' truncate' : '';
                    switch (key) {
                      case 'numero': return (
                        <td style={ws} className={`px-3 py-2.5${trunc}`}>
                          <div className="flex items-center gap-1.5 min-w-0">
                            <p className="font-semibold text-sm truncate">{d.statut === 'système' ? 'SYS - ' + (d.systeme || d.referenceAffaire || d.numero) : d.numero}</p>
                            <PastilleOdoo devis={d} />
                            <DocumentsDevis fichiers={fichiersParDevis.get(d.id)} compact />
                          </div>
                        </td>
                      );
                      case 'statut': return (
                        <td style={ws} className="px-3 py-2.5">
                          <select value={d.statut} onClick={e => e.stopPropagation()} onChange={e => { const ns = e.target.value as DevisType['statut']; const patch = ns === 'accepté' ? { probabiliteReussite: 100, dateRealisation: d.dateRealisation || new Date().toISOString().split('T')[0] } : {}; updateDevis(prev => prev.map(dv => dv.id === d.id ? { ...dv, statut: ns, ...patch } : dv)); }} className={`text-xs px-1.5 py-0.5 rounded-full font-medium border-0 cursor-pointer focus:outline-none focus:ring-1 focus:ring-primary ${couleurStatut(d) || 'bg-muted text-muted-foreground'}`}>
                            <option value="brouillon">brouillon</option><option value="envoyé">{estRelance(d) ? 'relancé' : 'envoyé'}</option><option value="accepté">accepté</option><option value="refusé">refusé</option><option value="expiré">expiré</option><option value="archivé">archivé</option>
                          </select>
                        </td>
                      );
                      case 'client': return <td style={ws} className="px-3 py-2.5"><p className="text-sm font-medium truncate max-w-[160px]">{client?.societe || client?.nom || '—'}</p></td>;
                      case 'refAffaire': return <td style={ws} className={`px-3 py-2.5 text-muted-foreground text-xs${trunc}`} title={d.referenceAffaire || ''}>{d.referenceAffaire || '—'}</td>;
                      case 'chantier': return <td style={ws} className={`px-3 py-2.5 text-muted-foreground text-xs${trunc}`} title={d.chantier || ''}>{d.chantier || '—'}</td>;
                      case 'systeme': {
                        // Un modèle porte déjà son nom dans « SYS - … » : la colonne montre son coût consommé.
                        if (d.statut === 'système') {
                          const cout = simCoutRevientM2(d, produits);
                          const u = d.uniteSurface === 'ml' ? 'ml' : 'm²';
                          return <td style={ws} className={`px-3 py-2.5 text-violet-600 dark:text-violet-400 text-xs whitespace-nowrap${trunc}`} title={`Coût consommé au prix revendeur, chantier de 100 ${u}`}>{cout ? `${cout.parUnite.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €/${u}` : '—'}</td>;
                        }
                        return <td style={ws} className={`px-3 py-2.5 text-muted-foreground text-xs${trunc}`} title={d.systeme || ''}>{d.systeme || '—'}</td>;
                      }
                      case 'date': return <td style={ws} className="px-3 py-2.5 text-sm text-muted-foreground whitespace-nowrap">{formatDate(d.dateCreation)}</td>;
                      case 'validite': return <td style={ws} className={`px-3 py-2.5 text-sm whitespace-nowrap ${horsDelai ? 'text-destructive font-medium' : 'text-muted-foreground'}`} title={horsDelai ? 'Hors délais' : undefined}>{formatDate(d.dateValidite)}</td>;
                      case 'totalHT': return <td style={ws} className="px-3 py-2.5 text-right font-semibold whitespace-nowrap">{formatMontant(t.totalHT)}</td>;
                      case 'coutChantier': return <td style={ws} className="px-3 py-2.5 text-right text-sm text-muted-foreground whitespace-nowrap" title="Coût chantier : matière consommée HT rapportée à la surface">{coutChantierEl(d) ?? '—'}</td>;
                      case 'marge': return <td style={ws} className={`px-3 py-2.5 text-right text-sm font-medium whitespace-nowrap ${margeD < 0 ? 'text-destructive' : margeD < 20 ? 'text-warning' : 'text-success'}`}>{totalHTD > 0 ? `${margeD.toFixed(1)} %` : '—'}</td>;
                      case 'port': return <td style={ws} className="px-3 py-2.5 text-right text-sm text-muted-foreground whitespace-nowrap">{d.fraisPortHT ? formatMontant(d.fraisPortHT) : '—'}</td>;
                      case 'reussite': return <td style={ws} className="px-3 py-2.5 text-right text-sm whitespace-nowrap">{d.probabiliteReussite != null ? <span className={`font-medium ${d.probabiliteReussite >= 75 ? 'text-success' : d.probabiliteReussite >= 50 ? 'text-warning' : d.probabiliteReussite > 0 ? 'text-orange-500' : 'text-muted-foreground'}`}>{d.probabiliteReussite}%</span> : <span className="text-muted-foreground">—</span>}</td>;
                      case 'realisation': return <td style={ws} className="px-3 py-2.5 text-sm text-muted-foreground whitespace-nowrap">{d.dateRealisation ? formatDate(d.dateRealisation) : '—'}</td>;
                      case 'commercial': return <td style={ws} className={`px-3 py-2.5 text-sm text-muted-foreground${trunc}`} title={nameOf(d.userId)}>{nameOf(d.userId)}</td>;
                      case 'relance': {
                        const p = prochaineRelance(d);
                        const e = etatRelance(d, aujourdhuiISO);
                        const n = d.relances?.length ?? 0;
                        return (
                          <td style={ws} className="px-3 py-2.5 text-sm whitespace-nowrap" title={n > 0 ? `${n} relance${n > 1 ? 's' : ''} — dernière le ${formatDate(derniereRelance(d)!.date)}` : undefined}>
                            {p ? (
                              <span className={e === 'en_retard' ? 'text-destructive font-medium' : e === 'aujourdhui' ? 'text-orange-600 font-medium' : 'text-muted-foreground'}>
                                {formatDate(p)}{n > 0 && <span className="text-xs text-muted-foreground font-normal"> · {n}×</span>}
                              </span>
                            ) : <span className="text-muted-foreground">—</span>}
                          </td>
                        );
                      }
                      default: return <td style={ws} className="px-3 py-2.5" />;
                    }
                  };
                  return (
                    <tr key={d.id} className="border-b border-border last:border-0 hover:bg-muted/30 transition-colors cursor-pointer" onClick={e => { if ((e.target as HTMLElement).closest('select, button, a')) return; openEdit(d); }}>
                      {devisCols.ordered(DEVIS_TABLE_COLS_DEF, k => visDevisTableCols.has(k) && (canAchat || k !== 'marge')).map(col => <Fragment key={col.key}>{renderCellD(col.key)}</Fragment>)}
                      <td className="px-3 py-2.5">
                        <div className="flex items-center justify-end">
                          <RowActionsMenu actions={[
                            { icon: <Eye className="w-4 h-4" />, label: 'Aperçu', onClick: () => setPreviewDevis(d) },
                            { icon: <MessageSquare className="w-4 h-4" />, label: 'Notes & fichiers', onClick: () => setChatterDevis(d) },
                            { icon: <Copy className="w-4 h-4" />, label: 'Dupliquer', onClick: () => duplicate(d) },
                            { icon: <Mail className="w-4 h-4" />, label: 'Envoyer par email', onClick: () => setEmailDevis(d) },
                            { icon: <BellRing className="w-4 h-4" />, label: 'Relancer par email', onClick: () => setRelance({ devis: d, mode: 'email' }), hidden: d.statut !== 'envoyé' },
                            { icon: <Phone className="w-4 h-4" />, label: 'Relance téléphonique', onClick: () => setRelance({ devis: d, mode: 'tel' }), hidden: d.statut !== 'envoyé' },
                            { icon: <Send className="w-4 h-4" />, label: 'Créer le devis dans Odoo', onClick: () => { void creerDevisOdooDepuisListe(d); }, hidden: !odooPermis(d) },
                            { icon: <Building2 className="w-4 h-4" />, label: isAdmin ? 'Société et logo…' : 'Logo…', onClick: () => setSocieteDoc(d) },
                            { icon: <Archive className="w-4 h-4" />, label: 'Archiver', onClick: () => openArchiveDialog(d) },
                            { icon: <Trash2 className="w-4 h-4" />, label: 'Supprimer', onClick: () => confirmRemove(d.id), danger: true },
                          ]} />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {sortedTable.length === 0 && <p className="text-center py-8 text-muted-foreground text-sm">Aucun devis</p>}
          {sortedTable.length > 0 && <p className="px-4 py-2 text-xs text-muted-foreground border-t border-border">{sortedTable.length} devis</p>}
        </div>
      )}

      {/* ══ Vue Liste (cartes) ════════════════════════════════════════════════ */}
      {devisView === 'liste' && <div className="flex flex-col flex-1 min-h-0 gap-2 -mt-2">
        {/* Bandeau d'en-têtes fixe au-dessus des cartes */}
        <div className="shrink-0 space-y-2 bg-background -mx-4 md:-mx-6 px-4 md:px-6 pb-1">
        {/* Barre tri + filtres (reprend l'en-tête du tableau) — une seule ligne défilante */}
        <div className="flex flex-nowrap items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 overflow-x-auto [&>*]:shrink-0">
          <span className="text-xs text-muted-foreground mr-1 shrink-0">Trier / filtrer :</span>
          {DEVIS_TABLE_COLS_DEF.filter(c => visDevisTableCols.has(c.key) && (canAchat || c.key !== 'marge')).map(col => {
            const sortKey = col.key === 'totalHT' ? 'total' : col.key;
            const isAsc = sortBy === `${sortKey}_asc`;
            const isDesc = sortBy === `${sortKey}_desc`;
            const isSorted = isAsc || isDesc;
            const SI = isSorted ? (isAsc ? ChevronUp : ChevronDown) : ChevronsUpDown;
            const isFilterable = ['numero', 'statut', 'client', 'refAffaire', 'chantier', 'systeme', 'validite', 'date', 'totalHT'].includes(col.key) || (isAdmin && col.key === 'commercial');
            const hasFilter = !!(colFiltersD[col.key]);
            const isFilterOpen = openFilterColsD.has(col.key);
            const isChoice = col.key === 'statut' || col.key === 'validite';
            return (
              <div key={col.key} className="flex items-center gap-0.5 rounded-md border border-border/60 bg-background pl-2 pr-1 py-0.5">
                <button onClick={() => setSortBy(isAsc ? `${sortKey}_desc` : `${sortKey}_asc`)} className="flex items-center gap-1 text-xs hover:text-foreground">
                  <span>{col.label}</span>
                  <SI className={`w-3 h-3 ${isSorted ? 'text-primary' : 'opacity-40'}`} />
                </button>
                {isFilterable && (
                  isFilterOpen ? (
                    <span className="font-normal inline-flex items-center gap-0.5 min-w-0">
                      <span className={isChoice ? 'shrink-0' : 'min-w-0 w-32'}>{renderFilterControl(col.key)}</span>
                      <button onClick={() => toggleFilterColD(col.key)} title="Fermer le filtre" className="p-0.5 rounded hover:bg-muted/80 text-muted-foreground/60 shrink-0"><XIcon className="w-3 h-3" /></button>
                    </span>
                  ) : (
                    <button onClick={() => toggleFilterColD(col.key)} title="Filtrer" className={`p-0.5 rounded hover:bg-muted/80 transition-colors shrink-0 ${hasFilter ? 'text-primary' : 'text-muted-foreground/30 hover:text-muted-foreground/60'}`}><Filter className="w-3 h-3" /></button>
                  )
                )}
              </div>
            );
          })}
          <div className="ml-auto shrink-0">
            <TableGearMenu
              cols={canAchat ? DEVIS_TABLE_COLS_DEF : DEVIS_TABLE_COLS_DEF.filter(c => c.key !== 'marge')}
              visible={visDevisTableCols}
              onToggle={k => setVisDevisTableCols(prev => { const n = new Set(prev); n.has(k) ? n.delete(k) : n.add(k); return n; })}
              onExport={() => exportToExcel(devis.map(d => { const client = clients.find(c => c.id === d.clientId); const totals = calculerTotalDevis(d.lignes, d.fraisPortHT, d.fraisPortTVA); return { Numéro: d.numero, Client: client?.nom || '', Société: client?.societe || '', Date: d.dateCreation, Validité: d.dateValidite, Statut: d.statut, 'Réf. Affaire': d.referenceAffaire || '', 'Total HT': totals.totalHT, 'Total TVA': totals.totalTVA, 'Total TTC': totals.totalTTC, Notes: d.notes || '' }; }), 'devis', 'Devis')}
            />
          </div>
        </div>
        {hasActiveFiltersD() && (
          <div className="flex items-center gap-2 flex-wrap rounded-lg border border-border bg-card px-3 py-2">
            <span className="text-xs text-muted-foreground">Filtres actifs :</span>
            {Object.entries(colFiltersD).filter(([, v]) => v).map(([k, v]) => {
              let display = v;
              if (k === 'statut') { const cs = parseChoiceFilter(v); display = cs.mode === 'exclude' ? `sauf ${cs.excluded.join(', ')}` : cs.only; }
              return (
                <span key={k} className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full flex items-center gap-1">
                  {DEVIS_TABLE_COLS_DEF.find(c => c.key === k)?.label} : {display}
                  <button onClick={() => setFilterD(k as DevisTableColKey, '')}><XIcon className="w-3 h-3" /></button>
                </span>
              );
            })}
            <button onClick={() => { setColFiltersD({}); setOpenFilterColsD(new Set()); }} className="ml-auto text-xs text-muted-foreground hover:text-foreground flex items-center gap-0.5"><XIcon className="w-3 h-3" /> Effacer</button>
          </div>
        )}
        </div>
        <div className="flex-1 min-h-0 overflow-auto space-y-3 pr-0.5">
        {sortedTable.map(d => {
          const client = clients.find(c => c.id === d.clientId);
          const t = calculerTotalDevis(d.lignes, d.fraisPortHT || 0, d.fraisPortTVA ?? 20);
          const totalAchatD = d.lignes.reduce((acc, l) => {
            if ((l.type && l.type !== 'ligne') || l.pourMemoire) return acc;
            // prixAchatLigne (override manuel / surcharge) prioritaire, sinon palier ; pas de remise sur l'achat
            const prod = l.produitId ? produitParId(produits, l.produitId) : null;
            const puA = l.prixAchatLigne != null ? l.prixAchatLigne : (prod ? getPrixPourQuantite(prod, l.quantite).prixAchat : 0);
            return acc + puA * l.quantite + forfaitCommandeLigne(l, d.lignes, id => produitParId(produits, id));
          }, 0);
          const totalHTD = calculerTotalDevis(d.lignes, 0, 0).totalHT;
          const margeD = totalHTD - totalAchatD;
          const tauxMargeD = totalHTD > 0 ? (margeD / totalHTD) * 100 : 0;
          const coeffD = totalAchatD > 0 ? Math.round(totalHTD / totalAchatD * 100) / 100 : null;
          const cfLies = commandesFournisseur.filter(cf => cf.devisId === d.id);
          const ccLies = commandesClient.filter(cc => cc.devisId === d.id);
          const facLies = facturesClient.filter(f => f.devisId === d.id);
          const devisContact = d.contactId && client
            ? (client.contacts || []).find(ct => ct.id === d.contactId)
            : null;
          const contactLabel = devisContact
            ? [devisContact.prenom, devisContact.nom].filter(Boolean).join(' ') + (devisContact.fonction ? ` · ${devisContact.fonction}` : '')
            : null;
          const adresseLivraison = d.adresseLivraisonId
            ? client?.adressesLivraison?.find(a => a.id === d.adresseLivraisonId)
            : null;
          return (
            <div key={d.id} className="bg-card rounded-xl border border-border p-4 cursor-pointer hover:border-primary/40 transition-colors" onClick={e => { if ((e.target as HTMLElement).closest('select, button, a')) return; openEdit(d); }}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-heading font-semibold">{d.statut === 'système' ? 'SYS - ' + (d.systeme || d.referenceAffaire || d.numero) : d.numero}</p>
                    <PastilleOdoo devis={d} />
                    {visDevisTableCols.has('refAffaire') && d.referenceAffaire && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-accent text-accent-foreground font-medium">
                        {d.referenceAffaire}
                      </span>
                    )}
                    {/* Le chantier au sens d'Odoo (« Garage Choisy ») — distinct de la réf. affaire. */}
                    {visDevisTableCols.has('chantier') && d.chantier?.trim() && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300 font-medium inline-flex items-center gap-1" title="Chantier">
                        <HardHat className="w-3 h-3" /> {d.chantier.trim()}
                      </span>
                    )}
                    {visDevisTableCols.has('systeme') && d.systeme && d.statut !== 'système' && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground font-medium">
                        {d.systeme}
                      </span>
                    )}
                    {visDevisTableCols.has('statut') && <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${couleurStatut(d)}`}>{estRelance(d) ? 'relancé' : d.statut}</span>}
                    {d.statut === 'système' && (
                      <span className="text-xs px-2 py-0.5 rounded-full font-bold bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400 border border-violet-300 dark:border-violet-700 tracking-wide">
                        MODÈLE
                      </span>
                    )}
                    {d.statut === 'archivé' && d.archiveRaison && (
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${RAISON_ARCHIVE[d.archiveRaison]?.color || 'bg-muted text-muted-foreground'}`}>
                        {RAISON_ARCHIVE[d.archiveRaison]?.label}
                      </span>
                    )}
                  </div>
                  {d.statut === 'archivé' && d.archiveCommentaire && (
                    <p className="text-xs text-muted-foreground mt-0.5 italic">{d.archiveCommentaire}</p>
                  )}
                  {d.statut === 'système' && (() => {
                    const cout = simCoutRevientM2(d, produits);
                    const u = d.uniteSurface === 'ml' ? 'ml' : 'm²';
                    return cout != null ? (
                      <p className="text-xs text-violet-600 dark:text-violet-400 font-medium mt-0.5">
                        Chantier 100 {u} : {cout.parUnite.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €/{u} consommé (prix revendeur)
                        {cout.aVerifier > 0 && <span className="text-warning"> · {cout.aVerifier} ligne{cout.aVerifier > 1 ? 's' : ''} à vérifier</span>}
                      </p>
                    ) : null;
                  })()}
                  <p className="text-sm text-muted-foreground">
                    {client ? (
                      <button
                        onClick={() => navigate(`/clients?search=${encodeURIComponent(client.societe || client.nom)}`)}
                        className="text-primary hover:underline inline-flex items-center gap-1"
                      >
                        <User className="w-3 h-3" />
                        {client.societe || client.nom}
                      </button>
                    ) : '—'}
                    {contactLabel && <span className="text-muted-foreground"> · {contactLabel}</span>}
                    {' • '}{formatDate(d.dateCreation)}
                  </p>
                  {adresseLivraison && (
                    <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3 h-3 shrink-0" />
                      {adresseLivraison.libelle} — {adresseLivraison.codePostal} {adresseLivraison.ville}
                    </p>
                  )}
                  {d.notes && <p className="text-xs text-muted-foreground mt-1">{d.notes}</p>}
                  <DocumentsDevis fichiers={fichiersParDevis.get(d.id)} />
                  {/* ── Relance : où on en est, et de quoi relancer d'un clic ── */}
                  {d.statut === 'envoyé' && visDevisTableCols.has('relance') && (() => {
                    const p = prochaineRelance(d);
                    const e = etatRelance(d, aujourdhuiISO);
                    const der = derniereRelance(d);
                    const n = d.relances?.length ?? 0;
                    return (
                      <div className="flex items-center gap-1.5 flex-wrap mt-1 text-xs">
                        <BellRing className={`w-3.5 h-3.5 shrink-0 ${e === 'en_retard' ? 'text-destructive' : e === 'aujourdhui' ? 'text-orange-600' : 'text-muted-foreground'}`} />
                        {der
                          ? <span className="text-muted-foreground">Relancé {n}× · dernière le {formatDate(der.date)} ({der.mode === 'tel' ? 'tél.' : 'mail'})</span>
                          : <span className="text-muted-foreground">Pas encore relancé</span>}
                        {p && (
                          <span className={e === 'en_retard' ? 'text-destructive font-medium' : e === 'aujourdhui' ? 'text-orange-600 font-medium' : 'text-muted-foreground'}>
                            · {e === 'en_retard' ? 'relance en retard, prévue le' : e === 'aujourdhui' ? 'relance prévue aujourd\'hui' : 'prochaine relance le'}
                          </span>
                        )}
                        {/* Date modifiable sur place ; « ↺ » revient au calcul (envoi + 7 j, un mois avant la réalisation). */}
                        {p && <DateRelanceInput devis={d} onChange={v => updateDevis(prev => prev.map(x => x.id === d.id ? { ...x, dateRelance: v } : x))} />}
                        {!d.dateRelance && d.dateRealisation && p === ajouterJours(d.dateRealisation, -RELANCE_AVANT_REALISATION_JOURS) && (
                          <span className="text-muted-foreground" title="Relance calée un mois avant la date de réalisation">(réalisation le {formatDate(d.dateRealisation)})</span>
                        )}
                        <button onClick={() => setRelance({ devis: d, mode: 'email' })} title="Relancer par email" className="ml-1 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-primary hover:bg-primary/10">
                          <Mail className="w-3 h-3" /> Mail
                        </button>
                        <button onClick={() => setRelance({ devis: d, mode: 'tel' })} title="Relance téléphonique" className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-primary hover:bg-primary/10">
                          <Phone className="w-3 h-3" /> Tél.
                        </button>
                      </div>
                    );
                  })()}
                  {/* ── Documents liés ── */}
                  {(cfLies.length > 0 || ccLies.length > 0 || facLies.length > 0 || d.statut === 'accepté' || d.statut === 'envoyé') && (
                    <div className="flex items-center gap-1.5 flex-wrap mt-1.5">
                      <Package className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                      {d.statut === 'accepté' && cfLies.length === 0 ? (
                        <button
                          onClick={() => setCommandeDevis(d)}
                          className="text-xs text-primary hover:underline font-medium"
                        >
                          + Créer BC fournisseur
                        </button>
                      ) : (
                        cfLies.map(cf => (
                          <button
                            key={cf.id}
                            onClick={() => navigate(`/commandes?search=${encodeURIComponent(cf.numero)}`)}
                            className="text-xs px-2 py-0.5 rounded-full bg-info/10 text-info font-medium hover:bg-info/20 transition-colors"
                          >
                            {cf.numero}
                          </button>
                        ))
                      )}
                      {ccLies.map(cc => (
                        <button
                          key={cc.id}
                          onClick={() => navigate(`/commandes-client?search=${encodeURIComponent(cc.numero)}`)}
                          className="text-xs px-2 py-0.5 rounded-full bg-success/10 text-success font-medium hover:bg-success/20 transition-colors"
                        >
                          <ShoppingCart className="w-3 h-3 inline mr-1" />{cc.numero}
                        </button>
                      ))}
                      {facLies.map(f => (
                        <button
                          key={f.id}
                          onClick={() => navigate(`/factures-client?search=${encodeURIComponent(f.numero)}`)}
                          className={`text-xs px-2 py-0.5 rounded-full font-medium transition-colors ${f.estProforma ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 hover:bg-amber-200' : 'bg-primary/10 text-primary hover:bg-primary/20'}`}
                        >
                          <Receipt className="w-3 h-3 inline mr-1" />{f.numero || 'Facture brouillon'}
                        </button>
                      ))}
                      {(d.statut === 'envoyé' || d.statut === 'accepté') && facLies.filter(f => f.estProforma).length === 0 && (
                        <button
                          onClick={() => createProforma(d)}
                          className="text-xs text-amber-600 hover:underline font-medium"
                        >
                          + Proforma
                        </button>
                      )}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  {canAchat && visDevisTableCols.has('marge') && totalAchatD > 0 && (
                    <div className="text-right text-xs hidden sm:block">
                      <p className={`font-semibold ${coeffD == null ? 'text-muted-foreground' : coeffD >= 1.6 ? 'text-emerald-600 dark:text-emerald-400' : coeffD >= 1.43 ? 'text-orange-500' : 'text-destructive'}`}>
                        {formatMontant(margeD)} · {tauxMargeD.toFixed(1)}%
                      </p>
                      <p className="text-muted-foreground">Marge · Coeff {coeffD ?? '—'}</p>
                    </div>
                  )}
                  <div className="text-right">
                    <p className="font-heading font-bold text-lg">{formatMontant(t.totalHT)}</p>
                    <p className="text-xs text-muted-foreground">HT</p>
                    {visDevisTableCols.has('coutChantier') && coutChantierEl(d) && (
                      <p className="text-xs text-[#CC0000] font-medium whitespace-nowrap" title="Coût chantier : matière consommée HT rapportée à la surface">Coût chantier {coutChantierEl(d)}</p>
                    )}
                  </div>
                  <div className="flex gap-1 items-center">
                    <select
                      className="text-xs rounded border border-input bg-background px-2 py-1"
                      value={d.statut}
                      onChange={e => updateStatut(d.id, e.target.value as DevisType['statut'])}
                    >
                      <option value="brouillon">Brouillon</option>
                      <option value="envoyé">{estRelance(d) ? 'Relancé' : 'Envoyé'}</option>
                      <option value="accepté">Accepté</option>
                      <option value="refusé">Refusé</option>
                      <option value="expiré">Expiré</option>
                      <option value="archivé">🗄 Archivé</option>
                      <option value="système">Système</option>
                    </select>
                    <RowActionsMenu actions={[
                      { icon: <Eye className="w-4 h-4" />, label: 'Aperçu', onClick: () => setPreviewDevis(d) },
                      { icon: <MessageSquare className="w-4 h-4" />, label: 'Notes & fichiers', onClick: () => setChatterDevis(d) },
                      { icon: <Copy className="w-4 h-4" />, label: 'Dupliquer', onClick: () => duplicate(d) },
                      { icon: <Mail className="w-4 h-4" />, label: 'Envoyer par email', onClick: () => setEmailDevis(d) },
                      { icon: <BellRing className="w-4 h-4" />, label: 'Relancer par email', onClick: () => setRelance({ devis: d, mode: 'email' }), hidden: d.statut !== 'envoyé' },
                      { icon: <Phone className="w-4 h-4" />, label: 'Relance téléphonique', onClick: () => setRelance({ devis: d, mode: 'tel' }), hidden: d.statut !== 'envoyé' },
                      { icon: <Send className="w-4 h-4" />, label: 'Créer le devis dans Odoo', onClick: () => { void creerDevisOdooDepuisListe(d); }, hidden: !odooPermis(d) },
                      { icon: <Building2 className="w-4 h-4" />, label: isAdmin ? 'Société et logo…' : 'Logo…', onClick: () => setSocieteDoc(d) },
                      { icon: <Archive className="w-4 h-4" />, label: 'Archiver', onClick: () => openArchiveDialog(d) },
                      { icon: <Trash2 className="w-4 h-4" />, label: 'Supprimer', onClick: () => confirmRemove(d.id), danger: true },
                    ]} />
                  </div>
                </div>
              </div>
            </div>
          );
        })}
        {sortedTable.length === 0 && <p className="text-center py-8 text-muted-foreground">Aucun devis</p>}
        </div>
      </div>}

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={(open) => {
        if (!open) { closeDevisDialog(); return; }
        setDialogOpen(open);
      }}>
        <DialogContent mobileFullscreen className="sm:w-[92vw] sm:max-w-[92vw] sm:max-h-[90vh] flex flex-col overflow-hidden">
          <DialogHeader className="shrink-0">
            <div className="flex items-center justify-between gap-2 pr-8">
              <DialogTitle className="truncate text-base sm:text-lg">
                {editingId ? (<>
                  <span className="hidden md:inline">Modifier le devis — </span>
                  <span>{devis.find(d => d.id === editingId)?.numero ?? ''}</span>
                </>) : 'Nouveau devis'}
              </DialogTitle>
              <div className="flex items-center gap-1.5 shrink-0">
                {assistantVocal && (
                  <div className="flex items-center shrink-0">
                    {/* L'assistant vocal (Alt+M). Clic sans prise de focus : le champ ciblé le garde. */}
                    <Button
                      variant="outline" size="icon" title={assistantVocal.actif ? "Arrêter l'assistant vocal (Alt+M)" : 'Assistant vocal : dicter le champ sélectionné, commandes (Alt+M)'}
                      onMouseDown={e => e.preventDefault()} onClick={() => assistantVocal.basculer()}
                      className={`rounded-r-none border-r-0 ${assistantVocal.actif ? 'bg-destructive hover:bg-destructive/90 text-white border-destructive animate-pulse' : ''}`}
                    >
                      {assistantVocal.actif ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                    </Button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="outline" size="icon" className="rounded-l-none w-6 px-0" title="Assistant IA">
                          <ChevronDown className="w-3 h-3 opacity-60" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-48">
                        <DropdownMenuItem onClick={() => setAssistantOpen(true)} className="text-primary">
                          <Bot className="w-4 h-4 mr-2" /> Assistant IA Claude
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                )}
                {/* Devis en commande : accès direct à la commande fournisseur, à la commande client et à l'AR. */}
                {editingId && statut === 'accepté' && (() => {
                  const cfDuDevis = commandesFournisseur.filter(cf => cf.devisId === editingId);
                  const ccDuDevis = commandesClient.filter(cc => cc.devisId === editingId);
                  const ouvert = devis.find(x => x.id === editingId);
                  return (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="outline" size="sm" className="px-3 gap-1 text-primary border-primary/40">
                          <ShoppingCart className="w-4 h-4" /> <span className="hidden sm:inline">Commandes</span> <ChevronDown className="w-3 h-3 opacity-60" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-64">
                        <DropdownMenuItem onClick={() => { save(true); if (ouvert) setCommandeDevis(ouvert); }}>
                          <Package className="w-4 h-4 mr-2 text-muted-foreground" />
                          Commande fournisseur{cfDuDevis.length > 0 ? ` (${cfDuDevis.length} déjà passée${cfDuDevis.length > 1 ? 's' : ''})` : ''}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          disabled={ccDuDevis.length === 0}
                          onClick={() => { save(true); navigate(`/commandes-client?search=${encodeURIComponent(ccDuDevis[0].numero)}`); }}
                        >
                          <ShoppingCart className="w-4 h-4 mr-2 text-muted-foreground" />
                          {ccDuDevis.length > 0 ? `Commande client ${ccDuDevis[0].numero}` : 'Aucune commande client'}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          disabled={ccDuDevis.length === 0}
                          onClick={() => { save(true); navigate(`/commandes-client?search=${encodeURIComponent(ccDuDevis[0].numero)}&ar=${ccDuDevis[0].id}`); }}
                        >
                          <Send className="w-4 h-4 mr-2 text-muted-foreground" /> AR client (accusé de réception)
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  );
                })()}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="sm" className="px-3 gap-1">Action <ChevronDown className="w-3 h-3 opacity-60" /></Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">
                    <DropdownMenuItem onClick={() => {
                      const existing = editingId ? devis.find(d => d.id === editingId) : null;
                      const preview: DevisType = {
                        id: editingId || 'preview', numero: existing?.numero || '', // pas encore numéroté : rien sous « DEVIS »
                        clientId, contactId: contactId || undefined, adresseLivraisonId: adresseLivraisonId || undefined, contactLivraisonId: contactLivraisonId || undefined,
                        dateCreation, dateValidite, statut, lignes, referenceAffaire, chantier, niveauTarif: niveauTarif || null, systeme: systeme || undefined, notes, conditions,
                        fraisPortHT, fraisPortTVA, modeCalcul, surfaceGlobaleM2: surfaceGlobaleM2 || undefined, uniteSurface,
                      };
                      setPreviewOptions(prev => ({ ...prev, showConso: modeCalcul === 'surface' || prev.showConso }));
                      setPreviewDevis(preview);
                    }}>
                      <Eye className="w-4 h-4 mr-2 text-muted-foreground" /> Aperçu
                    </DropdownMenuItem>
                    {editingId && (
                      <DropdownMenuItem onClick={() => ouvrirMailDuFormulaire()}>
                        <Mail className="w-4 h-4 mr-2 text-muted-foreground" /> Envoyer par mail
                      </DropdownMenuItem>
                    )}
                    {editingId && statut === 'envoyé' && (['email', 'tel'] as const).map(mode => (
                      <DropdownMenuItem key={mode} onClick={() => {
                        save(true);
                        const existing = devis.find(d => d.id === editingId);
                        if (!existing) return;
                        // Le devis tel qu'à l'écran, relances comprises (le formulaire ne les porte pas).
                        setRelance({ mode, devis: {
                          ...existing,
                          clientId, contactId: contactId || undefined, adresseLivraisonId: adresseLivraisonId || undefined,
                          dateCreation, dateValidite, statut, dateEnvoi: dateEnvoi || undefined, lignes, referenceAffaire, chantier,
                          systeme: systeme || undefined, notes, conditions, fraisPortHT, fraisPortTVA, modeCalcul,
                          surfaceGlobaleM2: modeCalcul === 'surface' ? surfaceGlobaleM2 : undefined, uniteSurface,
                        } });
                      }}>
                        {mode === 'email'
                          ? <><BellRing className="w-4 h-4 mr-2 text-muted-foreground" /> Relancer par mail</>
                          : <><Phone className="w-4 h-4 mr-2 text-muted-foreground" /> Relance téléphonique</>}
                      </DropdownMenuItem>
                    ))}
                    {editingId && (() => { const ouvert = devis.find(x => x.id === editingId); return (
                      <DropdownMenuItem onClick={() => ouvert && setSocieteDoc(ouvert)}>
                        <Building2 className="w-4 h-4 mr-2 text-muted-foreground" /> {isAdmin ? 'Société et logo…' : 'Logo…'}
                      </DropdownMenuItem>
                    ); })()}
                    {editingId && odooPermis(devis.find(x => x.id === editingId)) && (
                      <>
                        <DropdownMenuItem onClick={() => preparerOdoo(false)}>
                          <Send className="w-4 h-4 mr-2 text-muted-foreground" /> Créer le devis dans Odoo
                        </DropdownMenuItem>
                        {/* Résout le client et les articles, n'écrit RIEN. À employer
                            la première fois, ou quand un devis inquiète. */}
                        <DropdownMenuItem onClick={() => preparerOdoo(true)}>
                          <Eye className="w-4 h-4 mr-2 text-muted-foreground" /> Vérifier sans créer
                        </DropdownMenuItem>
                      </>
                    )}
                    <DropdownMenuItem onClick={() => setReinitOpen(true)} disabled={lignes.length === 0 && !notes.trim()}>
                      <RotateCcw className="w-4 h-4 mr-2 text-muted-foreground" /> Réinitialiser le devis…
                    </DropdownMenuItem>
                    {dialogTab === 'devis' && (
                      <>
                        <DropdownMenuItem onClick={() => setLignesView('cartes')} className="border-t border-border mt-1 pt-1.5">
                          <LayoutList className="w-4 h-4 mr-2 text-muted-foreground" /> Vue cartes {lignesView === 'cartes' && <Check className="w-3.5 h-3.5 ml-auto text-primary" />}
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setLignesView('tableau')}>
                          <Table2 className="w-4 h-4 mr-2 text-muted-foreground" /> Vue tableau {lignesView === 'tableau' && <Check className="w-3.5 h-3.5 ml-auto text-primary" />}
                        </DropdownMenuItem>
                      </>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
                <Button variant="outline" size="sm" onClick={() => closeDevisDialog()}>Annuler</Button>
                <Button size="sm" onClick={() => save()}>
                  <FileText className="w-4 h-4 sm:mr-1.5" />
                  <span className="hidden sm:inline">{editingId ? 'Enregistrer' : 'Créer le devis'}</span>
                  <span className="sm:hidden">{editingId ? 'Enreg.' : 'Créer'}</span>
                </Button>
              </div>
            </div>
          </DialogHeader>
          {/* Onglets (barre fixe) */}
          <div className="flex items-end gap-1 border-b border-border shrink-0 overflow-x-auto">
            <button type="button" onClick={() => setDialogTab('devis')} className={`shrink-0 px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px ${dialogTab === 'devis' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}>Devis</button>
            {canAchat && <button type="button" onClick={() => setDialogTab('comparatif')} className={`shrink-0 px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px ${dialogTab === 'comparatif' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}>Comparatif achat / vente</button>}
            <button type="button" onClick={() => setDialogTab('mo')} className={`shrink-0 px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px ${dialogTab === 'mo' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}>MO</button>
            {editingId && <button type="button" onClick={() => setDialogTab('crm')} className={`shrink-0 px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px ${dialogTab === 'crm' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}>CRM</button>}
            {editingId && <button type="button" onClick={() => setDialogTab('notes')} className={`shrink-0 px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px ${dialogTab === 'notes' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}>Notes & Fichiers</button>}
          </div>
          <div ref={scrollContainerRef} className={`space-y-4 py-2 flex-1 overflow-y-auto overflow-x-hidden pr-1 ${dialogTab !== 'devis' ? 'hidden' : ''}`} onDragOver={e => { dragClientYRef.current = e.clientY; }}>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Label>Client *</Label>
                    {clients.find(c => c.id === clientId)?.estRevendeur && (
                      <span
                        className="text-[10px] font-semibold uppercase tracking-wide rounded-full bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300 px-2 py-0.5"
                        title="Client revendeur / distributeur : les articles sont tarifés au prix revendeur"
                      >Revendeur</span>
                    )}
                  </div>
                  {clientId && (
                    <button
                      type="button"
                      onClick={() => {
                        const savedId = save(true);
                        const devisId = savedId || editingId;
                        navigate(`/clients?editClient=${clientId}${devisId ? `&returnDevis=${devisId}` : ''}`);
                      }}
                      className="text-xs text-primary hover:underline inline-flex items-center gap-1"
                    >
                      <ExternalLink className="w-3 h-3" /> Modifier la fiche
                    </button>
                  )}
                </div>
                <ClientCombobox
                  clients={clients}
                  value={clientId}
                  onSelect={(id) => {
                    setClientId(id);
                    setContactId('');
                    if (id) {
                      const c = clients.find(cl => cl.id === id);
                      // Auto-remplir les conditions depuis le délai de règlement du client
                      const opt = DELAI_REGLEMENT_OPTIONS.find(o => o.value === c?.delaiReglement);
                      if (opt) setConditions(opt.conditions);
                      // Pré-sélectionner l'adresse de livraison par défaut (sinon la 1re) + son contact
                      const livrAdrs = (c?.adressesLivraison || []).filter(a => a.type !== 'facturation');
                      const defAdr = livrAdrs.find(a => a.parDefaut) || livrAdrs[0];
                      setAdresseLivraisonId(defAdr ? defAdr.id : '');
                      setContactLivraisonId(''); // laisse le défaut « contact de l'adresse » s'appliquer
                    } else {
                      setAdresseLivraisonId('');
                      setContactLivraisonId('');
                    }
                  }}
                  onCreateNew={(societe) => {
                    const newClient = {
                      id: generateId(),
                      nom: societe,
                      email: '', telephone: '', adresse: '', ville: '', codePostal: '',
                      societe,
                      dateCreation: new Date().toISOString().split('T')[0],
                      adressesLivraison: [],
                      contacts: [],
                    };
                    // Crée + persiste la société, la sélectionne, puis ouvre le formulaire complet
                    updateClients(prev => [...prev, newClient]);
                    setClientId(newClient.id);
                    setContactId('');
                    const savedDevisId = save(true) || editingId;
                    toast.success(`Société « ${societe} » créée`);
                    navigate(`/clients?editClient=${newClient.id}${savedDevisId ? `&returnDevis=${savedDevisId}` : ''}`);
                    return newClient.id;
                  }}
                />
                {(() => {
                  const selectedClient = clients.find(c => c.id === clientId);
                  if (!selectedClient) return null;
                  // Contacts : nouveau format contacts[] + fallback legacy nom/email/tel
                  const storedContacts = selectedClient.contacts || [];
                  const allContacts = storedContacts.length > 0 ? storedContacts : (
                    (selectedClient.nom || selectedClient.email || selectedClient.telephone)
                      ? [{ id: '__legacy__', nom: selectedClient.nom || '', prenom: '', email: selectedClient.email || '', telephone: selectedClient.telephone || '', telephoneMobile: selectedClient.telephoneMobile || '', fonction: '' }]
                      : []
                  );
                  const selectedContact = allContacts.find(ct => ct.id === contactId) ?? (allContacts.length === 1 ? allContacts[0] : undefined);
                  const effectiveContactId = selectedContact?.id || '';
                  const displayEmail = selectedContact?.email || selectedClient.email;
                  const displayTel = selectedContact?.telephone || selectedContact?.telephoneMobile || selectedClient.telephone;
                  return (
                    <div className="mt-2 bg-muted/30 rounded-lg border border-border p-3 text-xs space-y-2">
                      <div className="space-y-0.5">
                        <p className="font-semibold text-sm">{selectedClient.societe || selectedClient.nom}</p>
                        {selectedClient.adresse && <p className="text-muted-foreground">{selectedClient.adresse}</p>}
                        {(selectedClient.codePostal || selectedClient.ville) && <p className="text-muted-foreground">{selectedClient.codePostal} {selectedClient.ville}</p>}
                      </div>
                      {/* Sélecteur de contact — toujours visible si au moins 1 contact */}
                      {allContacts.length > 0 && (
                        <div>
                          <label className="text-xs font-medium text-muted-foreground block mb-1">Contact</label>
                          <select
                            value={effectiveContactId}
                            onChange={e => setContactId(e.target.value === '__legacy__' ? '' : e.target.value)}
                            className="w-full text-xs rounded border border-input bg-background px-2 py-1.5"
                          >
                            {allContacts.length > 1 && <option value="">— Sélectionner un contact —</option>}
                            {allContacts.map(ct => (
                              <option key={ct.id} value={ct.id}>
                                {[ct.prenom, ct.nom].filter(Boolean).join(' ') || ct.email || 'Contact principal'}
                                {ct.fonction ? ` · ${ct.fonction}` : ''}
                              </option>
                            ))}
                          </select>
                          {selectedContact && (
                            <div className="mt-1 text-muted-foreground space-y-0.5">
                              {selectedContact.email && <p>{selectedContact.email}</p>}
                              {(selectedContact.telephone || selectedContact.telephoneMobile) && (
                                <p>{selectedContact.telephone || selectedContact.telephoneMobile}</p>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                      {!selectedContact && (displayEmail || displayTel) && (
                        <div className="text-muted-foreground space-y-0.5">
                          {displayEmail && <p>{displayEmail}</p>}
                          {displayTel && <p>{displayTel}</p>}
                        </div>
                      )}
                      {selectedClient.adressesLivraison?.some(a => a.type !== 'facturation') && (
                        <div className="border-t border-border pt-2 mt-2">
                          <label className="text-xs font-medium text-muted-foreground block mb-1">Adresse de livraison</label>
                          <select
                            data-voice="adresse"
                            value={adresseLivraisonId}
                            onChange={e => setAdresseLivraisonId(e.target.value)}
                            className="w-full text-xs rounded border border-input bg-background px-2 py-1.5"
                          >
                            <option value="">Identique à l'adresse de facturation</option>
                            {selectedClient.adressesLivraison.filter(a => a.type !== 'facturation').map(a => (
                              <option key={a.id} value={a.id}>
                                {a.libelle} — {a.adresse}, {a.codePostal} {a.ville}{a.parDefaut ? ' (défaut)' : ''}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                      {/* Contact de livraison */}
                      {(() => {
                        const allContacts = selectedClient.contacts || [];
                        const hasContactPrincipal = selectedClient.nom || selectedClient.telephone;
                        // Contact propre à l'adresse de livraison sélectionnée → prioritaire.
                        const selAdr = adresseLivraisonId ? selectedClient.adressesLivraison?.find(a => a.id === adresseLivraisonId) : null;
                        const adrContactNom = selAdr?.contact?.trim() || '';
                        if (allContacts.length === 0 && !hasContactPrincipal && !adrContactNom) return null;
                        const defaultLivr = allContacts.find(c => c.livraison);
                        const livrId = contactLivraisonId || (adrContactNom ? '__adresse__' : (defaultLivr ? defaultLivr.id : '__principal__'));
                        const isPrincipal = livrId === '__principal__';
                        const isAdr = livrId === '__adresse__';
                        const livrContact = (isPrincipal || isAdr) ? null : allContacts.find(c => c.id === livrId);
                        const livrEmail = isAdr ? '' : (isPrincipal ? selectedClient.email : livrContact?.email);
                        const livrTel = isAdr ? (selAdr?.telephone || '') : (isPrincipal ? selectedClient.telephone : (livrContact?.telephone || livrContact?.telephoneMobile));
                        return (
                          <div className="border-t border-border pt-2 mt-2">
                            <label className="text-xs font-medium text-muted-foreground block mb-1">Contact livraison</label>
                            <select
                              value={livrId}
                              onChange={e => setContactLivraisonId(e.target.value)}
                              className="w-full text-xs rounded border border-input bg-background px-2 py-1.5"
                            >
                              {adrContactNom && <option value="__adresse__">{adrContactNom}{selAdr?.telephone ? ` · ${selAdr.telephone}` : ''} (adresse livr.)</option>}
                              <option value="__principal__">{selectedClient.societe || selectedClient.nom}{selectedClient.telephone ? ` · ${selectedClient.telephone}` : ''}</option>
                              {allContacts.map(ct => (
                                <option key={ct.id} value={ct.id}>
                                  {[ct.prenom, ct.nom].filter(Boolean).join(' ') || ct.email}{ct.telephone || ct.telephoneMobile ? ` · ${ct.telephone || ct.telephoneMobile}` : ''}
                                </option>
                              ))}
                            </select>
                            {(livrEmail || livrTel) && (
                              <div className="mt-1 text-muted-foreground space-y-0.5">
                                {livrEmail && <p>{livrEmail}</p>}
                                {livrTel && <p>{livrTel}</p>}
                              </div>
                            )}
                          </div>
                        );
                      })()}
                    </div>
                  );
                })()}
              </div>
              {/* Colonne droite : dates + statut + réf + système + surface */}
              <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Date de création</Label>
                <Input type="date" value={dateCreation} onChange={e => setDateCreation(e.target.value)} />
              </div>
              <div>
                <Label>Date de validité</Label>
                <Input type="date" value={dateValidite} onChange={e => setDateValidite(e.target.value)} />
              </div>
              <div>
                <Label>Statut</Label>
                <select className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" value={statut} onChange={e => {
                  const ns = e.target.value as DevisType['statut'];
                  setStatut(ns);
                  // Un modèle se tarife au client SYSTEME (revendeur).
                  if (ns === 'système' && clientSystemeCRM && clientId !== clientSystemeCRM.id) {
                    setClientId(clientSystemeCRM.id);
                    setContactId('');
                    setAdresseLivraisonId('');
                    setContactLivraisonId('');
                  }
                  // Passage à 'accepté' → probabilité 100% + date de réalisation auto (si absente)
                  if (ns === 'accepté') {
                    setProbabiliteReussite(100);
                    if (!dateRealisation) setDateRealisation(new Date().toISOString().split('T')[0]);
                  }
                }}>
                  <option value="brouillon">Brouillon</option>
                  <option value="envoyé">Envoyé</option>
                  <option value="accepté">Accepté</option>
                  <option value="refusé">Refusé</option>
                  <option value="expiré">Expiré</option>
                  <option value="système">Système (modèle)</option>
                </select>
              </div>
              {(statut === 'envoyé' || statut === 'accepté' || statut === 'refusé') && (
                <div>
                  <Label>Date d'envoi</Label>
                  <Input type="date" value={dateEnvoi} onChange={e => setDateEnvoi(e.target.value)} />
                </div>
              )}
              </div>{/* fin grille dates/statut */}
              <div>
                <Label>Référence affaire</Label>
                <Input placeholder="Ex: AFF-2024-001" value={referenceAffaire} onChange={e => setReferenceAffaire(e.target.value)} />
              </div>
              <div>
                <Label>Chantier</Label>
                {/* Le lieu des travaux, pas la référence du client : Odoo tient
                    les deux séparément et c'est celui-ci qui part dans sa case
                    « Chantier » (`x_studio_chantier`). */}
                <Input data-voice="chantier" placeholder="Ex : PANTIN" value={chantier} onChange={e => setChantier(e.target.value)} />
              </div>
              <div>
                <Label>Système</Label>
                {/* Les systèmes du CRM (devis « Système (modèle) ») proposés pendant la saisie. */}
                <ChampSysteme
                  value={systeme}
                  onChange={setSysteme}
                  placeholder="Ex: Chape liquide isolante"
                  systemes={devis
                    .filter(d => d.statut === 'système' && d.id !== editingId)
                    .map(d => ({
                      id: d.id,
                      nom: d.systeme || d.referenceAffaire || d.numero,
                      nbLignes: d.lignes.filter(l => l.type !== 'groupe' && l.type !== 'soustotal' && l.type !== 'texte').length,
                      coutParM2: simCoutRevientM2(d, produits)?.parUnite,
                      unite: d.uniteSurface ?? 'm2',
                    }))}
                  onInsererLignes={insererLignesSysteme}
                />
                {lignesMoquette.length > 0 && (
                  <div className="mt-2 flex items-center gap-2">
                    <Label className="text-xs shrink-0">Épaisseur moquette</Label>
                    <Select value={presetMoquette?.id ?? ''} onValueChange={appliquerPresetMoquette}>
                      <SelectTrigger className="h-8 w-64 text-sm"><SelectValue placeholder="Choisir sol / vertical…" /></SelectTrigger>
                      <SelectContent>
                        {PRESETS_MOQUETTE.map(p => (
                          <SelectItem key={p.id} value={p.id} disabled={!presetRenseigne(p)}>
                            {p.label}{presetRenseigne(p) ? '' : ' — valeurs à renseigner'}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <span className="text-xs text-muted-foreground">Règle la conso. du Flowbind et du marbre ({lignesMoquette.length} ligne{lignesMoquette.length > 1 ? 's' : ''}).</span>
                  </div>
                )}
              </div>
              {/* Surface globale + % de réussite */}
              <div className="border border-border rounded-lg p-3 bg-muted/30">
                <div className="flex items-end gap-4 flex-wrap">
                  <div className="w-48">
                    <Label className="text-xs">{uniteSurface === 'ml' ? 'Linéaire global (ml)' : 'Surface globale (m²)'}</Label>
                    <div className="flex gap-1">
                      <Input data-voice="surface" type="number" step="0.01" value={surfaceGlobaleM2 || ''} onChange={e => setSurfaceGlobaleM2(parseFloat(e.target.value) || 0)} placeholder="Optionnel…" className="h-8 text-sm flex-1 min-w-0"
                        title={uniteSurface === 'ml' ? 'Si linéaire + conso. au ml (kg/ml) de l\'article renseignés → quantité calculée automatiquement' : 'Si surface + conso. renseignées → quantité calculée automatiquement'}
                        onKeyDown={e => { if (e.key === 'Enter') appliquerSurfaceGlobale(); }} />
                      {/* m² : conso kg/m² de la fiche ; ml : conso kg/ml (joints, bandes…). */}
                      <Select value={uniteEnAttente ?? uniteSurface} onValueChange={v => changerUniteSurface(v as UniteSurface)}>
                        <SelectTrigger className="h-8 w-[64px] text-sm shrink-0" title="Unité de la surface globale : m² ou mètres linéaires"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="m2">m²</SelectItem>
                          <SelectItem value="ml">ml</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  {uniteEnAttente && (
                    <div className="flex items-center gap-2 text-xs bg-amber-50 dark:bg-amber-900/20 border border-amber-300/60 rounded px-2 py-1.5">
                      <span>Passer en {libelleSurface(uniteEnAttente)} : consos des lignes déjà en kg/{libelleSurface(uniteEnAttente)} ?</span>
                      <button type="button" className="underline font-medium" title="Les valeurs restent (0,28 devient 0,28 kg/ml), les quantités ne changent pas" onClick={() => confirmerUniteSurface(true)}>Oui, garder les valeurs</button>
                      <button type="button" className="underline" title={`Prendre la conso en kg/${libelleSurface(uniteEnAttente)} des fiches et recalculer les quantités`} onClick={() => confirmerUniteSurface(false)}>Non, conso des fiches</button>
                      <button type="button" className="text-muted-foreground" onClick={() => setUniteEnAttente(null)}>Annuler</button>
                    </div>
                  )}
                  {surfaceGlobaleM2 > 0 && (
                    <Button type="button" variant="outline" size="sm" className="h-8" onClick={() => { saveSnapshot(); appliquerSurfaceGlobale(); }}
                      title="Remet toutes les lignes à cette surface et recalcule leurs quantités (annule les surfaces et quantités retouchées ligne par ligne ; les consommations saisies sur une ligne sont conservées)">
                      <RotateCcw className="w-3 h-3 mr-1" /> Appliquer aux lignes
                    </Button>
                  )}
                  {/* TOUT EN « QTÉ CHANTIER » OU TOUT EN « QTÉ AUTO », d'un geste (03/12). */}
                  {(() => {
                    const basculables = lignes.filter(ligneQteBasculable);
                    if (!basculables.length) return null;
                    const enChantier = basculables.filter(l => l.qteMode === 'chantier').length;
                    const tout = enChantier === basculables.length;
                    const rien = enChantier === 0;
                    const classe = (actif: boolean) => `h-8 px-2.5 text-xs border ${actif ? 'bg-primary text-primary-foreground border-primary' : 'bg-background border-input hover:bg-muted'}`;
                    return (
                      <div>
                        <Label className="text-xs">Quantités{!tout && !rien ? ` (${enChantier}/${basculables.length} en chantier)` : ''}</Label>
                        <div className="flex">
                          <button type="button" className={`${classe(rien)} rounded-l-md`} onClick={() => basculerToutChantier(false)}
                            title="Toutes les lignes calculées à leur propre surface : chaque couche arrondie à son conditionnement">
                            Qté auto (par couche)
                          </button>
                          <button type="button" className={`${classe(tout)} rounded-r-md -ml-px`} onClick={() => basculerToutChantier(true)}
                            title="Toutes les lignes au besoin cumulé du chantier : un même article arrondi une seule fois, porté par sa première ligne. Les contenants de chaque couche restent affichés en gris, hors total.">
                            Qté chantier (tout le devis)
                          </button>
                        </div>
                      </div>
                    );
                  })()}
                  <div className="w-32">
                    <Label className="text-xs">% de réussite</Label>
                    <select value={probabiliteReussite} onChange={e => setProbabiliteReussite(Number(e.target.value))} className="h-8 w-full rounded-md border border-input bg-background px-2 text-sm">
                      {[0, 25, 50, 75, 100].map(p => <option key={p} value={p}>{p}%</option>)}
                    </select>
                  </div>
                  {(() => {
                    const clientCourant = clients.find(c => c.id === clientId);
                    const niveauFiche = clientCourant?.niveauTarif || '';
                    return (
                      <div className="w-56">
                        <Label className="text-xs">Niveau de tarif</Label>
                        <Select
                          value={niveauTarif || 'aucun'}
                          onValueChange={v => { if (!accepteRetarif()) return; saveSnapshot(); void appliquerNiveauTarif(estNiveauTarif(v) ? v : '', clientCourant?.estRevendeur); }}
                        >
                          <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="aucun">Prix fiche article</SelectItem>
                            {NIVEAUX_TARIF.map(n => <SelectItem key={n} value={n}>{LIBELLE_NIVEAU[n]}</SelectItem>)}
                          </SelectContent>
                        </Select>
                        {/* Re-tarife toutes les lignes d'article au niveau et aux remises du client
                            (sans toucher aux remises de ligne) : les lignes reprises d'un modèle
                            gardaient le prix public du modèle. */}
                        <button type="button" className="mt-0.5 text-[11px] text-primary hover:underline"
                          title="Recalcule le prix de toutes les lignes d'article au niveau choisi et aux remises client (ISOFLOOR, ACCESSOIRES…). Les prix saisis à la main sont remplacés."
                          onClick={() => { if (!accepteRetarif()) return; saveSnapshot(); void appliquerNiveauTarif(niveauTarif, clientCourant?.estRevendeur); toast.success('Lignes re-tarifées aux prix du jour'); }}>
                          ↻ Re-tarifer les lignes
                        </button>
                        {clientCourant && niveauFiche !== niveauTarif && (
                          <p className="mt-0.5 text-[11px] text-amber-600">
                            Fiche client : {niveauFiche || 'non défini'}
                          </p>
                        )}
                      </div>
                    );
                  })()}
                  <div className="w-40">
                    <Label className="text-xs">Date de réalisation</Label>
                    <Input type="date" value={dateRealisation} onChange={e => setDateRealisation(e.target.value)} className="h-8 text-sm" />
                  </div>
                  {/* Prochaine relance : écrite droit dans le devis enregistré (pas
                      dans le formulaire), pour qu'une relance faite pendant
                      l'édition ne soit pas écrasée par la sauvegarde. Calculée
                      avec la date de réalisation de l'écran. */}
                  {editingId && statut === 'envoyé' && (() => {
                    const dv = devis.find(x => x.id === editingId);
                    if (!dv) return null;
                    const vue = { ...dv, statut, dateEnvoi: dateEnvoi || undefined, dateRealisation: dateRealisation || undefined };
                    return (
                      <div>
                        <Label className="text-xs">Prochaine relance</Label>
                        <div className="h-8 flex items-center">
                          <DateRelanceInput devis={vue} className="h-8 text-sm"
                            onChange={v => updateDevis(prev => prev.map(x => x.id === editingId ? { ...x, dateRelance: v } : x))} />
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
              </div>{/* fin colonne droite */}
            </div>{/* fin grille 2 colonnes */}

            {/* Lines */}
            <div onKeyDown={e => { if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) { e.preventDefault(); undo(); } }}>
              <div className="sticky -top-2 z-20 bg-background border-b border-border py-2 -mx-1 px-1 mb-2">
                <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Label className="text-base font-semibold">Lignes</Label>
                  {selectedLignes.size > 0 && (
                    <span className="text-xs text-primary bg-primary/10 rounded-full px-2 py-0.5 flex items-center gap-1">
                      {selectedLignes.size} sélectionnée{selectedLignes.size > 1 ? 's' : ''} — glissez pour déplacer
                      <button onClick={() => setSelectedLignes(new Set())} title="Désélectionner" className="hover:text-foreground"><XIcon className="w-3 h-3" /></button>
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1 min-w-0">
                  <div className="flex items-center gap-1 overflow-x-auto min-w-0 [&>*]:shrink-0">
                  <Button variant="ghost" size="sm" onClick={undo} disabled={undoStack.length === 0} title="Annuler la dernière action (Ctrl+Z)" className="h-7 px-2 text-muted-foreground">
                    <Undo2 className="w-3.5 h-3.5 mr-1" /><span className="text-xs">Annuler</span>
                  </Button>
                  <Button variant="outline" size="sm" className="h-7 px-2 text-xs" onClick={addLigne}><Plus className="w-3 h-3 mr-1" /> Ligne</Button>
                  <Button variant="outline" size="sm" className="h-7 px-2 text-xs" onClick={addGroupe} title="Ajouter un en-tête de groupe"><FolderPlus className="w-3 h-3 mr-1" /> Groupe</Button>
                  <Button variant="outline" size="sm" className="h-7 px-2 text-xs" onClick={addTexte} title="Ajouter une ligne de texte"><StickyNote className="w-3 h-3 mr-1" /> Note</Button>
                  <Button variant="outline" size="sm" className="h-7 px-2 text-xs" onClick={addSurchargeEnergieCategories} title="Calculer la surcharge énergie par catégorie (MMA 18% · Mousses PU 13% · Coupe-Feu/Silicones/Acryliques 9% · autres 7% ; hors pigments QRM et charges SNL Road) — remplit la ligne SURCHARGE ENERGIE (achat + vente)"><Zap className="w-3 h-3 mr-1" /> <span className="hidden lg:inline">Surcharge </span>énergie</Button>
                  </div>
                  <div ref={kitPickerRef} className="relative shrink-0">
                    <Button variant="outline" size="sm" className="h-7 px-2 text-xs" onClick={() => { setKitPickerOpen(o => !o); setKitSearch(''); }} title="Insérer un kit (groupe de lignes type)">
                      <Layers className="w-3 h-3 mr-1" /> Kit
                    </Button>
                    {kitPickerOpen && (
                      <div className="absolute right-0 top-full mt-1 z-50 w-72 bg-popover border border-border rounded-md shadow-lg">
                        <div className="p-2 border-b border-border">
                          <input
                            autoFocus
                            type="text"
                            value={kitSearch}
                            onChange={e => setKitSearch(e.target.value)}
                            placeholder="Rechercher un kit…"
                            className="w-full text-sm bg-transparent outline-none placeholder:text-muted-foreground px-1 py-0.5"
                          />
                        </div>
                        <div className="max-h-56 overflow-y-auto">
                          {(() => {
                            const recherche = kitSearch.toLowerCase();
                            const kits = recherche
                              ? kitsDisponibles.filter(p => `${p.reference} ${p.description}`.toLowerCase().includes(recherche))
                              : kitsDisponibles;
                            if (kits.length === 0) return <p className="text-xs text-muted-foreground text-center py-4">Aucun kit trouvé — créez-en un dans la fiche produit</p>;
                            return kits.map(k => (
                              <button key={k.id} type="button"
                                className="w-full text-left px-3 py-2 text-sm hover:bg-muted flex flex-col gap-0.5"
                                onClick={() => insertKit(k)}
                              >
                                <span className="font-medium">{k.reference}</span>
                                <span className="text-xs text-muted-foreground truncate">{k.description} · {(k.lignesKit || []).length} ligne{(k.lignesKit || []).length !== 1 ? 's' : ''}</span>
                              </button>
                            ));
                          })()}
                        </div>
                      </div>
                    )}
                  </div>
                  {/* Roue crantée : colonnes visibles — menu Radix (premier plan, jamais rogné) */}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" size="sm" className="shrink-0" title="Colonnes visibles">
                        <Settings className="w-3.5 h-3.5" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-52">
                      <p className="px-2 py-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Colonnes visibles</p>
                      {LIGNE_COLS.filter(col => canAchat || col.key !== 'marge').map(col => (
                        <DropdownMenuCheckboxItem
                          key={col.key}
                          checked={visibleLigneCols.has(col.key)}
                          onSelect={e => e.preventDefault()}
                          onCheckedChange={() => setVisibleLigneCols(prev => {
                            const next = new Set(prev);
                            next.has(col.key) ? next.delete(col.key) : next.add(col.key);
                            return next;
                          })}
                        >
                          {col.label}
                        </DropdownMenuCheckboxItem>
                      ))}
                      <DropdownMenuItem
                        className="border-t border-border mt-1 pt-1.5 text-xs text-muted-foreground"
                        onSelect={e => e.preventDefault()}
                        onClick={() => setVisibleLigneCols(new Set(DEFAULT_LIGNE_COLS))}
                      >
                        Réinitialiser
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                </div>
                {/* En-tête de colonnes (figé avec les boutons, dessous), défilement H synchronisé avec les lignes */}
                {lignesView === 'tableau' && (
                  <div ref={ligneHeaderScrollRef} className="overflow-x-hidden mt-1.5 -mb-2 pb-1">
                    <div className="flex items-center gap-1 px-1 py-1 min-w-max text-xs font-bold text-foreground border-b-2 border-border">
                      <span className="w-4 shrink-0" />
                      <span className="w-3.5 shrink-0" />
                      <span className="w-6 shrink-0">#</span>
                      {ligneTableCols.ordered(TABLE_LIGNE_COLS, k => { const c = TABLE_LIGNE_COLS.find(x => x.key === k)!; return !c.optional || visibleLigneCols.has(c.optional); }).map(c => {
                        const isDragOver = ligneTableCols.dragOverKey === c.key && ligneTableCols.dragKey !== c.key;
                        return (
                          <div key={c.key} {...ligneTableCols.thProps(c.key)} style={ligneTableCols.widthStyle(c.key)} className={`relative shrink-0 cursor-grab active:cursor-grabbing select-none ${c.align === 'right' ? 'text-right' : ''} ${ligneTableCols.dragKey === c.key ? 'opacity-40' : ''} ${isDragOver ? 'bg-primary/10' : ''}`}>
                            <span className="truncate block pr-1">{libelleColonne(c.key, c.label)}</span>
                            <ColResizeHandle {...ligneTableCols.resizeHandleProps(c.key)} />
                          </div>
                        );
                      })}
                      <span className="shrink-0 w-[108px]" />
                    </div>
                  </div>
                )}
              </div>
              <div ref={ligneBodyScrollRef} onScroll={e => { if (ligneHeaderScrollRef.current) ligneHeaderScrollRef.current.scrollLeft = e.currentTarget.scrollLeft; }} className={lignesView === 'tableau' ? 'overflow-x-auto' : ''}>
              <div className={lignesView === 'tableau' ? 'flex flex-col gap-0.5 [&_label]:hidden [&>div]:border-b [&>div]:border-border/30 min-w-max' : 'flex flex-col gap-2'}>
                {(() => {
                  // Appartenance groupe : entre en-tête et marqueur soustotal
                  let curGrp: string | null = null;
                  const lineGroup: Record<string, string | null> = {};
                  const grpTitles: Record<string, string> = {};
                  const subGrpId: Record<string, string | null> = {};
                  for (const l of lignes) {
                    if (l.type === 'groupe') { curGrp = l.id; lineGroup[l.id] = null; grpTitles[l.id] = l.description; }
                    else if (l.type === 'soustotal') { subGrpId[l.id] = curGrp; lineGroup[l.id] = null; curGrp = null; }
                    else { lineGroup[l.id] = curGrp; }
                  }
                  const grpSub: Record<string, number> = {};
                  for (const l of lignes) {
                    if ((!l.type || l.type === 'ligne') && !l.pourMemoire) {
                      const gid = lineGroup[l.id];
                      if (gid) grpSub[gid] = (grpSub[gid] || 0) + calculerTotalLigne(l).totalHT;
                    }
                  }
                  // Coût chantier de chaque groupe, affiché sur son sous-total (réservé à qui voit les coûts).
                  const coutGroupes = canAchat
                    ? new Map(coutChantierParGroupe(lignes, produits, surfaceGlobaleM2, uniteSurface).map(g => [g.groupeId, g]))
                    : null;
                  let ligneNum = 0;
                  const ligneNums: Record<string, number> = {};
                  for (const l of lignes) { if (!l.type || l.type === 'ligne') { ligneNum++; ligneNums[l.id] = ligneNum; } }

                  return lignes.map((l, i) => {
                    const isGroupe = l.type === 'groupe';
                    const isSousTotal = l.type === 'soustotal';

                    if (isSousTotal) {
                      const gid = subGrpId[l.id];
                      const titre = gid ? grpTitles[gid] : '';
                      const montant = gid ? (grpSub[gid] || 0) : 0;
                      return (
                        <div key={l.id}
                          draggable
                          onDragStart={() => { setDraggedId(l.id); startDragScroll(); }}
                          onDragOver={e => { e.preventDefault(); setDragOverId(l.id); }}
                          onDrop={() => dropLigne(l.id)}
                          onDragEnd={() => { setDraggedId(null); setDragOverId(null); stopDragScroll(); }}
                          className={`flex items-center gap-2 rounded-lg px-3 py-2 cursor-grab active:cursor-grabbing transition-all border
                            ${selectedLignes.has(l.id) ? 'ring-2 ring-primary/50' : ''}
                            ${draggedId === l.id ? 'opacity-40 border-primary/20 bg-primary/5' : ''}
                            ${dragOverId === l.id && draggedId !== l.id ? 'border-primary border-2 shadow-md bg-primary/5' : draggedId === l.id ? '' : 'bg-primary/5 border-primary/20'}`}>
                          <input type="checkbox" checked={selectedLignes.has(l.id)} onChange={() => toggleLigneSelection(l.id)} onClick={e => e.stopPropagation()} title="Sélectionner pour déplacer en groupe" className="shrink-0 rounded border-input accent-primary cursor-pointer" />
                          <GripVertical className="w-4 h-4 text-primary/30 shrink-0" />
                          {/* Le montant est sur la ligne du groupe : ce marqueur ne fait
                              que clore le groupe. */}
                          <span className="flex-1 text-xs text-primary/70 italic" title={`Sous-total ${formatMontant(montant)} HT, affiché sur la ligne du groupe`}>
                            Fin du groupe{titre ? ` — ${titre}` : ''}
                          </span>
                          <button onClick={() => removeLigne(l.id)} className="text-destructive hover:text-destructive/80 ml-1"><Trash2 className="w-3.5 h-3.5" /></button>
                        </div>
                      );
                    }

                    if (l.type === 'texte') return (
                      <div key={l.id}
                        draggable
                        onDragStart={() => { setDraggedId(l.id); startDragScroll(); }}
                        onDragOver={e => { e.preventDefault(); setDragOverId(l.id); }}
                        onDrop={() => dropLigne(l.id)}
                        onDragEnd={() => { setDraggedId(null); setDragOverId(null); stopDragScroll(); }}
                        className={`flex items-start gap-2 rounded-lg px-3 py-2 cursor-grab active:cursor-grabbing transition-all border
                          ${selectedLignes.has(l.id) ? 'ring-2 ring-primary/50' : ''}
                          ${draggedId === l.id ? 'opacity-40' : ''}
                          ${dragOverId === l.id && draggedId !== l.id ? 'border-amber-400 border-2 shadow-md bg-amber-50/50 dark:bg-amber-900/10' : draggedId === l.id ? '' : 'bg-amber-50/40 dark:bg-amber-900/10 border-amber-300/40'}`}>
                        <input type="checkbox" checked={selectedLignes.has(l.id)} onChange={() => toggleLigneSelection(l.id)} onClick={e => e.stopPropagation()} title="Sélectionner pour déplacer en groupe" className="shrink-0 mt-0.5 rounded border-input accent-primary cursor-pointer" />
                        <GripVertical className="w-4 h-4 text-amber-400/50 shrink-0 mt-0.5" />
                        <StickyNote className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                        <div className="flex-1 min-w-0">
                          <textarea
                            data-voice="ligne-desc" data-ligne-id={l.id}
                            value={l.description}
                            onChange={e => updateLigne(l.id, 'description', e.target.value)}
                            onInput={e => { const t = e.target as HTMLTextAreaElement; t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; }}
                            onPaste={e => handleLigneNotePaste(l.id, e)}
                            autoFocus={l.id === newLigneId}
                            rows={1}
                            className="w-full text-sm bg-transparent border-none outline-none text-foreground placeholder:text-muted-foreground/50 resize-none overflow-hidden leading-normal"
                            placeholder="Texte libre… (Ctrl+V pour coller une image / capture d'écran)"
                            style={{ minHeight: '1.5rem' }}
                          />
                          {(lineImages[l.id] || []).length > 0 && (
                            <div className="flex flex-wrap gap-1.5 mt-1">
                              {(lineImages[l.id] || []).map((img, ii) => (
                                <div key={ii} className="relative group/img flex flex-col items-center gap-0.5">
                                  <img src={img.url} alt={img.name} className="h-14 w-auto rounded border border-border object-cover cursor-pointer" onClick={() => setZoomImage(img.url)} />
                                  <button
                                    type="button"
                                    onClick={() => setLineImages(prev => ({ ...prev, [l.id]: prev[l.id].filter((_, j) => j !== ii) }))}
                                    className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-destructive text-white text-[10px] flex items-center justify-center opacity-0 group-hover/img:opacity-100 transition-opacity"
                                  >×</button>
                                  {/* Zoom impression ± 10 % */}
                                  <div className="flex items-center gap-0.5" title="Taille à l'impression">
                                    <button type="button" onClick={() => zoomLineImage(l.id, img.url, -10)} disabled={(img.taille ?? 100) <= 10}
                                      className="w-4 h-4 text-[11px] leading-none rounded bg-muted text-muted-foreground hover:bg-muted-foreground/20 disabled:opacity-30">−</button>
                                    <span className="text-[9px] tabular-nums w-7 text-center text-muted-foreground">{img.taille ?? 100}%</span>
                                    <button type="button" onClick={() => zoomLineImage(l.id, img.url, 10)} disabled={(img.taille ?? 100) >= 100}
                                      className="w-4 h-4 text-[11px] leading-none rounded bg-muted text-muted-foreground hover:bg-muted-foreground/20 disabled:opacity-30">+</button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-1 mt-0.5">
                          <button onClick={() => moveLigne(l.id, 'up')} disabled={i === 0} className="text-muted-foreground hover:text-foreground disabled:opacity-30"><ArrowUp className="w-3.5 h-3.5" /></button>
                          <button onClick={() => moveLigne(l.id, 'down')} disabled={i === lignes.length - 1} className="text-muted-foreground hover:text-foreground disabled:opacity-30"><ArrowDown className="w-3.5 h-3.5" /></button>
                          <button onClick={() => removeLigne(l.id)} className="text-destructive hover:text-destructive/80 ml-1"><Trash2 className="w-3.5 h-3.5" /></button>
                        </div>
                      </div>
                    );

                    if (isGroupe) return (
                      <div key={l.id}
                        draggable
                        onDragStart={() => { setDraggedId(l.id); startDragScroll(); }}
                        onDragOver={e => { e.preventDefault(); setDragOverId(l.id); }}
                        onDrop={() => dropLigne(l.id)}
                        onDragEnd={() => { setDraggedId(null); setDragOverId(null); stopDragScroll(); }}
                        className={`flex items-center gap-2 bg-primary/10 border rounded-lg px-3 py-2.5 mt-1 cursor-grab active:cursor-grabbing transition-all
                          ${selectedLignes.has(l.id) ? 'ring-2 ring-primary/50' : ''}
                          ${draggedId === l.id ? 'opacity-40' : ''}
                          ${dragOverId === l.id && draggedId !== l.id ? 'border-primary border-2 shadow-md' : 'border-primary/30'}`}>
                        <input type="checkbox" checked={selectedLignes.has(l.id)} onChange={() => toggleLigneSelection(l.id)} onClick={e => e.stopPropagation()} title="Sélectionner pour déplacer en groupe" className="shrink-0 rounded border-input accent-primary cursor-pointer" />
                        <GripVertical className="w-4 h-4 text-primary/40 shrink-0" />
                        <FolderPlus className="w-4 h-4 text-primary shrink-0" />
                        <input type="text" data-voice="ligne-desc" data-ligne-id={l.id} value={l.description} onChange={e => updateLigne(l.id, 'description', e.target.value)}
                          autoFocus={l.id === newLigneId}
                          onFocus={e => { if (l.id === newLigneId) { e.target.select(); setNewLigneId(null); } }}
                          className="flex-1 font-semibold text-sm bg-transparent border-none outline-none text-primary placeholder:text-primary/50" placeholder="Titre du groupe…" />
                        {/* LE SOUS-TOTAL DU GROUPE, en face de son titre (règle du 14/10/2026). */}
                        {(() => {
                          const cg = coutGroupes?.get(l.id);
                          /* Sans surface (panneaux, mâts…), le coût chantier ne ferait que
                             répéter le sous-total : seul le sous-total s'affiche. */
                          if (!cg || cg.total <= 0 || cg.parUnite == null) return null;
                          return (
                            <span className="text-xs text-[#CC0000] whitespace-nowrap" title={cg.surface ? `Coût chantier du groupe, rapporté à ${cg.surface} ${libelleSurface(cg.unite)}` : 'Coût chantier du groupe (aucune surface)'}>
                              Coût chantier {formatMontant(cg.total)}{cg.parUnite != null && <> · {cg.parUnite.toFixed(2)} €/{libelleSurface(cg.unite)}</>}
                            </span>
                          );
                        })()}
                        <span className="text-sm font-bold text-primary whitespace-nowrap" title="Sous-total du groupe">{formatMontant(grpSub[l.id] || 0)} HT</span>
                        <div className="flex items-center gap-1">
                          <button onClick={() => moveLigne(l.id, 'up')} disabled={i === 0} className="text-primary/60 hover:text-primary disabled:opacity-30"><ArrowUp className="w-3.5 h-3.5" /></button>
                          <button onClick={() => moveLigne(l.id, 'down')} disabled={i === lignes.length - 1} className="text-primary/60 hover:text-primary disabled:opacity-30"><ArrowDown className="w-3.5 h-3.5" /></button>
                          <button onClick={() => removeLigne(l.id)} className="text-destructive hover:text-destructive/80 ml-1"><Trash2 className="w-3.5 h-3.5" /></button>
                        </div>
                      </div>
                    );

                    const t = calculerTotalLigne(l);
                    const prod = l.produitId ? produitParId(produits, l.produitId) : null;
                    const prixNetHT = l.prixUnitaireHT * (1 - l.remise / 100);
                    /* Marge et coefficient RÉELS de la ligne : prix net (remise comprise) contre le coût d'achat
                       au palier de la quantité, forfait par commande compris. La remise baisse le prix de vente,
                       jamais le coût d'achat. */
                    const achatReelLigne = (!l.produitId || !!l.variantesChoisies?.[CLE_COMPO]) ? (l.prixAchatLigne ?? 0) * l.quantite : (prod ? getPrixPourQuantite(prod, l.quantite).prixAchat * l.quantite + forfaitCommandeLigne(l, lignes, id => produitParId(produits, id)) : 0);
                    const venteReelleLigne = prixNetHT * l.quantite;
                    /* Quantité absente : marge et coeff se lisent sur une unité (indépendants de la quantité). */
                    const sansQte = !!prod && !l.quantite;
                    const achatRef = sansQte ? getPrixPourQuantite(prod, 1).prixAchat : achatReelLigne;
                    const venteRef = sansQte ? prixNetHT : venteReelleLigne;
                    const tauxMarque = prod && achatRef > 0 && venteRef > 0 ? ((venteRef - achatRef) / venteRef) * 100 : null;
                    // Coeff revendeur du produit (depuis la fiche), indépendant du prix public saisi dans le devis
                    const coeff = prod && achatRef > 0 && venteRef > 0 ? venteRef / achatRef : null;
                    const prixKg = prod?.poids && prod.poids > 0 ? prixNetHT / prod.poids : null;
                    const uniteLigne = uniteL(l);
                    const surfaceVal = surfaceL(l);
                    const couvertureLigne = uniteLigne === 'ml' ? null : couvertureM2(prod);
                    const consoFicheLigne = consoFiche(prod, uniteLigne);
                    const consoLigne = consoPourSurface(prod, consoDeLigne(l, uniteLigne), uniteLigne) ?? (consoDeLigne(l, uniteLigne) ?? consoFicheLigne);
                    const kgReel = surfaceVal > 0 && consoLigne != null && consoLigne > 0
                      ? Math.round(surfaceVal * consoLigne * 1000) / 1000 : null;
                    // Auto-calc quantité : surface ET conso renseignées (peu importe le mode)
                    const hasAutoCalc = !!(surfaceVal > 0 && consoPourSurface(prod, consoDeLigne(l, uniteLigne), uniteLigne) != null);
                    // Teinte choisie en toutes lettres (« RAL 7042 Gris signalisation A »), lue sur la ligne elle-même
                    const teintesLigne = Object.entries(sansClesInternes(l.variantesChoisies))
                      .map(([cle, v]) => ({ cle, texte: libelleTeinte(v), hex: getRalInfo(v)?.hex }))
                      .filter((t): t is { cle: string; texte: string; hex: string | undefined } => !!t.texte);
                    /* Change la teinte d'une ligne en tapant un RAL (« 7042 » ou « RAL 7042 »). L'option du même RAL
                       de l'article est préférée (elle porte son éventuel écart de prix) ; sinon le libellé « RAL nnnn ». */
                    const changerTeinte = (cle: string, saisie: string) => {
                      const num = saisie.match(/\d{4}/)?.[0];
                      if (!num) { toast.error('Saisissez un RAL à 4 chiffres (ex. 7042).'); return; }
                      if (!libelleTeinte(`RAL ${num}`)) { toast.error(`RAL ${num} : teinte inconnue.`); return; }
                      const option = prod?.variantes?.flatMap(d => d.options).find(o => new RegExp(`RAL\\s*${num}\\b`, 'i').test(o.label));
                      const valeur = option?.label ?? `RAL ${num}`;
                      setLignes(prev => prev.map(li => li.id === l.id
                        ? { ...li, variantesChoisies: { ...(li.variantesChoisies || {}), [cle]: valeur } } : li));
                      setTeinteEdit(null);
                    };

                    /* Ligne de CATALYSEUR : la température du chantier commande la quantité
                       (catalyseur.ts). Changer la température repasse la quantité en automatique. */
                    // Variante composée de la ligne : son détail se déplie (DetailCompoLigne).
                    const compoLigne = prod ? varianteDeLigne(prod, l.variantesChoisies) : undefined;
                    const estCata = estCatalyseur(prod);
                    // Température saisie (libre) → ligne du tableau la plus prudente (18 °C → 15 °C).
                    /* Température COMMUNE aux lignes de catalyseur (sac, dose…) : celle de la première. */
                    const premiereCata = estCata ? lignes.find(li => li.produitId && estCatalyseur(produitParId(produits, li.produitId))) : undefined;
                    const tempSaisie = premiereCata?.temperatureCatalyse ?? TEMPERATURE_PAR_DEFAUT;
                    const tempCata = ligneDuTableau(tempSaisie);
                    const repartCata = estCata ? repartitionCatalyse(lignes) : null;
                    const calcCata = estCata && tempCata != null
                      ? (repartCata?.calc ?? calculerCatalyse(lignesResineConsommee(lignes, produits, surfaceGlobaleM2, uniteSurface), id => produitParId(produits, id), tempCata, undefined)) : null;
                    /* Kilos de catalyseur CONSOMMÉS au chantier (dosés sur la résine posée) : ce que la ligne
                       affiche en conso et en « ↳ kg chantier », et ce que compte son coût chantier
                       (`coutCatalyseConsommee`). `null` si une résine reste à vérifier : on ne devine pas. */
                    const kgCataChantier = calcCata && calcCata.resines.length > 0 && calcCata.aVerifier.length === 0
                      ? calcCata.kgCatalyseur : null;
                    const kgChantierLigne = kgCataChantier ?? kgReel;
                    const temperatureEl = estCata ? (
                      <div className="shrink-0 w-[96px]">
                        <span className="text-xs truncate block text-muted-foreground">T° chantier °C</span>
                        <InputNombre decimales={1} value={tempSaisie}
                          // Une seule température pour tous les conditionnements : la changer les recalcule tous.
                          onChange={n => setLignes(prev => prev.map(li => li.produitId && estCatalyseur(produitParId(produits, li.produitId))
                            ? { ...li, temperatureCatalyse: n, catalyseManuelle: undefined } : li))}
                          className="h-8 text-sm"
                          title={`Température du chantier : le dosage de catalyseur en dépend (fiche ISOFLOOR Flowfast CATALYST C2). Entre deux lignes du tableau (${TEMPERATURES_CATALYSE.join(', ')} °C), la plus froide — la plus prudente.`} />
                      </div>
                    ) : null;

                    /* DOSÉ SELON L'ÉPAISSEUR (dosageEpaisseur.ts) : l'épaisseur fixe la conso
                       (par mm × épaisseur) et, pour un mortier chargé, les granulats proposés sous la ligne. */
                    const ratioLigne = prod?.dosageEpaisseur ? ratioRetenu(prod.dosageEpaisseur, l.ratioCharge) : undefined;
                    const dosage = prod?.dosageEpaisseur ? dosagePourRatio(prod.dosageEpaisseur, ratioLigne?.libelle) : undefined;
                    const calcDosage = dosage && l.epaisseurMm ? calculerDosage(dosage, prod?.poids, l.epaisseurMm) : null;
                    // La charge du ratio (sable…) : à cocher comme un granulat, suit les kits.
                    const chargeLigne = prod?.dosageEpaisseur ? ajoutsCharge(prod.dosageEpaisseur, ratioLigne?.libelle, prod.poids) : [];
                    const epaisseurEl = dosage ? (<>
                      {/* Ratio de charge (1:5, 1:7…) : chacun sa conso par mm (fiche article). */}
                      {prod?.dosageEpaisseur?.ratios?.length ? (
                        <div className="shrink-0 w-[88px]">
                          <span className="text-xs truncate block text-muted-foreground">Ratio charge</span>
                          <Select value={ratioLigne?.libelle} onValueChange={r => changerEpaisseur(l.id, l.epaisseurMm, r)}>
                            <SelectTrigger className="h-8 text-sm" title="Ratio de charge : il fixe la conso par mm d'épaisseur"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              {prod.dosageEpaisseur.ratios.map(r => (
                                <SelectItem key={r.libelle} value={r.libelle}>
                                  {r.libelle} — {String(consoProduitRatio(r).kgM2ParMm).replace('.', ',')} kg/m²/mm
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      ) : null}
                      <div className="shrink-0 w-[96px]">
                        <span className="text-xs truncate block text-muted-foreground">Épaisseur mm</span>
                        <EpaisseurInput value={l.epaisseurMm} onCommit={mm => changerEpaisseur(l.id, mm)} className="h-8 text-sm"
                          title={`Épaisseur en mm : elle fixe la conso (${[
                            dosage.kgM2ParMm > 0 ? `${String(dosage.kgM2ParMm).replace('.', ',')} kg/m²` : '',
                            dosage.kgMlParMm ? `${String(dosage.kgMlParMm).replace('.', ',')} kg/ml` : '',
                          ].filter(Boolean).join(' ou ')} par mm)${dosage.paliers.some(p => p.ajouts.length) ? " et les granulats à ajouter, d'après le tableau de la fiche" : ''}.${epaisseurMinimale(dosage) ? ` Minimum ${epaisseurMinimale(dosage)} mm.` : ''}`} />
                      </div>
                    </>) : null;

                    // Sélecteurs de variantes (rendus inline en cartes, en sous-ligne en tableau)
                    /* LES TEINTES DES COMPOSANTS, TOUJOURS VISIBLES. Le pigment d'un kit (PIGMENTKG…)
                       porte les 220 RAL, l'article de la ligne (319R) aucun : sans ce sélecteur, une
                       ligne créée sans teinte (ou « Plus tard ») n'offrait plus aucun moyen d'en
                       choisir une. Affiché même sans choix — « à choisir », jamais la première
                       teinte d'office. Un choix vaut pour toutes les dimensions du même nom. */
                    /* Une dimension que l'article porte lui-même (PIGMENT : Teinte) n'est pas
                       redemandée pour ses composants : celle de l'article fait foi. */
                    const groupesCompo = compoLigne
                      ? dimensionsDesComposants(compoLigne, id => produitParId(produits, id), l.variantesChoisies) : [];
                    const nomsPartages = new Set(groupesCompo.map(g => g.nom.trim().toLowerCase()));
                    const teinteCompoEls = compoLigne
                      ? groupesPropresAuxComposants(groupesCompo, prod).map(g => {
                          const valeur = g.dimensions.map(d => l.variantesChoisies?.[d.id]).find(Boolean) ?? '';
                          return (
                            <div key={`teinte-${g.nom}`} className="shrink-0 min-w-[120px] max-w-[180px]">
                              <span className={`text-xs truncate block ${valeur ? 'text-muted-foreground' : 'text-amber-600'}`}
                                title={`${g.nom} de ${g.produits.map(p => designationProduit(p)).join(', ')}`}>{g.nom}{valeur ? '' : ' (à choisir)'}</span>
                              <VarianteSelect
                                dimension={g.dimensions[0]}
                                value={valeur}
                                vide="— à choisir —"
                                onChange={label => setLignes(prev => prev.map(li => li.id !== l.id ? li : {
                                  ...li,
                                  variantesChoisies: { ...(li.variantesChoisies ?? {}), ...Object.fromEntries(g.dimensions.map(d => [d.id, label])) },
                                }))}
                              />
                            </div>
                          );
                        })
                      : [];
                    const variantElsArticle = (prod?.variantes && prod.variantes.length > 0) ? prod.variantes.map(dim => {
                      // Partagée avec les composants (teinte du pigment) : jamais la première d'office.
                      const partagee = nomsPartages.has((dim.nom || 'Variante').trim().toLowerCase());
                      const aChoisir = partagee && !l.variantesChoisies?.[dim.id];
                      return (
                      <div key={dim.id} className="shrink-0 min-w-[120px] max-w-[180px]">
                        <span className={`text-xs truncate block ${aChoisir ? 'text-amber-600' : 'text-muted-foreground'}`}>{dim.nom || 'Variante'}{aChoisir ? ' (à choisir)' : ''}</span>
                        <VarianteSelect
                          dimension={dim}
                          info={label => { const d = delaiDeTeinte(prod, label); return d ? `Tier ${d.tier} · ${d.delai}` : undefined; }}
                          vide={partagee ? '— à choisir —' : undefined}
                          value={l.variantesChoisies?.[dim.id] || (partagee ? '' : (dim.options[0]?.label ?? ''))}
                          onChange={label => {
                            setLignes(prev => prev.map(li => {
                              if (li.id !== l.id) return li;
                              /* Les teintes des COMPOSANTS (pigment d'un kit) sont gardées : elles
                                 ne sont pas des dimensions de l'article, mais de sa variante composée. */
                              const compo = varianteDeLigne(prod, li.variantesChoisies);
                              const validIds = new Set([
                                ...prod.variantes!.map(d => d.id),
                                ...(compo ? dimensionsDesComposants(compo, id => produitParId(produits, id), li.variantesChoisies)
                                  .flatMap(g => g.dimensions.map(d => d.id)) : []),
                              ]);
                              const cleaned = Object.fromEntries(Object.entries(li.variantesChoisies || {}).filter(([k]) => validIds.has(k) || k.startsWith('__')));
                              const choisies = { ...cleaned, [dim.id]: label };
                              // La teinte de l'article descend sur ses composants du même nom.
                              const variantesChoisies = (compo && avecDimensionsSuivies(choisies,
                                dimensionsDesComposants(compo, id => produitParId(produits, id), choisies), prod)) || choisies;
                              const client = clients.find(c => c.id === clientId);
                              /* Un seul calcul du prix d'une ligne : il connaît les ajustements de variantes
                                 ET la variante composée (dont le prix suit celui de ses articles, au tarif
                                 revendeur du client). Le recalculer à part faisait retomber la ligne sur le
                                 prix public de l'article. */
                              return { ...li, variantesChoisies, prixUnitaireHT: getPrixLigne(prod, li.quantite, variantesChoisies, client?.estRevendeur) };
                            }));
                          }}
                        />
                      </div>
                      );
                    }) : [];
                    const variantEls = variantElsArticle.length + teinteCompoEls.length > 0
                      ? <>{variantElsArticle}{teinteCompoEls}</> : null;

                    const card = (
                      <div
                        draggable
                        onDragStart={() => { setDraggedId(l.id); startDragScroll(); }}
                        onDragOver={e => { e.preventDefault(); setDragOverId(l.id); }}
                        onDrop={() => dropLigne(l.id)}
                        onDragEnd={() => { setDraggedId(null); setDragOverId(null); stopDragScroll(); }}
                        className={`rounded-lg py-1.5 border transition-all cursor-grab active:cursor-grabbing
                          ${lignesView === 'tableau' ? 'px-1' : 'px-2'}
                          ${lineGroup[l.id] && lignesView !== 'tableau' ? ' ml-4' : ''}
                          ${selectedLignes.has(l.id) ? 'ring-2 ring-primary/50' : ''}
                          ${draggedId === l.id ? 'opacity-40 border-border/60 bg-muted/40' : ''}
                          ${dragOverId === l.id && draggedId !== l.id ? 'border-primary border-2 shadow-md bg-primary/5' : draggedId === l.id ? '' : l.pourMemoire ? 'bg-amber-100 dark:bg-amber-950/50 border-amber-400 border-dashed' : 'bg-zinc-200 dark:bg-zinc-700 border-border'}`}>
                        <>
                            {/* ── Cellules (contenu réutilisé cartes + tableau) ── */}
                            {(() => {
                              const achatLigne = (!l.produitId || !!l.variantesChoisies?.[CLE_COMPO]) ? (l.prixAchatLigne ?? 0) * l.quantite : (prod ? getPrixPourQuantite(prod, l.quantite).prixAchat * l.quantite + forfaitCommandeLigne(l, lignes, id => produitParId(produits, id)) : 0);
                              const margeLigne = t.totalHT - achatLigne;
                              /* Quantité vide ou nulle (ligne chiffrée à la surface, surface pas encore saisie) :
                                 le coefficient se lit alors sur UNE unité — il ne dépend pas de la quantité. */
                              const coeffLigne = achatLigne > 0
                                ? t.totalHT / achatLigne
                                : !l.quantite && prod ? (() => {
                                  const achat1 = getPrixPourQuantite(prod, 1).prixAchat;
                                  return achat1 > 0 && prixNetHT > 0 ? prixNetHT / achat1 : null;
                                })() : null;
                              // Marge sous 30 % (coefficient 1,43) : le prix de vente passe en rouge — réservé à qui voit les coûts.
                              const margeBasse = canAchat && coeffLigne != null && coeffLigne < 1.43;
                              const classePrixVente = `h-8 text-sm${margeBasse ? ' text-destructive font-semibold border-destructive/60' : ''}`;
                              /* Consommation de la ligne : saisie à la main (l'usage s'efface) ou choisie
                                 dans la liste de l'article (l'usage suit, en info-bulle). */
                              /* `u` : l'unité de la conso saisie (kg/m² ou kg/ml). Les deux se gardent sur la ligne ;
                                 seule celle de l'unité de la ligne recalcule la quantité. */
                              const appliquerConso = (conso: number | undefined, usage?: string, u: UniteSurface = uniteLigne) => {
                                /* Une conso saisie à la main remplace le dosage en % d'autres lignes. */
                                if (l.consoRelative) toast.info('Conso saisie à la main : le dosage en % des autres lignes est retiré.');
                                const champ = { ...(u === 'ml' ? { consommationMl: conso } : { consommation: conso, consoUsage: usage || undefined }), consoRelative: undefined };
                                if (u !== uniteLigne) {
                                  setLignes(prev => prev.map(li => li.id === l.id ? { ...li, ...champ } : li));
                                  return;
                                }
                                const surface = surfaceL(l);
                                const quantite = prod && surface > 0 && consoPourSurface(prod, conso, u) != null ? calcQuantiteSurface(prod, surface, conso, l.unite, u) : l.quantite;
                                const client = clients.find(c => c.id === clientId);
                                const prixUnitaireHT = prod ? prixConserve(l, getPrixLigne(prod, quantite, l.variantesChoisies, client?.estRevendeur)) : undefined;
                                setLignes(prev => recalcChantier(prev.map(li => li.id === l.id ? { ...li, ...champ, quantite, ...(li.qteMode === 'manuel' ? { qteMode: 'surface' as const } : {}), ...(prixUnitaireHT != null ? { prixUnitaireHT } : {}) } : li)));
                              };
                              const colLineaire = visibleLigneCols.has('lineaire');
                              const colConsoMl = visibleLigneCols.has('consoMl');
                              /* Surface ou linéaire saisi : l'unité de la colonne devient celle de la ligne
                                 (rien n'est retenu quand c'est celle du devis), et sa conso (kg/m² ou kg/ml) compte. */
                              const saisirSurface = (surface: number, u: UniteSurface) => {
                                const conso = consoDeLigne(l, u);
                                const quantite = prod && surface > 0 && consoPourSurface(prod, conso, u) != null ? calcQuantiteSurface(prod, surface, conso, l.unite, u) : l.quantite;
                                const client = clients.find(c => c.id === clientId);
                                const prixUnitaireHT = prod ? prixConserve(l, getPrixLigne(prod, quantite, l.variantesChoisies, client?.estRevendeur)) : undefined;
                                setLignes(prev => recalcChantier(prev.map(li => li.id === l.id ? {
                                  ...li, uniteSurface: u === uniteSurface ? undefined : u, surfaceM2: surface, quantite,
                                  ...(li.qteMode === 'manuel' ? { qteMode: 'surface' as const } : {}),
                                  ...(prixUnitaireHT != null ? { prixUnitaireHT } : {}),
                                } : li)));
                              };
                              /* Surface retouchée sur la ligne : elle reste (l'ouverture du devis ne la
                                 réécrit plus). Ce bouton la ramène à la surface totale, ligne par ligne. */
                              const surfaceDifferente = surfaceGlobaleM2 > 0 && uniteLigne === uniteSurface && l.surfaceM2 !== surfaceGlobaleM2;
                              /* Le bouton se pose DANS le champ, à droite : à côté, il lui prenait sa place
                                 et la surface s'affichait tronquée (« 91, »). En cartes, la colonne est
                                 élargie d'autant ; en tableau (largeur réglée à la main), il ne paraît qu'au
                                 survol, pour ne pas cacher le chiffre. */
                              const champSurface = (input: ReactNode, avecBouton: boolean) => (
                                <div className="relative group flex-1 min-w-0">
                                  {input}
                                  {avecBouton && surfaceDifferente && (
                                    <button type="button" onClick={() => { saveSnapshot(); saisirSurface(surfaceGlobaleM2, uniteSurface); }}
                                      title={`Reprendre la surface totale du devis (${surfaceGlobaleM2} ${libelleSurface(uniteSurface)})`}
                                      className={`absolute right-0.5 top-1/2 -translate-y-1/2 h-6 w-5 items-center justify-center rounded bg-background text-muted-foreground hover:text-primary ${lignesView === 'tableau' ? 'hidden group-hover:flex' : 'flex'}`}>
                                      <RotateCcw className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              );
                              const padSurface = (avecBouton: boolean) => avecBouton && surfaceDifferente && lignesView !== 'tableau' ? ' pr-6' : '';
                              /* Cellule « Conso. » : en kg/m² dès que la colonne kg/ml est affichée, sinon dans l'unité de la ligne. */
                              const consoCellM2 = colConsoMl || uniteLigne === 'm2';
                              const couvM2 = couvertureM2(prod);
                              /* Les consommations par usage de la fiche sont en kg/m² : proposées dans la cellule kg/m². */
                              const optionsConso = prod ? [
                                ...(prod.consommation ? [{ valeur: prod.consommation, usage: 'Par défaut' }] : []),
                                ...(prod.consommations || []),
                              ] : [];
                              const cell: Record<TLCKey, ReactNode> = {
                                ref: (
                                  <div className="flex gap-0.5 items-center">
                                    <div className="flex-1 min-w-0">
                                      <ProduitCombobox produits={produits} value={l.produitId || ''} onSelect={(produitId) => { produitId ? selectProduit(l.id, produitId) : updateLigne(l.id, 'produitId', undefined); setNewLigneId(null); }} autoFocus={l.id === newLigneId} />
                                    </div>
                                    {l.produitId && (
                                      <Button variant="ghost" size="icon" className="h-8 w-7 shrink-0" title="Voir la fiche produit" onClick={() => { const savedId = save(true); const devisId = savedId || editingId; /* La FICHE s'ouvre directement (`highlight`), pas la liste filtrée sur la référence. */ navigate(`/produits?highlight=${l.produitId}&returnDevis=${devisId || ''}`); }}>
                                        <ExternalLink className="w-3 h-3" />
                                      </Button>
                                    )}
                                    {/* Ligne libre : sa fiche article se crée pré-remplie (`ficheDepuisLigne.ts`), et la ligne s'y relie au retour. */}
                                    {!l.produitId && noteEnTexte(l.description).trim() !== '' && (
                                      <Button variant="ghost" size="icon" className="h-8 w-7 shrink-0" title="Créer la fiche article à partir de cette ligne (code article à compléter)" onClick={() => creerFicheDepuisLigne(l)}>
                                        <FilePlus className="w-3.5 h-3.5" />
                                      </Button>
                                    )}
                                  </div>
                                ),
                                /* Champ riche : le gras d'un nom de variante y reste visible, et
                                   sélectionner du texte permet d'en mettre (bouton G). Odoo, lui,
                                   reçoit le texte sans balises (`noteEnTexte`, odooSync). */
                                /* Entrée = retour à la ligne : on coupe une désignation longue où l'on
                                   veut, l'aperçu et le PDF le respectent (et Odoo aussi). */
                                description: <NoteEditable value={l.description} onChange={v => updateLigne(l.id, 'description', v)}
                                  donnees={{ voice: 'ligne-desc', 'ligne-id': l.id }} title={noteEnTexte(l.description)}
                                  className="text-sm text-foreground leading-6 px-3 py-1 border border-input bg-background focus:ring-1 focus:ring-ring" />,
                                surface: colLineaire ? champSurface(
                                  <Input type="number" step="0.01" value={uniteLigne === 'm2' ? (l.surfaceM2 || '') : ''} onFocus={e => e.target.select()}
                                    onChange={e => saisirSurface(parseFloat(e.target.value) || 0, 'm2')}
                                    title={uniteLigne === 'ml' ? 'Ligne au mètre linéaire : saisir une surface la repasse en m²' : undefined}
                                    className={`h-8 text-sm w-full${padSurface(uniteLigne === 'm2')}`} placeholder={uniteLigne === 'ml' ? '—' : 'm²'} />,
                                  uniteLigne === 'm2',
                                ) : <div className="flex items-center gap-0.5">{champSurface(
                                  <Input type="number" step="0.01" value={l.surfaceM2 || ''} onFocus={e => e.target.select()}
                                    onChange={e => saisirSurface(parseFloat(e.target.value) || 0, uniteLigne)}
                                    className={`h-8 text-sm w-full${padSurface(true)}`} placeholder={libelleSurface(uniteLigne)} />,
                                  true,
                                )}
                                  {/* Unité de CETTE ligne : clic = m² ↔ ml (joints au ml sous un sol au m²). */}
                                  <button type="button" onClick={() => changerUniteLigne(l.id)}
                                    title={`Unité de cette ligne : ${libelleSurface(uniteLigne)}${l.uniteSurface ? '' : ' (celle du devis)'} — cliquer pour passer en ${uniteLigne === 'ml' ? 'm²' : 'ml'}`}
                                    className={`h-8 px-1 shrink-0 rounded text-xs hover:bg-muted ${uniteLigne !== uniteSurface ? 'font-semibold text-primary' : 'text-muted-foreground'}`}>
                                    {libelleSurface(uniteLigne)}
                                  </button>
                                </div>,
                                lineaire: champSurface(
                                  <Input type="number" step="0.01" value={uniteLigne === 'ml' ? (l.surfaceM2 || '') : ''} onFocus={e => e.target.select()}
                                    onChange={e => saisirSurface(parseFloat(e.target.value) || 0, 'ml')}
                                    title={uniteLigne === 'm2' ? 'Ligne au m² : saisir un linéaire la passe au mètre linéaire (conso. en kg/ml)' : undefined}
                                    className={`h-8 text-sm w-full${padSurface(uniteLigne === 'ml')}`} placeholder={uniteLigne === 'm2' ? '—' : 'ml'} />,
                                  uniteLigne === 'ml',
                                ),
                                /* Les deux consos se modifient sur toute ligne ; celle de l'autre unité est grisée :
                                   gardée, elle ne compte qu'une fois la ligne passée dans son unité. */
                                consoMl: (
                                  /* Champ texte (InputNombre) : le 0 affiché s'efface pour taper autre chose ;
                                     vidé puis quitté, la ligne reprend la conso de la fiche. */
                                  <InputNombre value={l.consommationMl ?? prod?.consommationMl} onFocus={e => e.target.select()}
                                    onChange={v => appliquerConso(v, undefined, 'ml')} onVide={() => appliquerConso(undefined, undefined, 'ml')}
                                    className={`h-8 text-sm${uniteLigne === 'ml' ? '' : ' text-muted-foreground bg-muted/40'}`}
                                    placeholder={prod?.consommationMl != null ? String(prod.consommationMl) : 'kg/ml'}
                                    title={uniteLigne === 'ml'
                                      ? (prod?.consommationMl == null && l.consommationMl == null ? "Pas de conso. au ml sur la fiche article : la quantité n'est pas calculée" : undefined)
                                      : 'Ligne au m² : cette conso au ml est gardée, elle comptera si la ligne passe au mètre linéaire'} />
                                ),
                                conso: kgCataChantier != null ? (
                                  /* Catalyseur : sa conso est un RÉSULTAT — kg dosés sur la résine consommée
                                     ÷ surface. Lecture seule : la saisir ne changerait ni la quantité ni le coût. */
                                  <Input readOnly className="h-8 text-sm bg-muted/50"
                                    value={surfaceVal > 0 ? String(Math.round(kgCataChantier / surfaceVal * 1000) / 1000).replace('.', ',') : '—'}
                                    title={`Calculée : ${String(kgCataChantier).replace('.', ',')} kg de Catalyst dosés sur la résine consommée au chantier${surfaceVal > 0 ? ` ÷ ${String(surfaceVal).replace('.', ',')} ${uniteLigne === 'ml' ? 'ml' : 'm²'}` : ''}`} />
                                ) : (
                                  <div className="flex items-center gap-0.5">
                                    <InputNombre value={consoCellM2 ? (l.consommation ?? (couvM2 ? (consoPourSurface(prod, l.consommation, 'm2') ?? undefined) : prod?.consommation)) : (l.consommationMl ?? prod?.consommationMl)} onFocus={e => e.target.select()}
                                      onChange={v => appliquerConso(v, undefined, consoCellM2 ? 'm2' : 'ml')}
                                      onVide={() => appliquerConso(undefined, undefined, consoCellM2 ? 'm2' : 'ml')}
                                      title={consoCellM2 && uniteLigne === 'ml' ? 'Ligne au mètre linéaire : cette conso au m² est gardée, elle comptera si la ligne repasse au m²' : l.consoUsage ? `Usage : ${l.consoUsage}` : undefined}
                                      className={`h-8 text-sm${consoCellM2 && uniteLigne === 'ml' ? ' text-muted-foreground bg-muted/40' : ''}`}
                                      placeholder={consoCellM2 ? (couvM2 ? 'm²/m²' : prod?.consommation != null ? String(prod.consommation) : 'kg/m²') : (prod?.consommationMl != null ? String(prod.consommationMl) : 'kg/ml')} />
                                    {consoCellM2 && (prod?.consommations?.length ?? 0) > 0 && (
                                      <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                          <button type="button" title="Choisir une consommation selon l'usage" className="h-8 w-5 shrink-0 rounded text-muted-foreground hover:bg-muted flex items-center justify-center"><ChevronDown className="w-3.5 h-3.5" /></button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end">
                                          {optionsConso.map((o, k) => (
                                            <DropdownMenuItem key={k} title={o.usage || 'Sans usage précisé'} onSelect={() => appliquerConso(o.valeur, o.usage === 'Par défaut' ? undefined : o.usage, 'm2')}>
                                              <span className="font-medium mr-2">{o.valeur}</span><span className="text-muted-foreground">{o.usage || '—'}</span>
                                            </DropdownMenuItem>
                                          ))}
                                        </DropdownMenuContent>
                                      </DropdownMenu>
                                    )}
                                    {/* Conso dosée en % d'autres lignes (pigment à 10 % de la résine). */}
                                    {prod && !estCata && (
                                      <ConsoRelativePopover ligne={l} lignes={lignes} produits={produits}
                                        surfaceGlobaleM2={surfaceGlobaleM2} uniteSurface={uniteSurface} ligneNums={ligneNums}
                                        onChange={r => changerConsoRelative(l.id, r)} />
                                    )}
                                  </div>
                                ),
                                poids: <Input value={prod?.poids ? `${prod.poids}` : '—'} readOnly className="h-8 text-sm bg-muted/50" />,
                                qte: <div className="relative"><Input data-voice="ligne-qte" data-ligne-id={l.id} type="number" value={l.quantite || ''} onFocus={e => e.target.select()} onChange={e => {
                                  updateLigne(l.id, 'quantite', e.target.value === '' ? 0 : parseFloat(e.target.value));
                                  // Catalyseur forcé à la main : le calcul à la température ne le réécrit plus.
                                  if (estCata) updateLigne(l.id, 'catalyseManuelle', true);
                                  // Granulat forcé à la main : il ne suit plus les kits du mortier.
                                  if (l.granulatDe || l.optionDe) updateLigne(l.id, 'qteMode', 'manuel');
                                  // Saisie forcée sur une ligne chiffrée à la surface : on le retient, le besoin chantier des autres lignes en tient compte.
                                  if (hasAutoCalc) setLignes(prev => recalcChantier(prev.map(li => li.id === l.id ? { ...li, qteMode: 'manuel' as const } : li)));
                                }} className="h-8 text-sm" title={hasAutoCalc ? 'Quantité modifiable : la forcer passe la ligne en « Qté manuel » ; cliquer sur le libellé la recalcule.' : undefined} />
                                  {/* En « Qté chantier » : les contenants de CETTE couche, pour la lecture — hors total. */}
                                  {(() => {
                                    const info = contenantsCouche(l, kgReel, couvertureLigne ?? prod?.poids, couvertureLigne ? 'm²' : 'kg');
                                    return info ? <div className="absolute left-0 top-full whitespace-nowrap text-[10px] leading-tight text-muted-foreground" title={TITRE_CONTENANTS_COUCHE}>{info}</div> : null;
                                  })()}
                                </div>,
                                unite: <Input value={l.unite || ''} onChange={e => updateLigne(l.id, 'unite', e.target.value)} className="h-8 text-sm" />,
                                prixht: (
                                  <div>
                                    <Input type="number" step="0.01" value={l.prixUnitaireHT || ''} onFocus={e => e.target.select()} onChange={e => updateLigne(l.id, 'prixUnitaireHT', parseFloat(e.target.value) || 0)} className={classePrixVente} placeholder="0,00" title={margeBasse ? 'Marge inférieure à 30 % (coefficient < 1,43)' : undefined} />
                                    {(() => {
                                      const releves = prod ? veilleParProduit.get(prod.id) : undefined;
                                      const r = releves?.[0];
                                      if (!prod || !r || r.prixHT == null) return null;
                                      const c = comparerAuConcurrent(prod, r.prixHT, r.prixUnite);
                                      return (
                                        <p
                                          className="text-[10px] leading-tight text-muted-foreground truncate"
                                          title={`${r.concurrentNom} — ${r.nom} : ${c.leurTexte}`
                                            + `\nNotre prix (${c.notreSource}) : ${c.notreTexte}`
                                            + (c.ecartPct == null ? `\nÉcart non calculé : ${c.obstacle}` : '')
                                            + (r.clientNom ? `\nRelevé chez ${r.clientNom}` : '')}
                                        >
                                          {r.concurrentNom} {c.leurTexte}
                                          {c.ecartPct != null && (
                                            <span className={c.ecartPct > 0 ? ' text-destructive' : ' text-emerald-600 dark:text-emerald-400'}>
                                              {' '}{c.ecartPct > 0 ? '+' : ''}{c.ecartPct.toFixed(0)} %
                                            </span>
                                          )}
                                        </p>
                                      );
                                    })()}
                                  </div>
                                ),
                                remise: <Input type="number" value={l.remise || ''} onFocus={e => e.target.select()} onChange={e => updateLigne(l.id, 'remise', e.target.value === '' ? 0 : parseFloat(e.target.value))} className="h-8 text-sm" />,
                                netht: (
                                  <div className="flex items-center gap-0.5">
                                    <Input type="number" step="0.01" value={l.prixUnitaireHT > 0 ? Math.round(l.prixUnitaireHT * (1 - l.remise / 100) * 100) / 100 : ''} onFocus={e => e.target.select()} onChange={e => { const net = parseFloat(e.target.value) || 0; const ht = l.remise < 100 ? Math.round(net / (1 - l.remise / 100) * 100) / 100 : net; updateLigne(l.id, 'prixUnitaireHT', ht); }} className={classePrixVente} placeholder="0,00" title={margeBasse ? 'Marge inférieure à 30 % (coefficient < 1,43)' : undefined} />
                                    {prod && (() => {
                                      const figee = lignesFigeesRef.current.has(l.id);
                                      const prixJour = figee ? getPrixLigne(prod, l.quantite || 1, l.variantesChoisies, clients.find(c => c.id === clientId)?.estRevendeur) : l.prixUnitaireHT;
                                      const ecart = Math.abs(prixJour - l.prixUnitaireHT) >= 0.005;
                                      return (
                                        <button type="button" onClick={() => rafraichirPrixLigne(l.id)}
                                          title={figee
                                            ? `Prix figé à l'enregistrement${ecart ? ` — prix du jour : ${formatMontant(prixJour)}` : ' (identique au prix du jour)'}.\nCliquer : prendre le prix du jour et défiger la ligne.`
                                            : 'Ligne non figée : son prix suit la quantité. Cliquer pour recalculer le prix du jour.'}
                                          className={`h-8 w-5 shrink-0 rounded flex items-center justify-center hover:bg-muted ${figee && ecart ? 'text-amber-600' : 'text-muted-foreground'}`}>
                                          <RefreshCw className="w-3.5 h-3.5" />
                                        </button>
                                      );
                                    })()}
                                    {prod && statut !== 'système' && (() => {
                                      const specifique = prixClientDeProduit(clientId, prod);
                                      if (!specifique) return null;
                                      return (
                                        <span className="h-8 shrink-0 flex items-center text-[10px] font-semibold text-primary cursor-help"
                                          title={`Prix spécifique de ce client : ${formatMontant(specifique.prix)} HT (${specifique.numeroOffre ? `appris de ${specifique.numeroOffre}` : 'fiche client → Tarifs'}).`}>
                                          PC
                                        </span>
                                      );
                                    })()}
                                  </div>
                                ),
                                marge: (
                                  <div className="h-8 flex flex-col justify-center text-right leading-tight">
                                    <span className={`text-xs font-medium ${coeffLigne == null ? 'text-muted-foreground' : coeffLigne >= 1.6 ? 'text-emerald-600 dark:text-emerald-400' : coeffLigne >= 1.43 ? 'text-orange-500' : 'text-destructive'}`}>{formatMontant(margeLigne)}</span>
                                    <span className="text-[10px] text-muted-foreground">× {coeffLigne != null ? coeffLigne.toFixed(2) : '—'}</span>
                                  </div>
                                ),
                                total: l.pourMemoire
                                  ? <span className="h-8 flex items-center justify-end gap-1 text-right" title="Pour mémoire : montant indiqué, non compté dans le devis"><span className="rounded bg-amber-500 px-1 text-[10px] font-bold text-white">PM</span><span className="text-sm italic text-muted-foreground line-through decoration-amber-500/70">{formatMontant(t.totalHT)}</span></span>
                                  : <span className="text-sm font-semibold h-8 flex items-center justify-end text-right">{formatMontant(t.totalHT)}</span>,
                              };
                              const labels: Record<TLCKey, string> = { ref: 'Réf.', description: 'Description', surface: uniteLigne === 'ml' && !colLineaire ? 'Linéaire ml' : 'Surface m²', conso: couvertureLigne ? 'Conso. m²' : uniteLigne === 'ml' && !colConsoMl ? 'Conso. kg/ml' : 'Conso. kg/m²', lineaire: 'Linéaire ml', consoMl: 'Conso. kg/ml', poids: 'Poids kg', qte: hasAutoCalc ? (l.qteMode === 'chantier' ? 'Qté chantier' : l.qteMode === 'manuel' ? 'Qté manuel' : 'Qté auto') : 'Qté', unite: 'Unité', prixht: 'Prix HT', remise: 'Rem. %', netht: 'Net HT', marge: 'Marge / Coeff', total: 'Total HT' };
                              const actionsCell = (
                                <div className="flex items-center h-8 gap-0.5">
                                  <label onClick={e => e.stopPropagation()} title="Pour mémoire (PM) : le montant de la ligne s'affiche mais n'est pas compté dans le devis"
                                    className={`flex items-center gap-0.5 rounded px-0.5 text-[10px] font-bold cursor-pointer select-none ${l.pourMemoire ? 'text-amber-600 dark:text-amber-400' : 'text-muted-foreground hover:text-foreground'}`}>
                                    <input type="checkbox" checked={!!l.pourMemoire} onChange={e => updateLigne(l.id, 'pourMemoire', e.target.checked || undefined)} className="w-3 h-3 accent-amber-500 cursor-pointer" />
                                    PM
                                  </label>
                                  <button onClick={() => moveLigne(l.id, 'up')} disabled={i === 0} className="text-muted-foreground hover:text-foreground disabled:opacity-30"><ArrowUp className="w-3.5 h-3.5" /></button>
                                  <button onClick={() => moveLigne(l.id, 'down')} disabled={i === lignes.length - 1} className="text-muted-foreground hover:text-foreground disabled:opacity-30"><ArrowDown className="w-3.5 h-3.5" /></button>
                                  <button onClick={() => duplicateLigne(l.id)} title="Dupliquer" className="text-muted-foreground hover:text-foreground"><Copy className="w-3.5 h-3.5" /></button>
                                  <button onClick={() => removeLigne(l.id)} className="text-destructive hover:text-destructive/80"><Trash2 className="w-3.5 h-3.5" /></button>
                                </div>
                              );
                              const colVisible = (c: typeof TABLE_LIGNE_COLS[number]) => (!c.optional || visibleLigneCols.has(c.optional)) && (canAchat || c.optional !== 'marge');

                              // ── Mode TABLEAU : colonnes redimensionnables + déplaçables, une seule ligne ──
                              if (lignesView === 'tableau') {
                                return (
                                  <div className="flex items-center gap-1 flex-nowrap">
                                    <input type="checkbox" checked={selectedLignes.has(l.id)} onChange={() => toggleLigneSelection(l.id)} onClick={e => e.stopPropagation()} title="Sélectionner pour déplacer en groupe" className="w-4 shrink-0 rounded border-input accent-primary cursor-pointer" />
                                    <GripVertical className="w-3.5 h-3.5 text-muted-foreground/40 shrink-0" />
                                    <span className="text-xs font-medium text-muted-foreground shrink-0 w-6">#{ligneNums[l.id]}</span>
                                    {ligneTableCols.ordered(TABLE_LIGNE_COLS, k => colVisible(TABLE_LIGNE_COLS.find(c => c.key === k)!)).map(c => (
                                      <div key={c.key} style={ligneTableCols.widthStyle(c.key)} className={`shrink-0 ${c.align === 'right' ? 'text-right' : ''}`}>
                                        {cell[c.key]}
                                      </div>
                                    ))}
                                    <div className="shrink-0 w-[108px] flex justify-end">{actionsCell}</div>
                                  </div>
                                );
                              }

                              // ── Mode CARTES : libellés par cellule, retour à la ligne ──
                              return (
                                <div className="flex items-end gap-1 flex-wrap">
                                  <input type="checkbox" checked={selectedLignes.has(l.id)} onChange={() => toggleLigneSelection(l.id)} onClick={e => e.stopPropagation()} title="Sélectionner pour déplacer en groupe" className="mb-2 shrink-0 rounded border-input accent-primary cursor-pointer" />
                                  <GripVertical className="w-3.5 h-3.5 text-muted-foreground/40 mb-2 shrink-0" />
                                  <span className="text-xs font-medium text-muted-foreground mb-2 shrink-0 w-6">#{ligneNums[l.id]}</span>
                                  <div className="w-48 shrink-0"><Label className="text-xs">Réf.</Label>{cell.ref}</div>
                                  <div className="flex-1 min-w-[120px]"><Label className="text-xs">Description</Label>{cell.description}</div>
                                  {variantEls}
                                  {temperatureEl}
                                  {epaisseurEl}
                                  {TABLE_LIGNE_COLS.filter(c => c.key !== 'ref' && c.key !== 'description' && c.key !== 'total' && colVisible(c)).map(c => (
                                    <div key={c.key} style={{ width: (c.key === 'conso' && (colConsoMl || uniteLigne !== 'ml') && (prod?.consommations?.length ?? 0) > 0 ? c.width + 24 : c.key === 'surface' && !colLineaire ? c.width + 28 : c.width)
                                      /* Place du bouton « surface totale », réservée sur toutes les lignes pour que les colonnes restent alignées. */
                                      + ((c.key === 'surface' || c.key === 'lineaire') && surfaceGlobaleM2 > 0 ? 20 : 0) }} className="shrink-0">
                                      {c.key === 'qte' && estCata ? (
                                        <button type="button" onClick={() => updateLigne(l.id, 'catalyseManuelle', undefined)}
                                          className="text-xs font-medium text-primary hover:underline text-left"
                                          title="Quantité calculée d'après la résine du devis et la température. La saisir à la main la fige ; cliquer ici la recalcule.">
                                          {l.catalyseManuelle ? 'Qté manuel' : 'Qté auto'}
                                        </button>
                                      ) : c.key === 'qte' && hasAutoCalc ? (
                                        <button type="button" onClick={() => basculerQteAuto(l.id)} className="text-xs font-medium text-primary hover:underline text-left"
                                          title="Clic : recalcule à la surface de la ligne. Re-clic : au besoin cumulé du chantier (0 si l'article est déjà porté par une autre ligne).">
                                          {labels[c.key]}
                                        </button>
                                      ) : <Label className="text-xs">{labels[c.key]}</Label>}
                                      {cell[c.key]}
                                    </div>
                                  ))}
                                  <div className="shrink-0 flex flex-col items-end">
                                    <Label className="text-xs">Total HT</Label>
                                    <div className="flex items-center h-8 gap-0.5">
                                      {l.pourMemoire
                                        ? <span className="w-24 flex items-center justify-end gap-1 text-right" title="Pour mémoire : montant indiqué, non compté dans le devis"><span className="rounded bg-amber-500 px-1 text-[10px] font-bold text-white">PM</span><span className="text-sm italic text-muted-foreground line-through decoration-amber-500/70">{formatMontant(t.totalHT)}</span></span>
                                        : <span className="text-sm font-semibold w-24 text-right">{formatMontant(t.totalHT)}</span>}
                                      {actionsCell}
                                    </div>
                                  </div>
                                </div>
                              );
                            })()}
                            {/* Variantes en sous-ligne (mode tableau) */}
                            {lignesView === 'tableau' && (variantEls || temperatureEl || epaisseurEl) && (
                              <div className="mt-1 pl-10 flex flex-wrap items-end gap-1">{variantEls}{temperatureEl}{epaisseurEl}</div>
                            )}
                            {/* Note */}
                            <div className="mt-1 pl-9">
                              <NoteEditable
                                id={`note-${l.id}`}
                                value={l.note || ''}
                                onChange={v => updateLigne(l.id, 'note', v || undefined)}
                                onPaste={e => handleLigneNotePaste(l.id, e)}
                                placeholder="Note (optionnelle)… Ctrl+V pour coller une image"
                              />
                              {(lineImages[l.id] || []).length > 0 && (
                                <div className="flex flex-wrap gap-1.5 mt-1">
                                  {(lineImages[l.id] || []).map((img, i) => (
                                    <div key={i} className="relative group/img">
                                      <img src={img.url} alt={img.name} className="h-14 w-auto rounded border border-border object-cover cursor-pointer" onClick={() => setZoomImage(img.url)} />
                                      <button
                                        type="button"
                                        onClick={() => setLineImages(prev => ({ ...prev, [l.id]: prev[l.id].filter((_, j) => j !== i) }))}
                                        className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-destructive text-white text-[10px] flex items-center justify-center opacity-0 group-hover/img:opacity-100 transition-opacity"
                                      >×</button>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                            {/* Détail de la variante composée, déplié */}
                            {compoLigne && l.detailCompo && prod && (
                              <DetailCompoLigne
                                variante={compoLigne}
                                quantiteLigne={l.quantite}
                                variantesChoisies={l.variantesChoisies}
                                resoudre={resoudrePrixComposant(clients.find(c => c.id === clientId)?.estRevendeur)}
                                trouver={id => produitParId(produits, id)}
                                produits={produits}
                                canAchat={canAchat}
                                detailMasque={!!l.detailMasque}
                                onAfficherDetail={() => updateLigne(l.id, 'detailMasque', undefined)}
                                onChange={vc => {
                                  const client = clients.find(c => c.id === clientId);
                                  // Un seul calcul : celui de toutes les relectures de prix (getPrixLigne).
                                  setLignes(prev => prev.map(li => li.id !== l.id ? li : {
                                    ...li,
                                    variantesChoisies: vc,
                                    prixUnitaireHT: getPrixLigne(prod, li.quantite, vc, client?.estRevendeur),
                                    description: intituleCompo(li, prod, compoLigne, vc),
                                  }));
                                }}
                              />
                            )}
                            {/* Infos marges, stock Odoo, teinte */}
                            {((canAchat && (tauxMarque !== null || coeff !== null)) || prixKg !== null || kgReel !== null || !!prod || teintesLigne.length > 0 || !!l.granulatDe || !!l.optionDe) && (
                              <div className="flex items-center gap-3 text-xs text-muted-foreground mt-0.5 pl-9 flex-wrap">
                                {/* Mortier dosé : le mélange de l'épaisseur, et ses granulats à cocher. */}
                                {dosage && (!l.epaisseurMm ? (
                                  <span className="text-amber-600">{dosage.paliers.length ? 'Épaisseur à saisir : la conso du kit et les granulats en dépendent (tableau de la fiche)' : 'Épaisseur à saisir : la conso en dépend (kg/m² par mm)'}</span>
                                ) : !calcDosage ? (
                                  <span className="text-amber-600">
                                    {!(prod?.poids && prod.poids > 0)
                                      ? 'Poids du kit absent de la fiche article : conso non calculée — à vérifier'
                                      : `${String(l.epaisseurMm).replace('.', ',')} mm : sous l'épaisseur minimale de la fiche (${epaisseurMinimale(dosage)} mm)`}
                                  </span>
                                ) : (
                                  <>
                                    <span className="font-medium text-foreground"
                                      title={`${String(dosage.kgM2ParMm).replace('.', ',')} kg/m²/mm${ratioLigne ? ` (ratio ${ratioLigne.libelle})` : ''} × ${String(l.epaisseurMm).replace('.', ',')} mm = ${String(calcDosage.kgM2Melange).replace('.', ',')} kg/m²${dosage.paliers.length ? ` de mélange, dont la part du kit (${prod?.poids} kg sur ${(prod?.poids ?? 0) + calcDosage.palier.ajouts.reduce((s, x) => s + x.kgParKit, 0)} kg)` : ''}${dosage.source ? `
${dosage.source}` : ''}`}>
                                      {dosage.paliers.length
                                        ? <>Mélange {calcDosage.palier.epaisseurMinMm} mm : {String(calcDosage.consoKitKgM2).replace('.', ',')} kg/m² de kit</>
                                        : <>{String(dosage.kgM2ParMm).replace('.', ',')} kg/m²/mm{ratioLigne ? ` (ratio ${ratioLigne.libelle})` : ''} × {String(l.epaisseurMm).replace('.', ',')} mm = {String(calcDosage.consoKitKgM2).replace('.', ',')} kg/m²</>}
                                      {l.consommation != null && Math.abs(l.consommation - calcDosage.consoKitKgM2) > 0.001 && (
                                        <span className="text-orange-500 font-normal"> (conso. de la ligne retouchée : {String(l.consommation).replace('.', ',')})</span>
                                      )}
                                    </span>
                                    {calcDosage.ajouts.length === 0 && dosage.paliers.length > 0 && <span>kit seul, sans granulat</span>}
                                    {[...calcDosage.ajouts, ...chargeLigne].map(a => {
                                      const present = lignes.some(x => x.granulatDe?.ligneId === l.id && x.granulatDe.libelle === a.libelle);
                                      return (
                                        <label key={a.libelle} className="inline-flex items-center gap-1 cursor-pointer"
                                          title={present ? 'Décocher : la ligne du granulat sort du devis' : 'Cocher : ajoute la ligne du granulat sous le mortier'}>
                                          <input type="checkbox" checked={present} onChange={e => basculerGranulat(l.id, a, e.target.checked)} className="rounded" />
                                          <span className={present ? 'text-foreground' : ''}>{a.ratio ? `Charge ${a.ratio} : ${a.libelle}` : a.libelle}</span>
                                          <span className="tabular-nums">{String(a.kgParKit).replace('.', ',')} kg/kit × {l.quantite || 0} = {String(kgGranulat(l.quantite, a.kgParKit)).replace('.', ',')} kg</span>
                                        </label>
                                      );
                                    })}
                                  </>
                                ))}
                                {dosage && prod?.dosageEpaisseur?.charge && ratioLigne && !chargeLigne.length && (
                                  <span className="text-amber-600">
                                    {!(prod.poids && prod.poids > 0) ? 'Poids du kit absent de la fiche : charge du ratio non calculée' : `Ratio « ${ratioLigne.libelle} » illisible (attendu 1:5) : pas de charge`}
                                  </span>
                                )}
                                {l.granulatDe && (() => {
                                  const parent = lignes.find(x => x.id === l.granulatDe!.ligneId);
                                  const a = ajoutDeGranulat(lignes, l);
                                  return (
                                    <>
                                      {!parent || !a ? (
                                        <span className="text-amber-600">Granulat d'un mortier absent ou hors de son mélange : quantité à vérifier</span>
                                      ) : l.qteMode === 'manuel' ? (
                                        <button type="button" onClick={() => updateLigne(l.id, 'qteMode', undefined)} className="text-orange-500 hover:underline"
                                          title="Cliquer pour revenir au calcul : kits du produit × dosage par kit">
                                          Quantité forcée à la main — recalculer ({String(kgGranulat(parent.quantite, a.kgParKit)).replace('.', ',')} kg)
                                        </button>
                                      ) : (
                                        <span>
                                          Suit les kits de la ligne #{ligneNums[parent.id]} : {parent.quantite || 0} × {String(a.kgParKit).replace('.', ',')} kg
                                          {/* La conso se déduit de celle du kit (consoGranulat) : charge 1:5 = 5 × la conso du produit. */}
                                          {l.consommation != null && parent.consommation != null && (
                                            <span title="Conso du kit × kg de charge par kit ÷ poids du kit : la quantité suit les kits gâchés entiers, d'où l'écart avec surface × conso">
                                              {' · conso '}{String(l.consommation).replace('.', ',')} kg/m² ({String(parent.consommation).replace('.', ',')} kg/m² × {String(a.kgParKit).replace('.', ',')} ÷ {String(produitParId(produits, parent.produitId!)?.poids ?? '').replace('.', ',')} kg)
                                            </span>
                                          )}
                                        </span>
                                      )}
                                      {!l.produitId && !(l.prixUnitaireHT > 0) && (
                                        <span className="text-amber-600">Pas d'article au catalogue : prix à saisir</span>
                                      )}
                                    </>
                                  );
                                })()}
                                {l.optionDe && (() => {
                                  const parent = lignes.find(x => x.id === l.optionDe!.ligneId);
                                  if (!parent) return null;
                                  const parKit = quantitePourTeinte(l.optionDe.quantite, l.optionDe.quantitesParTeinte, l.variantesChoisies);
                                  const calcul = quantiteOption(l.optionDe, l.variantesChoisies, parent.quantite);
                                  const n = (x: number) => String(x).replace('.', ',');
                                  return l.qteMode === 'manuel' ? (
                                    <button type="button" onClick={() => updateLigne(l.id, 'qteMode', undefined)} className="text-orange-500 hover:underline"
                                      title="Cliquer pour revenir au calcul de l'option (par kit, selon la teinte)">
                                      Quantité forcée à la main — recalculer ({n(calcul)} {l.unite})
                                    </button>
                                  ) : l.optionDe.parUnite ? (
                                    <span>Option de la ligne #{ligneNums[parent.id]} : {parent.quantite || 0} × {n(parKit)} {l.unite}{parKit !== l.optionDe.quantite ? ' (quantité de la teinte)' : ''}</span>
                                  ) : (
                                    <span>Option de la ligne #{ligneNums[parent.id]} : {n(parKit)} {l.unite}{parKit !== l.optionDe.quantite ? ' (quantité de la teinte)' : ''}</span>
                                  );
                                })()}
                                {compoLigne && (
                                  <button type="button" onClick={() => updateLigne(l.id, 'detailCompo', l.detailCompo ? undefined : true)}
                                    className="inline-flex items-center gap-0.5 font-medium text-primary hover:underline"
                                    title={l.detailCompo
                                      ? 'Replier : le devis montre l\'ensemble sur une seule ligne'
                                      : 'Déplier : chaque composant avec son prix de vente, son poids, son prix d\'achat — et le devis le détaille aussi'}>
                                    {l.detailCompo ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                                    Détail ({composantsPersonnalises(l.variantesChoisies)?.length ?? compoLigne.composants.length})
                                    {composantsPersonnalises(l.variantesChoisies)
                                      ? <span className="text-orange-500 font-normal">· composition propre</span>
                                      : Object.keys(prixForces(l.variantesChoisies)).length > 0 && <span className="text-orange-500 font-normal">· prix forcés</span>}
                                  </button>
                                )}
                                {/* L'œil : le détail sur le devis et le PDF. Ouvert d'office dès que la
                                    ligne est dépliée ou que sa composition a été modifiée. */}
                                {compoLigne && (l.detailCompo || !!composantsPersonnalises(l.variantesChoisies)) && (
                                  <button type="button" onClick={() => updateLigne(l.id, 'detailMasque', l.detailMasque ? undefined : true)}
                                    className={`inline-flex items-center gap-1 hover:underline ${l.detailMasque ? 'text-muted-foreground' : 'text-primary'}`}
                                    title={l.detailMasque ? 'Détail masqué sur le devis et le PDF — cliquer pour l\'afficher' : 'Détail visible sur le devis et le PDF — cliquer pour le masquer'}>
                                    {l.detailMasque ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                    {l.detailMasque ? 'masqué sur le devis' : 'visible sur le devis'}
                                  </button>
                                )}
                                {teintesLigne.map((t, k) => teinteEdit === `${l.id}:${t.cle}` ? (
                                  <input key={`teinte-${k}`} autoFocus type="text" inputMode="numeric" placeholder="RAL (ex. 7042)"
                                    className="h-6 w-32 rounded border border-input bg-background px-1.5 text-xs text-foreground"
                                    onKeyDown={e => { if (e.key === 'Enter') changerTeinte(t.cle, e.currentTarget.value); else if (e.key === 'Escape') setTeinteEdit(null); }}
                                    onBlur={e => { if (e.currentTarget.value.trim()) changerTeinte(t.cle, e.currentTarget.value); else setTeinteEdit(null); }} />
                                ) : (
                                  <button key={`teinte-${k}`} type="button" onClick={() => setTeinteEdit(`${l.id}:${t.cle}`)}
                                    title="Cliquer pour changer le RAL"
                                    className="inline-flex items-center gap-1 font-medium text-foreground hover:underline cursor-pointer">
                                    {t.hex && <span className="inline-block w-3 h-3 rounded-sm border border-black/20" style={{ backgroundColor: t.hex }} />}
                                    {t.texte}
                                    <Pencil className="w-3 h-3 opacity-50" />
                                  </button>
                                ))}
                                {(() => {
                                  const dimT = dimensionTeinte(prod);
                                  const d = dimT ? delaiDeTeinte(prod, l.variantesChoisies?.[dimT.id]) : undefined;
                                  if (!d) return null;
                                  return (
                                    <span className={d.tier === 2 ? 'text-amber-600' : 'text-muted-foreground'}>
                                      Tier {d.tier} : {d.delai}{d.tier === 2 ? ` (minimum ${d.minimum})` : ''}
                                    </span>
                                  );
                                })()}
                                {/* Le calcul du catalyseur, en clair — et ce qu'il n'a pas su compter. */}
                                {estCata && tempCata == null && (
                                  <span className="text-amber-600">Catalyse à {tempSaisie} °C : sous 0 °C, hors du tableau ISOFLOOR — quantité à vérifier</span>
                                )}
                                {calcCata && (() => {
                                  const kgResine = Math.round(calcCata.resines.reduce((s, r) => s + r.kg, 0) * 100) / 100;
                                  const detail = calcCata.resines.map(r =>
                                    `${r.origine} : ${Math.round(r.kg * 100) / 100} kg ${LIBELLE_FAMILLE[r.famille]} à ${String(r.pct).replace('.', ',')} %`
                                    + (r.famille !== '405' && r.point !== tempSaisie ? ` (point ${r.point} °C de sa fiche, le plus prudent)` : '')).join('\n');
                                  const arrondiPoint = calcCata.resines.some(r => r.famille !== '405' && r.point !== tempSaisie);
                                  const libT = `${String(tempSaisie).replace('.', ',')} °C${arrondiPoint ? ' (dosé au point le plus froid de chaque fiche)' : ''}`;
                                  return (
                                    <>
                                      <span className="font-medium text-foreground" title={detail || undefined}>
                                        {calcCata.resines.length === 0
                                          ? `Catalyse à ${libT} : aucune résine Flowfast comptée`
                                          : `Catalyse à ${libT} : ${String(kgResine).replace('.', ',')} kg de résine → ${String(calcCata.kgCatalyseur).replace('.', ',')} kg`
                                            /* La répartition entre conditionnements : sacs d'abord, doses ensuite. */
                                            + (repartCata?.contenants.length
                                              ? ' → ' + repartCata.contenants
                                                  .slice().sort((a, b) => b.kg - a.kg)
                                                  .map(c => `${repartCata.quantites[c.id] ?? 0} × ${c.kg >= 1 ? `${String(c.kg).replace('.', ',')} kg` : `${Math.round(c.kg * 1000)} g`}`)
                                                  .join(' + ')
                                              : '')}
                                        {l.catalyseManuelle && (
                                          <span className="text-orange-500"> (quantité de cette ligne forcée à la main : les autres conditionnements complètent)</span>
                                        )}
                                      </span>
                                      {repartCata?.sansContenance.length ? (
                                        <span className="text-amber-600">Contenance illisible, non répartie : {repartCata.sansContenance.join(', ')}</span>
                                      ) : null}
                                      {/* Le calcul RÉSINE PAR RÉSINE, en clair : kg de résine × % de sa fiche.
                                          Regroupé par famille et dosage — deux seaux de 319 font une ligne. */}
                                      {calcCata.resines.length > 0 && (
                                        <span className="basis-full flex flex-wrap gap-x-4 gap-y-0.5 pl-1">
                                          {Object.values(calcCata.resines.reduce<Record<string, { famille: typeof calcCata.resines[number]['famille']; pct: number; point: number; kg: number }>>((acc, r) => {
                                            const k = `${r.famille}|${r.pct}`;
                                            acc[k] = acc[k] ? { ...acc[k], kg: acc[k].kg + r.kg } : { famille: r.famille, pct: r.pct, point: r.point, kg: r.kg };
                                            return acc;
                                          }, {})).map(g => (
                                            <span key={`${g.famille}-${g.pct}`} className="tabular-nums">
                                              {LIBELLE_FAMILLE[g.famille]} : {String(Math.round(g.kg * 100) / 100).replace('.', ',')} kg × {String(g.pct).replace('.', ',')} %
                                              {' '}= <span className="text-foreground font-medium">{String(Math.round(g.kg * g.pct) / 100).replace('.', ',')} kg</span>
                                              {g.famille !== '405' && g.point !== tempSaisie && <span className="text-muted-foreground/70"> (fiche à {g.point} °C)</span>}
                                            </span>
                                          ))}
                                        </span>
                                      )}
                                      {calcCata.aVerifier.length > 0 && (
                                        <span className="text-amber-600" title={calcCata.aVerifier.join('\n')}>
                                          À vérifier, non compté : {calcCata.aVerifier.join(', ')}
                                        </span>
                                      )}
                                    </>
                                  );
                                })()}
                                {/* Stock Odoo : jamais deviné. Sans lecture, on le dit. */}
                                {prod && (prod.stockOdoo == null ? (
                                  <span className="text-muted-foreground/70" title={`Aucun stock Odoo connu pour « ${prod.referenceOdoo || prod.reference} » : la référence diffère peut-être chez Odoo (champ « Référence Odoo » de la fiche article).`}>
                                    Stock Odoo : inconnu
                                  </span>
                                ) : (
                                  <span
                                    className={`font-medium ${prod.stockOdoo >= l.quantite && prod.stockOdoo > 0 ? 'text-emerald-600 dark:text-emerald-400' : prod.stockOdoo > 0 ? 'text-orange-500' : 'text-destructive'}`}
                                    title={prod.stockOdooMaj ? `Lu chez Odoo le ${new Date(prod.stockOdooMaj).toLocaleString('fr-FR')}` : undefined}>
                                    Stock Odoo : {prod.stockOdoo} dispo
                                    {prod.stockOdooPrevu != null && prod.stockOdooPrevu !== prod.stockOdoo && <span className="font-normal text-muted-foreground"> · {prod.stockOdooPrevu} prévu</span>}
                                  </span>
                                ))}
                                {canAchat && tauxMarque !== null && <span className={tauxMarque < 0 ? 'text-destructive font-medium' : 'text-emerald-600 dark:text-emerald-400 font-medium'}>Marge: {tauxMarque.toFixed(1)}%</span>}
                                {canAchat && coeff !== null && <span>Coeff: {coeff.toFixed(2)}</span>}
                                {prixKg !== null && <span>{formatMontant(prixKg)}/kg</span>}
                                {/* Conso dosée en % d'autres lignes : le calcul, en clair. */}
                                {l.consoRelative && (() => {
                                  const c = calculerConsoRelative(lignes, l.id, produits, surfaceGlobaleM2, uniteSurface);
                                  if (!c) return null;
                                  const n = (x: number) => String(Math.round(x * 100) / 100).replace('.', ',');
                                  const retenues = c.sources.filter(s => s.retenue);
                                  return retenues.length === 0 ? (
                                    <span className="text-amber-600">Dosé {l.consoRelative!.mode === 'coef' ? '' : 'à '}{libelleDosage(l.consoRelative!)} : aucune ligne cochée — quantité à 0 (bouton % de la conso)</span>
                                  ) : (
                                    <span className="font-medium text-foreground"
                                      title={retenues.map(s => `#${ligneNums[s.ligne.id] ?? '?'} ${noteEnTexte(s.ligne.description)} : ${n(s.kg)} kg`).join('\n')}>
                                      {/* « Dosé à 10 % de 50 kg (#3) = 5 kg » ou « Dosé : 50 kg (#3) × 0,5 = 25 kg ». */}
                                      {l.consoRelative!.mode === 'coef'
                                        ? <>Dosé : {n(c.kgSources)} kg ({retenues.map(s => `#${ligneNums[s.ligne.id] ?? '?'}`).join(' + ')}) {libelleDosage(l.consoRelative!)} = {n(c.kg)} kg</>
                                        : <>Dosé à {libelleDosage(l.consoRelative!)} de {n(c.kgSources)} kg ({retenues.map(s => `#${ligneNums[s.ligne.id] ?? '?'}`).join(' + ')}) = {n(c.kg)} kg</>}
                                      {l.qteMode === 'manuel' && <span className="text-orange-500 font-normal"> (quantité forcée à la main)</span>}
                                    </span>
                                  );
                                })()}
                                {kgChantierLigne !== null && (() => {
                                  const kgReel = kgChantierLigne;
                                  const poidsConditionne = couvertureLigne ? Math.round(l.quantite * couvertureLigne * 100) / 100 : prod?.poids ? Math.round(l.quantite * prod.poids * 100) / 100 : null;
                                  const uniteChantier = couvertureLigne ? 'm²' : 'kg';
                                  const coutLigneChantier = coutChantierLigne(l, produits, surfaceGlobaleM2, uniteSurface, lignes);
                                  return (
                                    <span className="italic">
                                      ↳ {kgReel} {uniteChantier} chantier{l.consoUsage ? <span className="not-italic"> ({l.consoUsage})</span> : null}
                                      {coutLigneChantier > 0 && <span className="not-italic font-medium" title="Coût chantier de la ligne : matière consommée (surface × conso) au prix net HT"> ({formatMontant(coutLigneChantier)})</span>}
                                      {poidsConditionne != null && poidsConditionne !== kgReel && (
                                        <span className="text-muted-foreground/70"> · {poidsConditionne} {uniteChantier} cond.</span>
                                      )}
                                    </span>
                                  );
                                })()}
                              </div>
                            )}
                        </>
                      </div>
                    );

                    return card;
                  });
                })()}
              </div>
              </div>
            </div>

            {/* BRIDES — UNE PAR RAIL.
                Le nombre de rails se lit dans la table du catalogue, famille
                par famille et taille par taille : il ne se déduit ni de la
                surface ni du nombre de mâts. Une ligne dont la famille ou la
                cote manque à la table est SIGNALÉE, jamais devinée — un rail
                en trop se facture au client, un rail en moins manque sur le
                chantier, et ni l'un ni l'autre ne se voit sur un total muet. */}
            {(() => {
              const comptage = compterBrides(
                lignes
                  .filter(l => l.type !== 'groupe' && l.type !== 'soustotal' && l.type !== 'texte')
                  .map(l => {
                    const p = l.produitId ? produitParId(produits, l.produitId) : undefined;
                    return {
                      texte: `${p?.reference || ''} ${p ? designationProduit(p) : ''} ${l.description || ''}`,
                      quantite: l.quantite,
                    };
                  }),
              );
              if (!comptage.brides && comptage.aVerifier.length === 0) return null;

              return (
                <div className="border border-border rounded-lg p-3 space-y-2 bg-muted/30">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold">Brides</p>
                    <p className="text-sm">
                      <span className="font-semibold">{comptage.brides}</span>
                      <span className="text-muted-foreground"> — une par rail</span>
                    </p>
                  </div>

                  {comptage.lignes.length > 0 && (
                    <div className="space-y-0.5 text-[11px] text-muted-foreground">
                      {comptage.lignes.map((b, i) => (
                        <div key={i} className="flex gap-2">
                          <span className="flex-1 truncate" title={b.texte}>
                            {b.famille}{b.cote !== '—' ? ` ${b.cote}` : ''} — {b.quantite} × {b.railsUnitaires} rail{b.railsUnitaires > 1 ? 's' : ''}
                          </span>
                          <span className="font-medium text-foreground">{b.brides}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {comptage.aVerifier.length > 0 && (
                    <div className="space-y-0.5 border-t border-border pt-1.5 text-[11px] text-warning">
                      <p className="font-medium">
                        À vérifier — {comptage.aVerifier.length} ligne(s) hors table, non comptée(s) :
                      </p>
                      {comptage.aVerifier.map((v, i) => (
                        <div key={i} className="truncate" title={v.texte}>
                          {v.famille}{v.cote ? ` ${v.cote}` : ''} — {v.raison}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Ce que le commercial a corrigé dans la proposition de l'analyse. */}
            {(() => {
              const courant = editingId ? devis.find(d => d.id === editingId) : undefined;
              if (!courant?.chiffrageAnalyse) return null;
              return (
                <CorrectionsAgentEncart
                  chiffrage={courant.chiffrageAnalyse}
                  lignes={lignes}
                  produits={produits}
                  numero={courant.numero}
                  client={clients.find(c => c.id === clientId)?.nom}
                />
              );
            })()}

            {/* Frais de port */}
            <div className="border border-border rounded-lg p-3 space-y-2 bg-muted/30">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold">Frais de port</p>
                <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                  <input type="checkbox" checked={fraisPortAuto} onChange={e => setFraisPortAuto(e.target.checked)} className="rounded" />
                  Auto (selon poids)
                </label>
              </div>
              {fraisPortAuto && (
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setTransporteur('standard')}
                    className={`px-3 py-1 rounded text-xs font-medium transition-colors ${transporteur === 'standard' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-muted/80'}`}
                  >
                    Standard
                  </button>
                  {Object.entries(BAREMES_TRANSPORT).map(([key, { label }]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => { setTransporteur(key as TransporteurType); setCoeffTransport(BAREMES_TRANSPORT[key as Exclude<TransporteurType, 'standard'>].coeffDefaut); setCoeffExpress(BAREMES_TRANSPORT[key as Exclude<TransporteurType, 'standard'>].coeffExpressDefaut); }}
                      className={`px-3 py-1 rounded text-xs font-medium transition-colors ${transporteur === key ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-muted/80'}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
              {fraisPortAuto && transporteur !== 'standard' && (
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input type="checkbox" checked={expressJ1} onChange={e => setExpressJ1(e.target.checked)} className="rounded" />
                    <span className="text-xs font-medium">Express J+1</span>
                  </label>
                  {expressJ1 && (
                    <div className="flex items-center gap-1.5">
                      <Label className="text-[10px] whitespace-nowrap">Coeff. Express</Label>
                      <Input type="number" step="0.1" min="1" value={coeffExpress} onChange={e => setCoeffExpress(parseFloat(e.target.value) || 1)} className="h-6 text-xs w-16" />
                    </div>
                  )}
                </div>
              )}
              {fraisPortAuto && (() => {
                const poidsTotal = lignes.reduce((acc, l) => {
                  if (l.pourMemoire) return acc;
                  const prod = l.produitId ? produitParId(produits, l.produitId) : null;
                  return acc + poidsDeLaFiche(prod) * l.quantite;
                }, 0);

                if (transporteur !== 'standard' && BAREMES_TRANSPORT[transporteur]) {
                  const config = BAREMES_TRANSPORT[transporteur];
                  const { prix, palier } = calculerFraisPortBareme(config.bareme, poidsTotal);
                  const coeffTotal = expressJ1 ? coeffTransport * coeffExpress : coeffTransport;
                  return (
                    <div className="text-xs text-muted-foreground space-y-1">
                      <p>Poids total : <span className="font-medium">{poidsTotal.toFixed(2)} kg</span> · Palier {config.label} : {palier}</p>
                      {prix !== null && <p>Tarif brut : {formatMontant(prix)} × {coeffTransport}{expressJ1 ? ` × ${coeffExpress} (express)` : ''} = <span className="font-medium">{formatMontant(prix * coeffTotal)}</span></p>}
                      {prix === null && <p className="text-amber-600 dark:text-amber-400 font-medium">⚠ Hors barème {config.label} : tarif sur devis</p>}
                      <div className="flex items-center gap-2 pt-0.5">
                        <Label className="text-xs whitespace-nowrap">Coeff. {config.label}</Label>
                        <Input type="number" step="0.1" min="0.1" value={coeffTransport} onChange={e => setCoeffTransport(parseFloat(e.target.value) || 1)} className="h-7 text-xs w-20" />
                      </div>
                    </div>
                  );
                }

                const hasGranulat = lignes.some(l => {
                  const prod = l.produitId ? produitParId(produits, l.produitId) : null;
                  return prod?.categorie?.toLowerCase().includes('granulat');
                });
                const port = calculerFraisPort(poidsTotal, hasGranulat);
                /* Franco au MONTANT : en port automatique, un total HT de lignes ≥ au seuil offre le port,
                   quel que soit le poids (DEV-2026-162 : 6 811,50 € pour 730 kg → champ vide). */
                const seuilFranco = getStandardBareme().seuilFranco;
                const totalLignesFranco = calculerTotalDevis(lignes, 0, 0).totalHT;
                const francoMontant = fraisPortAuto && totalLignesFranco >= seuilFranco;
                return (
                  <div className="text-xs text-muted-foreground space-y-0.5">
                    <p>Poids total : <span className="font-medium">{poidsTotal.toFixed(2)} kg</span></p>
                    {port === null && <p className="text-amber-600 dark:text-amber-400 font-medium">⚠ &gt;2000 kg avec granulat : tarif hors catégorie</p>}
                    {port === 0 && poidsTotal > 2000 && <p className="text-emerald-600 dark:text-emerald-400 font-medium">Franco de port (&gt;2000 kg)</p>}
                    {francoMontant && <p className="text-emerald-600 dark:text-emerald-400 font-medium">Franco de port : total HT des lignes {formatMontant(totalLignesFranco)} ≥ {formatMontant(seuilFranco)}{port ? ` (au poids : ${formatMontant(port)})` : ''}</p>}
                    <p className="text-[10px]">0-25 kg: 49€ · 26-100 kg: 85€ · 101-700 kg: 178€ · 701-2000 kg: 230€ · &gt;2000 kg: franco · franco dès {formatMontant(seuilFranco)} HT de lignes</p>
                  </div>
                );
              })()}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">Montant HT</Label>
                  <Input type="number" step="0.01" value={fraisPortHT || ''} onChange={e => { setFraisPortAuto(false); setFraisPortHT(e.target.value === '' ? 0 : parseFloat(e.target.value)); }} className="h-8 text-sm" />
                </div>
                <div>
                  <Label className="text-xs">TVA %</Label>
                  <Input type="number" value={fraisPortTVA} onChange={e => setFraisPortTVA(parseFloat(e.target.value) || 20)} className="h-8 text-sm" />
                </div>
              </div>
            </div>

            {/* Totals */}
            {(() => {
              const poidsTotal = lignes.reduce((acc, l) => {
                if (l.pourMemoire) return acc;
                const prod = l.produitId ? produitParId(produits, l.produitId) : null;
                return acc + poidsDeLaFiche(prod) * l.quantite;
              }, 0);
              // Identique au comparatif : prixAchatLigne (override manuel) prioritaire, sinon palier ; pas de remise sur l'achat
              const totalAchat = lignes.reduce((acc, l) => {
                if ((l.type && l.type !== 'ligne') || l.pourMemoire) return acc;
                const prod = l.produitId ? produitParId(produits, l.produitId) : null;
                const puAchat = l.prixAchatLigne != null ? l.prixAchatLigne : (prod ? getPrixPourQuantite(prod, l.quantite).prixAchat : 0);
                return acc + puAchat * l.quantite + forfaitCommandeLigne(l, lignes, id => produitParId(produits, id));
              }, 0);
              // Inclure transport dans le total achat pour marge/coeff cohérents avec comparatif
              // Même règle que l'onglet comparatif : barème du transporteur, ou tarif standard refacturé au coûtant ;
              // `portAchatManuel` (partagé avec le comparatif) l'emporte.
              const portAchatCalcule = (() => {
                // Port non facturé : le coût des fournisseurs existe quand même (port offert), il reste compté.
                if (fraisPortHT <= 0) return portAchatReelDefaut ?? 0;
                if (transporteur !== 'standard' && BAREMES_TRANSPORT[transporteur as Exclude<TransporteurType, 'standard'>]) {
                  const { prix } = calculerFraisPortBareme(BAREMES_TRANSPORT[transporteur as Exclude<TransporteurType, 'standard'>].bareme, poidsTotal);
                  return prix ?? 0;
                }
                const hasGranulat = lignes.some(l => {
                  const prod = l.produitId ? produitParId(produits, l.produitId) : null;
                  return prod?.categorie?.toLowerCase().includes('granulat');
                });
                return portAchatReelDefaut ?? calculerFraisPort(poidsTotal, hasGranulat) ?? fraisPortHT;
              })();
              const portAchatApercu = portAchatManuel ?? portAchatCalcule;
              const totalHTLignes = calculerTotalDevis(lignes, 0, 0).totalHT;
              const totalAchatAvecPort = totalAchat + portAchatApercu;
              const totalVenteAvecPort = totalHTLignes + fraisPortHT;
              const margeTotal = totalVenteAvecPort - totalAchatAvecPort;
              const tauxMarque = totalVenteAvecPort > 0 ? (margeTotal / totalVenteAvecPort) * 100 : 0;
              const coeffTotal = totalAchatAvecPort > 0 ? totalVenteAvecPort / totalAchatAvecPort : null;
              return (
                <div className="bg-muted/50 rounded-lg p-4 space-y-1 text-sm">
                  <div className="flex justify-between"><span>Total HT (lignes)</span><span className="font-semibold">{formatMontant(totalHTLignes)}</span></div>
                  {lignes.some(l => l.pourMemoire) && (
                    <div className="flex justify-between text-xs text-amber-600 dark:text-amber-400" title="Lignes « Pour mémoire » : montant affiché au devis, non compris dans les totaux">
                      <span>Pour mémoire (non compté)</span><span className="italic">{formatMontant(totalPourMemoire(lignes))}</span>
                    </div>
                  )}
                  {fraisPortHT > 0 && <div className="flex justify-between"><span>Frais de port HT</span><span>{formatMontant(fraisPortHT)}</span></div>}
                  <div className="flex justify-between"><span>Total TVA</span><span>{formatMontant(total.totalTVA)}</span></div>
                  <div className="flex justify-between border-t border-border pt-1 mt-1"><span className="font-semibold">Total TTC</span><span className="font-heading font-bold text-lg">{formatMontant(total.totalTTC)}</span></div>
                  {modeCalcul === 'surface' && surfaceGlobaleM2 > 0 && (
                    <div className="flex justify-between border-t border-border pt-2 mt-2 text-muted-foreground">
                      <span>{uniteSurface === 'ml' ? 'Linéaire' : 'Surface'}</span>
                      <span className="font-medium">{surfaceGlobaleM2} {libelleSurface(uniteSurface)}</span>
                    </div>
                  )}
                  <div className={`flex justify-between ${modeCalcul !== 'surface' ? 'border-t border-border pt-2 mt-2' : ''} text-muted-foreground`}>
                    <span>Poids total</span>
                    <span className="font-medium">{poidsTotal.toFixed(2)} kg</span>
                  </div>
                  {canAchat && (
                  <div className="flex justify-between text-muted-foreground">
                    <span>Marge totale</span>
                    <span className={`font-medium ${margeTotal < 0 ? 'text-destructive' : 'text-emerald-600 dark:text-emerald-400'}`}>
                      {formatMontant(margeTotal)} ({tauxMarque.toFixed(1)}%{coeffTotal !== null ? ` · coeff ${coeffTotal.toFixed(2)}` : ''})
                    </span>
                  </div>
                  )}
                  {/* Le port est refacturé au prix coûtant (achat = vente, coeff 1,00) : il tire le coeff total sous
                      celui de chaque ligne. On montre donc aussi le coeff des seules lignes, port exclu. */}
                  {canAchat && totalAchat > 0 && (fraisPortHT > 0 || portAchatApercu > 0) && (
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>dont lignes, hors port</span>
                    <span>{formatMontant(totalHTLignes - totalAchat)} · coeff {(totalHTLignes / totalAchat).toFixed(2)}</span>
                  </div>
                  )}
                  {canAchat && (fraisPortHT > 0 || portAchatApercu > 0) && (
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                    <span>dont port</span>
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <label className="flex items-center gap-1">coût
                        <Input type="number" step="0.01" min={0} value={portAchatApercu}
                          onFocus={e => e.target.select()}
                          onChange={e => { const v = parseFloat(e.target.value); setPortAchatManuel(isNaN(v) || v < 0 ? null : v); }}
                          title={portAchatManuel != null ? 'Coût transport modifié manuellement' : 'Coût transport calculé — modifiable'}
                          className={`h-7 w-24 text-xs text-right ${portAchatManuel != null ? 'text-amber-600 dark:text-amber-400 border-amber-500/60' : ''}`} />
                      </label>
                      {portAchatManuel != null && (
                        <button type="button" title="Remettre le coût transport calculé" onClick={() => setPortAchatManuel(null)}
                          className="text-muted-foreground hover:text-destructive"><RotateCcw className="w-3 h-3" /></button>
                      )}
                      <label className="flex items-center gap-1">vente
                        <Input type="number" step="0.01" min={0} value={fraisPortHT || ''}
                          onFocus={e => e.target.select()}
                          onChange={e => { setFraisPortAuto(false); setFraisPortHT(e.target.value === '' ? 0 : parseFloat(e.target.value)); }}
                          className="h-7 w-24 text-xs text-right" />
                      </label>
                      <span className={`font-medium ${fraisPortHT - portAchatApercu < 0 ? 'text-destructive' : ''}`}>
                        {formatMontant(fraisPortHT - portAchatApercu)}{portAchatApercu > 0 ? ` · coeff ${(fraisPortHT / portAchatApercu).toFixed(2)}` : ''}
                      </span>
                    </div>
                  </div>
                  )}
                  {canAchat && (fraisPortHT > 0 || portAchatApercu > 0) && detailPort}
                  {canAchat && (() => {
                    // Coût chantier = produits consommés (surface × conso kg/m² × prix/kg).
                    // Même calcul que la note envoyée à Odoo : `coutChantier`.
                    const { total: sumCoutConso, parM2: coutM2 } = coutChantier(lignes, produits, surfaceGlobaleM2, uniteSurface);
                    if (sumCoutConso <= 0) return null;
                    // Détail par groupe : chacun rapporté à sa propre surface (sol au m², joints au ml).
                    const parGroupe = coutChantierParGroupe(lignes, produits, surfaceGlobaleM2, uniteSurface).filter(g => g.total > 0);
                    return (
                      <div className="border-t border-[#CC0000]/20 pt-2 mt-1 space-y-0.5">
                        <div className="flex justify-between">
                          <span className="text-xs font-semibold text-[#CC0000] uppercase tracking-wide">Coût chantier</span>
                          <div className="text-right">
                            <span className="font-bold text-[#CC0000]">{formatMontant(sumCoutConso)}</span>
                            {coutM2 && <span className="text-xs text-[#CC0000]/70 ml-2">· {coutM2.toFixed(2)} €/{libelleSurface(uniteSurface)}</span>}
                          </div>
                        </div>
                        {parGroupe.map(g => (
                          <div key={g.groupeId} className="flex justify-between gap-2 text-xs text-[#CC0000]/80 pl-3">
                            <span className="truncate" title={g.surface ? `Rapporté à ${g.surface} ${libelleSurface(g.unite)}, la plus grande surface des lignes du groupe` : 'Aucune surface dans ce groupe'}>
                              {noteEnTexte(g.titre) || 'Groupe'}{g.surface ? <span className="text-[#CC0000]/60"> · {g.surface} {libelleSurface(g.unite)}</span> : null}
                            </span>
                            <span className="shrink-0 whitespace-nowrap">
                              {formatMontant(g.total)}{g.parUnite != null && <> · {g.parUnite.toFixed(2)} €/{libelleSurface(g.unite)}</>}
                            </span>
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </div>
              );
            })()}

            <div><Label>Notes</Label><textarea className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" rows={2} value={notes} onChange={e => setNotes(e.target.value)} /></div>
            <div><Label>Conditions</Label><textarea className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" rows={2} value={conditions} onChange={e => setConditions(e.target.value)} /></div>

            {/* ── Notes & fichiers joints (chatter) ── */}
            {editingId && (
              <div className="border-t border-border/50 pt-3 space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wide">Notes & pièces jointes</p>
                  {sidebarPjs.length > 0 && (
                    <span className="text-[10px] bg-muted rounded-full px-2 py-0.5 text-muted-foreground">{sidebarPjs.length}</span>
                  )}
                </div>
                {/* Boutons d'ajout */}
                <div className="flex gap-2 flex-wrap">
                  <Button size="sm" variant="outline" className="gap-1.5 text-xs"
                    onClick={() => { const d = devis.find(dv => dv.id === editingId); if (d) { setChatterMode('note'); setChatterDevis(d); } }}>
                    <StickyNote className="w-3.5 h-3.5" /> Note
                  </Button>
                  <Button size="sm" variant="outline" className="gap-1.5 text-xs"
                    onClick={() => { const d = devis.find(dv => dv.id === editingId); if (d) { setChatterMode('fichier'); setChatterDevis(d); } }}>
                    <Paperclip className="w-3.5 h-3.5" /> Joindre un fichier
                  </Button>
                  {sidebarPjs.length > 0 && (
                    <Button size="sm" variant="ghost" className="gap-1.5 text-xs ml-auto"
                      onClick={() => { const d = devis.find(dv => dv.id === editingId); if (d) setChatterDevis(d); }}>
                      <MessageSquare className="w-3.5 h-3.5" /> Tout voir
                    </Button>
                  )}
                </div>
                {/* Liste des pièces jointes */}
                {sidebarPjs.length > 0 && (
                  <div className="space-y-1">
                    {sidebarPjs.slice(0, 5).map(pj => (
                      <div key={pj.id} className={`group flex items-center gap-2 rounded-md px-2 py-1.5 text-xs border ${pj.confidentiel ? 'border-amber-200 bg-amber-50/50 dark:border-amber-800 dark:bg-amber-950/20' : 'border-border bg-muted/30'}`}>
                        {pj.type === 'note'
                          ? <StickyNote className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                          : pj.fichierMime?.includes('pdf')
                            ? <FileText className="w-3.5 h-3.5 text-red-500 shrink-0" />
                            : <Paperclip className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                        }
                        <span className="flex-1 truncate text-muted-foreground">
                          {pj.type === 'note' ? (pj.contenu?.substring(0, 40) + (pj.contenu && pj.contenu.length > 40 ? '…' : '')) : pj.fichierNom}
                        </span>
                        {pj.confidentiel && <span className="text-amber-500 shrink-0">🔒</span>}
                        {pj.fichierUrl && (
                          <button
                            onClick={() => window.open(pj.fichierUrl, '_blank')}
                            className="p-0.5 rounded hover:bg-muted shrink-0"
                            title="Ouvrir"
                          >
                            <Eye className="w-3 h-3 text-primary" />
                          </button>
                        )}
                        <button
                          onClick={async () => {
                            if (!confirm('Supprimer cet élément ?')) return;
                            if (pj.type === 'fichier' && pj.fichierUrl) {
                              const pathMatch = pj.fichierUrl.match(/\/devis-pj\/([^?]+)/);
                              if (pathMatch) await supabase.storage.from('devis-pj').remove([decodeURIComponent(pathMatch[1])]);
                            }
                            await supabase.from('devis_pieces_jointes').delete().eq('id', pj.id);
                            setSidebarPjs(prev => prev.filter(p => p.id !== pj.id));
                            toast.success('Supprimé');
                          }}
                          className="opacity-0 group-hover:opacity-100 transition-opacity p-0.5 rounded hover:bg-destructive/10 text-destructive shrink-0"
                          title="Supprimer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                    {sidebarPjs.length > 5 && (
                      <p className="text-[10px] text-muted-foreground text-center">+ {sidebarPjs.length - 5} autre{sidebarPjs.length - 5 > 1 ? 's' : ''}…</p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
          {/* ── Onglet Comparatif achat / vente ─────────────────────────────── */}
          {canAchat && dialogTab === 'comparatif' && (() => {
            const lignesCompa = lignes.filter(l => (!l.type || l.type === 'ligne') && !l.pourMemoire);
            let totalAchat = 0, totalVente = 0;
            // ── Transport ──
            const poidsCompa = lignes.reduce((acc, l) => {
              if (l.pourMemoire) return acc;
              const prod = l.produitId ? produitParId(produits, l.produitId) : null;
              return acc + poidsDeLaFiche(prod) * l.quantite;
            }, 0);
            const hasGranulatCompa = lignes.some(l => {
              const prod = l.produitId ? produitParId(produits, l.produitId) : null;
              return prod?.categorie?.toLowerCase().includes('granulat');
            });
            let portAchatCalcule = 0;
            if (fraisPortHT > 0) {
              if (transporteur !== 'standard' && BAREMES_TRANSPORT[transporteur as Exclude<TransporteurType, 'standard'>]) {
                const { prix } = calculerFraisPortBareme(BAREMES_TRANSPORT[transporteur as Exclude<TransporteurType, 'standard'>].bareme, poidsCompa);
                portAchatCalcule = prix ?? 0;
              } else {
                // standard : coût réel des fournisseurs ; sans port fournisseur connu, pas de markup → achat = vente
                portAchatCalcule = portAchatReelDefaut ?? calculerFraisPort(poidsCompa, hasGranulatCompa) ?? fraisPortHT;
              }
            } else {
              // Port non facturé (offert) : le coût des fournisseurs reste un coût.
              portAchatCalcule = portAchatReelDefaut ?? 0;
            }
            const portAchat = portAchatManuel ?? portAchatCalcule;
            const portVente = fraisPortHT;
            const portMarge = portVente - portAchat;
            const portCoeff = portAchat > 0 ? portVente / portAchat : null;
            const transportLabel = transporteur !== 'standard' && BAREMES_TRANSPORT[transporteur as Exclude<TransporteurType, 'standard'>]
              ? `Transport — ${BAREMES_TRANSPORT[transporteur as Exclude<TransporteurType, 'standard'>].label}${expressJ1 ? ' Express' : ''}`
              : 'Transport';
            return (
              <div className="flex-1 overflow-y-auto py-2 pr-1">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-border bg-muted/50">
                        <th className="text-left px-2 py-2 font-medium">Désignation</th>
                        <th className="text-right px-2 py-2 font-medium whitespace-nowrap">Qté</th>
                        <th className="text-left px-2 py-2 font-medium">Fournisseur</th>
                        <th className="text-right px-2 py-2 font-medium whitespace-nowrap">PU Achat</th>
                        <th className="text-right px-2 py-2 font-medium whitespace-nowrap">Total Achat</th>
                        <th className="text-right px-2 py-2 font-medium whitespace-nowrap">PU Vente net</th>
                        <th className="text-right px-2 py-2 font-medium whitespace-nowrap">Total Vente</th>
                        <th className="text-right px-2 py-2 font-medium whitespace-nowrap">Marge €</th>
                        <th className="text-right px-2 py-2 font-medium whitespace-nowrap">Marge %</th>
                        <th className="text-right px-2 py-2 font-medium whitespace-nowrap">Coeff</th>
                      </tr>
                    </thead>
                    <tbody>
                      {lignesCompa.map(l => {
                        const prod = l.produitId ? produitParId(produits, l.produitId) : null;
                        const pfs = l.produitId ? produitFournisseurs.filter(pf => pf.produitId === l.produitId) : [];
                        const selFournId = selectedFournisseurPerLigne[l.id];
                        const selPf = pfs.find(pf => pf.fournisseurId === selFournId);
                        // prod.prixAchat = prix achat conditionné (référence utilisée dans ProduitFournisseursPanel)
                        // selPf.prixAchat est un champ distinct (prix kg fournisseur) — on n'utilise pas
                        // Paliers : on utilise getPrixPourQuantite pour tenir compte des tarifs par palier
                        const prixPalier = prod ? getPrixPourQuantite(prod, l.quantite) : null;
                        const isSurcharge = /surcharge\s*[ée]nergie/i.test(l.description || '');
                        const puVente = l.prixUnitaireHT * (1 - (l.remise || 0) / 100);
                        // Surcharges et lignes libres : utiliser prixAchatLigne stocké (calculé sur base achat)
                        const puAchat = l.prixAchatLigne != null ? l.prixAchatLigne : (prixPalier?.prixAchat ?? 0);
                        const forfaitL = forfaitCommandeLigne(l, lignes, id => produitParId(produits, id));
                        const totAchat = puAchat * l.quantite + forfaitL;
                        const totVente = puVente * l.quantite;
                        const marge = totVente - totAchat;
                        const margePct = totVente > 0 ? (marge / totVente) * 100 : 0;
                        const coeff = totAchat > 0 ? totVente / totAchat : null;
                        totalAchat += totAchat;
                        totalVente += totVente;
                        const coeffColor = coeff == null ? '' : coeff >= 1.55 ? 'text-emerald-600 dark:text-emerald-400' : coeff >= 1.43 ? 'text-orange-500' : 'text-destructive';
                        /* Dates de mise à jour des prix de la FICHE article (`prix_achat_maj`,
                           `prix_vente_maj`). Un achat saisi à la main sur la ligne n'a pas de
                           date de fiche : rien n'est affiché plutôt qu'une date trompeuse. */
                        const dateAchat = prod?.prixAchatMaj && l.prixAchatLigne == null ? formatDate(prod.prixAchatMaj) : null;
                        const dateVente = prod?.prixVenteMaj ? formatDate(prod.prixVenteMaj) : null;
                        const pastilleDate = (d: string | null, titre: string) => d
                          ? <div className="text-[10px] leading-tight text-muted-foreground whitespace-nowrap" title={titre}>({d})</div>
                          : null;
                        return (
                          <tr key={l.id} className="border-b border-border/50 hover:bg-muted/30">
                            <td className="px-2 py-1.5 max-w-[220px]">
                              <div className="flex items-center gap-1 min-w-0">
                                <span className="truncate" title={l.description}>{l.description || <span className="text-muted-foreground italic">—</span>}</span>
                                {prod && (
                                  <button
                                    type="button"
                                    title="Voir la fiche produit"
                                    onClick={() => { const savedId = save(true); navigate(`/produits?highlight=${prod.id}&returnDevis=${savedId || editingId || ''}`); }}
                                    className="shrink-0 text-muted-foreground hover:text-primary transition-colors"
                                  >
                                    <ExternalLink className="w-3 h-3" />
                                  </button>
                                )}
                                {isSurcharge && (
                                  <button
                                    type="button"
                                    title="Détail du calcul de la surcharge énergie par produit (achat / vente)"
                                    onClick={() => { setSurchargePctOverrides({}); setSurchargeDetailOpen(true); }}
                                    className="shrink-0 text-primary hover:text-primary/80 transition-colors inline-flex items-center gap-0.5"
                                  >
                                    <Zap className="w-3 h-3" /><span className="text-[10px] hidden sm:inline">détail</span>
                                  </button>
                                )}
                              </div>
                            </td>
                            <td className="px-2 py-1.5 text-right whitespace-nowrap">{l.quantite} {l.unite}</td>
                            <td className="px-2 py-1.5">
                              {pfs.length > 1 ? (
                                <select
                                  className="text-xs rounded border border-input bg-background px-1 py-0.5 max-w-[140px]"
                                  value={selFournId || ''}
                                  onChange={e => { setSelectedFournisseurPerLigne(prev => ({ ...prev, [l.id]: e.target.value })); updateLigne(l.id, 'fournisseurId', e.target.value); }}
                                >
                                  {pfs.map(pf => {
                                    const f = fournisseurs.find(f => f.id === pf.fournisseurId);
                                    return <option key={pf.id} value={pf.fournisseurId}>{f?.societe || f?.nom || pf.fournisseurId}{pf.estPrioritaire ? ' ★' : ''}</option>;
                                  })}
                                </select>
                              ) : pfs.length === 1 ? (
                                <span className="text-muted-foreground text-xs">{fournisseurs.find(f => f.id === pfs[0].fournisseurId)?.societe || fournisseurs.find(f => f.id === pfs[0].fournisseurId)?.nom || '—'}</span>
                              ) : (
                                <span className="text-muted-foreground italic text-xs">—</span>
                              )}
                              {pastilleDate(dateAchat, "Date de mise à jour du prix d'achat de la fiche article")}
                            </td>
                            <td className="px-2 py-1.5 text-right">
                              {!l.produitId ? (
                                // Ligne libre / surcharge : input toujours éditable (montant achat)
                                <input
                                  type="number" min={0} step={0.01}
                                  value={l.prixAchatLigne ?? ''}
                                  onChange={e => updateLigne(l.id, 'prixAchatLigne', parseFloat(e.target.value) || 0)}
                                  className="w-20 text-right border border-border rounded px-1 py-0 text-xs bg-background"
                                  placeholder="0,00"
                                />
                              ) : compaEditingId === l.id && compaEditingField === 'achat' ? (
                                // Édition en cours
                                <input
                                  type="number" min={0} step={0.01}
                                  value={compaEditVal}
                                  onChange={e => setCompaEditVal(e.target.value)}
                                  onBlur={() => {
                                    const v = parseFloat(compaEditVal);
                                    updateLigne(l.id, 'prixAchatLigne', !isNaN(v) && v > 0 ? v : undefined);
                                    setCompaEditingId(null);
                                  }}
                                  onKeyDown={e => {
                                    if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                                    if (e.key === 'Escape') setCompaEditingId(null);
                                  }}
                                  autoFocus
                                  className="w-20 text-right border border-primary rounded px-1 py-0 text-xs bg-background"
                                />
                              ) : (
                                // Lecture — clic pour éditer
                                <div className="flex items-center gap-0.5 justify-end group/edit">
                                  {l.prixAchatLigne != null && (
                                    <button type="button" title="Remettre le prix achat automatique"
                                      onClick={() => updateLigne(l.id, 'prixAchatLigne', undefined)}
                                      className="opacity-0 group-hover/edit:opacity-100 text-muted-foreground hover:text-destructive transition-opacity shrink-0"
                                    ><RotateCcw className="w-3 h-3" /></button>
                                  )}
                                  <span
                                    title={l.prixAchatLigne != null ? 'Prix achat modifié manuellement — cliquer pour éditer' : 'Cliquer pour modifier le prix achat'}
                                    onClick={() => { setCompaEditingId(l.id); setCompaEditingField('achat'); setCompaEditVal(String(puAchat || 0)); }}
                                    className={`cursor-pointer hover:underline decoration-dashed underline-offset-2 transition-colors ${l.prixAchatLigne != null ? 'text-amber-600 dark:text-amber-400 font-medium' : 'hover:text-primary'}`}
                                  >
                                    {puAchat > 0 ? formatMontant(puAchat) : <span className="text-muted-foreground">—</span>}
                                  </span>
                                  <Pencil
                                    className="w-3 h-3 opacity-0 group-hover/edit:opacity-50 text-muted-foreground shrink-0 cursor-pointer hover:opacity-100"
                                    onClick={() => { setCompaEditingId(l.id); setCompaEditingField('achat'); setCompaEditVal(String(puAchat || 0)); }}
                                  />
                                </div>
                              )}
                            </td>
                            <td className="px-2 py-1.5 text-right">{totAchat > 0 ? formatMontant(totAchat) : <span className="text-muted-foreground">—</span>}</td>
                            {/* PU Vente — éditable par clic */}
                            <td className="px-2 py-1.5 text-right">
                              {compaEditingId === l.id && compaEditingField === 'vente' ? (
                                <input
                                  type="number" min={0} step={0.01}
                                  value={compaEditVal}
                                  onChange={e => setCompaEditVal(e.target.value)}
                                  onBlur={() => {
                                    const v = parseFloat(compaEditVal);
                                    if (!isNaN(v) && v >= 0) {
                                      const remise = l.remise || 0;
                                      updateLigne(l.id, 'prixUnitaireHT', remise < 100 ? v / (1 - remise / 100) : v);
                                    }
                                    setCompaEditingId(null);
                                  }}
                                  onKeyDown={e => {
                                    if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                                    if (e.key === 'Escape') setCompaEditingId(null);
                                  }}
                                  autoFocus
                                  className="w-20 text-right border border-primary rounded px-1 py-0 text-xs bg-background"
                                />
                              ) : (
                                <div className="flex items-center gap-0.5 justify-end group/editv">
                                  <span
                                    title="Cliquer pour modifier le prix de vente"
                                    onClick={() => { setCompaEditingId(l.id); setCompaEditingField('vente'); setCompaEditVal(String(+puVente.toFixed(4))); }}
                                    className="cursor-pointer hover:underline decoration-dashed underline-offset-2 transition-colors hover:text-primary"
                                  >
                                    {formatMontant(puVente)}
                                  </span>
                                  <Pencil
                                    className="w-3 h-3 opacity-0 group-hover/editv:opacity-50 text-muted-foreground shrink-0 cursor-pointer hover:opacity-100"
                                    onClick={() => { setCompaEditingId(l.id); setCompaEditingField('vente'); setCompaEditVal(String(+puVente.toFixed(4))); }}
                                  />
                                </div>
                              )}
                              {compaEditingId !== l.id && pastilleDate(dateVente, 'Date de mise à jour du prix de vente de la fiche article')}
                            </td>
                            <td className="px-2 py-1.5 text-right font-medium">{formatMontant(totVente)}</td>
                            <td className={`px-2 py-1.5 text-right ${marge < 0 ? 'text-destructive' : ''}`}>{totAchat > 0 ? formatMontant(marge) : <span className="text-muted-foreground">—</span>}</td>
                            <td className={`px-2 py-1.5 text-right ${margePct < 30 && totAchat > 0 ? 'text-orange-500' : ''}`}>{totAchat > 0 ? `${margePct.toFixed(1)}%` : <span className="text-muted-foreground">—</span>}</td>
                            {/* Coeff — éditable par clic */}
                            <td className={`px-2 py-1.5 text-right font-semibold ${coeffColor}`}>
                              {isSurcharge ? (
                                coeff != null ? coeff.toFixed(2) : <span className="text-muted-foreground font-normal">—</span>
                              ) : compaEditingId === l.id && compaEditingField === 'coeff' ? (
                                <input
                                  type="number" min={0} step={0.01}
                                  value={compaEditVal}
                                  onChange={e => setCompaEditVal(e.target.value)}
                                  onBlur={() => {
                                    const v = parseFloat(compaEditVal);
                                    if (!isNaN(v) && v > 0 && puAchat > 0) {
                                      const newPuVente = puAchat * v;
                                      const remise = l.remise || 0;
                                      updateLigne(l.id, 'prixUnitaireHT', remise < 100 ? newPuVente / (1 - remise / 100) : newPuVente);
                                    }
                                    setCompaEditingId(null);
                                  }}
                                  onKeyDown={e => {
                                    if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                                    if (e.key === 'Escape') setCompaEditingId(null);
                                  }}
                                  autoFocus
                                  className="w-16 text-right border border-primary rounded px-1 py-0 text-xs bg-background"
                                />
                              ) : (
                                <div className="flex items-center gap-0.5 justify-end group/editc">
                                  <span
                                    title={coeff != null && puAchat > 0 ? 'Cliquer pour modifier le coefficient' : ''}
                                    onClick={() => { if (coeff != null && puAchat > 0) { setCompaEditingId(l.id); setCompaEditingField('coeff'); setCompaEditVal(coeff.toFixed(2)); } }}
                                    className={coeff != null && puAchat > 0 ? 'cursor-pointer hover:underline decoration-dashed underline-offset-2 transition-colors hover:text-primary font-semibold' : 'font-normal text-muted-foreground'}
                                  >
                                    {coeff != null ? coeff.toFixed(2) : '—'}
                                  </span>
                                  {coeff != null && puAchat > 0 && (
                                    <Pencil
                                      className="w-3 h-3 opacity-0 group-hover/editc:opacity-50 text-muted-foreground shrink-0 cursor-pointer hover:opacity-100"
                                      onClick={() => { setCompaEditingId(l.id); setCompaEditingField('coeff'); setCompaEditVal(coeff.toFixed(2)); }}
                                    />
                                  )}
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                      {(portVente > 0 || portAchat > 0) && (() => {
                        const portCoeffColor = portCoeff == null ? '' : portCoeff >= 1.55 ? 'text-emerald-600 dark:text-emerald-400' : portCoeff >= 1.43 ? 'text-orange-500' : 'text-destructive';
                        totalAchat += portAchat;
                        totalVente += portVente;
                        return (
                          <>
                          <tr className="border-b border-border/50 hover:bg-muted/30 bg-blue-50/30 dark:bg-blue-950/20">
                            <td className="px-2 py-1.5 text-muted-foreground italic" colSpan={3}>{transportLabel}</td>
                            <td className="px-2 py-1.5 text-right">
                              {compaEditingId === '__transport__' ? (
                                <input
                                  type="number" min={0} step={0.01}
                                  value={compaEditVal}
                                  onChange={e => setCompaEditVal(e.target.value)}
                                  onBlur={() => {
                                    const v = parseFloat(compaEditVal);
                                    setPortAchatManuel(!isNaN(v) && v >= 0 ? v : null);
                                    setCompaEditingId(null);
                                  }}
                                  onKeyDown={e => {
                                    if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                                    if (e.key === 'Escape') setCompaEditingId(null);
                                  }}
                                  autoFocus
                                  className="w-20 text-right border border-primary rounded px-1 py-0 text-xs bg-background"
                                />
                              ) : (
                                <div className="flex items-center gap-0.5 justify-end group/edit">
                                  {portAchatManuel != null && (
                                    <button type="button" title="Remettre le coût transport automatique"
                                      onClick={() => setPortAchatManuel(null)}
                                      className="opacity-0 group-hover/edit:opacity-100 text-muted-foreground hover:text-destructive transition-opacity shrink-0"
                                    ><RotateCcw className="w-3 h-3" /></button>
                                  )}
                                  <span
                                    title={portAchatManuel != null ? 'Coût transport modifié manuellement — cliquer pour éditer' : 'Cliquer pour modifier le coût transport achat'}
                                    onClick={() => { setCompaEditingId('__transport__'); setCompaEditVal(String(portAchat || 0)); }}
                                    className={`cursor-pointer hover:underline decoration-dashed underline-offset-2 transition-colors ${portAchatManuel != null ? 'text-amber-600 dark:text-amber-400 font-medium' : 'hover:text-primary'}`}
                                  >
                                    {portAchat > 0 ? formatMontant(portAchat) : <span className="text-muted-foreground">—</span>}
                                  </span>
                                  <Pencil
                                    className="w-3 h-3 opacity-0 group-hover/edit:opacity-50 text-muted-foreground shrink-0 cursor-pointer hover:opacity-100"
                                    onClick={() => { setCompaEditingId('__transport__'); setCompaEditVal(String(portAchat || 0)); }}
                                  />
                                </div>
                              )}
                            </td>
                            <td className="px-2 py-1.5 text-right">{portAchat > 0 ? formatMontant(portAchat) : <span className="text-muted-foreground">—</span>}</td>
                            <td className="px-2 py-1.5 text-right">{formatMontant(portVente)}</td>
                            <td className="px-2 py-1.5 text-right font-medium">{formatMontant(portVente)}</td>
                            <td className={`px-2 py-1.5 text-right ${portMarge < 0 ? 'text-destructive' : ''}`}>{portAchat > 0 ? formatMontant(portMarge) : <span className="text-muted-foreground">—</span>}</td>
                            <td className="px-2 py-1.5 text-right text-muted-foreground">—</td>
                            <td className={`px-2 py-1.5 text-right font-semibold ${portCoeffColor}`}>{portCoeff != null ? portCoeff.toFixed(2) : <span className="text-muted-foreground font-normal">—</span>}</td>
                          </tr>
                          {detailPort && (
                            <tr className="border-b border-border/50 bg-blue-50/30 dark:bg-blue-950/20">
                              <td colSpan={10} className="px-2 py-1.5">{detailPort}</td>
                            </tr>
                          )}
                          </>
                        );
                      })()}
                    </tbody>
                    {lignesCompa.length > 0 && (() => {
                      const mTotal = totalVente - totalAchat;
                      const margePctTotal = totalVente > 0 ? (mTotal / totalVente) * 100 : 0;
                      const coeffTotal = totalAchat > 0 ? totalVente / totalAchat : null;
                      const coeffTotalColor = coeffTotal == null ? '' : coeffTotal >= 1.55 ? 'text-emerald-600 dark:text-emerald-400' : coeffTotal >= 1.43 ? 'text-orange-500' : 'text-destructive';
                      return (
                        <tfoot>
                          <tr className="border-t-2 border-border bg-muted/40 font-semibold">
                            <td className="px-2 py-2" colSpan={4}>Total</td>
                            <td className="px-2 py-2 text-right">{totalAchat > 0 ? formatMontant(totalAchat) : '—'}</td>
                            <td className="px-2 py-2"></td>
                            <td className="px-2 py-2 text-right">{formatMontant(totalVente)}</td>
                            <td className={`px-2 py-2 text-right ${mTotal < 0 ? 'text-destructive' : ''}`}>{totalAchat > 0 ? formatMontant(mTotal) : '—'}</td>
                            <td className={`px-2 py-2 text-right ${margePctTotal < 30 && totalAchat > 0 ? 'text-orange-500' : ''}`}>{totalAchat > 0 ? `${margePctTotal.toFixed(1)}%` : '—'}</td>
                            <td className={`px-2 py-2 text-right ${coeffTotalColor}`}>{coeffTotal != null ? coeffTotal.toFixed(2) : '—'}</td>
                          </tr>
                        </tfoot>
                      );
                    })()}
                  </table>
                </div>
              </div>
            );
          })()}
          {/* ── Onglet MO (Mise en œuvre) ──────────────────────────────────────── */}
          {dialogTab === 'mo' && (
            <div className="flex flex-col flex-1 min-h-0 py-2 gap-2">
              <div className="flex items-center justify-between gap-2 flex-wrap shrink-0">
                <div className="text-sm text-muted-foreground">
                  Document de <span className="font-medium text-foreground">Mise en œuvre</span> joint au devis (PDF). Reprend les groupes, notes et descriptions/notes de lignes.
                </div>
                <div className="flex items-center gap-1.5">
                  <Button variant="outline" size="sm" onClick={regenerateMo}><RotateCcw className="w-4 h-4 mr-1.5" /> (Re)générer le récap</Button>
                  <Button size="sm" onClick={exportMoPdf} disabled={moGenerating}><FileText className="w-4 h-4 mr-1.5" /> {moGenerating ? 'Génération…' : 'PDF Mise en œuvre'}</Button>
                </div>
              </div>
              {/* ── Recherche de la fiche MO du système dans le dossier local ── */}
              {moFichesSupported() && (
                <div className="shrink-0 rounded-lg border border-border bg-muted/30 p-2 space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Button variant="outline" size="sm" onClick={() => runMoSearch(true)} disabled={moSearching}>
                      <Search className="w-4 h-4 mr-1.5" /> {moSearching ? 'Recherche…' : (moFolderName ? 'Rechercher la fiche du système' : 'Choisir le dossier Fiches MO')}
                    </Button>
                    {moFolderName && <span className="text-xs text-muted-foreground">Dossier : <span className="font-medium text-foreground">{moFolderName}</span></span>}
                    {!systeme.trim() && <span className="text-xs text-amber-600">Renseignez le « Système » du devis pour la recherche.</span>}
                  </div>
                  {moFiches.length > 0 && (
                    <div className="space-y-1">
                      {moFiches.map((f, i) => (
                        <div key={i} className="flex items-center gap-2 text-sm bg-background rounded border border-border px-2 py-1">
                          <FileText className="w-4 h-4 text-primary shrink-0" />
                          <span className="flex-1 min-w-0 truncate" title={f.name}>{f.name}</span>
                          <button type="button" onClick={() => openMoFiche(f.handle)} className="shrink-0 text-xs text-primary hover:underline inline-flex items-center gap-1"><ExternalLink className="w-3.5 h-3.5" /> Ouvrir</button>
                          <button type="button" onClick={() => attachMoFiche(f)} className="shrink-0 text-xs text-primary hover:underline inline-flex items-center gap-1"><Paperclip className="w-3.5 h-3.5" /> Joindre</button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
              <RichTextEditor value={moContent} onChange={setMoContent} placeholder="Cliquez sur « (Re)générer le récap » ou saisissez le texte de mise en œuvre…" className="flex-1 min-h-0" />
              {/* Zone hors-écran pour la génération PDF (titre + contenu) */}
              <div className="fixed -left-[9999px] top-0 pointer-events-none" aria-hidden>
                <div ref={moPrintRef} style={{ width: 794, padding: 32, background: '#fff', color: '#000', fontFamily: 'Arial, sans-serif' }}>
                  <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 4 }}>Mise en œuvre</h1>
                  <p style={{ fontSize: 13, color: '#555', marginBottom: 16 }}>
                    {(editingId ? devis.find(d => d.id === editingId)?.numero : '') || 'Devis'}
                    {systeme ? ` — ${systeme}` : ''}
                  </p>
                  <div style={{ fontSize: 13, lineHeight: 1.5 }} dangerouslySetInnerHTML={{ __html: moContent || '<p style="color:#888">(vide)</p>' }} />
                </div>
              </div>
            </div>
          )}
          {/* ── Onglet CRM ──────────────────────────────────────────────────────── */}
          {dialogTab === 'crm' && editingId && (() => {
            const devisActions = crmActions.filter(a => a.devisId === editingId);
            const currentDevis = devis.find(d => d.id === editingId);
            return (
              <div className="flex-1 overflow-y-auto py-3 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-sm">Actions CRM liées à ce devis</h3>
                  <Button size="sm" variant="outline" onClick={() => { setEditingCrmAction(null); setCrmActionDialogOpen(true); }}>
                    <Plus className="w-3.5 h-3.5 mr-1" /> Nouvelle action
                  </Button>
                </div>
                {devisActions.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-6">Aucune action CRM pour ce devis.</p>
                ) : (
                  <div className="space-y-2">
                    {devisActions.sort((a, b) => (b.datePlanifiee || '') > (a.datePlanifiee || '') ? 1 : -1).map(action => (
                      <div key={action.id} className="flex items-start gap-3 p-3 rounded-lg border border-border bg-card">
                        <span className="text-lg">{TYPE_CRM_ACTION[action.type]?.icon}</span>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-medium text-sm">{action.titre}</p>
                            <span className={`text-xs px-2 py-0.5 rounded-full ${STATUT_CRM_ACTION[action.statut]?.color}`}>{STATUT_CRM_ACTION[action.statut]?.label}</span>
                            <span className={`text-xs px-2 py-0.5 rounded-full ${TYPE_CRM_ACTION[action.type]?.color}`}>{TYPE_CRM_ACTION[action.type]?.label}</span>
                          </div>
                          {action.description && <p className="text-xs text-muted-foreground mt-1">{action.description}</p>}
                          {action.datePlanifiee && (
                            <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                              <CalendarClock className="w-3 h-3" /> {formatDate(action.datePlanifiee)}
                              {action.dateRealisee && ` → réalisée le ${formatDate(action.dateRealisee)}`}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}
          {/* ── Onglet Notes & Fichiers ─────────────────────────────────────────── */}
          {dialogTab === 'notes' && editingId && (
            <div className="flex flex-col flex-1 min-h-0 py-2">
              <DevisChatter
                embedded
                open
                onOpenChange={() => {}}
                devisId={editingId}
                devisNumero={devis.find(d => d.id === editingId)?.numero || ''}
                clients={clients}
                produits={produits}
                onRestore={(snap) => { populateForm(snap); toast.success('Version restaurée'); }}
              />
            </div>
          )}

        </DialogContent>
      </Dialog>

      {/* Agrandissement d'une image collée (lightbox) */}
      {/* ── Pont Odoo : devis déposé, il ne reste qu'à cliquer le marque-page ── */}
      <Dialog open={!!odooInfo} onOpenChange={(o) => { if (!o) setOdooInfo(null); }}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader><DialogTitle>
            {odooInfo?.etat === 'cree' ? `Devis ${odooInfo?.numeroOdoo || ''} créé dans Odoo`
              : odooInfo?.etat === 'verifie' ? `Vérification du devis ${odooInfo?.numero}`
              : odooInfo?.etat === 'client' ? 'Quelle société, dans Odoo ?'
              : odooInfo?.etat === 'envoi' ? `Envoi du devis ${odooInfo?.numero}…`
              : `Devis ${odooInfo?.numero} — création impossible`}
          </DialogTitle></DialogHeader>

          <div className="space-y-3 text-sm">
            {odooInfo?.etat === 'envoi' && (
              <p className="text-muted-foreground">
                Odoo crée la commande : recherche du client, des articles, puis des lignes.
                Quelques secondes.
              </p>
            )}

            {/* Plusieurs fiches Odoo portent ce nom : c'est à l'utilisateur de
                dire laquelle, pas à l'application de parier. */}
            {odooInfo?.etat === 'client' && (
              <>
                <p className="text-muted-foreground">{odooInfo.message}</p>
                <div className="max-h-64 overflow-y-auto border border-border rounded divide-y divide-border">
                  {(odooInfo.candidats || []).map(c => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        if (!odooInfo.payload) return;
                        /* Retenue pour ce client : le prompt la proposera, et
                           son id partira avec les envois suivants. */
                        if (odooInfo.clientId) setOdooPartnerId(odooInfo.clientId, { id: c.id, nom: c.nom });
                        lancerOdoo(odooInfo.payload, odooInfo.script || '', {
                          partnerId: c.id, dryRun: odooInfo.dryRun, clientId: odooInfo.clientId,
                        });
                      }}
                      className="w-full text-left px-3 py-2 hover:bg-muted/60"
                    >
                      <span className="font-medium">{c.nom}</span>
                      {c.ville && <span className="text-muted-foreground"> · {c.ville}</span>}
                      {!c.estSociete && (
                        <span className="text-warning text-xs"> · {natureFicheOdoo(c)}</span>
                      )}
                      {(c.rue || c.rue2) && (
                        <span className="block text-xs text-muted-foreground">
                          {[c.rue, c.rue2].filter(Boolean).join(' · ')}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
                {!(odooInfo.candidats || []).length && (
                  <p className="text-destructive text-xs">
                    Créez la fiche dans Odoo, ou corrigez le nom : le bouton « Envoyer »
                    le demande à chaque fois et retient votre réponse.
                  </p>
                )}
              </>
            )}

            {odooInfo?.etat === 'verifie' && (
              <>
                <p>{odooInfo.message}</p>
                <p className="text-xs text-muted-foreground">
                  Rien n'a été écrit dans Odoo. Relancez par « Créer le devis dans Odoo »
                  quand ce relevé vous convient.
                </p>
              </>
            )}

            {odooInfo?.etat === 'cree' && (
              <>
                <p>
                  <strong>{odooInfo.lignes}</strong> ligne(s) ·{' '}
                  <strong>{formatMontant(odooInfo.montantHT || 0)} HT</strong> · brouillon.
                </p>
                {/* Le montant d'Odoo face à celui du CRM, dès la création. */}
                {(() => {
                  const d = devis.find(x => x.numero === odooInfo.numero);
                  if (!d || odooInfo.montantHT === undefined) return null;
                  const crm = calculerTotalDevis(d.lignes, d.fraisPortHT || 0, d.fraisPortTVA ?? 20).totalHT;
                  const ecart = Math.round((odooInfo.montantHT - crm) * 100) / 100;
                  return Math.abs(ecart) <= 0.01
                    ? <p className="text-xs text-green-700 dark:text-green-400">Identique au devis {d.numero} ({formatMontant(crm)} HT).</p>
                    : <p className="text-xs text-warning">Écart avec le devis {d.numero} : CRM {formatMontant(crm)} HT, Odoo {formatMontant(odooInfo.montantHT)} HT ({ecart > 0 ? '+' : ''}{formatMontant(ecart)}). Vérifiez dans Odoo avant d’envoyer.</p>;
                })()}
                <div className="flex items-center gap-3 flex-wrap">
                  {odooInfo.numeroOdoo && (
                    <Button size="sm" onClick={() => envoyerApresOdoo(odooInfo.numero, {
                      numero: odooInfo.numeroOdoo!,
                      ...(odooInfo.orderId ? { id: odooInfo.orderId } : {}),
                      ...(odooInfo.montantHT !== undefined ? { montantHT: odooInfo.montantHT } : {}),
                      le: new Date().toISOString(),
                    })}>
                      <Mail className="w-4 h-4 mr-1.5" /> Envoyer au client
                    </Button>
                  )}
                  {odooInfo.url && (
                    <a href={odooInfo.url} target="_blank" rel="noopener noreferrer"
                       className="inline-flex items-center gap-1.5 text-primary hover:underline">
                      <ExternalLink className="w-3.5 h-3.5" /> Ouvrir le devis dans Odoo
                    </a>
                  )}
                </div>
                {odooInfo.numeroOdoo && (
                  <p className="text-xs text-muted-foreground">
                    Le mail cite « {odooInfo.numero} / {odooInfo.numeroOdoo} » et joint le PDF d'Odoo à côté de celui du CRM.
                  </p>
                )}
              </>
            )}

            {/* Le contact de l'affaire : il part avec le devis, et s'il manque
                chez Odoo il y est créé. On dit lequel des deux. */}
            {odooInfo?.contact && (odooInfo.etat === 'verifie' || odooInfo.etat === 'cree') && (() => {
              const c = odooInfo.contact;
              const texte = {
                aucun: 'Aucun contact de l’affaire sur ce devis.',
                trouve: `Contact de l’affaire : ${c.nom} (trouvé dans Odoo).`,
                'a-creer': `Contact de l’affaire : ${c.nom} — absent d’Odoo, il sera créé sous la société.`,
                cree: `Contact de l’affaire : ${c.nom} — créé dans Odoo.`,
                'champ-absent': `Contact de l’affaire : ${c.nom} — le champ « Contact de l’affaire » manque sur le devis Odoo.`,
                echec: `Contact de l’affaire : ${c.nom} — non rattaché (${c.message || 'erreur Odoo'}).`,
              }[c.etat];
              const alerte = c.etat === 'aucun' || c.etat === 'champ-absent' || c.etat === 'echec';
              return <p className={`text-xs ${alerte ? 'text-warning' : 'text-muted-foreground'}`}>{texte}</p>;
            })()}

            {/* La case Chantier : écrite, puis relue chez Odoo. */}
            {odooInfo?.chantier && odooInfo.chantier.etat !== 'aucun'
              && (odooInfo.etat === 'verifie' || odooInfo.etat === 'cree') && (() => {
              const c = odooInfo.chantier;
              const texte = {
                aucun: '',
                'a-ecrire': `Chantier : ${c.valeur} — ira dans la case Chantier d’Odoo.`,
                ecrit: `Chantier : ${c.valeur} — écrit dans Odoo.`,
                'champ-absent': `Chantier : ${c.valeur} — aucun champ « Chantier » trouvé sur le devis Odoo.`,
                echec: `Chantier : ${c.valeur} — non écrit (${c.message || 'erreur Odoo'}).`,
              }[c.etat];
              const alerte = c.etat === 'champ-absent' || c.etat === 'echec';
              return <p className={`text-xs ${alerte ? 'text-warning' : 'text-muted-foreground'}`}>{texte}</p>;
            })()}

            {/* Les lignes qu'Odoo n'a pas su rattacher à un article : elles
                existent, sous l'article négoce, avec leur désignation dans le
                libellé. Il faut le savoir avant d'envoyer au client. */}
            {/* Une teinte dont la référence Odoo ne se déduit pas (pas de RAL,
                pas de teinte choisie) : la ligne part sans référence plutôt
                que sous la première teinte de la fiche. À vérifier. */}
            {!!odooInfo?.payload?.avertissements?.length && (
              <div className="rounded border border-warning/40 bg-warning/5 p-2">
                <p className="text-xs font-medium text-warning mb-1">À vérifier :</p>
                <ul className="text-xs text-muted-foreground space-y-0.5">
                  {odooInfo.payload.avertissements.map((n, i) => <li key={i}>· {n}</li>)}
                </ul>
              </div>
            )}

            {!!odooInfo?.negoce?.length && (
              <div className="rounded border border-warning/40 bg-warning/5 p-2">
                <p className="text-xs font-medium text-warning mb-1">
                  {odooInfo.negoce.length} ligne(s) en négoce — article Odoo non trouvé :
                </p>
                <ul className="text-xs text-muted-foreground space-y-0.5">
                  {odooInfo.negoce.slice(0, 8).map((n, i) => <li key={i}>· {n}</li>)}
                  {odooInfo.negoce.length > 8 && <li>· …</li>}
                </ul>
              </div>
            )}

            {/* CE QU'ODOO PORTE DÉJÀ, ET QUE NOUS N'AVONS PAS ENREGISTRÉ.
                « Article non trouvé » ne donnait rien à faire : ici on nomme
                les candidats, et un clic fige la correspondance pour de bon. */}
            {!!odooInfo?.aRattacher?.length && (
              <div className="rounded border border-primary/30 bg-primary/5 p-2 space-y-2">
                <p className="text-xs font-medium">
                  Odoo porte peut-être ces articles — retenez la correspondance une fois :
                </p>
                {odooInfo.aRattacher.slice(0, 6).map(a => (
                  <div key={a.ref} className="text-xs space-y-1">
                    <p className="font-medium">
                      {a.ref} <span className="text-muted-foreground font-normal">· {a.desc}</span>
                    </p>
                    {odooRattache[a.ref] ? (
                      <p className="text-success pl-3">✓ rattaché à {odooRattache[a.ref]}</p>
                    ) : (
                      <ul className="pl-3 space-y-1">
                        {a.propositions.map(prop => (
                          <li key={prop.code} className="flex items-center gap-2 flex-wrap">
                            {prop.ecart ? (
                              <span className="text-muted-foreground/70 line-through">
                                {prop.code}
                              </span>
                            ) : (
                              <Button size="sm" variant="outline" className="h-6 px-2 text-[11px]"
                                      onClick={() => rattacherOdoo(a.ref, prop.code)}>
                                Retenir {prop.code}
                              </Button>
                            )}
                            <span className="text-muted-foreground">{prop.nom}</span>
                            <span className="text-muted-foreground/60">
                              {prop.ecart
                                ? prop.ecart.startsWith('teinte')
                                  ? `${prop.ecart} — ce n'est pas la même teinte`
                                  : `conditionnement ${prop.ecart} — ce n'est pas le même produit`
                                : `${prop.note} %`}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            )}

            {!!odooInfo?.erreurs?.length && (
              <div className="rounded border border-destructive/40 bg-destructive/5 p-2">
                <p className="text-xs font-medium text-destructive mb-1">Erreurs :</p>
                <ul className="text-xs text-muted-foreground space-y-0.5">
                  {odooInfo.erreurs.map((e, i) => <li key={i}>· {e}</li>)}
                </ul>
              </div>
            )}

            {/* Repli : le chemin d'avant, intact. Il sert quand le serveur ne
                peut pas écrire dans Odoo — droits refusés, Odoo injoignable. */}
            {odooInfo?.etat === 'echec' && (
              <>
                <p className="text-destructive">{odooInfo.message}</p>
                <p className="text-muted-foreground">
                  Le devis a été déposé pour le pont
                  {odooInfo.transport === 'serveur' ? ' (serveur local du Chiffrage)'
                    : odooInfo.transport === 'presse-papiers' ? ' (presse-papiers)' : ''}.
                  L'ancienne méthode reste disponible :
                </p>
                <ol className="list-decimal pl-5 space-y-1.5">
                  <li>Ouvrez Odoo dans un onglet et connectez-vous.</li>
                  <li>Cliquez sur le marque-page <b>Devis → Odoo</b>.</li>
                </ol>
                <a
                  href="https://www.odoo-sign.fr/web#cids=13&menu_id=178&action=302"
                  target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-primary hover:underline"
                ><ExternalLink className="w-3.5 h-3.5" /> Ouvrir Odoo</a>

                <div className="border-t border-border pt-3">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1.5">
                    Si le marque-page n'est pas installé
                  </p>
                  <p className="text-xs text-muted-foreground mb-2">
                    Glissez ce lien dans votre barre de favoris (une seule fois) :
                  </p>
                  {/* href javascript: — React bloque ce schéma en JSX, d'où l'insertion HTML directe */}
                  <div dangerouslySetInnerHTML={{ __html:
                    '<a href="javascript:(function(){var s=document.createElement(\'script\');s.src=\'https://crmpool.vercel.app/odoo-bridge.js?\'+Date.now();document.body.appendChild(s);})()"'
                    + ' style="display:inline-block;padding:6px 12px;border-radius:8px;background:#7c3aed;color:#fff;font-weight:600;text-decoration:none;cursor:grab">Devis → Odoo</a>' }} />
                </div>

                <div className="border-t border-border pt-3">
                  <button
                    type="button"
                    onClick={async () => {
                      if (!odooInfo?.script) return;
                      await navigator.clipboard.writeText(odooInfo.script);
                      toast.success('Script console copié', { description: 'Odoo → F12 → Console → Ctrl+V → Entrée' });
                    }}
                    className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-4"
                  >Méthode de secours : copier le script pour la console</button>
                </div>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {zoomImage && (
        <div
          className="fixed inset-0 z-[200] bg-black/80 flex items-center justify-center p-4 cursor-zoom-out"
          onClick={() => setZoomImage(null)}
        >
          <img src={zoomImage} alt="" className="max-w-full max-h-full object-contain rounded shadow-2xl" onClick={e => e.stopPropagation()} />
          <button
            type="button"
            onClick={() => setZoomImage(null)}
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/90 text-black flex items-center justify-center hover:bg-white"
            title="Fermer"
          ><XIcon className="w-5 h-5" /></button>
        </div>
      )}

      {/* Détail du calcul de la surcharge énergie par produit (Hausse % éditable, recalcul auto) */}
      {surchargeDetailOpen && (() => {
        const { rows, totalAchat, totalVente } = computeSurchargeEnergieDetail(surchargePctOverrides);
        const setPct = (id: string, v: string) => {
          const n = v === '' ? 0 : parseFloat(v.replace(',', '.'));
          setSurchargePctOverrides(prev => ({ ...prev, [id]: isNaN(n) ? 0 : n }));
        };
        return (
          <Dialog open={surchargeDetailOpen} onOpenChange={setSurchargeDetailOpen}>
            <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
              <DialogHeader className="shrink-0">
                <DialogTitle className="flex items-center gap-2 text-base"><Zap className="w-4 h-4 text-primary" /> Détail surcharge énergie par produit</DialogTitle>
              </DialogHeader>
              <p className="text-[11px] text-muted-foreground shrink-0">Modifiez le <strong>% de hausse</strong> d'une ligne pour recalculer automatiquement. Puis « Appliquer » pour reporter sur la ligne SURCHARGE ENERGIE.</p>
              <div className="flex-1 overflow-auto">
                <table className="w-full text-xs">
                  <thead className="sticky top-0 bg-muted">
                    <tr className="border-b border-border">
                      <th className="text-left px-2 py-1.5 font-medium">Produit</th>
                      <th className="text-left px-2 py-1.5 font-medium">Catégorie</th>
                      <th className="text-right px-2 py-1.5 font-medium">Hausse %</th>
                      <th className="text-right px-2 py-1.5 font-medium">Base achat</th>
                      <th className="text-right px-2 py-1.5 font-medium">Surch. achat</th>
                      <th className="text-right px-2 py-1.5 font-medium">Base vente</th>
                      <th className="text-right px-2 py-1.5 font-medium">Surch. vente</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map(r => (
                      <tr key={r.id} className="border-b border-border/50 hover:bg-muted/30">
                        <td className="px-2 py-1.5 max-w-[200px] truncate" title={r.description}>{r.description}</td>
                        <td className="px-2 py-1.5 text-muted-foreground">{r.categorie}</td>
                        <td className="px-2 py-1.5 text-right">
                          <input
                            type="number" step="0.1" value={surchargePctOverrides[r.id] !== undefined ? surchargePctOverrides[r.id] : r.pct}
                            onChange={e => setPct(r.id, e.target.value)} onFocus={e => e.target.select()}
                            className={`w-16 text-right border rounded px-1 py-0.5 bg-background ${surchargePctOverrides[r.id] !== undefined ? 'border-amber-400 text-amber-600 dark:text-amber-400 font-medium' : 'border-border'}`}
                          />
                          <span className="ml-0.5">%</span>
                        </td>
                        <td className="px-2 py-1.5 text-right text-muted-foreground">{formatMontant(r.baseAchat)}</td>
                        <td className="px-2 py-1.5 text-right font-medium">{r.surchargeAchat > 0 ? formatMontant(r.surchargeAchat) : '—'}</td>
                        <td className="px-2 py-1.5 text-right text-muted-foreground">{formatMontant(r.baseVente)}</td>
                        <td className="px-2 py-1.5 text-right font-medium">{r.surchargeVente > 0 ? formatMontant(r.surchargeVente) : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="sticky bottom-0 bg-muted font-semibold">
                    <tr className="border-t-2 border-border">
                      <td className="px-2 py-2" colSpan={4}>Total surcharge énergie</td>
                      <td className="px-2 py-2 text-right text-primary">{formatMontant(totalAchat)}</td>
                      <td className="px-2 py-2"></td>
                      <td className="px-2 py-2 text-right text-primary">{formatMontant(totalVente)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
              <div className="flex items-center justify-between gap-2 shrink-0 pt-1">
                <p className="text-[11px] text-muted-foreground">Défaut : MMA/PUMA +18% · Mousses PU +13% · Coupe-Feu/Silicones/Acryliques +9% · autres +7%. Exclus : pigments et charges SNL Road.</p>
                <div className="flex gap-2 shrink-0">
                  {Object.keys(surchargePctOverrides).length > 0 && (
                    <Button variant="ghost" size="sm" onClick={() => setSurchargePctOverrides({})}>Réinitialiser</Button>
                  )}
                  <Button size="sm" onClick={() => { applySurchargeEnergie(totalAchat, totalVente); setSurchargeDetailOpen(false); }}>
                    <Check className="w-4 h-4 mr-1" /> Appliquer au devis
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        );
      })()}

      {/* Preview Dialog */}
      {previewDevis && (
        <Dialog open={!!previewDevis} onOpenChange={() => setPreviewDevis(null)}>
          <DialogContent className="max-w-[98vw] md:max-w-[960px] max-h-[95vh] overflow-y-auto p-0 bg-muted/30">
            <DevisPreview devis={previewDevis} client={clients.find(c => c.id === previewDevis.clientId)} produits={produits} lineImages={lineImages} onImageTailleChange={applyLineImageTaille} onUniteSurfaceChange={(u, garder) => changerUniteApercu(previewDevis, u, garder)} onEdit={() => { const d = previewDevis; setPreviewDevis(null); setEditingId(d.id); populateForm(d); setDialogOpen(true); }} onOdoo={odooPermis(previewDevis) ? () => { const d = previewDevis; setPreviewDevis(null); void creerDevisOdooDepuisListe(d); } : undefined} onOptionsChange={setPreviewOptions} initialShowConso={previewDevis.modeCalcul === 'surface' || previewOptions.showConso} initialShowRemise={previewOptions.showRemise} initialShowComposants={previewOptions.showComposants} initialShowKgRecap={previewOptions.showKgRecap} initialShowCoutChantier={previewOptions.showCoutChantier} initialShowCoutLigne={previewOptions.showCoutLigne} initialShowCoutGroupe={previewOptions.showCoutGroupe} initialShowLiens={previewOptions.showLiens} enregistrerAvantImpression={dialogOpen && (previewDevis.id === 'preview' || previewDevis.id === editingId) ? enregistrerFormulaireAvantImpression : undefined} onPrint={() => { /* Un modèle reste un modèle. Imprimé depuis le formulaire : son statut suit aussi, sinon le prochain enregistrement le remettrait. */ if (previewDevis.statut === 'système') return; if (dialogOpenRef.current && previewDevis.id === editingId) setStatut('envoyé'); const updated = { ...previewDevis, statut: 'envoyé' as const }; setPreviewDevis(updated); updateDevis(prev => prev.map(d => d.id === previewDevis.id ? updated : d)); toast.success('Statut mis à jour : Envoyé'); }} onSurfaceChange={(ligneId, val) => { setPreviewDevis(prev => { if (!prev) return prev; const updated = { ...prev, lignes: prev.lignes.map(l => l.id === ligneId ? { ...l, surfaceM2: val || undefined } : l) }; updateDevis(all => all.map(d => d.id === updated.id ? updated : d)); return updated; }); }} />
          </DialogContent>
        </Dialog>
      )}

      <AlertDialog open={reinitOpen} onOpenChange={setReinitOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Réinitialiser le devis</AlertDialogTitle>
            <AlertDialogDescription>
              Toutes les lignes de produit seront effacées, avec leurs groupes et sous-totaux.
              Client, références et conditions sont conservés.
              <br /><br />
              Supprimer aussi les notes ({lignes.filter(l => l.type === 'texte').length} ligne(s) « Note »{notes.trim() ? ' et le champ Notes' : ''}) ?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <Button variant="outline" onClick={() => reinitialiserDevis(false)}>Garder les notes</Button>
            <AlertDialogAction onClick={() => reinitialiserDevis(true)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Supprimer aussi les notes</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmer la suppression</AlertDialogTitle>
            <AlertDialogDescription>Êtes-vous sûr de vouloir supprimer ce devis ? Cette action est irréversible.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={executeDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Supprimer</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Conteneur caché pour génération PDF */}
      {emailDevis && (
        <div
          ref={pdfContainerRef}
          style={{ position: 'fixed', left: '-9999px', top: '0', width: '794px', background: 'white', zIndex: -1 }}
          aria-hidden="true"
        >
          <DevisPreview
            key={`${previewOptions.showConso}-${previewOptions.showRemise}-${previewOptions.showComposants}-${previewOptions.showKgRecap}-${previewOptions.showLiens}-${previewOptions.showCoutChantier}-${previewOptions.showCoutLigne}-${previewOptions.showCoutGroupe}`}
            devis={{ ...emailDevis, statut: 'envoyé' }}
            client={clients.find(c => c.id === emailDevis.clientId)}
            produits={produits}
            lineImages={lineImages}
            hideControls={true}
            initialShowConso={previewOptions.showConso || emailDevis.modeCalcul === 'surface'}
            initialShowRemise={previewOptions.showRemise}
            initialShowComposants={previewOptions.showComposants}
            initialShowKgRecap={previewOptions.showKgRecap}
            initialShowLiens={previewOptions.showLiens}
            initialShowCoutChantier={previewOptions.showCoutChantier}
            initialShowCoutLigne={previewOptions.showCoutLigne} initialShowCoutGroupe={previewOptions.showCoutGroupe}
          />
        </div>
      )}

      <TeintesCompoDialog
        ouvert={!!teintesPour}
        article={teintesPour ? designationProduit(teintesPour.racine) : ''}
        groupes={teintesPour?.groupes ?? []}
        valeurs={teintesPour?.valeurs ?? {}}
        onValider={appliquerTeintes}
        onPlusTard={() => appliquerTeintes(null)}
      />

      <VarianteCompoDialog produit={variantePour?.produit ?? null} onChoix={appliquerVarianteCompo}
        dans={variantePour?.racine ? designationProduit(variantePour.racine) : undefined}
        prixDe={v => prixVarianteCompo(v, resoudrePrixComposant(clients.find(c => c.id === clientId)?.estRevendeur))} />

      <OptionsArticleDialog
        produit={optionsPour?.produit ?? null}
        trouver={id => produitParId(produits, id)}
        onConfirm={choisies => optionsPour && insererOptions(optionsPour.ligneId, choisies)}
        onCancel={fermerOptions}
      />

      {/* Email Dialog */}
      <DevisEmailDialog
        open={!!emailDevis}
        onOpenChange={(open) => { if (!open) setEmailDevis(null); }}
        devis={emailDevis}
        client={emailDevis ? clients.find(c => c.id === emailDevis.clientId) : undefined}
        produits={produits}
        pdfContainerRef={pdfContainerRef}
        previewOptions={previewOptions}
        onPreviewOptionsChange={setPreviewOptions}
        onOdooLie={(lien) => {
          if (!emailDevis) return;
          /* Le store seulement : `emailDevis` reste tel quel, sinon le dialogue
             se réinitialiserait (objet, texte, PDF) sous les yeux. */
          updateDevis(prev => prev.map(d => d.id === emailDevis.id ? { ...d, odoo: lien } : d));
        }}
        onSent={(dateEnvoi) => {
          if (emailDevis) {
            updateDevis(prev => prev.map(d =>
              d.id === emailDevis.id ? { ...d, statut: 'envoyé', dateEnvoi } : d
            ));
            // Le formulaire ouvert porte son propre statut : sans cela l'enregistrement
            // automatique réécrit l'ancien (« brouillon ») par-dessus l'envoi.
            if (dialogOpen && editingId === emailDevis.id) { setStatut('envoyé'); setDateEnvoi(dateEnvoi); }
            toast.success('Devis envoyé — statut et date d\'envoi mis à jour');
            logHistorique({ entiteType: 'devis', entiteId: emailDevis.id, entiteNumero: emailDevis.numero, action: 'envoi_email', details: { destinataire: clients.find(c => c.id === emailDevis.clientId)?.email, dateEnvoi, client: clients.find(c => c.id === emailDevis.clientId)?.nom } });
          }
        }}
      />

      {/* Relance (mail type + devis joint, ou appel) */}
      <SocieteDocumentDialog
        doc={societeDoc}
        onClose={() => setSocieteDoc(null)}
        table="devis"
        type="DEV"
        transfert
        onApply={({ societeId, marque, numero }) => {
          const d = societeDoc;
          if (!d) return;
          updateDevis(prev => prev.map(x => x.id === d.id ? { ...x, societeId, marque, ...(numero ? { numero } : {}) } : x));
          if (numero) logHistorique({ entiteType: 'devis', entiteId: d.id, entiteNumero: numero, action: 'modification', details: { transfert: { de: d.numero, vers: numero, societeId } } });
        }}
      />
      <RelanceDevisDialogs
        devis={relance?.devis ?? null}
        mode={relance?.mode ?? null}
        onClose={() => setRelance(null)}
        ajouterAction={addCrmAction}
      />

      {/* Commande Fournisseur Dialog */}
      <TransportFournisseurDialog fournisseurId={transportFournisseurId} onClose={() => setTransportFournisseurId(null)} />
      <CommandeFournisseurDialog
        open={!!commandeDevis}
        onOpenChange={(open) => { if (!open) setCommandeDevis(null); }}
        devis={commandeDevis}
        produits={produits}
        fournisseurs={fournisseurs}
        produitFournisseurs={produitFournisseurs}
        onSaveCommandes={(commandes) => {
          updateCommandesFournisseur(prev => [...prev, ...commandes]);
        }}
        onPriseStock={(items) => {
          updateProduits(prev => prev.map(p => {
            const item = items.find(i => i.produitId === p.id);
            if (!item) return p;
            return { ...p, stock: Math.max(0, (p.stock ?? 0) - item.quantite) };
          }));
        }}
      />

      {/* Confirmation commande fournisseur quand devis accepté */}
      <AlertDialog open={!!commandeConfirmDevis} onOpenChange={(open) => { if (!open) setCommandeConfirmDevis(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <ShoppingCart className="w-5 h-5" />
              Créer une commande fournisseur ?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Le devis {commandeConfirmDevis?.numero} a été accepté et une <strong>commande client a été créée automatiquement</strong>. Souhaitez-vous également générer les bons de commande fournisseur correspondants ?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Plus tard</AlertDialogCancel>
            <AlertDialogAction onClick={() => {
              setCommandeDevis(commandeConfirmDevis);
              setCommandeConfirmDevis(null);
            }}>
              Créer la commande
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {chatterDevis && (
        <DevisChatter
          open={!!chatterDevis}
          onOpenChange={(open) => { if (!open) { setChatterDevis(null); setChatterMode(null); } }}
          devisId={chatterDevis.id}
          devisNumero={chatterDevis.numero}
          initialMode={chatterMode}
          clients={clients}
          produits={produits}
          onRestore={(snapshot) => {
            updateDevis(prev => prev.map(d => d.id === snapshot.id ? { ...snapshot } : d));
            logHistorique({ entiteType: 'devis', entiteId: snapshot.id, entiteNumero: snapshot.numero, action: 'modification', details: { client: clients.find(c => c.id === snapshot.clientId)?.nom, referenceAffaire: snapshot.referenceAffaire, snapshot: devis.find(d => d.id === snapshot.id) ?? null, note: 'Restauration version précédente' } });
          }}
        />
      )}

      {/* Archive Dialog */}
      <DevisArchiveDialog
        devis={archiveTarget}
        open={archiveDialogOpen}
        onOpenChange={(open) => { setArchiveDialogOpen(open); if (!open) setArchiveTarget(null); }}
        onConfirm={(data) => archiveTarget && confirmArchive(archiveTarget, data)}
        produits={produits}
      />

      {/* CRM Action Dialog (from devis CRM tab) */}
      <CRMActionDialog
        open={crmActionDialogOpen}
        onOpenChange={setCrmActionDialogOpen}
        action={editingCrmAction}
        clients={clients}
        produits={produitsPourCrm}
        defaultDevisId={editingId || undefined}
        defaultClientId={clientId || undefined}
        onSave={async (a) => { const err = await addCrmAction(a); return err ?? null; }}
      />

      <DevisAssistantDialog
        open={assistantOpen}
        onOpenChange={setAssistantOpen}
        produits={produits}
        onInsertLignes={(newLignes) => {
          saveSnapshot();
          const cl = clients.find(c => c.id === clientId);
          const prepared = newLignes.map(l => {
            const prod = l.produitId ? produitParId(produits, l.produitId) : null;
            const isCatalyst = /catalyst|catalyseur/i.test(`${prod?.reference || ''} ${l.description || ''}`);
            // Ligne catalyst → Quantité = nombre d'unités de conditionnement (arrondi sup. du total kg / poids)
            if (isCatalyst && prod?.poids) {
              const totalKg = (l.consommation && l.consommation > 0 && surfaceGlobaleM2 > 0)
                ? surfaceGlobaleM2 * l.consommation
                : (l.quantite || 0); // sinon la quantité fournie par l'IA est le poids total de catalyst en kg
              if (totalKg > 0) {
                const unites = Math.max(1, Math.ceil(totalKg / prod.poids));
                const conso = surfaceGlobaleM2 > 0 ? Math.round((totalKg / surfaceGlobaleM2) * 100000) / 100000 : l.consommation;
                const prix = getPrixLigne(prod, unites, l.variantesChoisies, cl?.estRevendeur);
                return {
                  ...l,
                  quantite: unites,
                  unite: prod.unite || l.unite || 'U',
                  ...(surfaceGlobaleM2 > 0 ? { surfaceM2: surfaceGlobaleM2 } : {}),
                  ...(conso != null ? { consommation: conso } : {}),
                  ...(prix != null ? { prixUnitaireHT: prix } : {}),
                };
              }
            }
            // Autres lignes avec consommation → quantité chantier = conso × surface / poids (en unités)
            if (l.consommation != null && l.consommation > 0 && surfaceGlobaleM2 > 0 && consoPourSurface(prod, l.consommation, uniteSurface) != null) {
              const quantite = calcQuantiteSurface(prod, surfaceGlobaleM2, l.consommation);
              const prix = getPrixLigne(prod, quantite, l.variantesChoisies, cl?.estRevendeur);
              return { ...l, surfaceM2: surfaceGlobaleM2, quantite, ...(prix != null ? { prixUnitaireHT: prix } : {}) };
            }
            return l;
          // L'assistant donne sa conso dans l'unité du devis : au ml, c'est une conso au ml.
          }).map(l => uniteSurface === 'ml' && l.consommation != null ? { ...l, consommationMl: l.consommation, consommation: undefined } : l);
          setLignes(prev => [...prev, ...prepared]);
          setNewLigneId(prepared[prepared.length - 1]?.id ?? null);
        }}
        devisContext={(() => {
          const lines = lignes.map((l, i) => {
            if (l.type === 'groupe') return `[Groupe] ${l.description}`;
            if (l.type === 'texte') return `[Note] ${l.description}`;
            if (l.type === 'soustotal') return `[Sous-total]`;
            const t = calculerTotalLigne(l);
            const prod = l.produitId ? produitParId(produits, l.produitId) : null;
            const poidsKg = prod?.poids ? Math.round(l.quantite * prod.poids * 100) / 100 : null;
            return `${i + 1}. ${l.description || 'sans nom'} | Réf: ${prod?.reference ?? (l.produitId || 'libre')} | Qté: ${l.quantite} ${l.unite || ''}${poidsKg != null ? ` | Poids résine: ${poidsKg} kg` : ''} | Prix HT: ${l.prixUnitaireHT} | Remise: ${l.remise}% | Total HT: ${formatMontant(t.totalHT)}`;
          }).join('\n');
          const total = calculerTotalDevis(lignes, fraisPortHT, fraisPortTVA);
          return `Lignes du devis (${uniteSurface === 'ml' ? 'linéaire global' : 'surface globale'}: ${surfaceGlobaleM2 || 0} ${libelleSurface(uniteSurface)}${uniteSurface === 'ml' ? ', consommations en kg/ml' : ''}):\n${lines}\n\nTotal HT: ${formatMontant(total.totalHT)}\nTotal TTC: ${formatMontant(total.totalTTC)}`;
        })()}
      />

      <DevisVoiceAssistantDialog
        open={voiceAssistantOpen}
        onOpenChange={setVoiceAssistantOpen}
        produits={produits}
        clients={clients.map(c => ({ id: c.id, nom: c.nom, societe: c.societe }))}
        systemes={devis.filter(d => d.statut === 'système').map(d => ({ id: d.id, nom: d.systeme || d.referenceAffaire || d.numero }))}
        devis={devis}
        onApply={(parsed: VoiceDevis) => {
          // Client : correspondance souple sur société / nom
          let matchedClient: typeof clients[number] | undefined;
          if (parsed.client && parsed.client.trim()) {
            const q = parsed.client.trim().toLowerCase();
            matchedClient = clients.find(c => {
              const soc = (c.societe || '').toLowerCase();
              const nom = (c.nom || '').toLowerCase();
              return soc === q || nom === q || (soc && (soc.includes(q) || q.includes(soc))) || (nom && (nom.includes(q) || q.includes(nom)));
            });
            if (!matchedClient) toast.warning(`Client « ${parsed.client} » introuvable — sélectionnez-le manuellement.`);
          }
          const surf = parsed.surface != null && Number(parsed.surface) > 0 ? Number(parsed.surface) : 0;
          // Lignes dictées (en plus du modèle)
          const dictees: LigneDevis[] = (parsed.lignes || []).map(s => {
            const prod = s.produitId ? produitParId(produits, s.produitId) : null;
            return {
              id: generateId(),
              produitId: s.produitId || undefined,
              description: s.description || (prod ? designationProduit(prod) : '') || '',
              quantite: s.quantite || 1,
              unite: s.unite || prod?.unite || 'U',
              prixUnitaireHT: s.prixUnitaireHT != null && s.prixUnitaireHT > 0 ? s.prixUnitaireHT
                : prod ? prixDeBase(prod, s.quantite || 1, matchedClient?.estRevendeur, matchedClient?.niveauTarif || null, undefined, undefined, matchedClient?.remisesParCategorie, matchedClient?.id ?? null) : 0,
              tva: prod?.tva ?? 20,
              remise: s.remise || 0,
              note: s.note || undefined,
            };
          });

          /* Demande par teinte : un pigment par teinte, chiffré à l'écran d'après le
             modèle et les devis réalisés (`demandeTeintes.ts`). Le prix suit le client. */
          const teintes: LigneDevis[] = (parsed.teintes || []).flatMap(t => {
            const prod = produitParId(produits, t.produitId);
            if (!prod) return [];
            return [{
              id: generateId(),
              produitId: prod.id,
              description: designationProduit(prod),
              quantite: t.quantite,
              unite: prod.unite || 'U',
              prixUnitaireHT: getPrixLigne(prod, t.quantite, t.variantesChoisies, matchedClient?.estRevendeur, matchedClient?.niveauTarif || null, matchedClient?.remisesParCategorie, matchedClient?.id ?? null),
              tva: prod.tva ?? 20,
              remise: 0,
              surfaceM2: t.surfaceM2,
              consommation: t.consommation,
              ...(t.variantesChoisies ? { variantesChoisies: t.variantesChoisies } : {}),
            }];
          });
          if (parsed.aVerifier?.length) {
            toast.warning(`À vérifier : ${parsed.aVerifier.join(' — ')}`, { duration: 12000 });
          }

          // Système dicté → cherche un devis modèle (statut « système ») ; celui choisi à l'écran passe avant
          const nq = (parsed.systeme || '').trim().toLowerCase();
          const sysDevis = (parsed.modeleId ? devis.find(d => d.id === parsed.modeleId) : undefined)
            ?? (nq ? devis.find(d => d.statut === 'système' && [d.systeme, d.referenceAffaire, d.numero].some(n => {
              const v = (n || '').toLowerCase();
              return v && (v === nq || v.includes(nq) || nq.includes(v));
            })) : undefined);

          // ── Cas modèle reconnu : VRAIE duplication (lignes + MO + pièces jointes) puis remplissage
          if (sysDevis) {
            duplicateSystemeEtRemplir(sysDevis, { client: matchedClient, chantier: parsed.chantier?.trim(), systeme: parsed.systeme?.trim(), surf, dictees, teintes, noteZones: parsed.noteZones });
            return;
          }

          // ── Cas sans modèle : remplit le formulaire vide ouvert
          saveSnapshot();
          if (matchedClient) { setClientId(matchedClient.id); setContactId(''); }
          if (parsed.chantier && parsed.chantier.trim()) setReferenceAffaire(parsed.chantier.trim());
          if (parsed.systeme && parsed.systeme.trim()) setSysteme(parsed.systeme.trim());
          if (surf > 0) { setModeCalcul('surface'); setSurfaceGlobaleM2(surf); }
          const applySurface = (ls: LigneDevis[]): LigneDevis[] => surf > 0 ? ls.map(l => {
            if (l.type && l.type !== 'ligne') return l;
            const prod = l.produitId ? produitParId(produits, l.produitId) : null;
            if (prod && consoPourSurface(prod, consoDeLigne(l, uniteSurface), uniteSurface) != null) {
              const quantite = calcQuantiteSurface(prod, surf, consoDeLigne(l, uniteSurface));
              const prix = getPrixLigne(prod, quantite, l.variantesChoisies, matchedClient?.estRevendeur, matchedClient?.niveauTarif || null, matchedClient?.remisesParCategorie, matchedClient?.id ?? null);
              return { ...l, quantite, ...(prix != null ? { prixUnitaireHT: prix } : {}) };
            }
            return l;
          }) : ls;
          /* Sans modèle, les zones de la demande partent quand même en note : rien ne se perd. */
          const noteZones: LigneDevis[] = parsed.noteZones?.trim()
            ? [{ id: generateId(), type: 'texte', description: parsed.noteZones.trim(), quantite: 0, unite: '', prixUnitaireHT: 0, tva: 20, remise: 0 }]
            : [];
          const newLignes = [...noteZones, ...applySurface(dictees), ...teintes];
          if (newLignes.length > 0) {
            setLignes(prev => {
              const base = prev.filter(l => !((!l.type || l.type === 'ligne') && !l.produitId && !(l.description || '').trim()));
              return [...base, ...newLignes];
            });
            setNewLigneId(newLignes[newLignes.length - 1]?.id ?? null);
          }
          toast.success('Devis pré-rempli depuis la dictée vocale');
        }}
      />

    </div>
  );
}
