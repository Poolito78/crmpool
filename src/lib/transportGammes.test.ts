import { describe, it, expect } from 'vitest';
import {
  poidsDepuisLibelle, estGranulat, portIsomark, portIsofloor,
  FRANCO_ISOMARK_H1, FRANCO_ISOFLOOR_KG, portGammes, modeExpeditionSH, poidsUnitaireFiche,
} from './transportGammes';

const ligne = (designation: string, quantite: number, montant: number) =>
  ({ reference: 'X', designation, quantite, montant });

describe('poids lu dans le libellé', () => {
  it('lit les conditionnements réels du catalogue', () => {
    expect(poidsDepuisLibelle('FLOWFAST 107 Primer (20 kg)')).toBe(20);
    expect(poidsDepuisLibelle('FLOWCOAT PA302 A 2,93KG')).toBeCloseTo(2.93, 3);
    expect(poidsDepuisLibelle('Flowcoat SK (14,5 kg)')).toBeCloseTo(14.5, 3);
  });

  it('ne confond pas les grammes avec les kilos', () => {
    /* « 400 gr » vaut 0,4 kg. Le lire comme 400 kg ferait basculer la
       commande dans la tranche la plus chère. */
    expect(poidsDepuisLibelle('FLOWFAST PRIMER ( B ) CATALYST  (400 gr)')).toBeCloseTo(0.4, 4);
  });

  it('ne devine pas un poids absent', () => {
    expect(poidsDepuisLibelle('Flowcoat EPN')).toBeNull();
    expect(poidsDepuisLibelle('')).toBeNull();
  });
});

describe('port ISOMARK', () => {
  it('offre le port au franco de 2 700 €', () => {
    const p = portIsomark([ligne('Produit (20 kg)', 1, FRANCO_ISOMARK_H1)]);
    expect(p.offert).toBe(true);
    expect(p.montant).toBe(0);
  });

  it('applique la tranche de poids sous le franco', () => {
    expect(portIsomark([ligne('Produit (20 kg)', 1, 500)]).montant).toBe(51);
    expect(portIsomark([ligne('Produit (20 kg)', 3, 500)]).montant).toBe(87);   // 60 kg
    expect(portIsomark([ligne('Produit (20 kg)', 10, 500)]).montant).toBe(178); // 200 kg
    expect(portIsomark([ligne('Produit (20 kg)', 50, 500)]).montant).toBe(235); // 1000 kg
  });

  it('bascule en H2 quand la commande n’en relève que d’elle', () => {
    /* Franco à 1 000 € et forfait unique de 51 €, quel que soit le poids. */
    const p = portIsomark([ligne('Produit (900 kg)', 1, 900)], true);
    expect(p.montant).toBe(51);
    expect(portIsomark([ligne('Produit (900 kg)', 1, 1000)], true).offert).toBe(true);
  });
});

describe('port ISOFLOOR', () => {
  it('juge le franco au POIDS, pas au montant', () => {
    /* 5 000 € mais 100 kg : le port reste dû. C'est la différence de fond
       avec ISOMARK. */
    const cher = portIsofloor([ligne('Résine (20 kg)', 5, 5000)]);
    expect(cher.offert).toBe(false);
    expect(cher.montant).toBe(87);

    /* Deux tonnes : offert, même pour une somme modeste. */
    const lourd = portIsofloor([ligne('Résine (20 kg)', 100, 300)]);
    expect(lourd.poidsFranco).toBe(FRANCO_ISOFLOOR_KG);
    expect(lourd.offert).toBe(true);
  });

  it('exclut les granulats du franco mais pas du camion', () => {
    const p = portIsofloor([
      ligne('Résine (20 kg)', 50, 800),        // 1000 kg comptés
      ligne('Granulat quartz (25 kg)', 60, 300), // 1500 kg, hors franco
    ]);
    expect(p.poids).toBe(2500);        // le camion les emporte
    expect(p.poidsFranco).toBe(1000);  // le franco les ignore
    expect(p.offert).toBe(false);
    expect(p.montant).toBe(235);       // tranche 701 et plus
  });

  it('reconnaît un granulat à son libellé', () => {
    expect(estGranulat('Granulat quartz 0,4/0,8')).toBe(true);
    expect(estGranulat('FLOWFAST 107 Primer (20 kg)')).toBe(false);
  });

  it('signale un poids incomplet plutôt que de le taire', () => {
    /* Un article sans poids lisible fausse le total : le calcul doit le dire,
       sinon un franco manqué passe pour un franco atteint. */
    const p = portIsofloor([ligne('Résine sans poids', 1, 100)]);
    expect(p.poidsIncomplet).toBe(true);
  });
});

describe('répartition des expéditions', () => {
  it('sépare H1, H2 et ISOFLOOR en trois ports distincts', () => {
    const ports = portGammes([
      { ...ligne('Peinture (20 kg)', 1, 400), niveau: 'H1' },
      { ...ligne('Résine (20 kg)', 1, 400), niveau: 'H2' },
      { ...ligne('Flowfast (20 kg)', 1, 400), niveau: 'ISOFLOOR' },
    ]);
    expect(ports).toHaveLength(3);
    expect(ports.map(p => p.montant)).toEqual([51, 51, 51]);
  });

  it('ne fait pas franchir un franco par des lignes d\'une autre expédition', () => {
    /* 900 € en H1 et 900 € en H2 : ni l'un ni l'autre n'atteint son seuil,
       alors que 1 800 € cumulés dépasseraient le franco H2. */
    const ports = portGammes([
      { ...ligne('A (20 kg)', 1, 900), niveau: 'H1' },
      { ...ligne('B (20 kg)', 1, 900), niveau: 'H2' },
    ]);
    expect(ports.every(p => !p.offert)).toBe(true);
  });

  it('fait voyager les lignes de niveau inconnu avec H1', () => {
    const ports = portGammes([ligne('Film (5 kg)', 1, 1200)]);
    expect(ports).toHaveLength(1);
    expect(ports[0].offert).toBe(false);   // franco H1 à 2 700 €, pas 1 000 €
  });
});

describe('ISOMARK H2 avec une matière dangereuse (ADR)', () => {
  /* Pavés à coller 15x20, 22 ml : colle Eclipse (ADR) + quartz, 50 kg. */
  const lignes = [
    { reference: 'PAVPREF152030', designation: 'm² Pavés préfabriqués à coller 15x20 (<30m²)', quantite: 3.3, montant: 156.75, niveau: 'H2' as const },
    { reference: 'ECLIPSE25', designation: 'COLLE ECLIPSE (FUT DE 25KG)', quantite: 1, montant: 99.5, niveau: 'H2' as const, adr: true },
    { reference: 'QUARTZGRI0.7-1.3', designation: 'QUARTZ GRIS CLAIR MI 0,7-1,3 (Cdt 48x25kg)', quantite: 1, montant: 49.85, niveau: 'H2' as const },
  ];

  it('passe à la grille au poids : 50 kg → 87 €', () => {
    const p = portIsomark(lignes, true);
    expect(p.poids).toBe(50);
    expect(p.montant).toBe(87);
    expect(p.poidsIncomplet).toBe(true);   // les pavés n'ont pas de poids écrit
  });

  it('sans franco, même au-delà de 1 000 €', () => {
    const cher = lignes.map(l => ({ ...l, montant: l.montant * 10 }));
    expect(portIsomark(cher, true).montant).toBe(87);
  });

  it('sans ADR, le forfait H2 reste de 51 €', () => {
    expect(portIsomark(lignes.map(l => ({ ...l, adr: false })), true).montant).toBe(51);
  });
});

describe('le poids de la fiche article passe avant le libellé', () => {
  it('compte les pavés au poids d’un m² porté par la fiche', () => {
    const p = portIsomark([
      { reference: 'PAVPREF152030', designation: 'm² Pavés préfabriqués à coller 15x20 (<30m²)',
        quantite: 3.3, montant: 156.75, niveau: 'H2', poidsUnitaire: 10 },
      { reference: 'ECLIPSE25', designation: 'COLLE ECLIPSE (FUT DE 25KG)', quantite: 1, montant: 99.5, niveau: 'H2', adr: true },
    ], true);
    expect(p.poids).toBeCloseTo(58);
    expect(p.poidsIncomplet).toBe(false);
  });
});

describe('le mode d’expédition Odoo d’une tranche de poids', () => {
  it('nomme la tranche comme Odoo', () => {
    expect(modeExpeditionSH(20)).toBe('FRAIS DE PORT SH DE 1 A 25KG');
    expect(modeExpeditionSH(76.4)).toBe('FRAIS DE PORT SH DE 26 A 100KG');
    expect(modeExpeditionSH(300)).toBe('FRAIS DE PORT SH DE 101 A 700KG');
    expect(modeExpeditionSH(900)).toBe('FRAIS DE PORT SH > 700KG');
  });

  it('nomme aussi la tranche d’un port ISOFLOOR payant, pas d’un envoi franco', () => {
    expect(portIsofloor([ligne('FLOWSEAL EPW MAT (10,1KG)', 8, 1360)]).modeExpedition).toBe('FRAIS DE PORT SH DE 26 A 100KG');
    expect(portIsofloor([ligne('Résine (20 kg)', 100, 300)]).modeExpedition).toBeUndefined();
  });

  it('ne le pose que sur un port payé au poids', () => {
    const l = [{ reference: 'ECLIPSE25', designation: 'COLLE ECLIPSE (FUT DE 25KG)', quantite: 3, montant: 300, niveau: 'H2' as const }];
    expect(portIsomark(l, true).modeExpedition).toBeUndefined();          // forfait H2
    expect(portIsomark(l.map(x => ({ ...x, adr: true })), true).modeExpedition)
      .toBe('FRAIS DE PORT SH DE 26 A 100KG');                            // ADR : 75 kg
  });
});

describe('poids d\'une fiche sans poids (DEV-2026-213, 29/11)', () => {
  it('la fiche d\'abord, la désignation ensuite', () => {
    expect(poidsUnitaireFiche(2.5, ['Pigment 25 kg'])).toBe(2.5);
    expect(poidsUnitaireFiche(null, ['ISOMARK NEUTRE 25 KG (12 Seaux)'])).toBe(25);
    expect(poidsUnitaireFiche(0, [undefined, 'ISOMARK NEUTRE 25 KG'])).toBe(25);
    expect(poidsUnitaireFiche(undefined, ['Rouleau'])).toBeNull();
  });
  it('9 seaux de neutre + 9 pigments 2,5 kg = 247,5 kg → SH 101 à 700 kg', () => {
    const poids = 9 * poidsUnitaireFiche(null, ['ISOMARK NEUTRE 25 KG'])! + 9 * poidsUnitaireFiche(2.5, [])!;
    expect(poids).toBe(247.5);
    expect(modeExpeditionSH(poids)).toBe('FRAIS DE PORT SH DE 101 A 700KG');
  });
});
