import { useState, useRef, Fragment, useEffect, useCallback, type CSSProperties } from 'react';
import { contenantsCouche, TITRE_CONTENANTS_COUCHE } from '@/lib/contenantsCouche';
import { valeursVisibles } from '@/lib/variantesCompo';
import { type Devis, type Client, type Produit, type LigneDevis, poidsDeLaFiche, couvertureM2, consoPourSurface, consoFiche, libelleSurface, uniteDeLigne, consoDeLigne, calculerTotalLigne, calculerTotalDevis, totalPourMemoire, formatMontant, formatDate } from '@/lib/store';
import { Printer, Pencil, Loader2, Send, FolderOpen, FileText, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useIdentiteDocument } from '@/hooks/useSocietes';
import { imageEnDataUrl } from '@/lib/societes';
import { savePdfFromElement, getStoredDirHandle, writeFileToFolder, generatePdfFromElement, storeDirHandle } from '@/lib/pdfFolder';
import { toast } from 'sonner';
import { coutChantierLigne, coutChantier } from '@/lib/odooSync';
import { getRalInfo } from '@/lib/ralColors';
import { supabase } from '@/integrations/supabase/client';
import { articlesLiesDuDevis } from '@/lib/liensProduit';
import { numeroDuDevisEnBase } from '@/lib/devisEnBase';
import { useSystemes, liensFichesSystemes, systemeEstObjet } from '@/lib/systemes';
import { useProduitImages } from '@/lib/produitImages';
import NoteRiche from '@/components/NoteRiche';
import { noteEnTexte } from '@/lib/noteRiche';

/**
 * Les sous-lignes d'une variante composée dépliée (`detailCompo`), d'après le
 * détail chiffré par l'éditeur (`detailImprime`). Les prix ne s'impriment que
 * s'ils font le prix de la ligne, remise de ligne comprise : un prix de ligne
 * retouché à la main laisserait sinon un détail qui ne tombe pas juste — on
 * imprime alors les seules quantités.
 */
function lignesDetail(l: Devis['lignes'][number]): { designation: string; quantite: string; unite: string; prixUnitaire: number | null; total: number | null; teinte?: string }[] {
  // `detailImprime` n'existe que si le détail doit s'imprimer (dépliée ou composition modifiée, œil ouvert).
  if (l.detailMasque || !l.detailImprime?.length) return [];
  const somme = l.detailImprime.reduce((s, d) => s + d.quantite * d.prixUnitaire, 0);
  const juste = Math.abs(somme - l.prixUnitaireHT) <= 0.02;
  const remise = 1 - (l.remise || 0) / 100;
  // Le contrôle porte sur TOUS les composants ; seuls ceux dont l'œil est ouvert s'impriment.
  return l.detailImprime.filter(d => !d.masque).map(d => {
    const q = d.quantite * (l.quantite || 0);
    return {
      designation: d.designation,
      teinte: d.teinte,
      quantite: String(Math.round(q * 1000) / 1000).replace('.', ','),
      unite: d.unite,
      prixUnitaire: juste ? Math.round(d.prixUnitaire * remise * 100) / 100 : null,
      total: juste ? Math.round(q * d.prixUnitaire * remise * 100) / 100 : null,
    };
  });
}

/** Désignation d'une ligne : revient à la ligne pour que le tableau tienne dans la page (voir l'usage). */
/** Pastille « Pour mémoire » : styles en ligne, rendus tels quels au PDF (html2canvas). */
const PM_PASTILLE: CSSProperties = {
  display: 'inline-block', backgroundColor: '#F59E0B', color: '#fff', fontSize: '0.62rem', fontWeight: 'bold',
  letterSpacing: '0.04em', padding: '0 5px', borderRadius: '3px', height: '16px', lineHeight: '16px',
  whiteSpace: 'nowrap', verticalAlign: 'middle', flexShrink: 0, textTransform: 'uppercase',
};
const PM_FOND: CSSProperties = { backgroundColor: '#FFF7E6' };

/** Total HT d'une ligne : « PM » et le montant entre parenthèses, en gris, pour une ligne pour mémoire. */
function montantLigne(l: LigneDevis, totalHT: number) {
  if (!l.pourMemoire) return totalHT !== 0 ? formatMontant(totalHT) : '';
  return (
    <span style={{ whiteSpace: 'nowrap' }}>
      <span style={PM_PASTILLE}>PM</span><br />
      <span style={{ fontStyle: 'italic', fontWeight: 'normal', color: '#777', fontSize: '0.92em' }}>({formatMontant(totalHT)})</span>
    </span>
  );
}

const DESIGNATION_QUI_SE_COUPE: CSSProperties = {
  whiteSpace: 'pre-line', overflowWrap: 'anywhere', minWidth: 0, flex: '0 1 auto',
};

// ─── Couleurs RAL Classic — conservé pour compatibilité (utilise ralColors.ts) ─
const RAL_COLORS: Record<string, { hex: string; dark: boolean; white?: boolean }> = {
  '1000':{ hex:'#CDB77F', dark:false }, '1001':{ hex:'#C8A86B', dark:false }, '1002':{ hex:'#C99840', dark:false }, '1003':{ hex:'#F9A800', dark:false },
  '1004':{ hex:'#E49300', dark:false }, '1005':{ hex:'#CB7B28', dark:true  }, '1006':{ hex:'#E2781E', dark:true  }, '1007':{ hex:'#E7831A', dark:true  },
  '1011':{ hex:'#AF7C36', dark:true  }, '1012':{ hex:'#E0C12A', dark:false }, '1013':{ hex:'#EDE3CE', dark:false }, '1014':{ hex:'#DED09E', dark:false },
  '1015':{ hex:'#E6D2AE', dark:false }, '1016':{ hex:'#EACC00', dark:false }, '1017':{ hex:'#F4A100', dark:false }, '1018':{ hex:'#F4DC00', dark:false },
  '1019':{ hex:'#9E8E78', dark:true  }, '1020':{ hex:'#BAAC74', dark:false }, '1021':{ hex:'#F4CA00', dark:false }, '1023':{ hex:'#FFC000', dark:false },
  '1024':{ hex:'#B89050', dark:true  }, '1026':{ hex:'#FFFF00', dark:false }, '1027':{ hex:'#A88332', dark:true  }, '1028':{ hex:'#FF9B00', dark:false },
  '1032':{ hex:'#E4AC00', dark:false }, '1033':{ hex:'#F4800A', dark:true  }, '1034':{ hex:'#EBA850', dark:false }, '1035':{ hex:'#9E8850', dark:true  },
  '1036':{ hex:'#786030', dark:true  }, '1037':{ hex:'#E88000', dark:true  },
  '2000':{ hex:'#D46800', dark:true  }, '2001':{ hex:'#BE3C00', dark:true  }, '2002':{ hex:'#CB2A00', dark:true  }, '2003':{ hex:'#E45C20', dark:true  },
  '2004':{ hex:'#E44800', dark:true  }, '2005':{ hex:'#FF2800', dark:true  }, '2007':{ hex:'#FFA000', dark:false }, '2008':{ hex:'#D04010', dark:true  },
  '2009':{ hex:'#E04400', dark:true  }, '2010':{ hex:'#D05828', dark:true  }, '2011':{ hex:'#E06000', dark:true  }, '2012':{ hex:'#CC5434', dark:true  },
  '2013':{ hex:'#983428', dark:true  },
  '3000':{ hex:'#AA2010', dark:true  }, '3001':{ hex:'#9C1C10', dark:true  }, '3002':{ hex:'#9C1C18', dark:true  }, '3003':{ hex:'#801010', dark:true  },
  '3004':{ hex:'#701014', dark:true  }, '3005':{ hex:'#5C1014', dark:true  }, '3007':{ hex:'#3C0C10', dark:true  }, '3009':{ hex:'#6C3028', dark:true  },
  '3011':{ hex:'#782020', dark:true  }, '3012':{ hex:'#C49080', dark:true  }, '3013':{ hex:'#902820', dark:true  }, '3014':{ hex:'#C48080', dark:true  },
  '3015':{ hex:'#D4A0A0', dark:false }, '3016':{ hex:'#A03428', dark:true  }, '3017':{ hex:'#C44050', dark:true  }, '3018':{ hex:'#C43050', dark:true  },
  '3020':{ hex:'#CC0000', dark:true  }, '3022':{ hex:'#D46858', dark:true  }, '3024':{ hex:'#FF2020', dark:true  }, '3026':{ hex:'#FF2020', dark:true  },
  '3027':{ hex:'#AC1440', dark:true  }, '3028':{ hex:'#CC2020', dark:true  }, '3031':{ hex:'#AC3030', dark:true  }, '3032':{ hex:'#701414', dark:true  },
  '3033':{ hex:'#C44030', dark:true  },
  '4001':{ hex:'#886090', dark:true  }, '4002':{ hex:'#943054', dark:true  }, '4003':{ hex:'#CE4090', dark:true  }, '4004':{ hex:'#641040', dark:true  },
  '4005':{ hex:'#8060A0', dark:true  }, '4006':{ hex:'#982070', dark:true  }, '4007':{ hex:'#4C1048', dark:true  }, '4008':{ hex:'#803080', dark:true  },
  '4009':{ hex:'#A07898', dark:true  }, '4010':{ hex:'#BE3090', dark:true  }, '4011':{ hex:'#806898', dark:true  }, '4012':{ hex:'#6C6080', dark:true  },
  '5000':{ hex:'#2E4D8C', dark:true  }, '5001':{ hex:'#1C4068', dark:true  }, '5002':{ hex:'#1428A0', dark:true  }, '5003':{ hex:'#1E3060', dark:true  },
  '5004':{ hex:'#141828', dark:true  }, '5005':{ hex:'#1040A0', dark:true  }, '5007':{ hex:'#3C6090', dark:true  }, '5008':{ hex:'#243040', dark:true  },
  '5009':{ hex:'#285080', dark:true  }, '5010':{ hex:'#0C4080', dark:true  }, '5011':{ hex:'#1C2444', dark:true  }, '5012':{ hex:'#3478B8', dark:true  },
  '5013':{ hex:'#1C2C60', dark:true  }, '5014':{ hex:'#6078A8', dark:true  }, '5015':{ hex:'#1470C0', dark:true  }, '5017':{ hex:'#0858A0', dark:true  },
  '5018':{ hex:'#3C8888', dark:true  }, '5019':{ hex:'#1C5C90', dark:true  }, '5020':{ hex:'#1C3840', dark:true  }, '5021':{ hex:'#287880', dark:true  },
  '5022':{ hex:'#201C60', dark:true  }, '5023':{ hex:'#3C5888', dark:true  }, '5024':{ hex:'#6090B0', dark:true  }, '5025':{ hex:'#2C6878', dark:true  },
  '5026':{ hex:'#10304C', dark:true  },
  '6000':{ hex:'#3C7060', dark:true  }, '6001':{ hex:'#286030', dark:true  }, '6002':{ hex:'#286428', dark:true  }, '6003':{ hex:'#4C5840', dark:true  },
  '6004':{ hex:'#1C4440', dark:true  }, '6005':{ hex:'#1C3C28', dark:true  }, '6006':{ hex:'#303828', dark:true  }, '6007':{ hex:'#28361C', dark:true  },
  '6008':{ hex:'#30301C', dark:true  }, '6009':{ hex:'#243018', dark:true  }, '6010':{ hex:'#447828', dark:true  }, '6011':{ hex:'#6C8C50', dark:true  },
  '6012':{ hex:'#303C34', dark:true  }, '6013':{ hex:'#8C8C60', dark:true  }, '6014':{ hex:'#484840', dark:true  }, '6015':{ hex:'#3C3C30', dark:true  },
  '6016':{ hex:'#1C7048', dark:true  }, '6017':{ hex:'#487830', dark:true  }, '6018':{ hex:'#5C9030', dark:true  }, '6019':{ hex:'#C0D8A8', dark:false },
  '6020':{ hex:'#304428', dark:true  }, '6021':{ hex:'#7C9868', dark:true  }, '6022':{ hex:'#3C3018', dark:true  }, '6024':{ hex:'#308050', dark:true  },
  '6025':{ hex:'#487038', dark:true  }, '6026':{ hex:'#1C5840', dark:true  }, '6027':{ hex:'#80C8C0', dark:false }, '6028':{ hex:'#2C5430', dark:true  },
  '6029':{ hex:'#1C7830', dark:true  }, '6032':{ hex:'#287850', dark:true  }, '6033':{ hex:'#408880', dark:true  }, '6034':{ hex:'#80C0B8', dark:false },
  '6035':{ hex:'#1C4A20', dark:true  }, '6036':{ hex:'#1C5048', dark:true  }, '6037':{ hex:'#008040', dark:true  }, '6038':{ hex:'#00C840', dark:false },
  '7000':{ hex:'#788C90', dark:true  }, '7001':{ hex:'#8C9898', dark:true  }, '7002':{ hex:'#808070', dark:true  }, '7003':{ hex:'#787868', dark:true  },
  '7004':{ hex:'#989898', dark:true  }, '7005':{ hex:'#686C64', dark:true  }, '7006':{ hex:'#747060', dark:true  }, '7008':{ hex:'#6C6040', dark:true  },
  '7009':{ hex:'#5C6058', dark:true  }, '7010':{ hex:'#585C54', dark:true  }, '7011':{ hex:'#505860', dark:true  }, '7012':{ hex:'#585C60', dark:true  },
  '7013':{ hex:'#585448', dark:true  }, '7015':{ hex:'#50545C', dark:true  }, '7016':{ hex:'#383E44', dark:true  }, '7021':{ hex:'#2C3038', dark:true  },
  '7022':{ hex:'#4C4C48', dark:true  }, '7023':{ hex:'#808078', dark:true  }, '7024':{ hex:'#484C54', dark:true  }, '7026':{ hex:'#384044', dark:true  },
  '7030':{ hex:'#989080', dark:true  }, '7031':{ hex:'#606870', dark:true  }, '7032':{ hex:'#B8B4A0', dark:false }, '7033':{ hex:'#888C7C', dark:true  },
  '7034':{ hex:'#908C70', dark:true  }, '7035':{ hex:'#C8C8C0', dark:false }, '7036':{ hex:'#A0949C', dark:true  }, '7037':{ hex:'#7C7C7C', dark:true  },
  '7038':{ hex:'#B4B4A8', dark:false }, '7039':{ hex:'#6C6860', dark:true  }, '7040':{ hex:'#9898A4', dark:true  }, '7042':{ hex:'#8C8C8C', dark:true  },
  '7043':{ hex:'#545454', dark:true  }, '7044':{ hex:'#C0BCB0', dark:false }, '7045':{ hex:'#909090', dark:true  }, '7046':{ hex:'#808088', dark:true  },
  '7047':{ hex:'#C8C8C8', dark:false }, '7048':{ hex:'#888078', dark:true  },
  '8000':{ hex:'#886040', dark:true  }, '8001':{ hex:'#985028', dark:true  }, '8002':{ hex:'#784848', dark:true  }, '8003':{ hex:'#7C4820', dark:true  },
  '8004':{ hex:'#8C4830', dark:true  }, '8007':{ hex:'#6C4028', dark:true  }, '8008':{ hex:'#7C5030', dark:true  }, '8009':{ hex:'#604034', dark:true  },
  '8010':{ hex:'#5C3828', dark:true  }, '8011':{ hex:'#4C2C20', dark:true  }, '8012':{ hex:'#642424', dark:true  }, '8014':{ hex:'#402820', dark:true  },
  '8015':{ hex:'#602420', dark:true  }, '8016':{ hex:'#482420', dark:true  }, '8017':{ hex:'#402020', dark:true  }, '8019':{ hex:'#382C28', dark:true  },
  '8022':{ hex:'#201818', dark:true  }, '8023':{ hex:'#A04820', dark:true  }, '8024':{ hex:'#7C5038', dark:true  }, '8025':{ hex:'#7C6050', dark:true  },
  '8028':{ hex:'#483828', dark:true  }, '8029':{ hex:'#7C3C28', dark:true  },
  '9001':{ hex:'#ECDCCC', dark:false, white:true }, '9002':{ hex:'#E0D8D0', dark:false }, '9003':{ hex:'#F0EEE8', dark:false, white:true }, '9004':{ hex:'#2C2C2C', dark:true  },
  '9005':{ hex:'#0C0C0C', dark:true  }, '9006':{ hex:'#A0A0A0', dark:false }, '9007':{ hex:'#888888', dark:true  }, '9010':{ hex:'#F4F0E8', dark:false, white:true },
  '9011':{ hex:'#1C1C1C', dark:true  }, '9016':{ hex:'#F4F4F0', dark:false, white:true }, '9017':{ hex:'#1C1C1C', dark:true  }, '9018':{ hex:'#D8D8D0', dark:false },
  '9022':{ hex:'#909088', dark:true  }, '9023':{ hex:'#808080', dark:true  },
};

function getRalStyle(text: string): { backgroundColor: string; color: string; border?: string; ralNum: string; quartz?: string } | undefined {
  const info = getRalInfo(text);
  if (!info) return undefined;
  return {
    backgroundColor: info.hex,
    color: info.dark ? '#ffffff' : '#1a1a1a',
    ralNum: info.num,
    quartz: info.quartz,
    ...(info.white ? { border: '1px solid #ccc' } : {}),
  };
}

/** Pastille RAL (couleur réelle) — celle des lignes, reprise pour les sous-lignes d'un détail. */
function PastilleRal({ texte }: { texte: string }) {
  const rs = getRalStyle(texte);
  if (!rs) return <span style={{ marginLeft: '6px', fontSize: '0.7rem', color: '#555', fontStyle: 'normal' }}>{texte}</span>;
  return (
    <span style={{ backgroundColor: rs.backgroundColor, color: rs.color, padding: '0 6px', borderRadius: '4px', fontSize: '0.65rem', fontWeight: 'bold', fontStyle: 'normal', marginLeft: '6px', display: 'inline-block', verticalAlign: 'middle', letterSpacing: '0.04em', height: '20px', lineHeight: '20px', ...(rs.border ? { border: rs.border } : {}) }}>
      {rs.quartz ? `${rs.quartz} · RAL ${rs.ralNum}` : `RAL ${rs.ralNum}`}
    </span>
  );
}

/** Une sous-ligne du détail porte son propre RAL : celui de la ligne principale lui cède la place. */
const ralSurDetail = (l: Devis['lignes'][number]) => lignesDetail(l).some(d => !!d.teinte && !!getRalStyle(d.teinte));

interface Props {
  devis: Devis;
  client?: Client;
  produits?: Produit[];
  onEdit?: () => void;
  /** Crée le devis dans Odoo, par le même envoi que le menu du devis. Absent : pas de bouton. */
  onOdoo?: () => void;
  hideControls?: boolean;
  initialShowConso?: boolean;
  initialShowRemise?: boolean;
  initialShowComposants?: boolean;
  initialShowKgRecap?: boolean;
  initialShowCoutChantier?: boolean;
  /** Coût chantier consommé de chaque ligne, entre parenthèses sous son Total HT. */
  initialShowCoutLigne?: boolean;
  /** Coût chantier de chaque groupe, sur son sous-total et détaillé sous « Coût chantier ». */
  initialShowCoutGroupe?: boolean;
  initialShowLiens?: boolean;
  onOptionsChange?: (opts: { showConso: boolean; showRemise: boolean; showComposants: boolean; showKgRecap: boolean; showCoutChantier: boolean; showCoutLigne?: boolean; showLiens?: boolean; showCoutGroupe?: boolean }) => void;
  onPrint?: () => void;
  /**
   * Enregistre le devis ouvert dans le formulaire avant l'impression et rend son
   * id (null = enregistrement impossible : l'impression est annulée). Sans lui,
   * l'aperçu imprime `devis.id` — à condition qu'il soit en base (voir `handlePrint`).
   */
  enregistrerAvantImpression?: () => string | null;
  lineImages?: Record<string, LineImg[]>;
  onSurfaceChange?: (ligneId: string, val: number) => void;
  /** Passe le devis en m² ou en ml depuis l'aperçu ; `garderValeurs` = les consos affichées étaient déjà dans la nouvelle unité. */
  onUniteSurfaceChange?: (u: 'm2' | 'ml', garderValeurs: boolean) => void;
  /** Changement live de la taille d'impression d'une image collée (aperçu) */
  onImageTailleChange?: (ligneId: string, url: string, taille: number) => void;
}

// taille = pourcentage de largeur à l'impression (10–100). Compat ancien S/M/L.
export interface LineImg { url: string; name: string; taille?: number }
export function parseImgPct(v: unknown): number {
  if (typeof v === 'number' && !isNaN(v)) return v;
  if (v === 'S') return 30; if (v === 'M') return 55; if (v === 'L') return 100;
  const n = parseFloat(String(v)); return isNaN(n) ? 100 : n;
}

export default function DevisPreview({ devis, client, produits = [], onEdit, onOdoo, hideControls = false, initialShowConso = false, initialShowRemise = false, initialShowComposants = false, initialShowKgRecap = true, initialShowCoutChantier = false, initialShowCoutLigne = false, initialShowCoutGroupe = false, initialShowLiens = false, onOptionsChange, onPrint, enregistrerAvantImpression, lineImages = {}, onSurfaceChange, onUniteSurfaceChange, onImageTailleChange }: Props) {
  /** Société et marque du devis : logo, coordonnées et pied de page. */
  const identite = useIdentiteDocument(devis);
  const [showConso, setShowConso] = useState(initialShowConso);
  const [showRemise, setShowRemise] = useState(initialShowRemise);
  const [showComposants, setShowComposants] = useState(initialShowComposants);
  const [showKgRecap, setShowKgRecap] = useState(initialShowKgRecap);
  const [showCoutChantier, setShowCoutChantier] = useState(initialShowCoutChantier);
  const [showCoutLigne, setShowCoutLigne] = useState(initialShowCoutLigne);
  const [showCoutGroupe, setShowCoutGroupe] = useState(initialShowCoutGroupe);
  // Passage m² ↔ ml demandé dans l'aperçu, en attente de la question « garder les valeurs ? ».
  const [uniteEnAttente, setUniteEnAttente] = useState<'m2' | 'ml' | null>(null);
  const [showLiens, setShowLiens] = useState(initialShowLiens);
  const { principaleDe, chargement: chargementImages } = useProduitImages();
  const { systemes } = useSystemes();
  const [printing, setPrinting] = useState(false);
  const [pdfMode, setPdfMode] = useState(false);
  const printAreaRef = useRef<HTMLDivElement>(null);
  const [pdfDialog, setPdfDialog] = useState(false);
  const [pdfFileName, setPdfFileName] = useState('');
  const [savedFolderName, setSavedFolderName] = useState<string | null>(null);
  /* Numéro relu EN BASE au moment d'imprimer : c'est lui qui part sur le PDF,
     jamais le numéro affiché avant l'enregistrement (attribué par le serveur). */
  const [numeroEnBase, setNumeroEnBase] = useState<{ id: string; numero: string } | null>(null);
  const numeroImprime = numeroEnBase && numeroEnBase.id === devis.id ? numeroEnBase.numero : devis.numero;
  // Ref mis à jour pendant le rendu de la table m²/conso — lu dans la section Totaux
  const coutChantierRef = useRef<number | null>(null);
  const coutChantierTotalRef = useRef<number>(0);
  const [surfaceGlobale, setSurfaceGlobale] = useState<number>(devis.surfaceGlobaleM2 || 0);
  // m² ou ml : au ml la surface est un linéaire, la conso celle de la fiche au ml (kg/ml).
  const uniteSurface = devis.uniteSurface;
  const uS = libelleSurface(uniteSurface);
  // Une ligne peut avoir sa propre unité (joints au ml sous un sol au m²).
  const uniteL = (l: { uniteSurface?: 'm2' | 'ml' }) => uniteDeLigne(l, uniteSurface);
  const uL = (l: { uniteSurface?: 'm2' | 'ml' }) => libelleSurface(uniteL(l));
  // La conso d'une ligne dans l'autre unité que le devis porte son unité (« 0,25 /ml »).
  const consoUniteEl = (l: { uniteSurface?: 'm2' | 'ml' }) => uniteL(l) !== (uniteSurface ?? 'm2')
    ? <span className="text-[9px] text-muted-foreground"> /{uL(l)}</span> : null;
  // surfacesParLigne : overrides individuels seulement — {} par défaut → fallback sur surfaceGlobale
  const [surfacesParLigne, setSurfacesParLigne] = useState<Record<string, number>>({});
  // Images associées aux lignes (fetched depuis Supabase + merged avec lineImages prop)
  const [fetchedLineImages, setFetchedLineImages] = useState<Record<string, LineImg[]>>({});
  const loadLineImages = useCallback(async () => {
    if (!devis.id || devis.id === 'preview') return;
    const { data } = await supabase
      .from('devis_pieces_jointes')
      .select('*')
      .eq('devis_id', devis.id)
      .eq('type', 'fichier')
      .not('ligne_id', 'is', null);
    if (!data) return;
    const map: Record<string, LineImg[]> = {};
    for (const row of data as any[]) {
      if (!row.ligne_id || !row.fichier_mime?.startsWith('image/')) continue;
      if (!map[row.ligne_id]) map[row.ligne_id] = [];
      map[row.ligne_id].push({ url: row.fichier_url ?? '', name: row.fichier_nom ?? '', taille: parseImgPct(row.image_taille) });
    }
    setFetchedLineImages(map);
  }, [devis.id]);
  useEffect(() => { loadLineImages(); }, [loadLineImages]);
  /** Coût chantier consommé d'une ligne : entre parenthèses, en gris comme le prix au kg, sous le Total HT. */
  function coutLigneEl(cout: number) {
    if (!showCoutLigne || !(cout > 0)) return null;
    return <div className="text-[10px] font-normal text-muted-foreground whitespace-nowrap" title="Coût chantier consommé de la ligne">({formatMontant(cout)})</div>;
  }

  /**
   * Coût chantier de chaque groupe du devis : la somme des coûts de ses lignes
   * (`coutLigneDevis`, le calcul de la conception), rapportée à la plus
   * grande surface de ses lignes, dans l'unité de celle-ci (sol en €/m²,
   * joints en €/ml).
   */
  function coutsParGroupe() {
    type G = { id: string; titre: string; lignes: typeof devis.lignes };
    const groupes: G[] = [];
    let cur: G | null = null;
    for (const l of devis.lignes) {
      if (l.type === 'groupe') { cur = { id: l.id, titre: noteEnTexte(l.description), lignes: [] }; groupes.push(cur); }
      else if (l.type === 'soustotal') cur = null;
      else if (cur && l.type !== 'texte') cur.lignes.push(l);
    }
    return groupes.map(g => {
      let total = 0, surface = 0;
      let unite = uniteL({});
      for (const l of g.lignes) {
        const s = getSurfaceLigne(l.id) || (uniteL(l) === (uniteSurface ?? 'm2') ? surfaceGlobale : 0);
        total += coutLigneDevis(l, s);
        if (s > surface) { surface = s; unite = uniteL(l); }
      }
      return { id: g.id, titre: g.titre, total, surface: surface > 0 ? surface : null, unite, parUnite: total > 0 && surface > 0 ? Math.round(total / surface * 100) / 100 : null };
    });
  }
  /** Coût chantier d'un groupe, devant le libellé de son sous-total (option « Coût / groupe »). */
  function coutGroupeEl(gid: string | null | undefined) {
    if (!showCoutGroupe || !gid) return null;
    const g = coutsParGroupe().find(x => x.id === gid);
    /* Sans surface (signalisation verticale : panneaux, mâts, colliers), le
       coût chantier ne serait que le sous-total répété : il ne s'affiche pas. */
    if (!g || !(g.total > 0) || g.parUnite == null) return null;
    return (
      <span className="font-normal not-italic normal-case tracking-normal text-[10px] text-muted-foreground whitespace-nowrap">
        Coût chantier {formatMontant(g.total)}{g.parUnite != null && <> · {g.parUnite.toFixed(2).replace('.', ',')} €/{libelleSurface(g.unite)}</>}
      </span>
    );
  }

  function getSurfaceLigne(ligneId: string): number {
    if (surfacesParLigne[ligneId] !== undefined) return surfacesParLigne[ligneId];
    const ligne = devis.lignes.find(l => l.id === ligneId);
    return ligne?.surfaceM2 || 0;
  }
  /* Les lignes aux surfaces de l'aperçu : le coût chantier du catalyseur se
     compte sur la résine CONSOMMÉE des autres lignes (`coutCatalyseConsommee`). */
  const lignesAuxSurfaces = devis.lignes.map(l => ({ ...l, surfaceM2: getSurfaceLigne(l.id) || undefined }));
  const coutLigneDevis = (l: LigneDevis, surface: number) =>
    coutChantierLigne({ ...l, surfaceM2: surface || undefined }, produits, surfaceGlobale, uniteSurface, lignesAuxSurfaces);
  /** En « Qté chantier » : les contenants de la couche seule, en gris sous la quantité — hors total. */
  const contenantsDeCouche = (l: LigneDevis) => {
    if (l.qteMode !== 'chantier' || !l.produitId) return null;
    const prod = produits.find(p => p.id === l.produitId);
    const u = uniteL(l);
    const surface = getSurfaceLigne(l.id);
    const conso = consoPourSurface(prod, consoDeLigne(l, u), u) ?? consoDeLigne(l, u) ?? consoFiche(prod, u);
    const couverture = u === 'ml' ? null : couvertureM2(prod);
    const info = contenantsCouche(l, surface > 0 && conso ? surface * conso : null, couverture ?? prod?.poids, couverture ? 'm²' : 'kg');
    return info
      ? <div style={{ fontSize: '9px', fontWeight: 'normal', color: '#888', whiteSpace: 'nowrap' }} title={TITRE_CONTENANTS_COUCHE}>{info}</div>
      : null;
  };
  function setSurface(ligneId: string, val: number) {
    setSurfacesParLigne(prev => ({ ...prev, [ligneId]: val }));
    onSurfaceChange?.(ligneId, val);
  }
  function updateSurfaceGlobale(val: number) {
    setSurfaceGlobale(val);
    // Pré-remplit uniquement les lignes sans surface individuelle déjà saisie
    setSurfacesParLigne(prev => {
      const next = { ...prev };
      for (const l of devis.lignes) {
        // Une ligne dans l'autre unité ne reçoit pas la surface globale.
        if (!next[l.id] && !l.surfaceM2 && uniteL(l) === (uniteSurface ?? 'm2')) next[l.id] = val;
      }
      return next;
    });
  }

  // Calcul des totaux avec les surfaces locales (pour recalcul qté si surface mode)
  const lignesEffectives = devis.lignes.filter(l => l.type !== 'groupe' && l.type !== 'soustotal' && l.type !== 'texte').map(l => {
    const surface = getSurfaceLigne(l.id);
    if (!showConso || !surface) return l;
    const prod = l.produitId ? produits.find(p => p.id === l.produitId) : null;
    // Pour les produits composites, ne pas recalculer la quantité depuis la surface
    const isComposite = !!(prod?.composants && prod.composants.length > 0);
    if (isComposite) return { ...l, surfaceM2: surface };
    /* LA QUANTITÉ RETENUE AU DEVIS FAIT FOI. Elle peut venir de « Qté
       chantier » (besoin cumulé de plusieurs lignes, 0 sur celles dont
       l'article est porté ailleurs) ou d'une saisie forcée : la recalculer
       ici à la surface la faisait diverger du devis (4 rouleaux de toile au
       lieu d'1). On ne recalcule que si la surface a été retouchée DANS
       l'aperçu, ligne par ligne ou par la surface globale. */
    const modifiee = surfacesParLigne[l.id] !== undefined && surfacesParLigne[l.id] !== (l.surfaceM2 || 0);
    if (!modifiee) return { ...l, surfaceM2: surface };
    const consoSurface = consoPourSurface(prod, consoDeLigne(l, uniteL(l)) || undefined, uniteL(l));
    if (consoSurface != null && prod) {
      // Math.ceil identique à calcQuantiteSurface dans Devis.tsx → totaux cohérents
      const couverture = uniteL(l) === 'ml' ? null : couvertureM2(prod);
      const newQty = Math.ceil(surface * consoSurface / (couverture ?? prod.poids!) - 1e-9);
      return { ...l, surfaceM2: surface, quantite: newQty > 0 ? newQty : l.quantite };
    }
    return { ...l, surfaceM2: surface };
  });

  const totals = calculerTotalDevis(lignesEffectives, devis.fraisPortHT || 0, devis.fraisPortTVA ?? 20);
  // Fusion : prop lineImages (session courante) + fetchedLineImages (Supabase persisté)
  // lineImages prend priorité (contient les URLs fraîches de la session)
  const allLineImages: Record<string, LineImg[]> = {};
  for (const [k, v] of Object.entries(fetchedLineImages)) allLineImages[k] = [...v];
  for (const [k, v] of Object.entries(lineImages)) {
    if (v.length > 0) allLineImages[k] = v; // remplace complètement (URLs session = plus à jour)
  }

  // ─── Utilitaire : redimensionne une URL image en data URL (canvas) ───────────
  // W×H = dimensions cibles (contain, fond blanc)
  function resizeUrlToDataUrl(url: string, W: number, H: number): Promise<string> {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const c = document.createElement('canvas');
          c.width = W; c.height = H;
          const ctx = c.getContext('2d')!;
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, W, H);
          const ratio = Math.min(W / img.naturalWidth, H / img.naturalHeight);
          const nw = img.naturalWidth * ratio, nh = img.naturalHeight * ratio;
          ctx.drawImage(img, (W - nw) / 2, (H - nh) / 2, nw, nh);
          resolve(c.toDataURL('image/jpeg', 0.85));
        } catch { resolve(''); }
      };
      img.onerror = () => resolve('');
      img.src = url;
    });
  }

  // Redimensionne en conservant le ratio (sans marge blanche), borné à maxW×maxH — html2canvas-safe
  function resizeUrlContain(url: string, maxW: number, maxH: number): Promise<string> {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const ratio = Math.min(maxW / img.naturalWidth, maxH / img.naturalHeight, 1);
          const w = Math.max(1, Math.round(img.naturalWidth * ratio));
          const h = Math.max(1, Math.round(img.naturalHeight * ratio));
          const c = document.createElement('canvas');
          c.width = w; c.height = h;
          const ctx = c.getContext('2d')!;
          ctx.drawImage(img, 0, 0, w, h);
          resolve(c.toDataURL('image/jpeg', 0.85));
        } catch { resolve(''); }
      };
      img.onerror = () => resolve('');
      img.src = url;
    });
  }

  // Images des lignes « texte libre » (captures d'écran) — data URL plus grande, ratio conservé
  const texteLineIds = new Set(devis.lignes.filter(l => l.type === 'texte').map(l => l.id));
  const [texteImageDataUrls, setTexteImageDataUrls] = useState<Record<string, string[]>>({});
  useEffect(() => {
    const entries = Object.entries(allLineImages).filter(([id]) => texteLineIds.has(id));
    if (entries.length === 0) { setTexteImageDataUrls({}); return; }
    let cancelled = false;
    (async () => {
      const result: Record<string, string[]> = {};
      for (const [ligneId, imgs] of entries) {
        result[ligneId] = await Promise.all(imgs.map(img => resizeUrlContain(img.url, 1100, 850)));
      }
      if (!cancelled) setTexteImageDataUrls(result);
    })();
    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(Object.fromEntries(Object.entries(allLineImages).filter(([id]) => texteLineIds.has(id)).map(([k, v]) => [k, v.map(i => i.url)])))]);

  // Agrandissement d'une image collée (lightbox, écran uniquement — hors PDF)
  const [zoomImage, setZoomImage] = useState<string | null>(null);

  // Images pasted pré-traitées en data URL 48×38px via canvas (html2canvas-safe)
  const [dataUrlImages, setDataUrlImages] = useState<Record<string, string[]>>({});
  useEffect(() => {
    const allEntries = Object.entries(allLineImages);
    if (allEntries.length === 0) return;
    let cancelled = false;
    (async () => {
      const result: Record<string, string[]> = {};
      for (const [ligneId, imgs] of allEntries) {
        result[ligneId] = await Promise.all(imgs.map(img => resizeUrlToDataUrl(img.url, 48, 38)));
      }
      if (!cancelled) setDataUrlImages(result);
    })();
    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(Object.fromEntries(Object.entries(allLineImages).map(([k, v]) => [k, v.map(i => i.url)])))]);

  // Images variantes produit pré-traitées en data URL 40×26px (html2canvas-safe : no CORS, taille exacte)
  const [variantImgDataUrls, setVariantImgDataUrls] = useState<Record<string, string>>({});
  useEffect(() => {
    const urls = new Set<string>();
    for (const dl of devis.lignes) {
      if (!dl.produitId || !dl.variantesChoisies) continue;
      const prod = produits.find(p => p.id === dl.produitId);
      if (!prod) continue;
      for (const label of valeursVisibles(dl.variantesChoisies)) {
        const imgUrl = prod.variantes?.flatMap(d => d.options).find(o => o.label === label)?.imageUrl;
        if (imgUrl) urls.add(imgUrl);
      }
    }
    if (urls.size === 0) return;
    let cancelled = false;
    (async () => {
      const result: Record<string, string> = {};
      for (const url of Array.from(urls)) {
        result[url] = await resizeUrlToDataUrl(url, 40, 26);
      }
      if (!cancelled) setVariantImgDataUrls(result);
    })();
    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(devis.lignes.filter(l => l.variantesChoisies).map(l => ({ pid: l.produitId, v: l.variantesChoisies })))]);


  const poidsTotal = lignesEffectives.reduce((sum, l) => {
    const prod = l.produitId ? produits.find(p => p.id === l.produitId) : null;
    return sum + poidsDeLaFiche(prod) * l.quantite;
  }, 0);

  const accentMap: Record<string, string> = {
    'é':'e','è':'e','ê':'e','ë':'e','à':'a','â':'a','ä':'a',
    'ù':'u','û':'u','ü':'u','ô':'o','ö':'o','î':'i','ï':'i','ç':'c',
    'É':'E','È':'E','Ê':'E','À':'A','Â':'A','Ù':'U','Û':'U','Ô':'O','Î':'I','Ç':'C',
  };
  const sanitize = (s: string) =>
    s.split('').map(c => accentMap[c] ?? c).join('')
      .replace(/[^a-zA-Z0-9-]/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '');

  function buildFileName(numero = numeroImprime) {
    const societe = client?.societe || client?.nom || '';
    const parts: string[] = ['Devis', ...(numero ? [numero] : [])];
    if (societe) parts.push(sanitize(societe));
    if (devis.referenceAffaire) parts.push(sanitize(devis.referenceAffaire));
    return parts.join('_') + '.pdf';
  }

  // Ouvre la dialog de confirmation PDF
  async function handlePrint() {
    const folderHandle = await getStoredDirHandle();
    let folderName: string | null = null;
    if (folderHandle) {
      try {
        // @ts-expect-error – requestPermission pas encore dans les types DOM
        const perm = await folderHandle.requestPermission({ mode: 'readwrite' });
        if (perm === 'granted') folderName = folderHandle.name;
      } catch { /* ignore */ }
    }
    /* ⚠️ ON N'IMPRIME QU'UN DEVIS ENREGISTRÉ EN BASE (règle du 05/12). Le PDF
       « DEV-2026-223 CS ROUTE Deckshield ID » portait le numéro d'un devis qui
       n'était pas en base : le serveur l'a donné au devis suivant (SIGNA'SOLS)
       et le devis imprimé était introuvable. Après la demande de droit sur le
       dossier, qui exige le geste de l'utilisateur. */
    let id = devis.id;
    if (enregistrerAvantImpression) {
      const enregistre = enregistrerAvantImpression();
      if (!enregistre) return;
      id = enregistre;
    }
    setPrinting(true);
    const numero = await numeroDuDevisEnBase(id);
    setPrinting(false);
    if (!numero) {
      toast.error('Impression annulée : ce devis n\'est pas enregistré', {
        description: 'Enregistrez-le d\'abord, sans message d\'erreur de sauvegarde : un PDF d\'un devis absent de la base porte un numéro que le devis suivant reprendra.',
        duration: 12000,
      });
      return;
    }
    setNumeroEnBase({ id, numero });
    setSavedFolderName(folderName);
    setPdfFileName(buildFileName(numero));
    setPdfDialog(true);
  }

  // Sélectionne le dossier — appel direct sans délai pour conserver la transient user activation
  async function handlePickFolder() {
    if (!('showDirectoryPicker' in window)) { toast.error('Non supporté par ce navigateur'); return; }
    try {
      const dirHandle = await (window as typeof window & { showDirectoryPicker: (opts?: object) => Promise<FileSystemDirectoryHandle> })
        .showDirectoryPicker({ mode: 'readwrite', startIn: 'documents' });
      await storeDirHandle(dirHandle);
      setSavedFolderName(dirHandle.name);
      toast.success(`Dossier sélectionné : ${dirHandle.name}`);
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') return;
      const msg = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
      toast.error(`Erreur dossier: ${msg}`);
      console.error('showDirectoryPicker error:', err);
    }
  }

  // Génère et sauvegarde le PDF après confirmation
  async function confirmGeneratePdf(forcePickFolder = false) {
    if (!printAreaRef.current) return;
    setPdfDialog(false);
    setPrinting(true);
    setPdfMode(true);
    await new Promise(resolve => setTimeout(resolve, 250));

    try {
      const fileName = pdfFileName || buildFileName();
      const logoDataUrl = await imageEnDataUrl(identite.logo);
      const refDate = devis.dateEnvoi || devis.dateCreation;

      const base64 = await generatePdfFromElement(printAreaRef.current, {
        devisNumero: numeroImprime,
        devisDate: refDate ? formatDate(refDate) : undefined,
        logoDataUrl: logoDataUrl ?? undefined,
        legal: identite.legal,
      });
      const bytes = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
      const blob = new Blob([bytes], { type: 'application/pdf' });
      const blobUrl = URL.createObjectURL(blob);
      window.open(blobUrl, '_blank');
      setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);

      const res = await writeFileToFolder(fileName, bytes, forcePickFolder);
      if (res.ok) {
        toast.success(`PDF sauvegardé dans "${res.folderName}"`, { description: fileName, duration: 6000 });
        setSavedFolderName(res.folderName ?? null);
      } else {
        toast.success('PDF généré', { description: fileName, duration: 4000 });
      }
    } catch (err) {
      console.error(err);
      toast.error('Erreur lors de la génération du PDF');
    } finally {
      setPdfMode(false);
      setPrinting(false);
    }

    if (onPrint) onPrint();
  }

  // Change la taille d'une image : maj locale (aperçu live) + remonte au parent (persiste)
  const changeImgTaille = (dlId: string, url: string, taille: number) => {
    const t = Math.min(100, Math.max(10, Math.round(taille)));
    setFetchedLineImages(prev => ({ ...prev, [dlId]: (prev[dlId] || []).map(img => img.url === url ? { ...img, taille: t } : img) }));
    onImageTailleChange?.(dlId, url, t);
  };

  // Rendu des images d'une ligne texte (image dimensionnée + contrôles zoom non imprimés)
  const renderTexteImages = (dlId: string, hasDesc: boolean) => {
    const timgs = (texteImageDataUrls[dlId] || []).filter(Boolean);
    if (timgs.length === 0) return null;
    return (
      <div style={{ marginTop: hasDesc ? '4px' : 0, display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {timgs.map((url, i) => {
          const orig = allLineImages[dlId]?.[i];
          const pct = orig?.taille ?? 100;
          return (
            <div key={i}>
              <img src={url} alt="" onClick={() => setZoomImage(orig?.url || url)} style={{ width: `${pct}%`, maxWidth: '100%', display: 'block', borderRadius: '3px', border: '1px solid rgba(0,0,0,0.12)', cursor: 'zoom-in' }} />
              {onImageTailleChange && orig && (
                <div data-html2canvas-ignore="true" style={{ display: 'flex', gap: '6px', alignItems: 'center', marginTop: '2px', fontSize: '11px', color: '#888' }} title="Taille à l'impression">
                  <button type="button" disabled={pct <= 10} onClick={() => changeImgTaille(dlId, orig.url, pct - 10)} style={{ border: '1px solid #ccc', borderRadius: '3px', width: '18px', height: '18px', lineHeight: '14px', background: '#fff', cursor: 'pointer' }}>−</button>
                  <span style={{ minWidth: '34px', textAlign: 'center' }}>{pct}%</span>
                  <button type="button" disabled={pct >= 100} onClick={() => changeImgTaille(dlId, orig.url, pct + 10)} style={{ border: '1px solid #ccc', borderRadius: '3px', width: '18px', height: '18px', lineHeight: '14px', background: '#fff', cursor: 'pointer' }}>+</button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="flex flex-col min-h-0">

      {/* ── Dialog confirmation PDF ── */}
      <Dialog open={pdfDialog} onOpenChange={setPdfDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-primary" />
              Générer le PDF
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <Label className="text-xs text-muted-foreground mb-1 block">Nom du fichier</Label>
              <Input
                value={pdfFileName}
                onChange={e => setPdfFileName(e.target.value)}
                className="font-mono text-sm"
              />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground mb-1 block">Dossier d'enregistrement</Label>
              <div className="flex items-center gap-2">
                <div className="flex-1 h-9 rounded-md border border-input bg-muted/40 px-3 flex items-center text-sm text-muted-foreground truncate">
                  {savedFolderName
                    ? <><FolderOpen className="w-4 h-4 mr-2 shrink-0 text-amber-500" />{savedFolderName}</>
                    : <span className="italic">Aucun dossier sélectionné</span>
                  }
                </div>
                <Button variant="outline" size="sm" onClick={handlePickFolder}>
                  <FolderOpen className="w-4 h-4 mr-1.5" />
                  Changer
                </Button>
              </div>
              {!savedFolderName && (
                <p className="text-xs text-muted-foreground mt-1">Un sélecteur de dossier s'ouvrira lors de la génération.</p>
              )}
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setPdfDialog(false)}>Annuler</Button>
            <Button onClick={() => confirmGeneratePdf(false)}>
              <Printer className="w-4 h-4 mr-1.5" />
              Générer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Barre de contrôles — masquée pour la génération PDF */}
      {!hideControls && (
        <div className="flex items-center gap-3 px-4 py-2.5 border-b border-border bg-card print:hidden flex-wrap sticky top-0 z-10">
          <div className="flex items-center gap-4 flex-wrap flex-1">
            <label className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer hover:text-foreground transition-colors">
              <input type="checkbox" checked={showConso} onChange={e => { setShowConso(e.target.checked); onOptionsChange?.({ showConso: e.target.checked, showRemise, showComposants, showKgRecap, showCoutChantier, showCoutLigne, showLiens, showCoutGroupe }); }} className="rounded" />
              {uS}/conso
            </label>
            {showConso && (
              <>
                <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  {uniteSurface === 'ml' ? 'Linéaire' : 'Surface'} :
                  <input
                    type="number" min={0} step={1}
                    value={surfaceGlobale || ''}
                    onChange={e => updateSurfaceGlobale(parseFloat(e.target.value) || 0)}
                    placeholder={uS}
                    className="w-16 text-right border border-border rounded px-1.5 py-0.5 text-xs bg-background text-foreground"
                  />
                  {onUniteSurfaceChange ? (
                    /* Boutons, pas de <select> natif : l'aperçu vit dans un dialogue Radix. */
                    <span className="inline-flex rounded border border-border overflow-hidden" title="Unité de la surface du devis : m² ou mètres linéaires (conso. en kg/ml, coût en €/ml)">
                      {(['m2', 'ml'] as const).map(u => (
                        <button key={u} type="button"
                          onClick={() => { if (u !== (uniteSurface ?? 'm2')) setUniteEnAttente(u); }}
                          className={`px-1.5 py-0.5 ${u === (uniteSurface ?? 'm2') ? 'bg-primary text-primary-foreground' : 'bg-background hover:bg-muted'}`}>
                          {libelleSurface(u)}
                        </button>
                      ))}
                    </span>
                  ) : uS}
                </label>
                {uniteEnAttente && (
                  <span className="flex items-center gap-1.5 text-xs bg-amber-50 dark:bg-amber-900/20 border border-amber-300/60 rounded px-2 py-1">
                    Consos affichées déjà en kg/{libelleSurface(uniteEnAttente)} ?
                    <button type="button" className="underline font-medium text-foreground"
                      title="Les valeurs restent (0,28 devient 0,28 kg/ml), les quantités ne changent pas"
                      onClick={() => { onUniteSurfaceChange?.(uniteEnAttente, true); setUniteEnAttente(null); }}>Oui, garder les valeurs</button>
                    <button type="button" className="underline text-foreground"
                      title={`Prendre la conso en kg/${libelleSurface(uniteEnAttente)} des fiches article et recalculer les quantités`}
                      onClick={() => { onUniteSurfaceChange?.(uniteEnAttente, false); setUniteEnAttente(null); }}>Non, conso des fiches</button>
                    <button type="button" className="text-muted-foreground" onClick={() => setUniteEnAttente(null)}>Annuler</button>
                  </span>
                )}
                <label className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer hover:text-foreground transition-colors">
                  <input type="checkbox" checked={showKgRecap} onChange={e => { setShowKgRecap(e.target.checked); onOptionsChange?.({ showConso, showRemise, showComposants, showKgRecap: e.target.checked, showCoutChantier, showCoutLigne, showLiens, showCoutGroupe }); }} className="rounded" />
                  Récap. KG
                </label>
              </>
            )}
            <label className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer hover:text-foreground transition-colors">
              <input type="checkbox" checked={showCoutChantier} onChange={e => { setShowCoutChantier(e.target.checked); onOptionsChange?.({ showConso, showRemise, showComposants, showKgRecap, showCoutChantier: e.target.checked, showCoutLigne, showLiens, showCoutGroupe }); }} className="rounded" />
              Coût chantier
            </label>
            <label className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer hover:text-foreground transition-colors"
                   title="Sous le Total HT de chaque ligne : le coût chantier consommé (surface × conso), entre parenthèses, en gris.">
              <input type="checkbox" checked={showCoutLigne} onChange={e => { setShowCoutLigne(e.target.checked); onOptionsChange?.({ showConso, showRemise, showComposants, showKgRecap, showCoutChantier, showCoutLigne: e.target.checked, showLiens, showCoutGroupe }); }} className="rounded" />
              Coût / ligne
            </label>
            <label className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer hover:text-foreground transition-colors"
                   title="Coût chantier de chaque groupe sur son sous-total (rapporté à la surface du groupe, en €/m² ou €/ml), et détaillé sous « Coût chantier ».">
              <input type="checkbox" checked={showCoutGroupe} onChange={e => { setShowCoutGroupe(e.target.checked); onOptionsChange?.({ showConso, showRemise, showComposants, showKgRecap, showCoutChantier, showCoutLigne, showLiens, showCoutGroupe: e.target.checked }); }} className="rounded" />
              Coût / groupe
            </label>
            <label className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer hover:text-foreground transition-colors">
              <input type="checkbox" checked={showRemise} onChange={e => { setShowRemise(e.target.checked); onOptionsChange?.({ showConso, showRemise: e.target.checked, showComposants, showKgRecap, showCoutChantier, showCoutLigne, showLiens, showCoutGroupe }); }} className="rounded" />
              Remise
            </label>
            <label className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer hover:text-foreground transition-colors"
                   title="Ajoute en bas du devis les fiches techniques des articles. Les liens restent cliquables dans le PDF.">
              <input type="checkbox" checked={showLiens} onChange={e => { setShowLiens(e.target.checked); onOptionsChange?.({ showConso, showRemise, showComposants, showKgRecap, showCoutChantier, showCoutLigne, showLiens: e.target.checked, showCoutGroupe }); }} className="rounded" />
              Fiches techniques
            </label>
            <label className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer hover:text-foreground transition-colors">
              <input type="checkbox" checked={showComposants} onChange={e => { setShowComposants(e.target.checked); onOptionsChange?.({ showConso, showRemise, showComposants: e.target.checked, showKgRecap, showCoutChantier, showCoutLigne, showLiens, showCoutGroupe }); }} className="rounded" />
              Composants
            </label>
          </div>
          <div className="flex items-center gap-2">
            {onEdit && (
              <Button variant="outline" size="sm" onClick={onEdit}>
                <Pencil className="w-3.5 h-3.5 mr-1.5" /> Modifier
              </Button>
            )}
            {onOdoo && (
              <Button variant="outline" size="sm" title="Créer le devis dans Odoo" onClick={onOdoo}>
                <Send className="w-3.5 h-3.5 mr-1.5" /> Odoo
              </Button>
            )}
            <Button size="sm" onClick={handlePrint} disabled={printing}>
              {printing
                ? <><Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> Génération…</>
                : <><Printer className="w-3.5 h-3.5 mr-1.5" /> PDF</>
              }
            </Button>
          </div>
        </div>
      )}

      {/* Zone de défilement du document */}
      <div className="overflow-auto bg-muted/40 print:bg-transparent p-4 md:p-8 flex-1">
      {/* Devis document — effet page A4 */}
      <div className="bg-white dark:bg-card shadow-lg rounded-sm mx-auto print:shadow-none print:rounded-none"
           style={{ width: '100%', maxWidth: '794px' }}>
      <div className="px-6 pb-7 text-sm" style={{ paddingTop: '1rem', position: 'relative' }} id="devis-print" ref={printAreaRef}>
        {/* Espace libre en haut pour impression (entête papier à en-tête) */}
        <div style={{ height: '0.3cm' }} />
        {/* Header */}
        {(() => {
          const refDate = devis.dateEnvoi || devis.dateCreation;
          const displayValidite = (() => {
            if (devis.dateEnvoi && devis.dateCreation && devis.dateValidite) {
              const durationMs = new Date(devis.dateValidite).getTime() - new Date(devis.dateCreation).getTime();
              if (durationMs > 0) {
                return new Date(new Date(devis.dateEnvoi).getTime() + durationMs).toISOString().split('T')[0];
              }
            }
            return devis.dateValidite;
          })();
          return (
            <>
              {/* Ligne 1 : logo + DEVIS / numéro / date / validité */}
              <div className="flex justify-between items-start mb-5">
                <div>
                  {identite.logo
                    ? <img src={identite.logo} crossOrigin="anonymous" alt={identite.marque?.nom || identite.societe?.raisonSociale || 'Logo'} className="h-11 mb-2" />
                    : <p className="font-heading text-xl font-bold mb-2">{identite.marque?.nom || identite.societe?.raisonSociale}</p>}
                  {identite.societe ? (
                    <>
                      {identite.societe.adresse && <p className="text-muted-foreground text-xs">{identite.societe.adresse.toUpperCase()}</p>}
                      {(identite.societe.codePostal || identite.societe.ville) && <p className="text-muted-foreground text-xs">{[identite.societe.codePostal, identite.societe.ville?.toUpperCase()].filter(Boolean).join(' ')}</p>}
                      {identite.societe.telephone && <p className="text-muted-foreground text-xs">Tél : {identite.societe.telephone}</p>}
                      {(identite.marque?.email || identite.societe.email) && <p className="text-muted-foreground text-xs">Mail : {identite.marque?.email || identite.societe.email}</p>}
                    </>
                  ) : (
                    <>
                      <p className="text-muted-foreground text-xs">ZA DU MONAY</p>
                      <p className="text-muted-foreground text-xs">71210 SAINT-EUSEBE</p>
                      <p className="text-muted-foreground text-xs">Tél : 03 85 77 07 25</p>
                      <p className="text-muted-foreground text-xs">Mail : contact@isofloor.fr</p>
                    </>
                  )}
                </div>
                <div className="text-right">
                  <h1 className="font-heading text-3xl font-bold tracking-tight">DEVIS</h1>
                  {numeroImprime && <p className="text-lg font-semibold text-primary mt-1">{numeroImprime}</p>}
                  <div className="mt-2 space-y-0.5 text-sm">
                    <div className="flex justify-end gap-4"><span className="text-muted-foreground">Date :</span><span>{formatDate(refDate)}</span></div>
                    <div className="flex justify-end gap-4"><span className="text-muted-foreground">Validité :</span><span>{formatDate(displayValidite)}</span></div>
                  </div>
                </div>
              </div>

              {/* Ligne 2 : adresses — toujours deux blocs côte à côte */}
              {(() => {
                const adresseLivraison = devis.adresseLivraisonId
                  ? client?.adressesLivraison?.find(a => a.id === devis.adresseLivraisonId)
                  : null;
                // Résolution du contact de livraison
                const allContacts = client?.contacts || [];
                let contactLivrNom = '';
                let contactLivrTel = '';
                const adrContact = adresseLivraison?.contact?.trim() || '';
                const cid = devis.contactLivraisonId;
                // Priorité : contact propre à l'adresse de livraison (explicite __adresse__,
                // ou par défaut si aucun contact choisi et l'adresse en a un).
                if ((cid === '__adresse__' || !cid) && adrContact) {
                  contactLivrNom = adrContact;
                  contactLivrTel = adresseLivraison?.telephone || '';
                } else {
                  // Contact explicitement choisi, sinon contact marqué « livraison », sinon principal
                  const livrCt = (cid && cid !== '__principal__' && cid !== '__adresse__')
                    ? allContacts.find(c => c.id === cid)
                    : (!cid ? allContacts.find(c => c.livraison) : undefined);
                  if (livrCt) {
                    contactLivrNom = [livrCt.prenom, livrCt.nom].filter(Boolean).join(' ') || livrCt.email || '';
                    contactLivrTel = livrCt.telephone || livrCt.telephoneMobile || '';
                  } else {
                    // Contact principal : utiliser le nom individuel du client + son téléphone
                    contactLivrNom = client?.nom || '';
                    contactLivrTel = client?.telephone || client?.telephoneMobile || '';
                  }
                }
                // Contact de facturation : contact sélectionné dans le devis, sinon contact « facturation », sinon principal (1er)
                const facturationContact = devis.contactId
                  ? allContacts.find(c => c.id === devis.contactId)
                  : (allContacts.find(c => c.facturation) ?? allContacts[0]);
                const facturationNom = facturationContact ? ([facturationContact.prenom, facturationContact.nom].filter(Boolean).join(' ') || facturationContact.email || '') : '';
                const facturationTel = facturationContact?.telephone || facturationContact?.telephoneMobile || '';
                return (
                  <div className="grid grid-cols-2 gap-4 mb-3">
                    <div className="bg-muted/30 rounded-lg p-4">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Adresse de facturation</p>
                      <p className="font-semibold">{client?.societe || client?.nom || '—'}</p>
                      {client && <p className="text-muted-foreground">{client.adresse}</p>}
                      {client && <p className="text-muted-foreground">{client.codePostal} {client.ville}</p>}
                      {facturationNom && <p className="text-muted-foreground">À l'attention de {facturationNom}</p>}
                      {facturationTel && <p className="text-muted-foreground">Tél : {facturationTel}</p>}
                    </div>
                    <div className="bg-muted/30 rounded-lg p-4">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Adresse de livraison</p>
                      {adresseLivraison ? (
                        <>
                          <p className="font-semibold">{adresseLivraison.libelle}</p>
                          <p className="text-muted-foreground">{adresseLivraison.adresse}</p>
                          <p className="text-muted-foreground">{adresseLivraison.codePostal} {adresseLivraison.ville}</p>
                        </>
                      ) : (
                        <>
                          <p className="font-semibold">{client?.societe || client?.nom || '—'}</p>
                          {client && <p className="text-muted-foreground">{client.adresse}</p>}
                          {client && <p className="text-muted-foreground">{client.codePostal} {client.ville}</p>}
                        </>
                      )}
                      {/* Contact de livraison — toujours affiché */}
                      {contactLivrNom && <p className="text-muted-foreground mt-1">Contact : {contactLivrNom}</p>}
                      {contactLivrTel && <p className="text-muted-foreground">Tél : {contactLivrTel}</p>}
                    </div>
                  </div>
                );
              })()}

              {/* Ligne 3 : réf affaire, chantier, système (gauche) */}
              {(devis.referenceAffaire || devis.chantier || devis.systeme || (devis.surfaceGlobaleM2 || 0) > 0) && (
                <div className="space-y-0.5 mb-4 text-sm">
                  {devis.referenceAffaire && (
                    <div><span className="text-muted-foreground whitespace-nowrap mr-1">Réf. affaire :</span><span className="font-medium">{devis.referenceAffaire}</span></div>
                  )}
                  {/* Le chantier (champ « Chantier » du devis, case Chantier d'Odoo) : il manquait au devis imprimé. */}
                  {devis.chantier && (
                    <div><span className="text-muted-foreground whitespace-nowrap mr-1">Chantier :</span><span className="font-medium">{devis.chantier}</span></div>
                  )}
                  {devis.systeme && (
                    <div>
                      <span className="text-muted-foreground whitespace-nowrap mr-1">Système :</span>
                      <span className="font-medium">{devis.systeme}{(devis.surfaceGlobaleM2 || 0) > 0 && <span className="text-muted-foreground ml-1">{devis.surfaceGlobaleM2} {uS}</span>}</span>
                    </div>
                  )}
                  {!devis.systeme && (devis.surfaceGlobaleM2 || 0) > 0 && (
                    <div><span className="text-muted-foreground mr-1">{uniteSurface === 'ml' ? 'Linéaire' : 'Surface'} :</span><span className="font-medium">{devis.surfaceGlobaleM2} {uS}</span></div>
                  )}
                </div>
              )}
            </>
          );
        })()}

        {devis.notes && (
          <div className="mb-4">
            <p>{devis.notes}</p>
          </div>
        )}

        {/* Table */}
        {showConso ? (() => {
          // â"€â"€ Pré-calcul données composants pour toutes les lignes â"€â"€
          type CompData = {
            comp: typeof devis.lignes[0] extends { id: string } ? any : any;
            compProd: typeof produits[0] | undefined;
            consoComp: number;
            totalKgComp: number | null;
            unitesComp: number | null;
            condKgComp: number | null;
            prixUnite: number;
            prixKg: number | null;
            totalHTComp: number;
          };
          type LineData = {
            l: typeof lignesEffectives[0];
            prod: typeof produits[0] | null | undefined;
            conso: number;
            t: ReturnType<typeof calculerTotalLigne>;
            compDatas: CompData[];
            isComposite: boolean;
          };

          const allLines: LineData[] = lignesEffectives.map(l => {
            const prod = l.produitId ? produits.find(p => p.id === l.produitId) : null;
            const conso = consoDeLigne(l, uniteL(l)) || consoFiche(prod, uniteL(l)) || 0;
            const t = calculerTotalLigne(l);
            const composants = prod?.composants;
            const isComposite = !!(composants && composants.length > 0);

            // Passe 1 : kg/m² des composants directs (non-%)
            // Formule : quantite_unités Ã— poids_composant / poids_parent Ã— conso_parent
            const poidsParent = prod?.poids || 0;
            const compBase = isComposite ? composants!.map(comp => {
              const compProd = produits.find(p => p.id === comp.produitId);
              const poidsC = compProd?.poids || 0;
              const consoCompDirect = poidsParent > 0 && poidsC > 0 && conso > 0
                ? Math.round(comp.quantite * poidsC / poidsParent * conso * 10000) / 10000
                : comp.quantite;
              return { comp, compProd, consoComp: consoCompDirect };
            }) : [];

            // Passe 2 : kg/m² des composants en % (base_kg/m² Ã— pct/100)
            const surfaceLigneCalc = getSurfaceLigne(l.id) || 0;
            const compDatas: CompData[] = compBase.map(({ comp, compProd, consoComp }) => {
              let finalConsoComp = consoComp;
              if (comp.consommationPct != null && comp.baseComposantId) {
                const base = compBase.find(c => c.comp.produitId === comp.baseComposantId);
                if (base) finalConsoComp = Math.round(base.consoComp * comp.consommationPct / 100 * 10000) / 10000 || 0.0001;
              }
              const totalKgComp = surfaceLigneCalc > 0
                ? Math.round(surfaceLigneCalc * finalConsoComp * 1000) / 1000 : null;
              const poidsC = compProd?.poids || null;
              const unitesComp = totalKgComp != null && poidsC ? Math.ceil(totalKgComp / poidsC) : null;
              const condKgComp = unitesComp != null && poidsC ? Math.round(unitesComp * poidsC * 10) / 10 : null;
              const prixUnite = compProd?.prixRevendeur || compProd?.prixHT || 0;
              const prixKg = poidsC && prixUnite ? Math.round(prixUnite / poidsC * 100) / 100 : null;
              const totalHTComp = unitesComp != null ? unitesComp * prixUnite : 0;
              return { comp, compProd, consoComp: finalConsoComp, totalKgComp, unitesComp, condKgComp, prixUnite, prixKg, totalHTComp };
            });

            // Si produit composite sans consommation globale renseignée → somme des composants
            const consoEffective = isComposite && conso === 0
              ? Math.round(compDatas.reduce((s, c) => s + c.consoComp, 0) * 10000) / 10000
              : conso;
            return { l, prod, conso: consoEffective, t, compDatas, isComposite };
          });

          // â"€â"€ Totaux ligne récapitulatif â"€â"€
          let sumConsoKgM2 = 0, sumTotalKg = 0, sumCondKg = 0, sumCoutConsoHT = 0;
          for (const { conso, isComposite, prod, l } of allLines) {
            const surfLigne = getSurfaceLigne(l.id);
            /* LE COÛT CHANTIER EST CELUI DE L'ÉCRAN DE CONCEPTION, au centime :
               `coutChantierLigne` (odooSync.ts), ligne par ligne. Le tableau
               avait son propre calcul — composants au prix catalogue, ligne sans
               conso comptée 0 € — et DEV-2026-151 annonçait 1 067,48 € à
               l'aperçu pour 1 145,98 € en conception. Le tableau ne garde que
               ses kilos. */
            const cout = coutLigneDevis(l, surfLigne);
            sumCoutConsoHT += cout;
            // Vendu au m² (pavés) ou consommé au m² (toile de verre) : des m², pas des kg.
            if (/^m(²|2)$/i.test((l.unite || '').trim())) continue;
            if (uniteL(l) !== 'ml' && couvertureM2(prod)) continue;
            if (isComposite) {
              if (conso > 0) {
                if (uniteL(l) === (uniteSurface ?? 'm2')) sumConsoKgM2 += conso;   // des kg/ml ne s'ajoutent pas à des kg/m²
                const poidsParentRecap = prod?.poids || 0;
                const totalKgRecap = surfLigne > 0 ? surfLigne * conso : 0;
                if (poidsParentRecap > 0 && totalKgRecap > 0) {
                  sumCondKg += Math.round((l.quantite || 0) * poidsParentRecap * 10) / 10;
                  sumTotalKg += Math.round(totalKgRecap * 100) / 100;
                }
              }
            } else if (conso > 0) {
              if (uniteL(l) === (uniteSurface ?? 'm2')) sumConsoKgM2 += conso;   // des kg/ml ne s'ajoutent pas à des kg/m²
              const poidsP = prod?.poids || null;
              const totalKgP = surfLigne > 0 ? surfLigne * conso : null;
              if (totalKgP != null) {
                sumTotalKg += Math.round(totalKgP * 100) / 100;
                if (poidsP) sumCondKg += (l.quantite || 0) * poidsP;
              }
            }
          }
          sumTotalKg = Math.round(sumTotalKg * 100) / 100;
          sumCondKg = Math.round(sumCondKg * 10) / 10;
          // refSurface : surface globale du preview en priorité, sinon max des surfaces des lignes
          const surfacesLignes = allLines.filter(ld => uniteL(ld.l) === (uniteSurface ?? 'm2')).map(ld => getSurfaceLigne(ld.l.id)).filter(s => s > 0);
          const maxLineSurface = surfacesLignes.length > 0 ? Math.max(...surfacesLignes) : 0;
          const refSurface = surfaceGlobale > 0 ? surfaceGlobale : maxLineSurface > 0 ? maxLineSurface : null;
          const coutChantierM2 = refSurface && sumCoutConsoHT > 0
            ? Math.round(sumCoutConsoHT / refSurface * 100) / 100 : null;
          // Exposer au reste du rendu (section Totaux)
          coutChantierRef.current = coutChantierM2;
          coutChantierTotalRef.current = sumCoutConsoHT;

          // Formate un nombre en supprimant les zéros inutiles après la virgule
          // ex: 1.50 → "1.5" | 325.00 → "325" | 0.65 → "0.65" | 10.065 → "10.065"
          const fmt = (v: number, d = 3) => String(parseFloat(v.toFixed(d)));

          return (
            <table className="w-full mb-6 text-xs border-collapse">
              <colgroup>
                <col />{/* Désignation : prend tout l'espace restant */}
                <col style={{ width: '44px' }} />{/* kg/m² */}
                <col style={{ width: '54px' }} />{/* Total KG conso */}
                <col style={{ width: '30px' }} />{/* kg cond */}
                <col style={{ width: '28px' }} />{/* Unité cond */}
                <col style={{ width: '42px' }} />{/* Total KG cond */}
                <col style={{ width: '58px' }} />{/* Unité prix */}
                <col style={{ width: '52px' }} />{/* (Kg) */}
                <col style={{ width: showCoutLigne ? '80px' : '74px' }} />{/* Total HT */}
              </colgroup>
              <thead>
                {/* Centrage vertical : texte directement dans <th>, align-middle Tailwind.
                    Pas de <div> interne (perturbe html2canvas sur les table-cells).
                    padding symétrique haut/bas pour l'espace visuel, vertical-align:middle
                    pour le centrage réel via la sémantique table-cell. */}
                {/* ── Ligne 1 : DÉSIGNATION + groupes ── */}
                <tr className="bg-[#CC0000] text-white">
                  <th className="border-r border-white/20 align-middle"
                      style={{ padding: '4px 8px', fontSize: '11px', fontWeight: 'bold', textTransform: 'uppercase' }}>
                    Désignation
                  </th>
                  <th colSpan={2} className="border-l border-white/20 align-middle"
                      style={{ padding: '4px 4px', fontSize: '12px', fontWeight: 'bold', textAlign: 'center', whiteSpace: 'nowrap' }}>Conso. Est.</th>
                  <th colSpan={3} className="border-l border-white/20 align-middle"
                      style={{ padding: '4px 4px', fontSize: '12px', fontWeight: 'bold', textAlign: 'center' }}>Condit.</th>
                  <th colSpan={3} className="border-l border-white/20 align-middle"
                      style={{ padding: '4px 4px', fontSize: '12px', fontWeight: 'bold', textAlign: 'center' }}>Prix</th>
                </tr>
                {/* ── Ligne 2 : Fiches système + sous-colonnes ── */}
                <tr className="bg-[#CC0000] text-white">
                  <th className="border-r border-white/20 align-middle"
                      style={{ padding: '2px 8px', fontWeight: 'normal', fontStyle: 'italic', fontSize: '10.5px', opacity: 0.75 }}
                      data-pdf-href="https://www.isofloor.fr">
                    Fiches système / Produit :{' '}
                    <span style={{ textDecoration: 'underline' }}>www.isofloor.fr</span>
                  </th>
                  <th className="border-l border-white/20 align-middle"
                      style={{ padding: '2px 4px', fontSize: '11px', textAlign: 'right', whiteSpace: 'nowrap' }}>kg/{uS}</th>
                  <th className="align-middle"
                      style={{ padding: '2px 4px', fontSize: '11px', textAlign: 'center', whiteSpace: 'nowrap' }}>KG</th>
                  <th className="border-l border-white/20 align-middle"
                      style={{ padding: '2px 4px', fontSize: '11px', textAlign: 'right', whiteSpace: 'nowrap' }}>kg</th>
                  <th className="align-middle"
                      style={{ padding: '2px 4px', fontSize: '11px', textAlign: 'right', whiteSpace: 'nowrap' }}>Unité</th>
                  <th className="align-middle"
                      style={{ padding: '2px 4px', fontSize: '11px', textAlign: 'center', whiteSpace: 'nowrap' }}>KG</th>
                  <th className="border-l border-white/20 align-middle"
                      style={{ padding: '2px 4px', fontSize: '11px', textAlign: 'right', whiteSpace: 'nowrap' }}>Unité</th>
                  <th className="align-middle"
                      style={{ padding: '2px 4px', fontSize: '11px', textAlign: 'right', whiteSpace: 'nowrap' }}>(Kg)</th>
                  <th className="align-middle"
                      style={{ padding: '2px 4px', fontSize: '11px', textAlign: showCoutLigne ? 'center' : 'right', fontWeight: 'bold' }}>Total HT{showCoutLigne && <><br /><span data-pdf-sub style={{ fontSize: '10px', fontWeight: 'normal', color: 'rgba(255,255,255,0.9)', whiteSpace: 'nowrap' }}>(Coût chantier)</span></>}</th>
                </tr>
              </thead>
              <tbody>
                {/* Ligne récapitulatif surface + totaux */}
                {showKgRecap && (
                <tr className="bg-muted/50 border-b-2 border-[#CC0000] text-xs italic font-medium">
                  <td />
                  <td className="py-1.5 px-1 text-right">{sumConsoKgM2 > 0 ? fmt(sumConsoKgM2) : ''}</td>
                  <td className="py-1.5 px-1 text-right">{sumTotalKg > 0 ? fmt(sumTotalKg, 1) : ''}</td>
                  <td /><td />
                  <td className="py-1.5 px-1 text-right">{sumCondKg > 0 ? fmt(sumCondKg, 1) : ''}</td>
                  <td colSpan={3} />
                </tr>
                )}

                {/* Lignes produits (avec groupes + texte) */}
                {(() => {
                  let curGrp: string | null = null;
                  const lineGroup: Record<string, string | null> = {};
                  const grpTitles: Record<string, string> = {};
                  const subGrpId: Record<string, string | null> = {};
                  for (const l of devis.lignes) {
                    if (l.type === 'groupe') { curGrp = l.id; grpTitles[l.id] = l.description; }
                    else if (l.type === 'soustotal') { subGrpId[l.id] = curGrp; curGrp = null; }
                    else { lineGroup[l.id] = curGrp; }
                  }
                  const grpSub: Record<string, number> = {};
                  for (const { l, t } of allLines) {
                    if (l.pourMemoire) continue;   // pour mémoire : hors sous-total
                    const gid = lineGroup[l.id];
                    if (gid) grpSub[gid] = (grpSub[gid] || 0) + t.totalHT;
                  }
                  const allLineById: Record<string, typeof allLines[0]> = {};
                  for (const ld of allLines) allLineById[ld.l.id] = ld;
                  let lastGrp: string | null | undefined = undefined;
                  // Iterate over all devis.lignes to preserve order and intercalate text rows
                  return devis.lignes.map((dl, idx) => {
                    // groupe → skip (handled by showHeader below)
                    if (dl.type === 'groupe') return null;
                    /* LE SOUS-TOTAL EST SUR LA LIGNE DU GROUPE, à droite de son titre
                       (règle du 14/10/2026) : le marqueur de fin de groupe ne
                       s'imprime plus. */
                    if (dl.type === 'soustotal') return null;
                    // texte → render text-only row
                    if (dl.type === 'texte') {
                      const timgs = (texteImageDataUrls[dl.id] || []).filter(Boolean);
                      return (dl.description || timgs.length > 0) ? (
                        <tr key={dl.id} className="border-b border-border/40">
                          <td colSpan={9} className="py-1.5 px-2 text-xs italic text-muted-foreground" style={{ whiteSpace: 'pre-line' }}>
                            {dl.description}
                            {renderTexteImages(dl.id, !!dl.description)}
                          </td>
                        </tr>
                      ) : null;
                    }
                    // ligne produit normale
                    const ld = allLineById[dl.id];
                    if (!ld) return null;
                    const { l, prod, conso, t, compDatas, isComposite } = ld;
                    const myGrp = lineGroup[l.id] ?? null;
                    const showHeader = myGrp != null && myGrp !== lastGrp;
                    lastGrp = myGrp;
                    return (
                  <Fragment key={l.id}>
                    {showHeader && (
                      <tr className="bg-primary/[0.03] border-t border-[#CC0000]" data-pdf-no-break-after="true">
                        {/* Le coût chantier du groupe va dans la cellule du titre : dans celle du sous-total
                            (en nowrap), il élargissait la colonne Total HT au détriment de la désignation. */}
                        <td colSpan={8} className="py-1.5 px-2 font-bold text-xs text-[#CC0000] uppercase tracking-wide">
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px' }}>
                            <span>{grpTitles[myGrp!]}</span>{coutGroupeEl(myGrp)}
                          </div>
                        </td>
                        <td className="py-1.5 px-1 text-xs font-bold text-[#CC0000] text-right whitespace-nowrap">{formatMontant(grpSub[myGrp!] || 0)}</td>
                      </tr>
                    )}
                    {/* Ligne produit principal */}
                    <tr className="border-b border-border/60" style={l.pourMemoire ? PM_FOND : undefined}>
                      <td className="py-1.5 px-2 font-medium align-middle">
                        {/* Description + badge(s) sur la même ligne flex */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                          {l.pourMemoire && <span style={PM_PASTILLE}>Pour mémoire</span>}
                          {/* Le gras posé dans un nom de variante (balises `**`, noteRiche) se rend ici et au PDF.
                              ⚠️ La désignation REVIENT À LA LIGNE (`pre-line` : à la largeur de la colonne, et aux
                              retours saisis). En `nowrap`, une désignation longue élargissait le tableau au-delà
                              de la page et le devis ne tenait plus en pleine page. */}
                          <span style={DESIGNATION_QUI_SE_COUPE}>{noteEnTexte(l.description) === l.description ? l.description : <NoteRiche note={l.description} />}</span>
                          {l.variantesChoisies && (() => {
                            const prod = l.produitId ? produits.find(p => p.id === l.produitId) : null;
                            return [...new Set(valeursVisibles(l.variantesChoisies))].sort((a, b) => {
                              const rank = (s: string) => getRalStyle(s) ? 2 : /^\d|^TF\d/i.test(s) ? 0 : 1;
                              return rank(a) - rank(b);
                            }).map((label, i) => {
                              const rs = getRalStyle(label);
                              // Le RAL est porté par les sous-lignes du détail : il ne se répète pas ici.
                              if (rs && ralSurDetail(l)) return null;
                              if (rs) return (
                                <span key={i} style={{ backgroundColor: rs.backgroundColor, color: rs.color, padding: '0 8px', borderRadius: '4px', fontSize: '0.7rem', fontWeight: 'bold', letterSpacing: '0.04em', whiteSpace: 'nowrap', flexShrink: 0, height: '26px', lineHeight: '26px', display: 'inline-block', ...(rs.border ? { border: rs.border } : {}) }}>{rs.quartz ? `${rs.quartz} · RAL ${rs.ralNum}` : `RAL ${rs.ralNum}`}</span>
                              );
                              const imgUrl = prod?.variantes?.flatMap(d => d.options).find(o => o.label === label)?.imageUrl;
                              if (imgUrl) {
                                const dataUrl = variantImgDataUrls[imgUrl];
                                return (
                                  <span key={i} style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
                                    {dataUrl ? <img src={dataUrl} alt="" width={40} height={26} style={{ width: '40px', height: '26px', borderRadius: '3px' }} /> : null}
                                    <span style={{ fontSize: '0.7rem', color: '#555' }}>{label}</span>
                                  </span>
                                );
                              }
                              return <span key={i} className="text-xs text-muted-foreground font-normal">· {label}</span>;
                            });
                          })()}
                        </div>
                        {/* Surface m² sur sa propre ligne en dessous */}
                        {surfaceGlobale > 0 ? (
                          getSurfaceLigne(l.id) > 0 && getSurfaceLigne(l.id) !== surfaceGlobale ? (
                            <span className="text-xs text-muted-foreground">{getSurfaceLigne(l.id)} {uL(l)}</span>
                          ) : null
                        ) : getSurfaceLigne(l.id) > 0 && (hideControls || pdfMode) ? (
                          <span className="text-xs text-muted-foreground">{getSurfaceLigne(l.id)} {uL(l)}</span>
                        ) : (!hideControls && !pdfMode) ? (
                          <span className="print:hidden inline-flex items-center gap-1.5">
                            <input
                              type="number" min={0} step={1}
                              value={getSurfaceLigne(l.id) || ''}
                              onChange={e => setSurface(l.id, parseFloat(e.target.value) || 0)}
                              className="w-12 text-right border border-border rounded px-1 py-0 text-xs font-normal text-foreground bg-background"
                              placeholder={uL(l)}
                            />
                            <span className="text-xs text-muted-foreground">{uL(l)}</span>
                          </span>
                        ) : null}
                        {/* Mortier dosé selon l'épaisseur (dosageEpaisseur.ts) : l'épaisseur chiffrée s'imprime. */}
                        {l.epaisseurMm ? (
                          <div className="text-xs text-muted-foreground">Épaisseur : {String(l.epaisseurMm).replace('.', ',')} mm{l.ratioCharge ? ` — ratio de charge ${l.ratioCharge}` : ''}</div>
                        ) : null}
                        {/* Note uniquement dans la cellule (images dans tr séparé ci-dessous) */}
                        {l.note && (() => {
                          const rsNote = getRalStyle(noteEnTexte(l.note!));
                          return (
                            <div style={{ marginTop: '2px' }}>
                              {rsNote
                                ? <span style={{ backgroundColor: rsNote.backgroundColor, color: rsNote.color, padding: '2px 6px', borderRadius: '3px', fontSize: '0.65rem', fontStyle: 'italic', whiteSpace: 'pre-line' }}>{noteEnTexte(l.note!) === l.note ? l.note : <NoteRiche note={l.note!} />}</span>
                                : <span style={{ fontSize: '0.65rem', fontStyle: 'italic', color: '#888', whiteSpace: 'pre-line' }}>{noteEnTexte(l.note!) === l.note ? l.note : <NoteRiche note={l.note!} />}</span>
                              }
                            </div>
                          );
                        })()}
                      </td>
                      {isComposite ? (() => {
                        const surfaceLigne = getSurfaceLigne(l.id) || 0;
                        const totalKgConso = conso > 0 && surfaceLigne > 0 ? Math.round(surfaceLigne * conso * 100) / 100 : null;
                        const poidsComp = prod?.poids || null;
                        const unitesComp = totalKgConso != null && poidsComp ? Math.ceil(totalKgConso / poidsComp) : null;
                        const condKgComp = unitesComp != null && poidsComp ? Math.round(unitesComp * poidsComp * 10) / 10 : null;
                        const prixKgComp = poidsComp && l.prixUnitaireHT ? Math.round(l.prixUnitaireHT * (1 - l.remise / 100) / poidsComp * 100) / 100 : null;
                        return (
                          <>
                            <td className="py-1.5 px-1 text-right font-medium">{conso > 0 ? <>{fmt(conso)}{consoUniteEl(l)}</> : ''}</td>
                            <td className="py-1.5 px-1 text-right">{totalKgConso != null ? fmt(totalKgConso, 2) : ''}</td>
                            <td className="py-1.5 px-1 text-right">{poidsComp ?? ''}</td>
                            <td className="py-1.5 px-1 text-right font-semibold text-primary">{l.quantite || ''}</td>
                            <td className="py-1.5 px-1 text-right">{poidsComp && l.quantite ? Math.round(l.quantite * poidsComp * 10) / 10 : ''}</td>
                            <td className="py-1.5 px-1 text-right">{l.prixUnitaireHT > 0 ? formatMontant(l.prixUnitaireHT * (1 - l.remise / 100)) : ''}</td>
                            <td className="py-1.5 px-1 text-right text-muted-foreground">{prixKgComp != null ? `(${formatMontant(prixKgComp)})` : ''}</td>
                            <td className="py-1.5 px-1 text-right font-bold">{montantLigne(l, t.totalHT)}{coutLigneEl(compDatas.reduce((sum, c) => sum + (c.totalKgComp != null && c.prixKg != null ? c.totalKgComp * c.prixKg : 0), 0))}</td>
                          </>
                        );
                      })() : (() => {
                        const surfaceLigne = getSurfaceLigne(l.id);
                        const kg = conso > 0 && surfaceLigne > 0 ? Math.round(surfaceLigne * conso * 1000) / 1000 : null;
                        const poidsC = prod?.poids || null;
                        const unites = kg != null && poidsC ? Math.ceil(kg / poidsC) : null;
                        const condKg = unites != null && poidsC ? unites * poidsC : null;
                        const prixKg = poidsC && l.prixUnitaireHT ? Math.round(l.prixUnitaireHT * (1 - l.remise / 100) / poidsC * 100) / 100 : null;
                        /* Ligne libre vendue AU KILO (granulat d'un mortier dosé) : sa quantité EST un poids —
                           elle va dans la colonne KG, pas dans « Unité » où elle passait pour 280 contenants. */
                        const auKg = !prod && /^kg$/i.test((l.unite || '').trim());
                        return (
                          <>
                            <td className="py-1.5 px-1 text-right">{conso > 0 ? <>{fmt(conso)}{consoUniteEl(l)}</> : ''}</td>
                            <td className="py-1.5 px-1 text-right">{kg != null ? fmt(kg, 2) : ''}</td>
                            <td className="py-1.5 px-1 text-right">{poidsC ?? ''}</td>
                            <td className="py-1.5 px-1 text-right font-semibold text-primary">{auKg ? '' : l.quantite || ''}{!auKg && contenantsDeCouche(l)}</td>
                            <td className={`py-1.5 px-1 text-right${auKg ? ' font-semibold text-primary' : ''}`}>{auKg ? (l.quantite ? fmt(l.quantite, 2) : '') : poidsC && l.quantite ? Math.round(l.quantite * poidsC * 10) / 10 : ''}</td>
                            <td className="py-1.5 px-1 text-right">{l.prixUnitaireHT > 0 ? formatMontant(l.prixUnitaireHT * (1 - l.remise / 100)) : ''}</td>
                            <td className="py-1.5 px-1 text-right text-muted-foreground">{prixKg != null ? `(${formatMontant(prixKg)})` : ''}</td>
                            <td className="py-1.5 px-1 text-right font-bold">{montantLigne(l, t.totalHT)}{coutLigneEl(coutLigneDevis(l, surfaceLigne))}</td>
                          </>
                        );
                      })()}
                    </tr>

                    {/* Sous-lignes composants */}
                    {showComposants && compDatas.map(({ comp, compProd, consoComp, totalKgComp, unitesComp, condKgComp, prixUnite, prixKg, totalHTComp }) =>
                      compProd ? (
                        <tr key={`${l.id}-${comp.produitId}`} className="border-b border-border/30 text-muted-foreground">
                          <td className="py-1 px-2 pl-8">
                            {comp.consommationPct != null && (
                              <span className="text-xs font-semibold text-foreground mr-2">{comp.consommationPct}%</span>
                            )}
                            {compProd.description}
                            {compProd.poids ? <span className="ml-1 text-muted-foreground/60 text-[10px]">({compProd.poids} kg)</span> : null}
                          </td>
                          <td className="py-1 px-1 text-right">{consoComp ?? ''}</td>
                          <td className="py-1 px-1 text-right">{totalKgComp ?? ''}</td>
                          <td className="py-1 px-1 text-right">{compProd.poids ?? ''}</td>
                          <td className="py-1 px-1 text-right font-semibold text-primary">{unitesComp ?? ''}</td>
                          <td className="py-1 px-1 text-right">{condKgComp ?? ''}</td>
                          <td className="py-1 px-1 text-right text-foreground">{formatMontant(prixUnite)}</td>
                          <td className="py-1 px-1 text-right">{prixKg != null ? `(${formatMontant(prixKg)})` : ''}</td>
                          <td className="py-1 px-1 text-right font-semibold text-foreground">{formatMontant(totalHTComp)}</td>
                        </tr>
                      ) : null
                    )}
                    {/* Variante composée DÉPLIÉE : ses composants (quantité en unités, prix, total). */}
                    {lignesDetail(l).map((d, k) => (
                      <tr key={`${l.id}-detail-${k}`} className="border-b border-border/30 text-muted-foreground text-xs">
                        <td className="py-1 px-2 pl-8 italic">↳ {d.designation}{d.teinte && <PastilleRal texte={d.teinte} />}</td>
                        <td colSpan={3} />
                        <td className="py-1 px-1 text-right font-semibold text-primary">{d.quantite} <span className="font-normal">{d.unite}</span></td>
                        <td />
                        <td className="py-1 px-1 text-right">{d.prixUnitaire != null ? formatMontant(d.prixUnitaire) : ''}</td>
                        <td />
                        <td className="py-1 px-1 text-right">{d.total != null ? formatMontant(d.total) : ''}</td>
                      </tr>
                    ))}
                    {/* Images dans tr séparé pleine largeur — data URLs 48×38px html2canvas-safe */}
                    {(dataUrlImages[l.id] || []).filter(Boolean).length > 0 && (
                      <tr className="border-b border-border/60">
                        <td colSpan={9} style={{ padding: '3px 8px 6px 8px' }}>
                          {(dataUrlImages[l.id] || []).filter(Boolean).map((dataUrl, i) => (
                            <img key={i} src={dataUrl} alt="" width={48} height={38} onClick={() => setZoomImage(allLineImages[l.id]?.[i]?.url || dataUrl)} style={{ display: 'inline-block', width: '48px', height: '38px', borderRadius: '3px', border: '1px solid rgba(0,0,0,0.12)', marginRight: '6px', verticalAlign: 'middle', cursor: 'zoom-in' }} />
                          ))}
                        </td>
                      </tr>
                    )}
                  </Fragment>
                    );
                  });
                })()}
              </tbody>
            </table>
          );
        })() : (
          /* Table simple (sans mode conso) */
          <table className="w-full mb-6 text-xs">
            <colgroup>
              <col />{/* Description : prend tout l'espace restant */}
              <col className="w-10" />{/* Qté */}
              <col className="w-10" />{/* Unité */}
              {showRemise && <col className="w-20" />}{/* P.U. HT */}
              {showRemise && <col className="w-12" />}{/* Rem. */}
              <col className="w-20" />{/* P.U. net HT */}
              <col className="w-24" />{/* Total HT */}
            </colgroup>
            <thead>
              <tr className="border-b-2 border-[#CC0000]">
                <th className="text-left py-2 font-semibold">Description</th>
                <th className="text-right py-2 font-semibold">Qté</th>
                <th className="text-center py-2 font-semibold">Unité</th>
                {showRemise && <th className="text-right py-2 font-semibold">P.U. HT</th>}
                {showRemise && <th className="text-right py-2 font-semibold">Rem.</th>}
                <th className="text-right py-2 font-semibold">P.U. net HT</th>
                <th className="text-right py-2 font-semibold">Total HT{showCoutLigne && <><br /><span className="text-[9px] font-normal text-muted-foreground whitespace-nowrap">(Coût chantier)</span></>}</th>
              </tr>
            </thead>
            <tbody>
              {(() => {
                // Precompute group membership using explicit soustotal markers
                let curGrpS: string | null = null;
                const lineGroupS: Record<string, string | null> = {};
                const grpTitlesS: Record<string, string> = {};
                const subGrpIdS: Record<string, string | null> = {};
                for (const l of devis.lignes) {
                  if (l.type === 'groupe') { curGrpS = l.id; grpTitlesS[l.id] = l.description; }
                  else if (l.type === 'soustotal') { subGrpIdS[l.id] = curGrpS; curGrpS = null; }
                  else { lineGroupS[l.id] = curGrpS; }
                }
                const grpSubS: Record<string, number> = {};
                for (const l of lignesEffectives) {
                  if (l.pourMemoire) continue;   // pour mémoire : hors sous-total
                  const gid = lineGroupS[l.id];
                  if (gid) grpSubS[gid] = (grpSubS[gid] || 0) + calculerTotalLigne(l).totalHT;
                }
                const colSpan = showRemise ? 7 : 5;
                const lignesEffByIdS: Record<string, typeof lignesEffectives[0]> = {};
                for (const l of lignesEffectives) lignesEffByIdS[l.id] = l;
                let lastGrpS: string | null | undefined = undefined;
                // Iterate devis.lignes to preserve order and show texte rows
                return devis.lignes.map((dl) => {
                  if (dl.type === 'groupe') return null;
                  /* Sous-total sur la ligne du groupe : voir plus haut. */
                  if (dl.type === 'soustotal') return null;
                  if (dl.type === 'texte') {
                    const timgs = (texteImageDataUrls[dl.id] || []).filter(Boolean);
                    return (dl.description || timgs.length > 0) ? (
                      <tr key={dl.id} className="border-b border-border/40">
                        <td colSpan={colSpan} className="py-1.5 px-2 text-xs italic text-muted-foreground" style={{ whiteSpace: 'pre-line' }}>
                          {dl.description}
                          {timgs.length > 0 && (
                            <div style={{ marginTop: dl.description ? '4px' : 0, display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                              {timgs.map((url, i) => <img key={i} src={url} alt="" style={{ maxWidth: '260px', maxHeight: '200px', borderRadius: '3px', border: '1px solid rgba(0,0,0,0.12)' }} />)}
                            </div>
                          )}
                        </td>
                      </tr>
                    ) : null;
                  }
                  const l = lignesEffByIdS[dl.id];
                  if (!l || (!l.description && !l.prixUnitaireHT)) return null;
                  const t = calculerTotalLigne(l);
                  const prod = l.produitId ? produits.find(p => p.id === l.produitId) : null;
                  const composants = prod?.composants;
                  const prixNet = l.prixUnitaireHT * (1 - l.remise / 100);
                  const myGrpS = lineGroupS[l.id] ?? null;
                  const showHeaderS = myGrpS != null && myGrpS !== lastGrpS;
                  lastGrpS = myGrpS;
                  return (
                    <Fragment key={l.id}>
                      {showHeaderS && (
                        <tr className="bg-primary/[0.03] border-t border-[#CC0000]" data-pdf-no-break-after="true">
                          <td colSpan={colSpan - 1} className="py-1.5 px-2 font-bold text-xs text-[#CC0000] uppercase tracking-wide">
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px' }}>
                              <span>{grpTitlesS[myGrpS!]}</span>{coutGroupeEl(myGrpS)}
                            </div>
                          </td>
                          <td className="py-1.5 px-2 text-xs font-bold text-[#CC0000] text-right whitespace-nowrap">{formatMontant(grpSubS[myGrpS!] || 0)}</td>
                        </tr>
                      )}
                      <tr className="border-b border-border" style={l.pourMemoire ? PM_FOND : undefined}>
                        <td className={`py-2 ${myGrpS ? 'pl-4' : ''}`}>
                          {l.pourMemoire && <span style={{ ...PM_PASTILLE, marginRight: '6px' }}>Pour mémoire</span>}
                          <span style={DESIGNATION_QUI_SE_COUPE}>{noteEnTexte(l.description) === l.description ? l.description : <NoteRiche note={l.description} />}</span>
                          {l.variantesChoisies && (() => {
                            const prod = l.produitId ? produits.find(p => p.id === l.produitId) : null;
                            return [...new Set(valeursVisibles(l.variantesChoisies))].sort((a, b) => {
                              const rank = (s: string) => getRalStyle(s) ? 2 : /^\d|^TF\d/i.test(s) ? 0 : 1;
                              return rank(a) - rank(b);
                            }).map((label, i) => {
                              const rs = getRalStyle(label);
                              // Le RAL est porté par les sous-lignes du détail : il ne se répète pas ici.
                              if (rs && ralSurDetail(l)) return null;
                              if (rs) return (
                                <span key={i} style={{ backgroundColor: rs.backgroundColor, color: rs.color, padding: '0 8px', borderRadius: '4px', fontSize: '0.7rem', fontWeight: 'bold', marginLeft: '6px', display: 'inline-block', verticalAlign: 'middle', letterSpacing: '0.04em', height: '26px', lineHeight: '26px', ...(rs.border ? { border: rs.border } : {}) }}>{rs.quartz ? `${rs.quartz} · RAL ${rs.ralNum}` : `RAL ${rs.ralNum}`}</span>
                              );
                              const imgUrl = prod?.variantes?.flatMap(d => d.options).find(o => o.label === label)?.imageUrl;
                              if (imgUrl) {
                                // Même rendu que table m²/conso : display:inline + verticalAlign:top
                                const dataUrl = variantImgDataUrls[imgUrl];
                                return (
                                  <span key={i} style={{ marginLeft: '6px' }}>
                                    {dataUrl ? <img src={dataUrl} alt="" width={40} height={26} style={{ display: 'inline', width: '40px', height: '26px', borderRadius: '3px', verticalAlign: 'top' }} /> : null}
                                    {' '}<span style={{ fontSize: '0.7rem', color: '#555' }}>{label}</span>
                                  </span>
                                );
                              }
                              return <span key={i} className="ml-1.5 text-xs text-muted-foreground font-normal">· {label}</span>;
                            });
                          })()}
                          {/* Surface par ligne — affichée si différente du global, input si pas de global */}
                          {surfaceGlobale > 0 ? (
                            getSurfaceLigne(l.id) > 0 && getSurfaceLigne(l.id) !== surfaceGlobale ? (
                              <span className="ml-2 text-xs text-muted-foreground">{getSurfaceLigne(l.id)} {uL(l)}</span>
                            ) : null
                          ) : getSurfaceLigne(l.id) > 0 && (hideControls || pdfMode) ? (
                            <span className="ml-2 text-xs text-muted-foreground">{getSurfaceLigne(l.id)} {uL(l)}</span>
                          ) : (!hideControls && !pdfMode) ? (
                            <span className="ml-2 print:hidden inline-flex items-center gap-1.5">
                              <input
                                type="number" min={0} step={1}
                                value={getSurfaceLigne(l.id) || ''}
                                onChange={e => setSurface(l.id, parseFloat(e.target.value) || 0)}
                                className="w-12 text-right border border-border rounded px-1 py-0 text-xs font-normal text-foreground bg-background"
                                placeholder={uL(l)}
                              />
                              <span className="text-xs text-muted-foreground">{uL(l)}</span>
                            </span>
                          ) : null}
                          {l.epaisseurMm ? (
                            <span className="ml-2 text-xs text-muted-foreground">ép. {String(l.epaisseurMm).replace('.', ',')} mm{l.ratioCharge ? `, ratio ${l.ratioCharge}` : ''}</span>
                          ) : null}
                          {prod?.descriptionDetaillee && <p className="text-xs text-muted-foreground mt-0.5" style={{ whiteSpace: 'pre-line' }}>{prod.descriptionDetaillee}</p>}
                          {/* Note et images : ligne compacte inline — data URLs html2canvas-safe */}
                          {(l.note || (dataUrlImages[l.id] || []).filter(Boolean).length > 0) && (() => {
                            const rsNote = l.note ? getRalStyle(noteEnTexte(l.note)) : null;
                            const imgs = (dataUrlImages[l.id] || []).filter(Boolean).map(url => ({ url, name: '' }));
                            return (
                              <div style={{ marginTop: '4px' }}>
                                {imgs.map((img, i) => (
                                  <img key={i} src={img.url} alt="" width={48} height={38} onClick={() => setZoomImage(allLineImages[l.id]?.[i]?.url || img.url)} style={{ display: 'inline-block', width: '48px', height: '38px', borderRadius: '2px', border: '1px solid rgba(0,0,0,0.1)', marginRight: '5px', verticalAlign: 'middle', cursor: 'zoom-in' }} />
                                ))}
                                {l.note && (rsNote
                                  ? <span style={{ backgroundColor: rsNote.backgroundColor, color: rsNote.color, padding: '2px 6px', borderRadius: '3px', fontSize: '0.7rem', fontStyle: 'italic', whiteSpace: 'pre-line', verticalAlign: 'middle' }}>{noteEnTexte(l.note!) === l.note ? l.note : <NoteRiche note={l.note!} />}</span>
                                  : <span style={{ fontSize: '0.75rem', fontStyle: 'italic', color: '#888', whiteSpace: 'pre-line', verticalAlign: 'middle' }}>{noteEnTexte(l.note!) === l.note ? l.note : <NoteRiche note={l.note!} />}</span>
                                )}
                              </div>
                            );
                          })()}
                        </td>
                        <td className="py-2 text-right">{l.quantite || ''}{contenantsDeCouche(l)}</td>
                        <td className="py-2 text-center">{l.unite || ''}</td>
                        {showRemise && <td className="py-2 text-right">{l.prixUnitaireHT > 0 ? formatMontant(l.prixUnitaireHT) : ''}</td>}
                        {showRemise && <td className="py-2 text-right">{l.remise > 0 ? `${l.remise}%` : ''}</td>}
                        <td className="py-2 text-right">{prixNet > 0 ? formatMontant(prixNet) : ''}</td>
                        <td className="py-2 text-right font-medium">{montantLigne(l, t.totalHT)}{coutLigneEl(coutLigneDevis(l, getSurfaceLigne(l.id)))}</td>
                      </tr>
                      {showComposants && composants && composants.length > 0 && composants.map(comp => {
                        const compProd = produits.find(p => p.id === comp.produitId);
                        if (!compProd) return null;
                        return (
                          <tr key={`${l.id}-${comp.produitId}`} className="bg-muted/20 text-muted-foreground text-xs">
                            <td className="py-1 pl-8 italic">↳ <span className="font-mono">{compProd.reference}</span> — {compProd.description}</td>
                            <td className="py-1 text-right">{Math.round(comp.quantite * l.quantite * 1000) / 1000}</td>
                            <td className="py-1 text-center">{compProd.unite || ''}</td>
                            <td colSpan={showRemise ? 3 : 2} />
                          </tr>
                        );
                      })}
                      {/* Variante composée DÉPLIÉE : ses composants, comme saisis un par un. */}
                      {lignesDetail(l).map((d, k) => (
                        <tr key={`${l.id}-detail-${k}`} className="bg-muted/20 text-muted-foreground text-xs">
                          <td className={`py-1 italic ${myGrpS ? 'pl-10' : 'pl-6'}`}>↳ {d.designation}{d.teinte && <PastilleRal texte={d.teinte} />}</td>
                          <td className="py-1 text-right">{d.quantite}</td>
                          <td className="py-1 text-center">{d.unite}</td>
                          {showRemise && <td />}
                          {showRemise && <td />}
                          <td className="py-1 text-right">{d.prixUnitaire != null ? formatMontant(d.prixUnitaire) : ''}</td>
                          <td className="py-1 text-right">{d.total != null ? formatMontant(d.total) : ''}</td>
                        </tr>
                      ))}
                    </Fragment>
                  );
                });
              })()}
            </tbody>
          </table>
        )}

        {/* Totals */}
        <div className="flex justify-between items-end mb-5">
          <div className="text-sm text-muted-foreground space-y-1">
          </div>
          <div className={`${showCoutGroupe ? 'w-72' : 'w-64'} space-y-1 ml-auto`}>
            {showCoutChantier && (() => {
              /* La table m²/conso calcule le coût chantier pendant son rendu ; sans
                 elle (case « m²/conso » décochée), les refs restaient vides — ou
                 périmées — et la case « Coût chantier » cochée n'affichait rien.
                 On reprend alors le calcul de `coutChantier` (odooSync.ts). */
              const cc = showConso
                ? { total: coutChantierTotalRef.current, parM2: coutChantierRef.current }
                : coutChantier(lignesAuxSurfaces, produits, surfaceGlobale, uniteSurface);
              if (cc.parM2 == null) return null;
              return (
                <div className="flex justify-between text-sm font-semibold text-[#CC0000] border-b border-[#CC0000]/30 pb-1 mb-1">
                  <span>Coût chantier</span>
                  <span>{cc.total > 0 && <>{formatMontant(cc.total)} · </>}{cc.parM2.toFixed(2).replace('.', ',')} €/{uS}</span>
                </div>
              );
            })()}
            {showCoutGroupe && (() => {
              /* Seulement les groupes à surface (€/m², €/ml) : sur un devis de
                 panneaux, ce tableau ne faisait que répéter, au bas du devis, les
                 sous-totaux déjà portés par chaque ensemble. */
              const groupes = coutsParGroupe().filter(g => g.total > 0 && g.parUnite != null);
              if (!groupes.length) return null;
              return (
                /* Un petit tableau, sans troncature : le PDF (html2canvas) coupait à mi-hauteur
                   le texte d'un `overflow: hidden`. Titre et surface sur deux lignes, montant
                   et coût unitaire en regard ; un titre long passe à la ligne. */
                <div className="border-b border-[#CC0000]/30 pb-1.5 mb-1">
                  <table className="w-full text-[#CC0000]" style={{ borderCollapse: 'collapse', fontSize: '11px' }}>
                    <tbody>
                      {groupes.map(g => (
                        <tr key={g.id}>
                          <td style={{ padding: '2px 0', verticalAlign: 'top', lineHeight: 1.35 }}>
                            {g.titre || 'Groupe'}
                            {g.surface ? <><br /><span style={{ opacity: 0.65 }}>{g.surface} {libelleSurface(g.unite)}</span></> : null}
                          </td>
                          <td style={{ padding: '2px 0 2px 10px', verticalAlign: 'top', lineHeight: 1.35, textAlign: 'right', whiteSpace: 'nowrap' }}>
                            {formatMontant(g.total)}
                            {g.parUnite != null && <><br /><span style={{ opacity: 0.65 }}>{g.parUnite.toFixed(2).replace('.', ',')} €/{libelleSurface(g.unite)}</span></>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              );
            })()}
            <div className="flex justify-between"><span className="text-muted-foreground">Total HT</span><span>{formatMontant(totals.totalHT)}</span></div>
            {lignesEffectives.some(l => l.pourMemoire) && (
              <div className="flex justify-between items-baseline gap-3" style={{ color: '#B45309' }}>
                <span style={{ fontSize: '0.8em' }}><span style={PM_PASTILLE}>PM</span> Pour mémoire, non compris dans le total</span>
                <span style={{ fontStyle: 'italic', whiteSpace: 'nowrap' }}>({formatMontant(totalPourMemoire(lignesEffectives))})</span>
              </div>
            )}
            {(devis.fraisPortHT || 0) > 0 && (
              <div className="flex justify-between"><span className="text-muted-foreground">dont frais de port HT</span><span>{formatMontant(devis.fraisPortHT!)}</span></div>
            )}
            <div className="flex justify-between"><span className="text-muted-foreground">Total TVA</span><span>{formatMontant(totals.totalTVA)}</span></div>
            <div className="flex justify-between border-t-2 border-primary pt-2 mt-2">
              <span className="font-bold text-lg">Total TTC</span>
              <span className="font-heading font-bold text-lg">{formatMontant(totals.totalTTC)}</span>
            </div>
          </div>
        </div>

        {/* ── Fiches et photos des articles ────────────────────────────────
            LE LIEN DOIT ÊTRE CLIQUABLE DANS LE PDF, et c'est tout l'enjeu :
            le PDF est produit par capture d'écran (html2canvas), donc un
            `<a href>` n'y est qu'une image de texte. `data-pdf-href` fait le
            reste — `generatePdfFromElement` relève ces éléments, mesure leur
            position et pose une annotation de lien jsPDF par-dessus l'image.
            L'attribut est porté par le SPAN du libellé, pas par la ligne
            entière : l'annotation doit épouser le texte, sinon toute la
            largeur de la page devient cliquable. */}
        {showLiens && (() => {
          const parArticle = articlesLiesDuDevis(devis.lignes, produits, principaleDe);
          /* Le SYSTÈME du devis passe en tête : sa fiche système et sa fiche
             récap, celles que le mail coche d'office. */
          const liensSysteme = devis.systeme
            ? liensFichesSystemes(systemes.filter(s => systemeEstObjet(s, [devis.systeme])), [], [devis.systeme])
            : [];
          /* UNE OPTION QUI NE PRODUIT RIEN DOIT DIRE POURQUOI. Cochee sur un
             devis dont aucun article ne porte de fiche ni de photo, elle
             restait sans effet — on croyait a une panne.
             CE MESSAGE EST INTERNE ET NE DOIT JAMAIS PARTIR AU CLIENT : il
             disparaît dès que le rendu sert à produire un document. `printing`
             et `pdfMode` ne suffisaient pas — le rendu caché qui fabrique le
             PDF de l'e-mail ne pose ni l'un ni l'autre, seulement
             `hideControls`, et emportait donc la note dans le devis envoyé.
             Les photos arrivent par une requête : tant qu'elle court, un
             article que sa seule photo qualifie manque encore à l'appel et
             l'absence n'est pas concluante. */
          if (!parArticle.length && !liensSysteme.length) {
            if (printing || pdfMode || hideControls || chargementImages) return null;
            return (
              <div className="border-t border-border pt-4">
                <p className="text-xs text-muted-foreground">
                  Aucun article de ce devis n'a de fiche technique ni de photo :
                  il n'y a donc pas de lien à afficher. Ouvrez un article, onglet
                  « Images &amp; fiches techniques », pour y renseigner l'adresse de
                  sa fiche ou lui déposer une photo.
                </p>
              </div>
            );
          }
          return (
            <div className="border-t border-border pt-4">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">
                Fiches techniques
              </p>
              <ul style={{ margin: 0, padding: 0, listStyle: 'none' }}>
                {liensSysteme.length > 0 && (
                  <li className="text-xs" style={{ lineHeight: 1.5 }}>
                    <span className="text-muted-foreground">Système {devis.systeme} — </span>
                    {liensSysteme.map((lien, i) => (
                      <span key={lien.id}>
                        {i > 0 && <span className="text-muted-foreground"> · </span>}
                        <a
                          href={lien.url}
                          target="_blank"
                          rel="noreferrer"
                          data-pdf-href={lien.url}
                          style={{ color: '#0563C1', textDecoration: 'underline' }}
                        >
                          {lien.label}
                        </a>
                      </span>
                    ))}
                  </li>
                )}
                {parArticle.map(a => (
                  <li key={a.nom} className="text-xs" style={{ lineHeight: 1.5 }}>
                    <span className="text-muted-foreground">{a.nom} — </span>
                    {a.liens.map((lien, i) => (
                      <span key={lien.id}>
                        {i > 0 && <span className="text-muted-foreground"> · </span>}
                        <a
                          href={lien.url}
                          target="_blank"
                          rel="noreferrer"
                          data-pdf-href={lien.url}
                          style={{ color: '#0563C1', textDecoration: 'underline' }}
                        >
                          {lien.label}
                        </a>
                      </span>
                    ))}
                  </li>
                ))}
              </ul>
            </div>
          );
        })()}

        {/* Conditions — priorité : délai règlement client → devis.conditions */}
        {(() => {
          const DELAI_CONDITIONS: Record<string, string> = {
            'Comptant':  'Paiement comptant à réception de facture.',
            '30J':       'Paiement à 30 jours net à compter de la date de facturation.',
            '30J FDM':   'Paiement à 30 jours fin de mois à compter de la date de facturation.',
            '45J':       'Paiement à 45 jours net à compter de la date de facturation.',
            '45J FDM':   'Paiement à 45 jours fin de mois à compter de la date de facturation.',
          };
          const conditionsTexte = (client?.delaiReglement && DELAI_CONDITIONS[client.delaiReglement])
            || devis.conditions;
          if (!conditionsTexte) return null;
          return (
            <div className="border-t border-border pt-4">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Conditions</p>
              <p className="text-muted-foreground text-xs">{conditionsTexte}</p>
            </div>
          );
        })()}

        <div className="mt-3 grid grid-cols-2 gap-6">
          <div className="border-t border-border pt-2">
            <p className="text-xs text-muted-foreground">Signature du client</p>
            <p className="text-xs text-muted-foreground mt-1">Bon pour accord, date et signature</p>
            <div className="h-8"></div>
          </div>
          <div className="border-t border-border pt-2">
            <p className="text-xs text-muted-foreground">Cachet de l'entreprise</p>
            <div className="h-8"></div>
          </div>
        </div>

        {/* Pied de page */}
        <div className="mt-3 pt-3 border-t border-border">
          <div className="text-xs text-muted-foreground space-y-0.5 mb-2">
            <p>Pour tout renseignement, consultez la fiche technique et fiche de données de sécurité</p>
            <p>La préparation des supports doit être conforme aux normes et DTU en vigueur</p>
            <p>Après toute livraison, il est important de procéder à la répartition des composants par N° de lot</p>
          </div>
          <div className="text-xs">
            <p className="font-semibold">François MOUHOT</p>
            <p>Port : 06.31.61.15.96</p>
            <p>E-mail : f.mouhot@isosign.fr</p>
          </div>
        </div>
      </div>{/* fin printAreaRef */}
      </div>{/* fin page A4 */}
      </div>{/* fin zone défilement */}

      {/* Agrandissement image collée (écran uniquement — zoomImage null pendant la génération PDF) */}
      {zoomImage && (
        <div className="fixed inset-0 z-[200] bg-black/80 flex items-center justify-center p-4 cursor-zoom-out" onClick={() => setZoomImage(null)}>
          <img src={zoomImage} alt="" className="max-w-full max-h-full object-contain rounded shadow-2xl" onClick={e => e.stopPropagation()} />
          <button type="button" onClick={() => setZoomImage(null)} className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/90 text-black flex items-center justify-center hover:bg-white" title="Fermer"><X className="w-5 h-5" /></button>
        </div>
      )}
    </div>
  );
}

