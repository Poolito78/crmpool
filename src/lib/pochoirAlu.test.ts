import { describe, it, expect } from 'vitest';
import {
  calculerPochoir, chiffrerPochoirs, coteConseillee, decouperPieces, lignesDevisPochoirs,
  passeMessagerie, placerSurPlaques, pochoirsDepuisLignes, tarifDepuisFiche, zonePortDe,
} from './pochoirAlu';
import type { Produit } from './store';

/* La fiche POCHOIRALU telle qu'en base le 30/11/2026, et son forfait FT. */
const FT = { id: 'ft', reference: 'FTPOCHOIRAFC', prixAchat: 50 } as unknown as Produit;
const FICHE = {
  id: 'pa', reference: 'POCHOIRALU', description: 'POCHOIR ALU 1,5 mm', unite: 'm²', tva: 20,
  prixAchat: 110.25, prixRevendeur: 267.62, prixHT: 382.31, remiseRevendeur: 30,
  paliersPrix: [
    { qteMin: 1, prixAchat: 110.25, prixRevendeur: 267.62, prixHT: 382.31 },
    { qteMin: 2, prixAchat: 98.38, prixRevendeur: 206.04, prixHT: 294.34 },
    { qteMin: 5, prixAchat: 95.92, prixRevendeur: 176.89, prixHT: 252.7 },
    { qteMin: 10, prixAchat: 87.1, prixRevendeur: 153.81, prixHT: 219.73 },
    { qteMin: 20, prixAchat: 83.79, prixRevendeur: 144.1, prixHT: 205.86 },
    { qteMin: 50, prixAchat: 80.49, prixRevendeur: 136.09, prixHT: 194.41 },
  ],
  composants: [{ produitId: 'ft', quantite: 1, forfaitCommande: true }],
} as unknown as Produit;
const TARIF = tarifDepuisFiche(FICHE, [FICHE, FT]);
let n = 0;
const id = () => `l${++n}`;

describe('pochoir alu : format à fabriquer', () => {
  it('ajoute 10 cm de fond tournant de chaque côté du motif', () => {
    const p = calculerPochoir({ id: 'a', designation: 'Vélo', largeur: 60, hauteur: 100, quantite: 2 });
    expect([p.htL, p.htH]).toEqual([80, 120]);
    expect(p.m2Unitaire).toBeCloseTo(0.96);
    expect(p.m2Ligne).toBeCloseTo(1.92);
    expect(p.messagerie).toBe(true);
    expect(p.alertes).toEqual([]);
  });

  it('messagerie jusqu\'à 80 × 120 dans un sens ou dans l\'autre', () => {
    expect(passeMessagerie(120, 80)).toBe(true);
    expect(passeMessagerie(80, 120)).toBe(true);
    expect(passeMessagerie(81, 120)).toBe(false);
    expect(passeMessagerie(100, 100)).toBe(false);
  });

  it('découpe un grand pochoir en pièces transportables, le moins de pièces possible', () => {
    expect(decouperPieces(240, 160)).toEqual({ nx: 2, ny: 2, l: 120, h: 80 });
    expect(decouperPieces(100, 100)).toEqual({ nx: 1, ny: 2, l: 100, h: 50 });
    const d = decouperPieces(100, 100);
    expect(d.nx * d.ny).toBe(2);
    expect(passeMessagerie(d.l, d.h)).toBe(true);
  });

  it('propose la cote ronde quand le hors-tout dépasse de peu un multiple de 100 cm', () => {
    expect(coteConseillee(105)).toBe(100);
    expect(coteConseillee(110)).toBe(100);
    expect(coteConseillee(111)).toBeUndefined();
    expect(coteConseillee(100)).toBeUndefined();
    expect(coteConseillee(90)).toBeUndefined();
    const p = calculerPochoir({ id: 'b', designation: 'Flèche', largeur: 90, hauteur: 40, quantite: 1 });
    expect(p.htL).toBe(110);
    expect(p.motifConseille).toEqual({ largeur: 80, hauteur: 40 });
    expect(p.alertes.some(a => a.includes('multiples de 100'))).toBe(true);
  });

  it('sans découpe, un grand pochoir est signalé hors messagerie', () => {
    const p = calculerPochoir({ id: 'c', designation: 'Logo', largeur: 150, hauteur: 80, quantite: 1, decouper: false });
    expect(p.decoupe).toEqual({ nx: 1, ny: 1, l: 170, h: 100 });
    expect(p.alertes.some(a => a.includes('confirmer par AFC'))).toBe(true);
  });
});

describe('pochoir alu : chiffrage', () => {
  it('lit le tarif sur la fiche : palier au m² total, FT par commande', () => {
    expect(TARIF.achatM2(1.5)).toBe(110.25);
    expect(TARIF.achatM2(2)).toBe(98.38);
    expect(TARIF.ft).toBe(50);
    expect(TARIF.remise).toBe(30);
  });

  it('2 m² : coût AFC = 2 × 98,38 + 50, revendeur = coût × 1,67', () => {
    const c = chiffrerPochoirs([{ id: 'a', designation: 'A', largeur: 80, hauteur: 80, quantite: 2 }], TARIF);
    expect(c.m2Total).toBe(2);
    expect(c.achatM2).toBe(98.38);
    expect(c.coutAfc).toBe(246.76);
    expect(c.revendeurPochoirs).toBeCloseTo(246.76 * 1.67, 1);
    expect(c.publicM2).toBeCloseTo(c.revendeurM2 / 0.7, 1);
  });

  it('sous 1 m², facture le minimum d\'AFC', () => {
    const c = chiffrerPochoirs([{ id: 'a', designation: 'A', largeur: 30, hauteur: 30, quantite: 1 }], TARIF);
    expect(c.m2Total).toBe(0.25);
    expect(c.m2Facture).toBe(1);
    expect(c.coutAfc).toBe(160.25);
  });

  it('la maquette s\'ajoute au coût et part en ligne à part', () => {
    const c = chiffrerPochoirs([{ id: 'a', designation: 'A', largeur: 80, hauteur: 80, quantite: 2 }], TARIF, { maquette: true });
    expect(c.coutAfc).toBe(296.76);
    expect(c.revendeurMaquette).toBe(83.5);
    const l = lignesDevisPochoirs(c, FICHE, { id: 'cl', estRevendeur: true } as never, id);
    expect(l).toHaveLength(3);
    expect(l[0]).toMatchObject({ quantite: 2, unite: 'u', prixUnitaireHT: c.revendeurM2, prixAchatLigne: 123.38 });
    expect(l[0].produitId).toBeUndefined();
    expect(l[1]).toMatchObject({ prixAchatLigne: 50, prixUnitaireHT: 83.5 });
    expect(l[2].type).toBe('texte');
  });

  it('un client non revendeur paie le prix public', () => {
    const c = chiffrerPochoirs([{ id: 'a', designation: 'A', largeur: 80, hauteur: 80, quantite: 2 }], TARIF);
    const [l] = lignesDevisPochoirs(c, FICHE, { id: 'cl2' } as never, id);
    expect(l.prixUnitaireHT).toBe(c.publicM2);
    expect(l.description).toBe('Pochoir alu brut 1,5 mm — A (motif 80 × 80 cm, hors-tout 100 × 100 cm)');
  });

  it('vend à l\'unité : prix au m² × surface de chaque pochoir (cas AFC DV5308)', () => {
    /* Hors-tout 50 × 50, 50 × 50 + 70 × 70, 94 × 94 : motifs = hors-tout − 20 cm. */
    const c = chiffrerPochoirs([
      { id: 'ch', designation: 'chariot', largeur: 30, hauteur: 30, quantite: 2 },
      { id: 'p1', designation: 'piéton 1/2', largeur: 30, hauteur: 30, quantite: 2 },
      { id: 'p2', designation: 'piéton 2/2', largeur: 50, hauteur: 50, quantite: 2 },
      { id: 'w', designation: 'warning', largeur: 74, hauteur: 74, quantite: 2 },
    ], TARIF);
    expect(c.m2Total).toBeCloseTo(3.75, 2);
    expect(c.achatM2).toBe(98.38);
    const ch = c.unitaires.find(u => u.id === 'ch')!;
    /* Surface facturée arrondie à 3,75 m², comme AFC (418,96 € ≈ 3,75 × 98,38 + 50). */
    expect(c.coutMatiere + c.ft).toBeCloseTo(418.93, 1);
    expect(ch.coutU).toBe(27.95);
    expect(ch.revendeurU).toBeCloseTo(ch.coutU * 1.67, 1);
    const lignes = lignesDevisPochoirs(c, FICHE, { id: 'x', estRevendeur: true } as never, id);
    const total = lignes.reduce((s, l) => s + l.quantite * l.prixUnitaireHT, 0);
    expect(total).toBeCloseTo(c.revendeurTotal, 2);
    expect(total).toBeCloseTo(418.93 * 1.67, 0);
  });

  it('répartit le minimum d\'1 m² sur les pochoirs', () => {
    const c = chiffrerPochoirs([
      { id: 'a', designation: 'A', largeur: 30, hauteur: 30, quantite: 1 },
      { id: 'b', designation: 'B', largeur: 30, hauteur: 30, quantite: 1 },
    ], TARIF);
    expect(c.m2Total).toBe(0.5);
    expect(c.unitaires.map(u => u.m2)).toEqual([0.5, 0.5]);
    expect(c.unitaires[0].coutU).toBe(80.13);
  });
});

describe('pochoir alu : lecture d\'une demande', () => {
  it('lit les cotes, les unités et les éléments d\'une demande', () => {
    const r = pochoirsDepuisLignes([
      { description: '2ex chariot 500x500mm', quantite: 2 },
      { description: 'piéton en 2 éléments séparés 500x500 + 700x700mm', quantite: 2 },
      { description: 'Pochoir vélo 60 x 100 cm', quantite: 1 },
      { description: 'Pochoir PMR', quantite: 3 },
      { description: 'Peinture blanche 25 kg', quantite: 1 },
    ], '', id)!;
    expect(r.pochoirs.map(p => [p.designation, p.largeur, p.hauteur, p.quantite])).toEqual([
      ['chariot', 50, 50, 2],
      ['piéton en 2 éléments séparés (élément 1/2)', 50, 50, 2],
      ['piéton en 2 éléments séparés (élément 2/2)', 70, 70, 2],
      ['vélo', 60, 100, 1],
      ['PMR', 0, 0, 3],
    ]);
    expect(r.aPreciser.some(a => a.includes('PMR'))).toBe(true);
  });

  it('suppose les mm au-delà de 300 et le dit', () => {
    const r = pochoirsDepuisLignes([{ description: 'pochoir flèche 400x1200', quantite: 1 }], '', id)!;
    expect(r.pochoirs[0]).toMatchObject({ largeur: 40, hauteur: 120 });
    expect(r.aPreciser[0]).toContain('lu en mm');
  });

  it('rien quand la demande ne parle pas de pochoir', () => {
    expect(pochoirsDepuisLignes([{ description: 'Panneau 600x600', quantite: 1 }], 'Bonjour', id)).toBeNull();
  });
});

describe('pochoir alu : port AFC', () => {
  it('Île-de-France à 50 €, ailleurs 90 €, d\'après le code postal', () => {
    expect(zonePortDe('92000')).toBe('idf');
    expect(zonePortDe('77310')).toBe('idf');
    expect(zonePortDe('71210')).toBe('france');
    expect(zonePortDe('')).toBeUndefined();
  });

  it('revend le port × 1,34 et l\'ajoute au coût AFC', () => {
    const s = [{ id: 'a', designation: 'A', largeur: 80, hauteur: 80, quantite: 2 }];
    const idf = chiffrerPochoirs(s, TARIF, { zonePort: 'idf' });
    expect(idf.portAchat).toBe(50);
    expect(idf.portVente).toBe(67);
    expect(idf.coutAfc).toBe(296.76);
    const fr = chiffrerPochoirs(s, TARIF, { zonePort: 'france' });
    expect(fr.portVente).toBe(120.6);
    expect(chiffrerPochoirs(s, TARIF).portAchat).toBe(0);
  });
});

describe('pochoir alu : plaques 300 × 200', () => {
  it('range six pièces de 100 × 80 sur une plaque', () => {
    const p = calculerPochoir({ id: 'a', designation: 'A', largeur: 80, hauteur: 60, quantite: 6 });
    const plaques = placerSurPlaques([p]);
    expect(plaques).toHaveLength(1);
    expect(plaques[0].pieces).toHaveLength(6);
    expect(plaques[0].remplissage).toBeCloseTo(0.8);
  });

  it('un hors-tout de 100 × 100 ne passe pas en messagerie : deux pièces de 100 × 50', () => {
    const p = calculerPochoir({ id: 'a', designation: 'A', largeur: 80, hauteur: 80, quantite: 1 });
    expect(p.messagerie).toBe(false);
    expect(p.decoupe).toEqual({ nx: 1, ny: 2, l: 100, h: 50 });
    expect(placerSurPlaques([p])[0].pieces).toHaveLength(2);
  });

  it('ouvre une seconde plaque quand la première est pleine', () => {
    const p = calculerPochoir({ id: 'a', designation: 'A', largeur: 80, hauteur: 60, quantite: 7 });
    expect(placerSurPlaques([p])).toHaveLength(2);
  });
});
