/**
 * Le numéro d'un devis tel qu'il est EN BASE — ou null s'il n'y est pas.
 *
 * Pourquoi : un devis ne s'imprime qu'enregistré (règle du 05/12). Le numéro
 * DEV-AAAA-NNN est attribué par le serveur à l'insertion (trigger
 * `set_devis_numero`) ; celui que l'écran affiche avant n'est qu'une
 * prévision. Le 04/12, un PDF « DEV-2026-223 » est sorti d'un devis absent de
 * la base : le serveur a donné 223 au devis suivant, et le devis imprimé est
 * resté introuvable.
 *
 * Les écritures du store partent sans attendre (`updateDevis`) : juste après
 * un enregistrement, la ligne peut ne pas être encore arrivée. On relit donc
 * quelques fois avant de conclure qu'elle manque. Une erreur de lecture
 * (réseau) vaut absence : dans le doute, on n'imprime pas.
 */
import { supabase } from '@/integrations/supabase/client';

type Lecture = (id: string) => Promise<string | null>;

const lireEnBase: Lecture = async id => {
  const { data, error } = await supabase.from('devis').select('numero').eq('id', id).maybeSingle();
  if (error) {
    console.error('[devis en base]', error.message);
    return null;
  }
  return (data as { numero: string | null } | null)?.numero || null;
};

export async function numeroDuDevisEnBase(
  id: string | undefined,
  { essais = 10, attenteMs = 500, lire = lireEnBase }: { essais?: number; attenteMs?: number; lire?: Lecture } = {},
): Promise<string | null> {
  if (!id || id === 'preview') return null;
  for (let i = 0; i < essais; i++) {
    const numero = await lire(id);
    if (numero) return numero;
    if (i < essais - 1) await new Promise(r => setTimeout(r, attenteMs));
  }
  return null;
}
