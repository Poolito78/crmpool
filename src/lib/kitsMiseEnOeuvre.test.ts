import { describe, it, expect } from 'vitest';
import { kitsParGroupe, kitsEnHtml } from './kitsMiseEnOeuvre';
import type { LigneDevis } from './store';

let n = 0;
const L = (p: Partial<LigneDevis>): LigneDevis => ({
  id: `l${++n}`, description: '', quantite: 0, prixUnitaireHT: 0, remise: 0, tva: 20, ...p,
} as LigneDevis);

const ARTICLES: Record<string, { reference: string; poids: number }> = {
  r319: { reference: 'FLOWFAST31920', poids: 20 },
  pig2: { reference: 'PIGMENT2KG', poids: 2 },
  snlc1: { reference: 'SNLC-1', poids: 0.504 },
};
const article = (id: string) => ARTICLES[id];

/* Finition de DEV-2026-219 : 319 sur 1 150 m², gris clair 700 m², gris foncé 450 m². */
const FINITION = [
  L({ type: 'groupe', description: 'Finition' }),
  L({ description: 'FLOWFAST 319 FLEXIBLE SEAL UNPIGMENTED (20KG)', produitId: 'r319', consommation: 0.5, surfaceM2: 1150, quantite: 29 }),
  L({ description: 'Pigment poudre micronisé (2 kg) — gris', produitId: 'pig2', consommation: 0.08, surfaceM2: 700, quantite: 28,
    note: 'pigment — Peinture sol atelier (zone générale, gris clair) : 0.08 kg/m² × 700 m²',
    variantesChoisies: { t: '222 (RAL 7037, Goosewing Grey)' } }),
  L({ description: 'Pigment poudre micronisé (2 kg) — gris', produitId: 'pig2', consommation: 0.08, surfaceM2: 450, quantite: 18,
    note: 'pigment — Zones parking camions (gris foncé) : 0.08 kg/m² × 450 m²' }),
  L({ type: 'soustotal' }),
];

describe('kitsParGroupe', () => {
  it('grande surface : zones d’environ 20 m², communes + teinte de la zone', () => {
    const [g] = kitsParGroupe(FINITION, { article });
    expect(g.titre).toBe('Finition');
    expect(g.zones.map(z => [z.libelle, z.kits, z.surfaceKit])).toEqual([
      ['Peinture sol atelier (zone générale, gris clair)', 35, 20],
      ['Zones parking camions (gris foncé)', 23, 450 / 23],
    ]);
    const atelier = g.zones[0];
    expect(atelier.doses.map(d => [d.libelle, Math.round(d.dose * 100) / 100])).toEqual([
      ['FLOWFAST 319 FLEXIBLE SEAL UNPIGMENTED (20KG)', 10],
      ['Pigment poudre micronisé (2 kg) — gris (RAL 7037)', 1.6],
    ]);
    expect(atelier.doses[1].contenant).toBe('à peser dans PIGMENT2KG (2 kg)');
    expect(g.aSortir[0]).toMatchObject({ totalKg: 575, contenants: '29 × FLOWFAST31920 (20 kg)' });
  });

  it('marquage : la taille de kit écrite dans les notes fait foi', () => {
    const [g] = kitsParGroupe([
      L({ type: 'texte', description: 'Bandes de délimitation (jaune) : 400 ml × 0,1 m = 40 m²' }),
      L({ type: 'groupe', description: 'Marquage sur existant Flowfast 319 Concrete' }),
      L({ description: 'FLOWFAST 319', produitId: 'r319', consommation: 0.5, surfaceM2: 40, note: 'couche teintée - liant — 20 kits de 2 m² × 0.5 kg/m²' }),
      L({ description: 'SNLC 319 Concrete (0,504 Kg)', produitId: 'snlc1', consommation: 0.251, surfaceM2: 40 }),
    ], { article });
    expect(g.precision).toContain('Bandes de délimitation');
    expect(g.zones).toHaveLength(1);
    expect(g.zones[0]).toMatchObject({ kits: 20, surfaceKit: 2 });
    expect(g.zones[0].doses[1].contenant).toBe('1 × SNLC-1 (0,504 kg)');
  });

  it('hachures : jaune 26 m² + noir 13 m² refont les 39 m² — deux zones en kits de 13 m²', () => {
    const [g] = kitsParGroupe([
      L({ type: 'groupe', description: 'Marquage' }),
      L({ description: 'FLOWFAST 319', consommation: 0.5, surfaceM2: 39, note: 'liant — 2 kits de 13 m² + 1 kit de 13 m² × 0.5 kg/m²' }),
      L({ description: 'Pigment — noir', consommation: 0.05, surfaceM2: 13, note: 'pigment — Hachures — noir par-dessus, sur la moitié : 1 kit' }),
      L({ description: 'Pigment — jaune', consommation: 0.1, surfaceM2: 26, note: 'pigment jaune — Hachures — jaune sur toute la surface : 2 kits' }),
    ], { article });
    expect(g.zones.map(z => [z.kits, z.surfaceKit, z.doses.map(d => d.dose)])).toEqual([
      [1, 13, [6.5, 0.65]],
      [2, 13, [6.5, 1.3]],
    ]);
  });

  it('deux couches de 319 (0,5 puis 0,3 kg/m²) : un mélange par couche, pigment et catalyseur au prorata', () => {
    const [g] = kitsParGroupe([
      L({ type: 'groupe', description: 'Finition' }),
      L({ description: 'FLOWFAST 319', produitId: 'r319', consommation: 0.5, surfaceM2: 1150 }),
      L({ description: 'FLOWFAST 319', produitId: 'r319', consommation: 0.3, surfaceM2: 1150 }),
      L({ description: 'Catalyst (2 kg)', consommation: 0.078, surfaceM2: 1150 }),
      L({ description: 'Pigment — gris', produitId: 'pig2', consommation: 0.08, surfaceM2: 700, note: 'pigment — Atelier : 0.08 kg/m² × 700 m²' }),
      L({ description: 'Pigment — gris foncé', produitId: 'pig2', consommation: 0.08, surfaceM2: 450, note: 'pigment — Parking : 0.08 kg/m² × 450 m²' }),
    ], { article });
    const atelier = g.zones[0];
    expect(atelier.couches!.map(c => [c.libelle, c.doses.map(d => [d.libelle, Math.round(d.dose * 1000) / 1000])])).toEqual([
      ['Couche 1 (0,5 kg/m²)', [['FLOWFAST 319', 10], ['Catalyst (2 kg)', 0.975], ['Pigment — gris', 1]]],
      ['Couche 2 (0,3 kg/m²)', [['FLOWFAST 319', 6], ['Catalyst (2 kg)', 0.585], ['Pigment — gris', 0.6]]],
    ]);
    const html = kitsEnHtml([g]);
    expect(html).toContain('Mélange couche 1 (0,5 kg/m²) — par kit, 11,98 kg');
  });

  it('aucun prix dans le HTML, et rien quand aucune ligne ne se calcule à la surface', () => {
    const html = kitsEnHtml(kitsParGroupe(FINITION, { article }));
    expect(html).toContain('Kits à préparer');
    expect(html).toContain('35 kits de 20 m²');
    expect(html).not.toMatch(/€/);
    expect(kitsEnHtml(kitsParGroupe([L({ description: 'Panneau B1', quantite: 2 })], { article }))).toBe('');
  });
});
