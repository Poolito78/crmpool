import { describe, it, expect, vi } from 'vitest';

vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));

import { numeroDuDevisEnBase } from './devisEnBase';

describe('numeroDuDevisEnBase', () => {
  it("un aperçu jamais enregistré n'est pas en base", async () => {
    const lire = vi.fn();
    expect(await numeroDuDevisEnBase('preview', { lire })).toBeNull();
    expect(await numeroDuDevisEnBase(undefined, { lire })).toBeNull();
    expect(lire).not.toHaveBeenCalled();
  });

  it('rend le numéro du serveur, pas celui affiché', async () => {
    expect(await numeroDuDevisEnBase('a', { lire: async () => 'DEV-2026-225' })).toBe('DEV-2026-225');
  });

  it("attend la ligne qu'un enregistrement vient d'envoyer", async () => {
    const lire = vi.fn().mockResolvedValueOnce(null).mockResolvedValueOnce(null).mockResolvedValueOnce('DEV-2026-226');
    expect(await numeroDuDevisEnBase('a', { lire, attenteMs: 0 })).toBe('DEV-2026-226');
    expect(lire).toHaveBeenCalledTimes(3);
  });

  it('absent après tous les essais : pas de numéro, donc pas de PDF', async () => {
    const lire = vi.fn().mockResolvedValue(null);
    expect(await numeroDuDevisEnBase('a', { lire, essais: 3, attenteMs: 0 })).toBeNull();
    expect(lire).toHaveBeenCalledTimes(3);
  });
});
