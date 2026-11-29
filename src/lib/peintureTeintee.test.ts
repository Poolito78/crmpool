import { describe, it, expect } from 'vitest';
import type { LigneAnalysee } from './analyseDocument';
import {
  REF_NEUTRE, convertirPeintureTeintee, estJaune, pigmentsPour, quantiteDePeinture, seauxPourSurface, teinteDePeinture,
} from './peintureTeintee';

const ligne = (description: string, quantite = 1, unite?: string): LigneAnalysee => ({ reference: '', description, quantite, unite });

describe('peinture neutre ISOMARK teintée — D2Z Hombleux (29/11)', () => {
  const mail = 'IL FAUT 220M² DE PEINTURE NEUTRE ROUGE RAL 3016 ET 2 SEAU DE PEINTURE BLANCHECHE';

  it('220 m² en RAL 3016 + 2 seaux blancs = 9 neutres, 7 pigments 3016, 2 pigments 9010', () => {
    const r = convertirPeintureTeintee([
      ligne('Peinture neutre rouge RAL 3016', 220, 'm²'),
      ligne('Peinture blanche', 2, 'seau'),
    ], mail)!;
    expect(r.lignes.map(l => [l.reference, l.quantite])).toEqual([
      [REF_NEUTRE, 9],
      ['PIGMENT2,5KG.L3016', 7],
      ['PIGMENT2,5KG.L9010', 2],
    ]);
    expect(r.lignes.every(l => l.referenceImposee)).toBe(true);
    expect(r.aPreciser).toEqual([]);
    expect(r.explications[0]).toContain('165 kg → 7 seaux');
  });

  it('lit la surface et les seaux dans le texte quand la lecture ne donne pas d\'unité', () => {
    const r = convertirPeintureTeintee([
      ligne('220M² de peinture neutre rouge RAL 3016'),
      ligne('2 SEAU DE PEINTURE BLANCHECHE'),
    ], mail)!;
    expect(r.lignes.map(l => l.quantite)).toEqual([9, 7, 2]);
  });

  it('« 2 seau de blanc 9010 » sans le mot peinture = 2 seaux de neutre (D2Z, 2e mail)', () => {
    const mail2 = 'il faut 220 m² en peinture ral 3016 et 2 seau de blanc 9010 en peinture neutre isomark';
    for (const blanc of [ligne('Blanc 9010', 2, 'seau'), ligne('2 seau de blanc 9010'), ligne('Blanc RAL 9010', 2, 'seaux')]) {
      const r = convertirPeintureTeintee([ligne('Peinture RAL 3016', 220, 'm²'), blanc], mail2)!;
      expect(r.lignes.map(l => [l.reference, l.quantite])).toEqual([
        [REF_NEUTRE, 9],
        ['PIGMENT2,5KG.L3016', 7],
        ['PIGMENT2,5KG.L9010', 2],
      ]);
    }
  });

  it('un code après la couleur est un RAL ; un nombre seul, jamais', () => {
    expect(teinteDePeinture('2 seaux de rouge 3020')?.ral).toBe('3020');
    expect(teinteDePeinture('peinture rouge 1000 m²')).toEqual({ couleur: 'rouge' }); /* une surface, pas le RAL 1000 */
    expect(teinteDePeinture('1000 m² de peinture rouge')).toEqual({ couleur: 'rouge' });
  });

  it('une ligne de pigments ou de billes n\'est pas une peinture', () => {
    const r = convertirPeintureTeintee([
      ligne('Peinture neutre RAL 3016', 2, 'seaux'),
      ligne('Billes de verre blanches', 2, 'seaux'),
    ])!;
    expect(r.lignes.map(l => l.reference || l.description)).toEqual([REF_NEUTRE, 'PIGMENT2,5KG.L3016', 'Billes de verre blanches']);
  });

  it('ne touche à rien sans le mot « neutre » : une peinture blanche peut être prête à l\'emploi', () => {
    expect(convertirPeintureTeintee([ligne('Peinture blanche', 2, 'seau')], '2 seaux de peinture blanche')).toBeNull();
  });

  it('garde les autres lignes à leur place', () => {
    const r = convertirPeintureTeintee([
      ligne('Billes de verre', 4, 'sac'),
      ligne('Peinture neutre rouge RAL 3016', 100, 'm²'),
      ligne('Rouleau', 2),
    ])!;
    expect(r.lignes.map(l => l.reference || l.description)).toEqual(['Billes de verre', REF_NEUTRE, 'PIGMENT2,5KG.L3016', 'Rouleau']);
  });
});

describe('règles de dosage', () => {
  it('0,75 kg/m², arrondi au seau de 25 kg supérieur', () => {
    expect(seauxPourSurface(220)).toBe(7);
    expect(seauxPourSurface(100)).toBe(3);
    expect(seauxPourSurface(200)).toBe(6);
    expect(seauxPourSurface(201)).toBe(7);
  });
  it('pigment à 10 % du poids, 20 % en jaune', () => {
    expect(pigmentsPour(7, false)).toBe(7);
    expect(pigmentsPour(7, true)).toBe(14);
  });
  it('le jaune se reconnaît au mot ou au nom du RAL', () => {
    expect(estJaune(teinteDePeinture('peinture neutre jaune'))).toBe(true);
    expect(estJaune(teinteDePeinture('peinture neutre RAL 1003'))).toBe(true);
    expect(estJaune(teinteDePeinture('peinture neutre RAL 3016'))).toBe(false);
    expect(estJaune(teinteDePeinture('peinture neutre RAL 1013'))).toBe(false); /* Blanc perlé */
  });
  it('un jaune demande deux pigments par seau', () => {
    const r = convertirPeintureTeintee([ligne('Peinture neutre jaune', 3, 'seaux')])!;
    expect(r.lignes.map(l => [l.reference, l.quantite])).toEqual([[REF_NEUTRE, 3], ['PIGMENT2,5KG.L1023', 6]]);
  });
});

describe('on ne devine rien', () => {
  it('blanc = 9010, jaune = 1023 ; une autre couleur sans RAL reste à préciser', () => {
    expect(teinteDePeinture('peinture blanche')?.ral).toBe('9010');
    expect(teinteDePeinture('peinture jaune')?.ral).toBe('1023');
    expect(teinteDePeinture('peinture rouge')).toEqual({ couleur: 'rouge' });
    const r = convertirPeintureTeintee([ligne('Peinture neutre verte', 2, 'seaux')])!;
    expect(r.lignes[1]).toMatchObject({ reference: '', quantite: 2 });
    expect(r.lignes[1].description).toContain('RAL à préciser');
    expect(r.aPreciser[0]).toContain('verte');
  });
  it('une peinture sans surface ni seaux reste telle quelle', () => {
    const l = ligne('Peinture neutre rouge RAL 3016', 1);
    expect(quantiteDePeinture(l)).toBeUndefined();
    const r = convertirPeintureTeintee([l])!;
    expect(r.lignes).toEqual([l]);
    expect(r.aPreciser).toHaveLength(1);
  });
  it('le RAL écrit l\'emporte sur la couleur', () => {
    expect(teinteDePeinture('peinture neutre rouge RAL 3020')?.ral).toBe('3020');
  });
});
