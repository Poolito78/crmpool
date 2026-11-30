import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Download, FileText, Loader2, Pencil, ScanText, Search, Trash2, Upload, X } from 'lucide-react';
import { lireDevisDuFournisseur, type DevisFournisseur } from '@/lib/devisFournisseur';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { Fournisseur } from '@/lib/store';
import {
  GENRES_A_LIGNES, GENRES_DOC_FOURNISSEUR, LIBELLE_GENRE_FOURNISSEUR, ajouterDocumentFournisseur, annoterDocumentFournisseur,
  enregistrerLignesDocumentFournisseur, formatTaille, ligneCorrespond, lienDocumentFournisseur, reclasserDocumentsFournisseur,
  supprimerDocumentFournisseur, texteRecherche, uniteValable, useDocumentsFournisseur,
  type DocumentFournisseur, type GenreDocFournisseur, type LigneDocFournisseur,
} from '@/lib/gedFournisseur';

const euros = (n: number) => n.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 4 });
/** Date qui fait foi pour un prix : celle du document, à défaut son classement. */
const dateDuDocument = (d: DocumentFournisseur) => d.dateDocument || d.createdAt.slice(0, 10);
const dateFr = (iso: string) => new Date(iso).toLocaleDateString('fr-FR');

/** Un prix trouvé : ligne d'un devis validé (Devis Fournisseurs) ou lue sur un document rangé. */
interface PrixTrouve {
  cle: string;
  ligne: LigneDocFournisseur;
  /** Le document rangé d'où vient le prix (absent : devis validé sans pièce rangée ici). */
  doc?: DocumentFournisseur;
  /** Ligne relue et validée dans Devis Fournisseurs — sinon lecture IA du document. */
  valide: boolean;
  date: string;
  libelle: string;
}

/** Les documents rangés sur la fiche d'un fournisseur (mini-GED). */
interface PanelProps {
  fournisseurId: string;
  /** Appelé après un ajout ou une suppression (pastille de nombre à rafraîchir). */
  onChange?: () => void;
}

export function DocumentsFournisseurPanel({ fournisseurId, onChange }: PanelProps) {
  const { documents, chargement, erreur, recharger } = useDocumentsFournisseur(fournisseurId);
  const navigate = useNavigate();
  const [filtre, setFiltre] = useState<GenreDocFournisseur | 'tous'>('tous');
  const [genreAjout, setGenreAjout] = useState<GenreDocFournisseur>('autre');
  const [envoi, setEnvoi] = useState(false);
  // Document dont l'annotation est en cours de saisie, et le texte saisi.
  const [annote, setAnnote] = useState<{ id: string; texte: string } | null>(null);
  // Documents cochés, à ranger sous un autre genre.
  const [selection, setSelection] = useState<Set<string>>(new Set());
  const [genreReclasse, setGenreReclasse] = useState<GenreDocFournisseur>('devis');
  const [reclassement, setReclassement] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  // Recherche d'un produit dans les lignes des documents (prix à date).
  const [recherche, setRecherche] = useState('');
  // Lecture après coup des lignes des documents rangés avant (progression).
  const [lecture, setLecture] = useState<{ fait: number; total: number } | null>(null);
  // Dernière erreur de lecture par document, affichée sous lui.
  const [erreursLecture, setErreursLecture] = useState<Record<string, string>>({});

  const duGenre = useMemo(
    () => (filtre === 'tous' ? documents : documents.filter(d => d.genre === filtre)),
    [documents, filtre],
  );
  const cherche = recherche.trim().length > 0;

  /* Devis enregistrés dans Devis Fournisseurs pour ce fournisseur : leurs
     lignes ont été relues, elles font foi. Lus à l'ouverture, en silence —
     un échec laisse la recherche sur les seuls documents. */
  const [devisValides, setDevisValides] = useState<DevisFournisseur[]>([]);
  useEffect(() => {
    let actif = true;
    lireDevisDuFournisseur(fournisseurId)
      .then(d => { if (actif) setDevisValides(d); })
      .catch(err => console.warn('[documents fournisseur] devis validés non lus :', err));
    return () => { actif = false; };
  }, [fournisseurId]);

  /* Le devis validé qui correspond à un document rangé : même n°, ou même
     fichier d'origine. Ses lignes remplacent la lecture IA du document. */
  const valideDuDocument = useMemo(() => {
    const parCle = new Map<string, DevisFournisseur>();
    for (const dv of devisValides) {
      if (dv.numero) parCle.set(`n:${dv.numero.trim().toLowerCase()}`, dv);
      if (dv.sourceFichier) parCle.set(`f:${dv.sourceFichier.trim().toLowerCase()}`, dv);
    }
    const res = new Map<string, DevisFournisseur>();
    for (const d of documents) {
      const dv = (d.numero && parCle.get(`n:${d.numero.trim().toLowerCase()}`))
        || parCle.get(`f:${d.fichierNom.trim().toLowerCase()}`);
      if (dv) res.set(d.id, dv);
    }
    return res;
  }, [devisValides, documents]);

  /* Chaque ligne d'article qui répond : la plus récente en tête — c'est le
     dernier prix payé ou proposé qu'on veut voir d'abord. Un même devis rangé
     deux fois (20172594) ou présent dans les deux sources ne compte qu'une fois. */
  const prixTrouves = useMemo(() => {
    if (!cherche) return [];
    const res: PrixTrouve[] = [];
    const devisVus = new Set<string>();
    const depuisValide = (dv: DevisFournisseur, doc?: DocumentFournisseur) => {
      if (devisVus.has(dv.id)) return;
      devisVus.add(dv.id);
      for (const l of dv.lignes) {
        const ligne: LigneDocFournisseur = {
          reference: l.reference ?? '', description: l.designation ?? '',
          quantite: l.quantite, unite: l.unite, prixUnitaireHT: l.prixAchat,
        };
        if (ligneCorrespond(ligne, recherche)) {
          res.push({
            cle: `v-${l.id}`, ligne, doc, valide: true,
            date: dv.dateDocument || (doc ? dateDuDocument(doc) : dv.createdAt.slice(0, 10)),
            libelle: `Devis${dv.numero ? ` n° ${dv.numero}` : ''}`,
          });
        }
      }
    };
    const docsVus = new Set<string>();
    for (const doc of duGenre) {
      const dv = valideDuDocument.get(doc.id);
      if (dv) { depuisValide(dv, doc); continue; }
      // Même fichier rangé deux fois : une seule lecture compte.
      const cleDoc = `${doc.numero || doc.fichierNom}|${doc.fichierTaille}`;
      if (docsVus.has(cleDoc)) continue;
      docsVus.add(cleDoc);
      (doc.lignes ?? []).forEach((ligne, i) => {
        if (ligneCorrespond(ligne, recherche)) {
          res.push({
            cle: `d-${doc.id}-${i}`, ligne, doc, valide: false, date: dateDuDocument(doc),
            libelle: `${LIBELLE_GENRE_FOURNISSEUR[doc.genre]}${doc.numero ? ` n° ${doc.numero}` : ''}`,
          });
        }
      });
    }
    // Les devis validés sans document rangé ici (filtre « Tous » ou « Devis » seulement).
    if (filtre === 'tous' || filtre === 'devis') for (const dv of devisValides) depuisValide(dv);
    /* Un tarif reçu par mail ET saisi dans Devis Fournisseurs sans n° (Tremco
       du 02/11) se retrouve deux fois : même date, même prix → la ligne
       validée reste, la lecture IA s'efface. */
    const cleVue = (p: PrixTrouve) => `${p.date}|${p.ligne.prixUnitaireHT?.toFixed(2) ?? '-'}`;
    const valides = new Set(res.filter(p => p.valide && p.ligne.prixUnitaireHT != null).map(cleVue));
    return res
      .filter(p => p.valide || !valides.has(cleVue(p)))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [duGenre, recherche, cherche, valideDuDocument, devisValides, filtre]);

  /* Les documents gardés par la recherche : une ligne qui répond, ou le nom,
     le numéro, l'annotation (« tarifs FLOWFAST 2027 »). */
  const visibles = useMemo(() => {
    if (!cherche) return duGenre;
    const mots = texteRecherche(recherche).trim().split(' ').filter(Boolean);
    const avecLigne = new Set(prixTrouves.flatMap(p => (p.doc ? [p.doc.id] : [])));
    const repond = (d: DocumentFournisseur) => {
      const cible = texteRecherche(`${d.fichierNom} ${d.numero} ${d.annotation} ${d.libelle}`);
      return mots.every(m => cible.includes(m));
    };
    return duGenre
      .filter(d => avecLigne.has(d.id) || repond(d))
      .sort((a, b) => dateDuDocument(b).localeCompare(dateDuDocument(a)));
  }, [duGenre, recherche, cherche, prixTrouves]);

  /* Documents à prix (devis, commande, BL, facture) dont les lignes n'ont
     jamais été lues — sauf ceux qu'un devis validé couvre déjà. */
  const aLire = documents.filter(d => d.lignes === null && GENRES_A_LIGNES.includes(d.genre) && !valideDuDocument.has(d.id));

  async function lireLignes(docs: DocumentFournisseur[]) {
    if (docs.length === 0 || lecture) return;
    const { lireLignesDocumentFournisseur } = await import('@/lib/lireLignesDocumentFournisseur');
    setLecture({ fait: 0, total: docs.length });
    let ok = 0;
    const pause = (ms: number) => new Promise(r => setTimeout(r, ms));
    for (let i = 0; i < docs.length; i++) {
      const d = docs[i];
      /* Neuf lectures enchaînées saturaient le quota IA (Groq, puis Gemini) :
         5 .msg sur 9 échouaient le 30/11. Une pause entre deux documents, et
         un second essai 20 s plus tard sur un échec. */
      if (i > 0) await pause(3000);
      let derniere = '';
      for (let essai = 0; essai < 2; essai++) {
        if (essai > 0) await pause(20000);
        try {
          const lu = await lireLignesDocumentFournisseur(d);
          // L'en-tête lu ne complète que ce qui manque : une saisie n'est jamais remplacée.
          await enregistrerLignesDocumentFournisseur(d.id, lu.lignes, {
            numero: d.numero ? undefined : lu.numero,
            dateDocument: d.dateDocument ? undefined : lu.dateDocument,
            montantHT: d.montantHT != null ? undefined : lu.montantHT,
          });
          derniere = '';
          ok++;
          break;
        } catch (err) {
          derniere = err instanceof Error ? err.message : 'lecture impossible';
          console.warn(`[lecture lignes] ${d.fichierNom} (essai ${essai + 1}) :`, err);
        }
      }
      // L'erreur reste affichée sous le document : une notification passe trop vite.
      setErreursLecture(prev => {
        const e = { ...prev };
        if (derniere) e[d.id] = derniere; else delete e[d.id];
        return e;
      });
      setLecture({ fait: i + 1, total: docs.length });
    }
    setLecture(null);
    const rates = docs.length - ok;
    if (ok > 0) toast.success(`Lignes lues sur ${ok} document${ok > 1 ? 's' : ''}`);
    if (rates > 0) toast.error(`${rates} document${rates > 1 ? 's' : ''} non lu${rates > 1 ? 's' : ''} : la raison est affichée sous chacun.`);
  }
  // Un document supprimé entre-temps ne compte plus dans la sélection.
  const coches = documents.filter(d => selection.has(d.id));

  function basculer(id: string) {
    setSelection(prev => { const s = new Set(prev); if (s.has(id)) s.delete(id); else s.add(id); return s; });
  }

  async function reclasser() {
    if (coches.length === 0) return;
    setReclassement(true);
    try {
      await reclasserDocumentsFournisseur(coches.map(d => d.id), genreReclasse);
      toast.success(`${coches.length} document${coches.length > 1 ? 's' : ''} rangé${coches.length > 1 ? 's' : ''} en « ${LIBELLE_GENRE_FOURNISSEUR[genreReclasse]} »`);
      setSelection(new Set());
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Reclassement impossible');
    }
    setReclassement(false);
  }

  async function ajouter(files: File[]) {
    if (files.length === 0) return;
    setEnvoi(true);
    for (const f of files) {
      try { await ajouterDocumentFournisseur(f, { fournisseurId, genre: genreAjout }); }
      catch (err) { toast.error(err instanceof Error ? err.message : `Échec : ${f.name}`); }
    }
    setEnvoi(false);
    await recharger();
    onChange?.();
  }

  async function ouvrir(d: DocumentFournisseur) {
    try { window.open(await lienDocumentFournisseur(d), '_blank', 'noopener'); }
    catch (err) { toast.error(err instanceof Error ? err.message : 'Ouverture impossible'); }
  }

  async function validerAnnotation() {
    if (!annote) return;
    const d = documents.find(x => x.id === annote.id);
    setAnnote(null);
    if (!d || d.annotation === annote.texte.trim()) return;
    try { await annoterDocumentFournisseur(d.id, annote.texte); }
    catch (err) { toast.error(err instanceof Error ? err.message : 'Annotation non enregistrée'); }
  }

  async function supprimer(d: DocumentFournisseur) {
    if (!window.confirm(`Supprimer « ${d.fichierNom} » ? Le fichier sera effacé.`)) return;
    try { await supprimerDocumentFournisseur(d); await recharger(); onChange?.(); }
    catch (err) { toast.error(err instanceof Error ? err.message : 'Suppression impossible'); }
  }

  return (
    <div className="flex flex-col gap-3 min-h-0">
        <div
          className="shrink-0 rounded-lg border border-dashed border-border p-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground"
          onDragOver={e => e.preventDefault()}
          onDrop={e => { e.preventDefault(); void ajouter(Array.from(e.dataTransfer.files)); }}
        >
          <Upload className="w-4 h-4" />
          <span>Glissez des fichiers ici, ou</span>
          <Button size="sm" variant="outline" className="h-7 text-xs" disabled={envoi} onClick={() => inputRef.current?.click()}>
            {envoi ? <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" /> : null}Parcourir
          </Button>
          <span>rangés comme</span>
          <Select value={genreAjout} onValueChange={v => setGenreAjout(v as GenreDocFournisseur)}>
            <SelectTrigger className="h-7 text-xs w-auto gap-1"><SelectValue /></SelectTrigger>
            <SelectContent>
              {GENRES_DOC_FOURNISSEUR.map(g => <SelectItem key={g} value={g}>{LIBELLE_GENRE_FOURNISSEUR[g]}</SelectItem>)}
            </SelectContent>
          </Select>
          <input ref={inputRef} type="file" multiple className="hidden"
            onChange={e => { void ajouter(Array.from(e.target.files ?? [])); e.target.value = ''; }} />
        </div>

        <div className="shrink-0 relative">
          <Search className="w-4 h-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          <input value={recherche} onChange={e => setRecherche(e.target.value)}
            onKeyDown={e => {
              // Échap efface la recherche, pas la fenêtre.
              if (e.key === 'Escape' && recherche) { e.preventDefault(); e.stopPropagation(); setRecherche(''); }
            }}
            placeholder="Rechercher un produit acheté ou en devis (réf., désignation)…"
            className="w-full h-9 rounded-lg border border-input bg-background pl-8 pr-8 text-sm" />
          {recherche && (
            <button onClick={() => setRecherche('')} title="Effacer la recherche"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-muted text-muted-foreground">
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {aLire.length > 0 && (
          <div className="shrink-0 flex flex-wrap items-center gap-2 rounded-lg border border-warning/40 bg-warning/10 px-3 py-2 text-xs">
            <ScanText className="w-4 h-4 text-warning shrink-0" />
            <span className="flex-1 min-w-[12rem]">
              {lecture
                ? `Lecture des lignes… ${lecture.fait}/${lecture.total}`
                : `${aLire.length} document${aLire.length > 1 ? 's' : ''} sans lignes lues : la recherche n'y voit pas les produits.`}
            </span>
            <Button size="sm" variant="outline" className="h-7 text-xs bg-background" disabled={!!lecture}
              onClick={() => void lireLignes(aLire)}>
              {lecture ? <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" /> : null}Lire les lignes
            </Button>
          </div>
        )}

        <div className="shrink-0 flex flex-wrap gap-1.5">
          {(['tous', ...GENRES_DOC_FOURNISSEUR] as const).map(g => (
            <button key={g} onClick={() => setFiltre(g)}
              className={`px-2.5 py-1 rounded-full text-xs border ${filtre === g ? 'bg-primary text-primary-foreground border-primary' : 'border-border text-muted-foreground hover:text-foreground'}`}>
              {g === 'tous' ? `Tous (${documents.length})` : `${LIBELLE_GENRE_FOURNISSEUR[g]} (${documents.filter(d => d.genre === g).length})`}
            </button>
          ))}
        </div>

        {coches.length > 0 && (
          <div className="shrink-0 flex flex-wrap items-center gap-2 rounded-lg bg-primary/10 px-3 py-2 text-xs">
            <span className="font-medium">{coches.length} sélectionné{coches.length > 1 ? 's' : ''}</span>
            <span className="text-muted-foreground">— ranger comme</span>
            <Select value={genreReclasse} onValueChange={v => setGenreReclasse(v as GenreDocFournisseur)}>
              <SelectTrigger className="h-7 text-xs w-auto gap-1 bg-background"><SelectValue /></SelectTrigger>
              <SelectContent>
                {GENRES_DOC_FOURNISSEUR.map(g => <SelectItem key={g} value={g}>{LIBELLE_GENRE_FOURNISSEUR[g]}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button size="sm" className="h-7 text-xs" disabled={reclassement} onClick={() => void reclasser()}>
              {reclassement ? <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" /> : null}Ranger
            </Button>
            <button className="ml-auto text-muted-foreground underline" onClick={() => setSelection(new Set())}>Désélectionner</button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto min-h-0 space-y-1.5">
          {cherche && (
            <div className="rounded-lg border border-primary/30 bg-primary/5 p-2 space-y-1">
              <p className="px-1 text-xs font-semibold text-primary">
                {prixTrouves.length > 0
                  ? `${prixTrouves.length} prix trouvé${prixTrouves.length > 1 ? 's' : ''} — du plus récent au plus ancien`
                  : aLire.length > 0
                    ? 'Aucune ligne trouvée dans les documents déjà lus.'
                    : 'Aucune ligne de document ne contient ce produit.'}
              </p>
              {/* Sans lignes lues, la recherche est aveugle : on le dit là où l'on cherche. */}
              {aLire.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 px-1 text-xs text-muted-foreground">
                  <span className="flex-1 min-w-[12rem]">
                    {aLire.length} document{aLire.length > 1 ? 's' : ''} ({aLire.slice(0, 3).map(d => d.numero || d.fichierNom).join(', ')}{aLire.length > 3 ? '…' : ''}) {aLire.length > 1 ? "n'ont" : "n'a"} pas encore été lu{aLire.length > 1 ? 's' : ''}.
                  </span>
                  <Button size="sm" className="h-7 text-xs" disabled={!!lecture} onClick={() => void lireLignes(aLire)}>
                    {lecture ? <><Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />{lecture.fait}/{lecture.total}</> : 'Lire les lignes maintenant'}
                  </Button>
                </div>
              )}
              {prixTrouves.map(({ cle, doc, ligne, valide, date, libelle }) => (
                <button key={cle}
                  onClick={() => { if (doc) void ouvrir(doc); else navigate('/devis-fournisseurs'); }}
                  title={doc ? 'Ouvrir le document' : 'Voir dans Devis Fournisseurs'}
                  className="w-full text-left flex items-start gap-3 rounded-md bg-background border border-border px-2.5 py-1.5 hover:border-primary">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium leading-snug">
                      {ligne.description || ligne.reference}
                      {ligne.reference && ligne.description
                        ? <span className="text-muted-foreground font-normal"> · {ligne.reference}</span> : null}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {dateFr(date)} · {libelle}
                      {ligne.quantite != null ? ` · qté ${ligne.quantite.toLocaleString('fr-FR')}${ligne.unite && uniteValable(ligne.unite) ? ` ${ligne.unite}` : ''}` : ''}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    {ligne.prixUnitaireHT != null
                      ? <p className="text-sm font-semibold tabular-nums">{euros(ligne.prixUnitaireHT)} <span className="text-xs font-normal text-muted-foreground">HT</span></p>
                      : <p className="text-xs text-muted-foreground italic">sans prix</p>}
                    {ligne.prixConseille != null && ligne.prixConseille !== ligne.prixUnitaireHT && (
                      <p className="text-xs text-muted-foreground tabular-nums">
                        brut {euros(ligne.prixConseille)}{ligne.remise ? ` · −${ligne.remise.toLocaleString('fr-FR')} %` : ''}
                      </p>
                    )}
                    {valide
                      ? <p className="text-[11px] text-success inline-flex items-center gap-0.5" title="Ligne relue dans Devis Fournisseurs">
                          <CheckCircle2 className="w-3 h-3" />validé
                        </p>
                      : <p className="text-[11px] text-muted-foreground" title="Lu par l'IA sur le document, non relu">lu par l'IA</p>}
                  </div>
                </button>
              ))}
            </div>
          )}
          {chargement && <p className="text-sm text-muted-foreground">Chargement…</p>}
          {erreur && <p className="text-sm text-destructive">Lecture impossible : {erreur} (migration appliquée ?)</p>}
          {!chargement && !erreur && visibles.length === 0 && (
            <p className="text-sm text-muted-foreground py-6 text-center">
              {cherche ? 'Aucun document ne répond à la recherche.' : 'Aucun document.'}
            </p>
          )}
          {visibles.map(d => (
            <div key={d.id} className={`flex items-center gap-3 rounded-lg border px-3 py-2 ${selection.has(d.id) ? 'border-primary bg-primary/5' : 'border-border'}`}>
              <input type="checkbox" className="shrink-0 cursor-pointer" checked={selection.has(d.id)} onChange={() => basculer(d.id)}
                title="Sélectionner pour ranger sous un autre type" />
              <FileText className="w-4 h-4 text-muted-foreground shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium truncate">{d.fichierNom}</p>
                {annote?.id === d.id ? (
                  <input autoFocus value={annote.texte} placeholder="Annotation (Entrée pour valider, Échap pour annuler)"
                    className="w-full my-0.5 rounded border border-input bg-background px-2 py-0.5 text-xs"
                    onChange={e => setAnnote({ id: d.id, texte: e.target.value })}
                    onBlur={() => void validerAnnotation()}
                    onKeyDown={e => {
                      if (e.key === 'Enter') { e.preventDefault(); void validerAnnotation(); }
                      // Échap ferme la saisie, pas la fenêtre.
                      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setAnnote(null); }
                    }} />
                ) : d.annotation ? (
                  <p className="text-xs text-primary italic truncate cursor-text" title={d.annotation}
                    onClick={() => setAnnote({ id: d.id, texte: d.annotation })}>{d.annotation}</p>
                ) : null}
                <p className="text-xs text-muted-foreground">
                  {LIBELLE_GENRE_FOURNISSEUR[d.genre]}
                  {d.numero ? ` · n° ${d.numero}` : ''}
                  {d.dateDocument ? ` · ${new Date(d.dateDocument).toLocaleDateString('fr-FR')}` : ''}
                  {d.montantHT != null ? ` · ${d.montantHT.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })} HT` : ''}
                  {d.lignes && d.lignes.length > 0 ? ` · ${d.lignes.length} ligne${d.lignes.length > 1 ? 's' : ''}` : ''}
                  {` · ${formatTaille(d.fichierTaille)}`}
                </p>
                {erreursLecture[d.id] && (
                  <p className="text-xs text-destructive break-words">Lignes non lues : {erreursLecture[d.id]}</p>
                )}
              </div>
              <button onClick={() => setAnnote({ id: d.id, texte: d.annotation })} className="p-1.5 rounded-md hover:bg-muted text-muted-foreground" title={d.annotation ? "Modifier l'annotation" : 'Ajouter une annotation'}><Pencil className="w-4 h-4" /></button>
              <button onClick={() => ouvrir(d)} className="p-1.5 rounded-md hover:bg-muted" title="Ouvrir / télécharger"><Download className="w-4 h-4" /></button>
              <button onClick={() => supprimer(d)} className="p-1.5 rounded-md hover:bg-destructive/10 text-destructive" title="Supprimer"><Trash2 className="w-4 h-4" /></button>
            </div>
          ))}
        </div>
    </div>
  );
}

interface Props {
  fournisseur: Fournisseur | null;
  onOpenChange: (open: boolean) => void;
  onChange?: () => void;
}

export default function DocumentsFournisseurDialog({ fournisseur, onOpenChange, onChange }: Props) {
  return (
    <Dialog open={!!fournisseur} onOpenChange={onOpenChange}>
      <DialogContent mobileFullscreen className="sm:max-w-2xl sm:max-h-[90vh] flex flex-col">
        <DialogHeader className="shrink-0">
          <DialogTitle>Documents — {fournisseur?.societe || fournisseur?.nom}</DialogTitle>
        </DialogHeader>
        {fournisseur && <DocumentsFournisseurPanel fournisseurId={fournisseur.id} onChange={onChange} />}
      </DialogContent>
    </Dialog>
  );
}
