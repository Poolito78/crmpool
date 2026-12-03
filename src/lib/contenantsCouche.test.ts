import { describe, it, expect } from 'vitest';
import { contenantsCouche } from './contenantsCouche';

describe('contenantsCouche', () => {
  it('quartz du primaire en Qté chantier : 575 kg = 23 sacs de 25 kg, la ligne en porte 184', () => {
    expect(contenantsCouche({ qteMode: 'chantier', quantite: 184 }, 575, 25)).toBe('(23 × 25 kg)');
  });

  it('ligne à 0 (article porté ailleurs) : la couche garde son information', () => {
    expect(contenantsCouche({ qteMode: 'chantier', quantite: 0 }, 4166.435, 25)).toBe('(167 × 25 kg)');
  });

  it('rien hors Qté chantier, ni quand la couche seule fait la quantité de la ligne', () => {
    expect(contenantsCouche({ qteMode: 'surface', quantite: 184 }, 575, 25)).toBeNull();
    expect(contenantsCouche({ qteMode: 'chantier', quantite: 23 }, 575, 25)).toBeNull();
    expect(contenantsCouche({ qteMode: 'chantier', quantite: 5 }, null, 25)).toBeNull();
  });

  it('un article compté à la couverture : en m²', () => {
    expect(contenantsCouche({ qteMode: 'chantier', quantite: 3 }, 10.5, 12, 'm²')).toBe('(1 × 12 m²)');
  });
});
