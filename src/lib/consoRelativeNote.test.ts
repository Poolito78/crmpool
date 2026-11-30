import { describe, it, expect } from 'vitest';
import { noteAvecDosage, phraseDosage, type CalculConsoRelative } from './consoRelative';
import type { LigneDevis } from './store';

const source = (description: string, kg: number, retenue = true) => ({
  ligne: { id: description, description, quantite: 1, unite: 'u', prixUnitaireHT: 0, tva: 20, remise: 0 } as LigneDevis,
  kg, base: 'consomme' as const, parDefaut: retenue, retenue,
});

describe('phrase de dosage en note', () => {
  const calc: CalculConsoRelative = { pct: 200, sources: [source('FLOWFAST 215 Flexible Binder (20 kg)', 45), source('Quartz', 15, false)], kgSources: 45, kg: 90 };

  it('coefficient : nomme la source retenue et le calcul', () => {
    expect(phraseDosage({ pct: 200, mode: 'coef' }, calc))
      .toBe('Dosage : × 2 le poids de FLOWFAST 215 Flexible Binder (20 kg), soit 45 kg × 2 = 90 kg');
  });
  it('pourcentage', () => {
    expect(phraseDosage({ pct: 10 }, { ...calc, pct: 10, kg: 4.5 }))
      .toBe('Dosage : 10 % du poids de FLOWFAST 215 Flexible Binder (20 kg), soit 10 % de 45 kg = 4,5 kg');
  });
  it('aucune source retenue : pas de phrase', () => {
    expect(phraseDosage({ pct: 200, mode: 'coef' }, { ...calc, sources: [source('Quartz', 15, false)], kgSources: 0, kg: 0 })).toBe('');
  });

  it('note vide : la phrase devient la note', () => {
    expect(noteAvecDosage(undefined, undefined, 'Dosage : A')).toEqual({ note: 'Dosage : A', noteDosage: 'Dosage : A' });
  });
  it('note saisie : la phrase s\'ajoute dessous, le texte reste', () => {
    expect(noteAvecDosage('Option anti glisse', undefined, 'Dosage : A').note).toBe('Option anti glisse\nDosage : A');
  });
  it('dosage changé : l\'ancienne phrase est remplacée à sa place', () => {
    expect(noteAvecDosage('Option anti glisse\nDosage : A', 'Dosage : A', 'Dosage : B').note).toBe('Option anti glisse\nDosage : B');
  });
  it('dosage retiré : la phrase s\'efface, le texte saisi reste', () => {
    expect(noteAvecDosage('Option anti glisse\nDosage : A', 'Dosage : A', '')).toEqual({ note: 'Option anti glisse' });
    expect(noteAvecDosage('Dosage : A', 'Dosage : A', '')).toEqual({});
  });
});
