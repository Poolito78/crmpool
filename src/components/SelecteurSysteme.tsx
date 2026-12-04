import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { filtrerSystemes } from '@/lib/filtreSystemes';
import { cn } from '@/lib/utils';

/**
 * LE CHOIX D'UN SYSTÈME, AVEC RECHERCHE À LA FRAPPE (04/12).
 *
 * Remplace le `Select` de l'analyse : des dizaines de systèmes à faire
 * défiler. Une case de recherche filtre mot à mot (`filtrerSystemes`) ; ↑ ↓
 * parcourent, Entrée retient, Échap ferme. Les entrées spéciales (« aucun —
 * chiffrer en article », « système du document ») restent en tête, filtrées
 * elles aussi. Popover Radix, jamais un `<select>` natif : dans le dialogue
 * Radix, sa liste s'ouvrirait « en dehors » et le choix serait annulé.
 */
export interface OptionSpeciale { value: string; label: string }

export function SelecteurSysteme({ value, noms, speciales = [], onChange, className, placeholder }: {
  value: string;
  noms: string[];
  speciales?: OptionSpeciale[];
  onChange: (v: string) => void;
  className?: string;
  placeholder?: string;
}) {
  const [ouvert, setOuvert] = useState(false);
  const [saisie, setSaisie] = useState('');
  const [actif, setActif] = useState(0);
  const liste = useRef<HTMLDivElement>(null);
  const champ = useRef<HTMLInputElement>(null);

  const options = useMemo(() => {
    const sp = saisie.trim()
      ? speciales.filter(o => filtrerSystemes([o.label], saisie).length > 0)
      : speciales;
    return [
      ...sp.map(o => ({ ...o, speciale: true })),
      ...filtrerSystemes(noms, saisie).map(n => ({ value: n, label: n, speciale: false })),
    ];
  }, [noms, speciales, saisie]);

  useEffect(() => { setActif(0); }, [saisie]);
  useEffect(() => {
    if (!ouvert) { setSaisie(''); return; }
    /* À l'ouverture, la valeur courante est en vue et active. */
    const k = options.findIndex(o => o.value === value);
    setActif(k >= 0 ? k : 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ouvert]);
  useEffect(() => {
    liste.current?.querySelector(`[data-index="${actif}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [actif, ouvert]);

  const choisir = (v: string) => { onChange(v); setOuvert(false); };
  const libelle = speciales.find(o => o.value === value)?.label ?? (value || placeholder || '—');
  const nbSpeciales = options.filter(o => o.speciale).length;

  return (
    /* `modal` : dans le dialogue, le verrou de défilement du dialogue
       bloquait la molette sur la liste (portail hors du dialogue). Modale,
       la popover pose son propre verrou, qui laisse défiler sa liste. */
    <Popover open={ouvert} onOpenChange={setOuvert} modal>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            'flex h-7 items-center justify-between gap-1 rounded-md border border-input bg-background px-2 text-left text-[11px] text-foreground',
            'hover:bg-accent/40 focus:outline-none focus:ring-2 focus:ring-ring',
            className,
          )}
          title={libelle}
        >
          <span className="truncate">{libelle}</span>
          <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-50" />
        </button>
      </PopoverTrigger>
      {/* Hauteur bornée à la place disponible : sur un écran bas, la liste
          s'ouvrait vers le haut et sa case de recherche sortait de l'écran. */}
      <PopoverContent
        align="start"
        collisionPadding={8}
        className="flex w-80 flex-col p-0"
        style={{ maxHeight: 'min(22rem, var(--radix-popover-content-available-height))' }}
        onOpenAutoFocus={e => { e.preventDefault(); champ.current?.focus(); }}
      >
        <div className="flex shrink-0 items-center gap-1.5 border-b px-2">
          <Search className="h-3.5 w-3.5 shrink-0 opacity-50" />
          <input
            ref={champ}
            value={saisie}
            onChange={e => setSaisie(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'ArrowDown') { e.preventDefault(); setActif(a => Math.min(a + 1, options.length - 1)); }
              else if (e.key === 'ArrowUp') { e.preventDefault(); setActif(a => Math.max(a - 1, 0)); }
              else if (e.key === 'Enter') { e.preventDefault(); if (options[actif]) choisir(options[actif].value); }
              else if (e.key === 'Escape') { e.preventDefault(); setOuvert(false); }
            }}
            placeholder="Rechercher un système…"
            className="h-9 w-full bg-transparent text-xs outline-none placeholder:text-muted-foreground"
          />
        </div>
        <div ref={liste} className="min-h-0 flex-1 overflow-y-auto p-1">
          {options.length === 0 && (
            <p className="px-2 py-3 text-center text-xs text-muted-foreground">Aucun système ne répond à « {saisie} ».</p>
          )}
          {options.map((o, k) => (
            <div key={`${o.speciale ? 's' : 'n'}:${o.value}`}>
              {k === nbSpeciales && nbSpeciales > 0 && <div className="-mx-1 my-1 h-px bg-border" />}
              <button
                type="button"
                data-index={k}
                onMouseEnter={() => setActif(k)}
                onClick={() => choisir(o.value)}
                className={cn(
                  'flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-xs',
                  k === actif ? 'bg-primary text-primary-foreground' : 'hover:bg-accent',
                )}
              >
                <Check className={cn('h-3.5 w-3.5 shrink-0', o.value === value ? 'opacity-100' : 'opacity-0')} />
                <span className="truncate">{o.label}</span>
              </button>
            </div>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
