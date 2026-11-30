/**
 * Outils › Pochoirs alu (30/11/2026).
 *
 * Une demande de pochoirs alu brut 1,5 mm (découpe AFC COMMUNICATION) : les
 * motifs et leurs cotes → le format hors-tout à fabriquer, ce qui coince
 * (transport, multiples de 100 cm, plaque) et comment l'arranger, le schéma
 * coté, le placement sur les plaques de 300 × 200, le coût AFC et le prix de
 * vente. « Créer devis » reprend le tout sur la fiche POCHOIRALU.
 *
 * Toute la règle est dans `pochoirAlu.ts` ; le tarif est celui de la fiche.
 */
import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AlertTriangle, FilePlus2, Plus, Search, Trash2, Wand2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import ClientCombobox from '@/components/ClientCombobox';
import { useCRM } from '@/lib/StoreContext';
import { useCurrentUser } from '@/hooks/useAuth';
import { useSocietes } from '@/hooks/useSocietes';
import { formatMontant, generateId, type Devis } from '@/lib/store';
import { prochainNumeroDevis } from '@/lib/numeroDevis';
import { chercherPochoirs, type PochoirSurface } from '@/lib/pochoirsSurface';
import {
  CONTRAINTES_DECOUPE, COEF_REVENDEUR_POCHOIR, COEF_VENTE_PORT, FOND_TOURNANT_MM, PLAQUE_CM, PORT_AFC, REF_POCHOIR_ALU,
  chiffrerPochoirs, lignesDevisPochoirs, placerSurPlaques, tarifDepuisFiche, zonePortDe,
  type PochoirCalcule, type PochoirSaisi, type Plaque, type ZonePort,
} from '@/lib/pochoirAlu';
import { chargerMasque, decouperSelonMotif, noteDecoupe, type DecoupeMotif, type MasqueMotif } from '@/lib/pochoirDecoupe';

const nf = (n: number, d = 2) => n.toLocaleString('fr-FR', { maximumFractionDigits: d });
const num = (s: string) => {
  const v = parseFloat(s.replace(',', '.'));
  return Number.isFinite(v) ? v : 0;
};

/* ── Schéma coté d'un pochoir ────────────────────────────────────────────── */

function SchemaPochoir({ p, fondCm, dm }: { p: PochoirCalcule; fondCm: number; dm?: DecoupeMotif | null }) {
  if (!(p.htL > 0) || !(p.htH > 0)) return null;
  const marge = Math.max(p.htL, p.htH) * 0.14;
  const vbW = p.htL + marge * 2;
  const vbH = p.htH + marge * 2;
  const fs = Math.max(p.htL, p.htH) * 0.045;
  const { nx, ny } = p.decoupe;
  return (
    <svg viewBox={`${-marge} ${-marge} ${vbW} ${vbH}`} className="w-full max-h-64" role="img"
         aria-label={`Schéma ${p.designation} : hors-tout ${p.htL} × ${p.htH} cm`}>
      {/* Plaque hors-tout (fond tournant) */}
      <rect x={0} y={0} width={p.htL} height={p.htH} className="fill-slate-200 stroke-slate-500 dark:fill-slate-700" strokeWidth={fs * 0.08} />
      {/* Zone du motif */}
      {p.image
        ? <image href={p.image} x={fondCm} y={fondCm} width={p.largeur} height={p.hauteur} preserveAspectRatio="xMidYMid meet" />
        : null}
      <rect x={fondCm} y={fondCm} width={p.largeur} height={p.hauteur} fill="none"
            className="stroke-primary" strokeWidth={fs * 0.08} strokeDasharray={`${fs * 0.4} ${fs * 0.25}`} />
      {!p.image && (
        <text x={p.htL / 2} y={p.htH / 2} fontSize={fs} textAnchor="middle" dominantBaseline="middle" className="fill-primary">
          motif {nf(p.largeur)} × {nf(p.hauteur)}
        </text>
      )}
      {/* Découpe en pièces : suivant le motif, avec ses tenons de calage */}
      {dm?.coupes.map((c, i) => (
        <polyline key={`c${i}`} points={c.map(pt => `${pt.x},${pt.y}`).join(' ')} fill="none"
                  className="stroke-red-600" strokeWidth={fs * 0.12} strokeLinejoin="round" />
      ))}
      {dm?.tenons.map((t, i) => {
        const [w, s] = [t.largeur, t.saillie];
        /* Languette en queue d'aronde, côté pièce du dessous / de droite. */
        const pts = t.sens === 'bas'
          ? [[t.x - w / 2, t.y], [t.x - w * 0.6, t.y + s], [t.x + w * 0.6, t.y + s], [t.x + w / 2, t.y]]
          : [[t.x, t.y - w / 2], [t.x + s, t.y - w * 0.6], [t.x + s, t.y + w * 0.6], [t.x, t.y + w / 2]];
        return <polygon key={`t${i}`} points={pts.map(q => q.join(',')).join(' ')}
                        className="fill-red-600/25 stroke-red-600" strokeWidth={fs * 0.06} strokeLinejoin="round" />;
      })}
      {!dm && Array.from({ length: nx - 1 }, (_, i) => (
        <line key={`x${i}`} x1={(i + 1) * p.decoupe.l} y1={-fs * 0.3} x2={(i + 1) * p.decoupe.l} y2={p.htH + fs * 0.3}
              className="stroke-red-600" strokeWidth={fs * 0.1} strokeDasharray={`${fs * 0.5} ${fs * 0.3}`} />
      ))}
      {!dm && Array.from({ length: ny - 1 }, (_, i) => (
        <line key={`y${i}`} x1={-fs * 0.3} y1={(i + 1) * p.decoupe.h} x2={p.htL + fs * 0.3} y2={(i + 1) * p.decoupe.h}
              className="stroke-red-600" strokeWidth={fs * 0.1} strokeDasharray={`${fs * 0.5} ${fs * 0.3}`} />
      ))}
      {/* Cotes hors-tout */}
      <line x1={0} y1={-marge * 0.45} x2={p.htL} y2={-marge * 0.45} className="stroke-foreground" strokeWidth={fs * 0.05} />
      <text x={p.htL / 2} y={-marge * 0.6} fontSize={fs} textAnchor="middle" className="fill-foreground">{nf(p.htL)} cm</text>
      <line x1={-marge * 0.45} y1={0} x2={-marge * 0.45} y2={p.htH} className="stroke-foreground" strokeWidth={fs * 0.05} />
      <text x={-marge * 0.6} y={p.htH / 2} fontSize={fs} textAnchor="middle" className="fill-foreground"
            transform={`rotate(-90 ${-marge * 0.6} ${p.htH / 2})`}>{nf(p.htH)} cm</text>
      {/* Fond tournant */}
      <text x={p.htL / 2} y={p.htH + marge * 0.55} fontSize={fs * 0.85} textAnchor="middle" className="fill-muted-foreground">
        fond tournant {nf(fondCm)} cm{dm
          ? ` · ${dm.pieces.length} pièces${dm.suitMotif ? ' suivant le motif' : ''} · ${dm.tenons.length} tenons`
          : nx * ny > 1 ? ` · ${nx * ny} pièces de ${nf(p.decoupe.l)} × ${nf(p.decoupe.h)} cm` : ''}
      </text>
    </svg>
  );
}

/* ── Plaques 300 × 200 ───────────────────────────────────────────────────── */

const TEINTES = ['fill-sky-300', 'fill-amber-300', 'fill-emerald-300', 'fill-rose-300', 'fill-violet-300', 'fill-lime-300', 'fill-orange-300', 'fill-cyan-300'];

function SchemaPlaque({ plaque, n, couleurs }: { plaque: Plaque; n: number; couleurs: Map<string, string> }) {
  const W = PLAQUE_CM.l, H = PLAQUE_CM.h;
  return (
    <div className="space-y-1">
      <div className="text-xs text-muted-foreground">Plaque {n} — remplie à {nf(plaque.remplissage * 100, 0)} %</div>
      <svg viewBox={`-2 -2 ${W + 4} ${H + 4}`} className="w-full" role="img" aria-label={`Plaque ${n}`}>
        <rect x={0} y={0} width={W} height={H} className="fill-slate-100 stroke-slate-500 dark:fill-slate-800" strokeWidth={1} />
        {plaque.pieces.map((x, i) => (
          <g key={i}>
            <rect x={x.x} y={x.y} width={x.l} height={x.h} className={`${couleurs.get(x.pochoirId) ?? 'fill-slate-300'} stroke-slate-700`} strokeWidth={0.8} />
            <text x={x.x + x.l / 2} y={x.y + x.h / 2} fontSize={Math.min(9, x.h / 4, x.l / 8)} textAnchor="middle" dominantBaseline="middle" className="fill-slate-900">
              {x.libelle.length > 22 ? `${x.libelle.slice(0, 21)}…` : x.libelle}
            </text>
            <text x={x.x + x.l / 2} y={x.y + x.h / 2 + Math.min(9, x.h / 4)} fontSize={Math.min(7, x.h / 5, x.l / 9)} textAnchor="middle" dominantBaseline="middle" className="fill-slate-700">
              {nf(x.l)} × {nf(x.h)}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

/* ── La page ─────────────────────────────────────────────────────────────── */

const vide = (): PochoirSaisi => ({ id: generateId(), designation: '', largeur: 0, hauteur: 0, quantite: 1, decouper: true });

/** Ce que l'analyse de document passe à la page (`navigate(…, { state })`). */
export interface PochoirsDepuisAnalyse {
  pochoirAlu: { clientId?: string; pochoirs: PochoirSaisi[]; aPreciser?: string[] };
}

export default function PochoirsAlu() {
  const { clients, produits, devis, numerosLiberes, updateDevis } = useCRM();
  const { canAchat } = useCurrentUser();
  const { serieDe } = useSocietes();
  const navigate = useNavigate();
  const depuisAnalyse = (useLocation().state as PochoirsDepuisAnalyse | null)?.pochoirAlu;
  const [clientId, setClientId] = useState(depuisAnalyse?.clientId ?? '');
  const [pochoirs, setPochoirs] = useState<PochoirSaisi[]>(depuisAnalyse?.pochoirs.length ? depuisAnalyse.pochoirs : [vide()]);
  const [fondMm, setFondMm] = useState(String(FOND_TOURNANT_MM));
  const [maquette, setMaquette] = useState(false);
  const [recherche, setRecherche] = useState('');
  /* Port : choisi à la main, sinon déduit du code postal de livraison du client. */
  const [zoneChoisie, setZoneChoisie] = useState<ZonePort | 'sans' | null>(null);
  const client = clients.find(c => c.id === clientId);
  const cpLivraison = client?.adressesLivraison?.find(a => a.parDefaut)?.codePostal || client?.codePostal;
  const zoneAuto = zonePortDe(cpLivraison);
  const zone: ZonePort | 'sans' | undefined = zoneChoisie ?? zoneAuto;
  const zonePort = zone && zone !== 'sans' ? zone : null;

  const fiche = useMemo(
    () => produits.find(p => (p.reference || '').trim().toUpperCase() === REF_POCHOIR_ALU),
    [produits],
  );
  const fondTournantMm = Math.max(num(fondMm), 0);
  const chiffrage = useMemo(
    () => (fiche ? chiffrerPochoirs(pochoirs, tarifDepuisFiche(fiche, produits), { fondTournantMm, maquette, zonePort }) : null),
    [fiche, produits, pochoirs, fondTournantMm, maquette, zonePort],
  );
  /* Vignettes du catalogue → ouvertures du dessin, pour couper ENTRE ses éléments. */
  const [masques, setMasques] = useState<Map<string, MasqueMotif | null>>(new Map());
  const urlsImages = useMemo(() => Array.from(new Set(pochoirs.map(p => p.image).filter((u): u is string => !!u))), [pochoirs]);
  useEffect(() => {
    let actif = true;
    for (const u of urlsImages) {
      if (masques.has(u)) continue;
      void chargerMasque(u).then(m => { if (actif) setMasques(prev => new Map(prev).set(u, m)); });
    }
    return () => { actif = false; };
  }, [urlsImages, masques]);
  const decoupes = useMemo(() => {
    const r = new Map<string, DecoupeMotif>();
    for (const p of chiffrage?.pochoirs ?? []) {
      const d = decouperSelonMotif(p, fondTournantMm / 10, p.image ? masques.get(p.image) : null, p.coupe ?? 'droite');
      if (d) r.set(p.id, d);
    }
    return r;
  }, [chiffrage, masques, fondTournantMm]);
  const plaques = useMemo(
    () => (chiffrage ? placerSurPlaques(chiffrage.pochoirs, new Map(Array.from(decoupes, ([id, d]) => [id, d.pieces]))) : []),
    [chiffrage, decoupes],
  );
  const alertesDe = (p: PochoirCalcule) => {
    const d = decoupes.get(p.id);
    return d && p.alerteDecoupe ? p.alertes.map(a => (a === p.alerteDecoupe ? d.texte : a)) : p.alertes;
  };
  const couleurs = useMemo(() => new Map(pochoirs.map((p, i) => [p.id, TEINTES[i % TEINTES.length]])), [pochoirs]);
  /* Une proposition par TAILLE du catalogue : le cycliste existe en 40 × 64
     et en 80 × 128, les deux doivent se choisir. */
  const propositions = useMemo(() => (recherche.trim()
    ? chercherPochoirs(recherche).slice(0, 8)
      .flatMap(c => (c.tailles.length ? c.tailles : [undefined]).map((t, i) => ({ c, t, cle: `${c.id}#${i}` })))
      .slice(0, 12)
    : []), [recherche]);

  const maj = (id: string, patch: Partial<PochoirSaisi>) =>
    setPochoirs(prev => prev.map(p => (p.id === id ? { ...p, ...patch } : p)));
  const ajouterCatalogue = (c: PochoirSurface, taille?: [number, number]) => {
    const [l, h] = taille ?? [0, 0];
    setPochoirs(prev => [
      ...prev.filter(p => p.designation || p.largeur || p.hauteur),
      { id: generateId(), designation: c.nom, largeur: l, hauteur: h, quantite: 1, image: c.image, decouper: true },
    ]);
    setRecherche('');
  };

  const creerDevis = () => {
    if (!fiche || !chiffrage) return;
    if (!(chiffrage.m2Facture > 0)) { toast.error('Saisissez au moins un pochoir avec ses cotes et sa quantité.'); return; }
    if (!clientId) { toast.error('Choisissez le client du devis.'); return; }
    const lignes = lignesDevisPochoirs(chiffrage, fiche, client ?? null, generateId, fondTournantMm,
      new Map(Array.from(decoupes, ([id, d]) => [id, noteDecoupe(d)])));
    const aujourdhui = new Date();
    const validite = new Date(aujourdhui);
    validite.setDate(validite.getDate() + 30);
    const numero = prochainNumeroDevis(devis, aujourdhui.getFullYear(), numerosLiberes, serieDe('DEV', undefined, false));
    const nouveau: Devis = {
      id: generateId(),
      numero,
      clientId,
      dateCreation: aujourdhui.toISOString().split('T')[0],
      dateValidite: validite.toISOString().split('T')[0],
      statut: 'brouillon',
      lignes,
      /* Port AFC revendu × 1,34, son coût d'achat saisi : le port automatique
         du devis (barèmes transporteurs) ne s'applique pas ici. */
      fraisPortHT: chiffrage.portVente,
      fraisPortTVA: 20,
      fraisPortAuto: false,
      ...(chiffrage.portAchat > 0 ? { portAchatManuel: chiffrage.portAchat } : {}),
    };
    updateDevis(prev => [nouveau, ...prev]);
    const alertes = chiffrage.pochoirs.reduce((s, p) => s + p.alertes.length, 0);
    toast.success(`Devis ${numero} créé : ${chiffrage.unitaires.length} pochoir(s) alu à l'unité`,
      alertes ? { description: `${alertes} point(s) à vérifier avec AFC — voir le détail sous la ligne.`, duration: 12000 } : undefined);
    navigate(`/devis?editDevis=${nouveau.id}`);
  };

  return (
    <div className="space-y-4 p-4 md:p-6 max-w-6xl mx-auto">
      <div>
        <h1 className="text-xl font-bold">Pochoirs alu</h1>
        <p className="text-sm text-muted-foreground">
          Pochoirs alu brut 1,5 mm découpés par AFC COMMUNICATION : format à fabriquer selon leurs contraintes, schéma coté, coût d'achat et prix de vente.
        </p>
      </div>

      {depuisAnalyse && (
        <div className="rounded-lg border border-sky-300 bg-sky-50 p-3 text-sm text-sky-900 dark:bg-sky-950/40 dark:text-sky-200 space-y-1">
          <div className="font-medium">Pochoirs repris de l'analyse de document : cotes lues comme celles du MOTIF, à vérifier.</div>
          {depuisAnalyse.aPreciser?.map(a => (
            <div key={a} className="flex gap-1.5 text-xs"><AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" /> {a}</div>
          ))}
        </div>
      )}

      {!fiche && (
        <div className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900 dark:bg-red-950/40 dark:text-red-200">
          Fiche article {REF_POCHOIR_ALU} introuvable au catalogue : le tarif AFC s'y lit. Le chiffrage est impossible sans elle.
        </div>
      )}

      <div className="sticky top-0 z-10 flex flex-wrap items-center gap-2 rounded-lg border bg-background/95 p-2 backdrop-blur">
        <div className="min-w-[16rem] flex-1">
          <ClientCombobox clients={clients} value={clientId} onSelect={setClientId} placeholder="Client du devis…" effacable />
        </div>
        <Button onClick={creerDevis} disabled={!fiche}>
          <FilePlus2 className="w-4 h-4 mr-1.5" /> Créer devis
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-base">Pochoirs demandés</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="relative max-w-md">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input value={recherche} onChange={e => setRecherche(e.target.value)} placeholder="Motif du catalogue (vélo, PMR, flèche…)" className="pl-8" />
            {propositions.length > 0 && (
              <div className="absolute z-20 mt-1 w-full rounded-md border bg-popover shadow-md">
                {propositions.map(({ c, t, cle }) => (
                  <button key={cle} type="button" onClick={() => ajouterCatalogue(c, t)}
                          className="flex w-full items-center gap-2 px-2 py-1.5 text-left text-sm hover:bg-muted">
                    <img src={c.image} alt="" className="h-8 w-8 rounded border bg-white object-contain" />
                    <span className="flex-1">{c.nom}</span>
                    <span className="text-xs text-muted-foreground">{t ? `${t[0]} × ${t[1]} cm` : 'cotes à saisir'}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-muted-foreground">
                  <th className="text-left font-medium p-1">Désignation</th>
                  <th className="text-right font-medium p-1 w-24">Motif L (cm)</th>
                  <th className="text-right font-medium p-1 w-24">Motif H (cm)</th>
                  <th className="text-right font-medium p-1 w-20">Qté</th>
                  <th className="text-right font-medium p-1 w-28">Hors-tout</th>
                  <th className="text-right font-medium p-1 w-20">m²</th>
                  <th className="text-center font-medium p-1 w-20" title="Découper en pièces de 80 × 120 cm au plus (messagerie)">Découper</th>
                  <th className="w-8" />
                </tr>
              </thead>
              <tbody>
                {pochoirs.map(p => {
                  const c = chiffrage?.pochoirs.find(x => x.id === p.id);
                  return (
                    <tr key={p.id} className="border-t">
                      <td className="p-1"><Input value={p.designation} onChange={e => maj(p.id, { designation: e.target.value })} placeholder="Ex. Logo vélo, flèche, texte STOP…" className="h-8" /></td>
                      <td className="p-1"><Input inputMode="decimal" value={p.largeur || ''} onChange={e => maj(p.id, { largeur: num(e.target.value) })} className="h-8 text-right" /></td>
                      <td className="p-1"><Input inputMode="decimal" value={p.hauteur || ''} onChange={e => maj(p.id, { hauteur: num(e.target.value) })} className="h-8 text-right" /></td>
                      <td className="p-1"><Input inputMode="numeric" value={p.quantite || ''} onChange={e => maj(p.id, { quantite: Math.round(num(e.target.value)) })} className="h-8 text-right" /></td>
                      <td className="p-1 text-right tabular-nums whitespace-nowrap">{c && c.htL > 0 && c.htH > 0 ? `${nf(c.htL)} × ${nf(c.htH)}` : '—'}</td>
                      <td className="p-1 text-right tabular-nums">{c ? nf(c.m2Ligne, 3) : '—'}</td>
                      <td className="p-1 text-center"><Checkbox checked={p.decouper !== false} onCheckedChange={v => maj(p.id, { decouper: v === true })} /></td>
                      <td className="p-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setPochoirs(prev => prev.filter(x => x.id !== p.id))} aria-label="Retirer">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Button variant="outline" size="sm" onClick={() => setPochoirs(prev => [...prev, vide()])}>
              <Plus className="h-4 w-4 mr-1" /> Ajouter un pochoir
            </Button>
            <label className="flex items-center gap-2 text-sm">
              Fond tournant
              <Input inputMode="numeric" value={fondMm} onChange={e => setFondMm(e.target.value)} className="h-8 w-20 text-right" />
              mm autour du motif
            </label>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox checked={maquette} onCheckedChange={v => setMaquette(v === true)} />
              Maquette nécessaire (forfait AFC par dossier)
            </label>
            <div className="flex flex-wrap items-center gap-1.5 text-sm">
              Port
              {([['idf', `Île-de-France (${PORT_AFC.idf} €)`], ['france', `France (${PORT_AFC.france} €)`], ['sans', 'Sans port']] as const).map(([z, libelle]) => (
                <Button key={z} type="button" size="sm" variant={zone === z ? 'default' : 'outline'} className="h-7 text-xs"
                        onClick={() => setZoneChoisie(z)}>
                  {libelle}
                </Button>
              ))}
              {zoneChoisie !== null && zoneAuto && zoneChoisie !== zoneAuto && (
                <button type="button" className="text-xs text-muted-foreground hover:underline" onClick={() => setZoneChoisie(null)}>
                  ↺ selon le client
                </button>
              )}
              {!zone && <span className="text-xs text-amber-700 dark:text-amber-300">à choisir (code postal du client inconnu)</span>}
            </div>
          </div>
          <ul className="text-xs text-muted-foreground list-disc pl-5">
            {CONTRAINTES_DECOUPE.map(c => <li key={c}>{c}</li>)}
            <li>Messagerie jusqu'à 80 × 120 cm d'un seul tenant ; plaques brutes de {PLAQUE_CM.l} × {PLAQUE_CM.h} cm, hors-tout multiples de 100 cm de préférence.</li>
          </ul>
        </CardContent>
      </Card>

      {chiffrage && chiffrage.pochoirs.some(p => p.htL > 0 && p.htH > 0) && (
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">Dessin proposé à AFC</CardTitle></CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            {chiffrage.pochoirs.filter(p => p.htL > 0 && p.htH > 0).map(p => (
              <div key={p.id} className="space-y-2 rounded-lg border p-3">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-medium">{p.quantite} × {p.designation || 'Pochoir sans nom'}</span>
                  <span className="text-xs text-muted-foreground tabular-nums">{nf(p.m2Unitaire, 3)} m² / pochoir</span>
                </div>
                {(() => {
                  const u = chiffrage.unitaires.find(x => x.id === p.id);
                  return u ? (
                    <div className="flex flex-wrap gap-x-3 text-xs tabular-nums">
                      <span>Prix unitaire : <b>{formatMontant(u.revendeurU)}</b> revendeur · <b>{formatMontant(u.publicU)}</b> public</span>
                      {canAchat && <span className="text-muted-foreground">coût AFC {formatMontant(u.coutU)} / u</span>}
                    </div>
                  ) : null;
                })()}
                <SchemaPochoir p={p} fondCm={fondTournantMm / 10} dm={decoupes.get(p.id)} />
                {decoupes.has(p.id) && p.image && (
                  <div className="flex items-center gap-1 text-xs">
                    <span className="text-muted-foreground mr-1">Coupe :</span>
                    {([['droite', 'Droite haut / bas'], ['motif', 'Suivre le motif']] as const).map(([v, l]) => (
                      <Button key={v} size="sm" className="h-6 px-2 text-xs"
                              variant={(p.coupe ?? 'droite') === v ? 'default' : 'outline'}
                              onClick={() => maj(p.id, { coupe: v })}>{l}</Button>
                    ))}
                  </div>
                )}
                {alertesDe(p).map(a => (
                  <div key={a} className="flex gap-1.5 text-xs text-amber-800 dark:text-amber-300">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" /> <span>{a}</span>
                  </div>
                ))}
                {p.motifConseille && (
                  <Button variant="outline" size="sm" className="h-7 text-xs"
                          onClick={() => maj(p.id, { largeur: p.motifConseille!.largeur, hauteur: p.motifConseille!.hauteur })}>
                    <Wand2 className="h-3.5 w-3.5 mr-1" /> Ramener le motif à {nf(p.motifConseille.largeur)} × {nf(p.motifConseille.hauteur)} cm
                  </Button>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {plaques.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Calepinage indicatif sur plaques {PLAQUE_CM.l} × {PLAQUE_CM.h} cm</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="grid gap-4 md:grid-cols-2">
              {plaques.map((pl, i) => <SchemaPlaque key={i} plaque={pl} n={i + 1} couleurs={couleurs} />)}
            </div>
            <p className="text-xs text-muted-foreground">
              {plaques.length} plaque{plaques.length > 1 ? 's' : ''} — placement indicatif : AFC fait son propre calepinage et facture au m² hors-tout, pas à la plaque.
            </p>
          </CardContent>
        </Card>
      )}

      {chiffrage && chiffrage.m2Facture > 0 && (
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">Coût et prix de vente</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="text-muted-foreground">
              Surface hors-tout {nf(chiffrage.m2Total, 3)} m²
              {chiffrage.m2Facture > chiffrage.m2Total ? ` → minimum AFC facturé ${nf(chiffrage.m2Facture)} m²` : ''}
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {canAchat && (
                <div className="rounded-lg border p-3 space-y-1">
                  <div className="font-semibold">Coût d'achat AFC</div>
                  <Ligne libelle={`${nf(chiffrage.m2Facture)} m² × ${formatMontant(chiffrage.achatM2)} (palier)`} montant={chiffrage.coutMatiere} />
                  <Ligne libelle="Frais techniques par commande" montant={chiffrage.ft} />
                  {chiffrage.maquette > 0 && <Ligne libelle="Maquette par dossier" montant={chiffrage.maquette} />}
                  {chiffrage.portAchat > 0 && <Ligne libelle={`Port ${zonePort === 'idf' ? 'Île-de-France' : 'France'}`} montant={chiffrage.portAchat} />}
                  <Ligne libelle={chiffrage.portAchat > 0 ? 'Total AFC HT, port compris' : 'Total AFC HT (sans port)'} montant={chiffrage.coutAfc} fort />
                  <div className="text-xs text-muted-foreground">
                    Coût de revient au m² : {formatMontant((chiffrage.coutMatiere + chiffrage.ft) / chiffrage.m2Facture)}
                  </div>
                </div>
              )}
              <div className="rounded-lg border border-primary/40 bg-primary/5 p-3 space-y-1">
                <div className="font-semibold">Prix de vente HT</div>
                <Ligne libelle={`Pochoirs revendeur (${formatMontant(chiffrage.revendeurM2)} / m²)`} montant={chiffrage.revendeurPochoirs} />
                <Ligne libelle={`Pochoirs public (${formatMontant(chiffrage.publicM2)} / m²)`} montant={chiffrage.publicPochoirs} />
                <div className="text-xs text-muted-foreground">Au devis : un prix unitaire par pochoir = prix au m² × sa surface hors-tout.</div>
                {chiffrage.maquette > 0 && (
                  <div className="text-xs text-muted-foreground">
                    + maquette : {formatMontant(chiffrage.revendeurMaquette)} revendeur, {formatMontant(chiffrage.publicMaquette)} public
                  </div>
                )}
                {chiffrage.portVente > 0 && (
                  <div className="text-xs text-muted-foreground">+ frais de port : {formatMontant(chiffrage.portVente)}</div>
                )}
                <Ligne libelle="Total revendeur" montant={chiffrage.revendeurTotal} fort />
                <Ligne libelle="Total public" montant={chiffrage.publicTotal} fort />
                <div className="text-xs text-muted-foreground">
                  Revendeur = coût de revient × {nf(COEF_REVENDEUR_POCHOIR)} ; public = revendeur ÷ 0,7 ; port = achat × {nf(COEF_VENTE_PORT)}.
                </div>
              </div>
            </div>
            {canAchat && chiffrage.coutAfc > 0 && (
              <div className="text-xs text-muted-foreground">
                Marge revendeur : {formatMontant(chiffrage.revendeurTotal - chiffrage.coutAfc)} ({nf((1 - chiffrage.coutAfc / chiffrage.revendeurTotal) * 100, 1)} % du prix revendeur)
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function Ligne({ libelle, montant, fort }: { libelle: string; montant: number; fort?: boolean }) {
  return (
    <div className={`flex justify-between gap-3 tabular-nums ${fort ? 'font-semibold border-t pt-1' : ''}`}>
      <span>{libelle}</span><span>{formatMontant(montant)}</span>
    </div>
  );
}
