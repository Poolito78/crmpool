import { describe, expect, it, vi } from 'vitest';

vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));

import { ligneCorrespond, lignesDepuisAnalyse, uniteValable } from './gedFournisseur';

describe('ligneCorrespond — recherche d’un produit dans les lignes', () => {
  const l = { reference: 'FLOWFAST31920', description: 'FLOWFAST 319 Unpigmented 20 kg' };

  it('cherche mot à mot, dans le désordre, sans casse', () => {
    expect(ligneCorrespond(l, 'flowfast 319')).toBe(true);
    expect(ligneCorrespond(l, '20 kg FLOWFAST')).toBe(true);
    expect(ligneCorrespond(l, 'unpigmented')).toBe(true);
  });

  it('exige chaque mot tapé', () => {
    expect(ligneCorrespond(l, 'flowfast 107')).toBe(false);
  });

  it('ignore les accents et la ponctuation', () => {
    const p = { reference: 'PIGMENT2KG.L7037', description: 'Pigment gris télé' };
    expect(ligneCorrespond(p, 'tele')).toBe(true);
    expect(ligneCorrespond(p, 'l7037')).toBe(true);
  });

  it('une recherche vide ne trouve rien', () => {
    expect(ligneCorrespond(l, '   ')).toBe(false);
  });
});

describe('uniteValable', () => {
  it('garde les unités, écarte un code article', () => {
    for (const u of ['U', 'KG', 'BID', 'FUT', 'ml', 'm2', 'm²', 'VAL']) expect(uniteValable(u)).toBe(true);
    expect(uniteValable('A1APL603165')).toBe(false);
    expect(uniteValable('NS000602842')).toBe(false);
  });
});

describe('lignesDepuisAnalyse', () => {
  it('garde réf., désignation, quantité et prix, écarte les lignes vides', () => {
    const r = lignesDepuisAnalyse([
      { reference: 'A1', description: 'Article', quantite: 3, prixUnitaireHT: 12.5, prixConseille: 20, remise: 37.5 },
      { reference: ' ', description: '', quantite: 0 },
    ]);
    expect(r).toEqual([{ reference: 'A1', description: 'Article', quantite: 3, prixUnitaireHT: 12.5, prixConseille: 20, remise: 37.5 }]);
  });
});
