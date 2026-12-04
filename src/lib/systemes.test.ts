import { describe, it, expect } from 'vitest';
import { declinerSysteme, kitsPour, chiffrerZones, composantsPourTeinte, teinteDuComposant, zonesDeHachure, phasesDuSysteme, lignesDeHachure, kitsParDefautHachure, taillesDeMelange, sachetsParMelange, conditionnementsPossibles, imposerConditionnement, liensFichesSystemes, systemeDuLien, estLienRecap, systemeEstObjet, type Systeme, type SystemeComposant } from './systemes';

function composant(p: Partial<SystemeComposant>): SystemeComposant {
  return {
    id: p.libelle || 'c', systemeId: 's', ordre: 0, libelle: 'x',
    role: 'base', obligatoire: true, ...p,
  } as SystemeComposant;
}

/* ALPES sous l'homologation 1 RH 1216 S1, telle que la donne la fiche :
   440 g/m² de peinture et 345 g/m² de billes MB1 A2 TP7. */
const ALPES: Systeme = {
  id: 's1', nom: 'ALPES', variante: '1 RH 1216 S1', support: 'tous', actif: true,
  composants: [
    composant({ id: 'p', libelle: 'ALPES', role: 'base', consommation: 0.44 }),
    composant({ id: 'b', libelle: 'MB1 A2 TP7', role: 'billes', consommation: 0.345 }),
  ],
};

/* Flowfast 319 : la charge vaut 1,5 fois la résine, le pigment 10 %, et le
   catalyseur se dose à la température du support. */
const FLOWFAST: Systeme = {
  id: 's2', nom: 'Flowfast 319 Route', support: 'tous', actif: true,
  composants: [
    composant({ id: 'r', libelle: 'Flowfast 319', role: 'base', consommation: 1.0 }),
    composant({ id: 'c', libelle: 'Charge SNL Filler', role: 'charge', ratioBase: 1.5 }),
    composant({ id: 'g', libelle: 'Pigment', role: 'pigment', pourcentage: 10 }),
    composant({
      id: 'k', libelle: 'Catalyseur BP50 C2', role: 'catalyseur',
      dosageTemperature: [
        { de: 30, a: 99, pourcentage: 1.0 },
        { de: 20, a: 30, pourcentage: 1.5 },
        { de: 10, a: 20, pourcentage: 3.0 },
      ],
    }),
    composant({
      id: 'pr', libelle: 'Primaire Flowfast 101', role: 'primaire',
      consommation: 0.4, obligatoire: false, condition: 'support béton',
    }),
  ],
};

describe('déclinaison d’un système sur une surface', () => {
  it('applique chaque dosage à la surface', () => {
    const l = declinerSysteme(ALPES, 200);
    expect(l).toHaveLength(2);
    expect(l[0].quantiteKg).toBeCloseTo(88);    // 0,44 × 200
    expect(l[1].quantiteKg).toBeCloseTo(69);    // 0,345 × 200
  });

  it('convertit en contenants entiers — on n’achète pas un demi-seau', () => {
    // 88 kg de peinture en seaux de 25 kg → 4 seaux, pas 3,52.
    const l = declinerSysteme(ALPES, 200, { poidsParProduit: () => 25 });
    expect(l[0].contenants).toBe(4);
  });

  it('calcule la charge et le pigment à partir de la base', () => {
    const l = declinerSysteme(FLOWFAST, 100, { temperatureSupport: 25 });
    const par = (id: string) => l.find(x => x.composant.id === id)!;
    expect(par('r').quantiteKg).toBeCloseTo(100);   // 1 kg/m² × 100
    expect(par('c').quantiteKg).toBeCloseTo(150);   // 1,5 × 100
    expect(par('g').quantiteKg).toBeCloseTo(10);    // 10 % de 100
  });

  it('dose le catalyseur selon la température du support', () => {
    const a25 = declinerSysteme(FLOWFAST, 100, { temperatureSupport: 25 })
      .find(x => x.composant.id === 'k')!;
    const a15 = declinerSysteme(FLOWFAST, 100, { temperatureSupport: 15 })
      .find(x => x.composant.id === 'k')!;
    expect(a25.quantiteKg).toBeCloseTo(1.5);        // 1,5 % à 25 °C
    expect(a15.quantiteKg).toBeCloseTo(3.0);        // 3 % à 15 °C
  });

  it("ne dose pas le catalyseur quand la température manque, et le dit", () => {
    // Choisir un palier au hasard reviendrait a livrer trop ou trop peu de
    // catalyseur : le produit ne prendrait pas, ou prendrait trop vite.
    const k = declinerSysteme(FLOWFAST, 100)
      .find(x => x.composant.id === 'k')!;
    expect(k.quantiteKg).toBe(0);
    expect(k.explication).toMatch(/température/);
  });

  it('écarte les composants conditionnels non retenus', () => {
    const sans = declinerSysteme(FLOWFAST, 100, { temperatureSupport: 25 });
    expect(sans.find(x => x.composant.id === 'pr')).toBeUndefined();

    const avec = declinerSysteme(FLOWFAST, 100, {
      temperatureSupport: 25,
      conditionnelsRetenus: new Set(['pr']),
    });
    expect(avec.find(x => x.composant.id === 'pr')!.quantiteKg).toBeCloseTo(40);
  });

  it('ne renvoie rien sans surface', () => {
    expect(declinerSysteme(ALPES, 0)).toEqual([]);
  });
});

/* Flowfast 319 Concrete, fiche du dossier « Fiches système » : kits de 5 m²
   (2,5 kg de 319, 1,255 kg de SNL Concrete, 0,2 kg de pigments), petits
   mélanges jusqu'à 50 m² — et toujours pour une bande. */
const CONCRETE: Systeme = {
  id: 's3', nom: 'Flowfast 319 Concrete', support: 'tous', actif: true,
  surfaceKitM2: 5, kitSurfaceMaxM2: 50,
  composants: [
    composant({ id: 'pr', libelle: 'Primaire Flowfast 107', role: 'primaire', consommation: 0.5, produitId: 'p107' }),
    composant({ id: 'r', libelle: 'Flowfast 319 Unpigmented', role: 'couche teintée - liant', consommation: 0.5, auKit: true, produitId: 'p319' }),
    composant({ id: 'c', libelle: 'SNL Concrete', role: 'couche teintée - charge', consommation: 0.251, auKit: true, conditionnementKg: 1.255 }),
    composant({ id: 'g', libelle: 'Pigments', role: 'couche teintée - pigment', consommation: 0.04, auKit: true, conditionnementKg: 0.2 }),
  ],
};
const poids = (id?: string) => (id === 'p107' || id === 'p319' ? 20 : undefined);

describe('petits mélanges', () => {
  it('une bande jaune de 965 ml × 0,10 m se prépare en 20 kits', () => {
    const l = declinerSysteme(CONCRETE, 96.5, { bande: true, poidsParProduit: poids });
    const par = (id: string) => l.find(x => x.composant.id === id)!;
    expect(kitsPour(CONCRETE, 96.5, true)).toBe(20);
    expect(par('r').quantiteKg).toBeCloseTo(50);     // 20 × 2,5 kg
    expect(par('r').contenants).toBe(3);             // en seaux de 20 kg
    expect(par('c').contenants).toBe(20);            // un sac de 1,255 kg par kit
    expect(par('g').contenants).toBe(20);            // un sachet de 0,2 kg par kit
    expect(par('pr').quantiteKg).toBeCloseTo(48.25); // le primaire reste au m²
  });

  it('une surface pleine au-delà de 50 m² revient au kilo', () => {
    expect(kitsPour(CONCRETE, 96.5)).toBeUndefined();
    const l = declinerSysteme(CONCRETE, 96.5, { poidsParProduit: poids });
    expect(l.find(x => x.composant.id === 'r')!.quantiteKg).toBeCloseTo(48.25);
  });

  it('50 m² tout rond font 10 kits, pas 11', () => {
    expect(kitsPour(CONCRETE, 50)).toBe(10);
    const l = declinerSysteme(CONCRETE, 50);
    expect(l.find(x => x.composant.id === 'c')!.contenants).toBe(10);
  });
});

/* Le devis AF037640, tel que la fiche le chiffre : quatre zones d'un même
   Flowfast 319 Concrete, le jaune avec son pigment propre. */
describe('un système, plusieurs zones', () => {
  const AVEC_JAUNE: Systeme = {
    ...CONCRETE,
    composants: [
      ...CONCRETE.composants,
      composant({
        id: 'j', libelle: 'Pigment de teinte complémentaire (jaune)', role: 'couche teintée - pigment jaune',
        consommation: 0.1, auKit: true, obligatoire: false, produitId: 'p-jaune', ordre: 1,
      }),
    ],
  };
  const poidsZ = (id?: string) => (id === 'p107' || id === 'p319' ? 20 : id === 'p-jaune' ? 0.5 : undefined);
  const zones = [
    { id: 'z1', libelle: 'Ligne jaune', surfaceM2: 96.5, bande: true, couleur: 'jaune' },
    { id: 'z2', libelle: 'Ligne blanche', surfaceM2: 48.5, bande: true, couleur: 'blanc' },
    { id: 'z3', libelle: 'Ligne verte', surfaceM2: 5, bande: true, couleur: 'vert' },
    { id: 'z4', libelle: 'Flèches bleues', surfaceM2: 67.2, bande: false, couleur: 'bleu' },
  ];
  const l = chiffrerZones(AVEC_JAUNE, zones, { poidsParProduit: poidsZ });
  const par = (cle: string) => l.find(x => x.cle === cle)!;

  it('additionne la résine avant de la mettre en seaux', () => {
    // 20 + 10 + 1 kits en bande, puis 67,2 m² au kilo : 77,5 + 33,6 kg
    expect(par('r').quantiteKg).toBeCloseTo(111.1);
    expect(par('r').contenants).toBe(6);
  });

  it('compte le SNL Concrete en sacs de 1,255 kg', () => {
    expect(par('c').contenants).toBe(Math.ceil((31 * 1.255 + 67.2 * 0.251) / 1.255 - 1e-9));
  });

  it('dose le primaire sur la surface totale', () => {
    expect(par('pr').quantiteKg).toBeCloseTo(0.5 * 217.2);
  });

  it('donne à chaque teinte son pigment, le jaune le sien', () => {
    expect(par('j:z1').contenants).toBe(20);         // 20 kits × 0,5 kg
    expect(l.find(x => x.cle === 'g:z1')).toBeUndefined();
    expect(par('g:z2').contenants).toBe(10);
    expect(par('g:z3').contenants).toBe(1);
    expect(par('g:z2').libelle).toBe('Pigments — blanc');
    expect(l.find(x => x.cle === 'j:z2')).toBeUndefined();
  });
});

/* Pavés à coller 15x20, tarif ISOMARK du 15/07/2026 : un article par tranche
   de surface, la colle Eclipse à 5 kg/m² en seaux de 25 kg, la silice 0,4/0,9
   à ½ sac par seau de colle, sur demande. */
const PAVES: Systeme = {
  id: 's4', nom: 'Pavés à coller', variante: '15x20', support: 'tous', actif: true,
  composants: [
    composant({ id: 'p30', libelle: '< 30 m²', role: 'pavés', consommation: 1, unite: 'm2', surfaceMaxM2: 30 }),
    composant({ id: 'p100', libelle: '31 à 100 m²', role: 'pavés', consommation: 1, unite: 'm2', surfaceMinM2: 30, surfaceMaxM2: 100 }),
    composant({ id: 'p300', libelle: '101 à 300 m²', role: 'pavés', consommation: 1, unite: 'm2', surfaceMinM2: 100, surfaceMaxM2: 300 }),
    composant({ id: 'e', libelle: 'Colle Eclipse', role: 'base', consommation: 5, conditionnementKg: 25 }),
    composant({ id: 's', libelle: 'Silice 0,4/0,9', role: 'silice', ratioBase: 0.5, conditionnementKg: 25, obligatoire: false }),
  ],
};

describe('composants vendus au m² et tranches de surface', () => {
  it('retient la seule tranche qui contient la surface', () => {
    const ids = (s: number) => declinerSysteme(PAVES, s).map(x => x.composant.id);
    expect(ids(4)).toEqual(['p30', 'e']);
    expect(ids(30)).toEqual(['p30', 'e']);          // borne haute incluse
    expect(ids(30.5)).toEqual(['p100', 'e']);
    expect(ids(250)).toEqual(['p300', 'e']);
    expect(ids(400)).toEqual(['e']);                 // > 300 m² : nous consulter
  });

  it('commande la surface, pas des contenants, et la colle en seaux', () => {
    const l = declinerSysteme(PAVES, 4, { conditionnelsRetenus: new Set(['s']) });
    const par = (id: string) => l.find(x => x.composant.id === id)!;
    expect(par('p30').quantiteKg).toBe(4);
    expect(par('p30').contenants).toBe(4);
    expect(par('p30').explication).toBe('4 m²');
    expect(par('e').quantiteKg).toBe(20);            // 5 kg/m² × 4
    expect(par('e').contenants).toBe(1);
    /* La silice se rapporte à la COLLE, jamais aux m² de pavés. */
    expect(par('s').quantiteKg).toBe(10);
    expect(par('s').contenants).toBe(1);
  });

  it('lit la tranche sur le chantier entier quand il a plusieurs zones', () => {
    const l = chiffrerZones(PAVES, [
      { id: 'a', libelle: 'a', surfaceM2: 20, bande: false },
      { id: 'b', libelle: 'b', surfaceM2: 20, bande: false },
    ]);
    const paves = l.filter(x => x.composant.role === 'pavés');
    expect(paves.map(x => x.composant.id)).toEqual(['p100']);
    expect(paves[0].quantiteKg).toBe(40);
    expect(paves[0].contenants).toBe(40);
  });

  it('commande le m² entier supérieur mais garde la surface posée', () => {
    const l = declinerSysteme(PAVES, 3.3);
    const p = l.find(x => x.composant.id === 'p30')!;
    expect(p.quantiteKg).toBe(3.3);                  // coût chantier
    expect(p.contenants).toBe(4);                    // quantité du devis
    expect(p.explication).toBe('3.3 m² posés → 4 m² commandés (m² entier)');
  });
});

describe('la fiche récap suit le champ Système du devis', () => {
  const EPW = { id: 's-epw', nom: 'Flowseal EPW', support: 'tous', actif: true, composants: [], ficheUrl: 'https://x/fs.pdf', recapUrl: 'https://x/recap.pdf' } as Systeme;

  it('« Flowseal EPW Mat » amène la fiche et la récap de « Flowseal EPW »', () => {
    expect(systemeEstObjet(EPW, ['Flowseal EPW Mat'])).toBe(true);
    const liens = liensFichesSystemes([EPW], [], ['Flowseal EPW Mat']);
    expect(liens.map(l => l.url)).toEqual(['https://x/fs.pdf', 'https://x/recap.pdf']);
    expect(estLienRecap(liens[1].id)).toBe(true);
  });

  it('plusieurs systèmes au devis : chacun amène ses fiches', () => {
    expect(systemeEstObjet(EPW, ['Flowfast 319 + Flowseal EPW'])).toBe(true);
  });
});

describe('fiches des systèmes', () => {
  const avecFiche: Systeme = {
    ...FLOWFAST, ficheUrl: 'https://ex/fs319.pdf', ficheLabel: 'Flowfast 319 Route',
    composants: [composant({ id: 'r', produitId: 'p1', role: 'base' }), composant({ id: 'c', produitId: 'p2', role: 'charge' })],
  };

  it('une ligne par système, même si deux articles en sont composants, avec la mention par défaut', () => {
    const liens = liensFichesSystemes([avecFiche, ALPES], [{ id: 'p1' }, { id: 'p2' }]);
    expect(liens).toHaveLength(1);
    expect(liens[0].cible).toBe('systeme');
    expect(liens[0].label).toBe('Fiche système — Flowfast 319 Route');
  });

  it("le système objet du devis est proposé même si aucun article n'en est un composant référencé", () => {
    const orphelin: Systeme = { ...FLOWFAST, ficheUrl: 'https://ex/fs.pdf', composants: [] };
    expect(liensFichesSystemes([orphelin], [{ id: 'p9' }])).toEqual([]);
    const liens = liensFichesSystemes([orphelin], [{ id: 'p9' }], ['Flowfast 319 Route']);
    expect(liens).toHaveLength(1);
    expect(liens[0].url).toBe('https://ex/fs.pdf');
  });

  it('propose la fiche récap après la fiche système, sous « Fiche récap - <nom> » à défaut de libellé', () => {
    const avecRecap: Systeme = { ...avecFiche, recapUrl: 'https://ex/recap319.pdf' };
    const liens = liensFichesSystemes([avecRecap], [{ id: 'p1' }]);
    expect(liens.map(l => l.id)).toEqual([`sys:${avecRecap.id}`, `sys:${avecRecap.id}:recap`]);
    expect(liens[1].label).toBe('Fiche récap - Flowfast 319 Route');
    expect(liens[1].cible).toBe('systeme');
    expect(systemeDuLien([avecRecap], liens[1].id)?.id).toBe(avecRecap.id);
    expect(estLienRecap(liens[1].id)).toBe(true);
    expect(estLienRecap(liens[0].id)).toBe(false);
  });

  it('un système qui n’a que sa fiche récap est proposé quand même', () => {
    const recapSeule: Systeme = { ...FLOWFAST, recapUrl: 'https://ex/r.pdf', recapLabel: 'Synthèse 319', composants: [] };
    const liens = liensFichesSystemes([recapSeule], [], ['Flowfast 319 Route']);
    expect(liens).toHaveLength(1);
    expect(liens[0].label).toBe('Synthèse 319');
  });

  it("un système sans adresse de fiche n'est pas proposé", () => {
    expect(liensFichesSystemes([FLOWFAST], [{ id: 'p1' }])).toEqual([]);
  });

  it("le système est l'objet du devis quand son nom y figure, à la casse et aux accents près", () => {
    expect(systemeEstObjet(FLOWFAST, ['Système FLOWFAST 319 route'])).toBe(true);
    expect(systemeEstObjet(FLOWFAST, ['Flowfast 107'])).toBe(false);
    expect(systemeEstObjet(FLOWFAST, [undefined, ''])).toBe(false);
  });
});

describe('marquage sur existant : pigment de teinte et bande saisie (02/12)', () => {
  const c = (p: Partial<SystemeComposant>): SystemeComposant => ({
    id: p.libelle || 'c', systemeId: 'm', ordre: 0, libelle: 'x', role: 'base', obligatoire: true, ...p,
  } as SystemeComposant);
  /* « Marquage sur existant Flowfast 319 Concrete », tel qu'en base : sans primaire ni saupoudrage. */
  const MARQUAGE: Systeme = {
    id: 'm', nom: 'Marquage sur existant Flowfast 319 Concrete', variante: 'Marquage sur résine',
    support: 'Revêtement résine existant', actif: true, surfaceKitM2: 5, kitSurfaceMaxM2: 50,
    composants: [
      c({ ordre: 1, libelle: 'Flowfast 319 Unpigmented', role: 'couche teintée - liant', consommation: 0.5, auKit: true, produitId: 'liant' }),
      c({ ordre: 2, libelle: 'SNL Concrete (1,255 kg)', role: 'couche teintée - charge', consommation: 0.251, auKit: true, conditionnementKg: 1.255 }),
      c({ ordre: 3, libelle: 'Pigments standards (0,25 kg)', role: 'couche teintée - pigment', consommation: 0.05, auKit: true, conditionnementKg: 0.25 }),
      c({ ordre: 4, libelle: 'Pigment de teinte complémentaire (jaune)', role: 'couche teintée - pigment jaune', consommation: 0.1, auKit: true, obligatoire: false, produitId: 'pig05' }),
      c({ ordre: 5, libelle: 'Finition Flowfast 319 Clear', role: 'finition', consommation: 0.15, obligatoire: false }),
    ],
  };
  const poids = (id?: string) => ({ liant: 20, pig05: 0.5 } as Record<string, number>)[id ?? ''];

  it('lit la teinte d\'un pigment dosé à part, pas celle des standards', () => {
    expect(teinteDuComposant(MARQUAGE.composants[3])).toBe('jaune');
    expect(teinteDuComposant(MARQUAGE.composants[2])).toBeUndefined();
    expect(teinteDuComposant(MARQUAGE.composants[0])).toBeUndefined();
  });

  it('le pigment jaune remplace les pigments standards', () => {
    const jaune = MARQUAGE.composants[3];
    const l = composantsPourTeinte(MARQUAGE.composants, jaune).map(x => x.libelle);
    expect(l).not.toContain('Pigments standards (0,25 kg)');
    expect(l).toContain('Pigment de teinte complémentaire (jaune)');
    expect(composantsPourTeinte(MARQUAGE.composants, undefined).map(x => x.libelle))
      .toContain('Pigments standards (0,25 kg)');
  });

  it('400 ml × 8 cm = 32 m² de bande : 7 petits mélanges, sans primaire ni quartz', () => {
    const jaune = MARQUAGE.composants[3];
    const l = declinerSysteme({ ...MARQUAGE, composants: composantsPourTeinte(MARQUAGE.composants, jaune) }, 32, {
      bande: true, conditionnelsRetenus: new Set([jaune.id]), poidsParProduit: poids,
    });
    const par = Object.fromEntries(l.map(x => [x.composant.libelle, x]));
    expect(Object.keys(par)).toEqual([
      'Flowfast 319 Unpigmented', 'SNL Concrete (1,255 kg)', 'Pigment de teinte complémentaire (jaune)',
    ]);
    expect(par['Flowfast 319 Unpigmented']).toMatchObject({ kits: 7, quantiteKg: 17.5, contenants: 1 });
    expect(par['SNL Concrete (1,255 kg)']).toMatchObject({ quantiteKg: 8.785, contenants: 7 });
    expect(par['Pigment de teinte complémentaire (jaune)']).toMatchObject({ quantiteKg: 3.5, contenants: 7 });
  });
});

describe('hachures jaune/noir et phases du devis (02/12)', () => {
  const c = (p: Partial<SystemeComposant>): SystemeComposant => ({
    id: p.libelle || 'c', systemeId: 's', ordre: 0, libelle: 'x', role: 'base', obligatoire: true, ...p,
  } as SystemeComposant);
  /* Flowfast 319 Concrete, tel qu'en base. */
  const CONCRETE: Systeme = {
    id: 's', nom: 'Flowfast 319 Concrete', support: 'béton', actif: true, surfaceKitM2: 5, kitSurfaceMaxM2: 50,
    composants: [
      c({ ordre: 1, libelle: 'Primaire Flowfast 107', role: 'primaire', consommation: 0.5 }),
      c({ ordre: 2, libelle: 'Quartz naturel 0,1-0,3 mm', role: 'saupoudrage', consommation: 0.5 }),
      c({ ordre: 3, libelle: 'Flowfast 319 Unpigmented', role: 'couche teintée - liant', consommation: 0.5, auKit: true }),
      c({ ordre: 4, libelle: 'SNL Concrete', role: 'couche teintée - charge', consommation: 0.251, auKit: true }),
      c({ ordre: 5, libelle: 'Pigments standards', role: 'couche teintée - pigment', consommation: 0.05, auKit: true }),
      c({ ordre: 6, libelle: 'Pigment jaune', role: 'couche teintée - pigment jaune', consommation: 0.1, auKit: true, obligatoire: false }),
      c({ ordre: 7, libelle: 'Finition Flowfast 319 Clear', role: 'finition', consommation: 0.15, obligatoire: false }),
    ],
  };
  const MARQUAGE: Systeme = { ...CONCRETE, nom: 'Marquage sur existant Flowfast 319 Concrete', composants: CONCRETE.composants.slice(2) };
  const ZONE = { id: '4', libelle: 'Zonage piéton (hachures jaune/noir)', surfaceM2: 26, bande: false };

  it('superposée : 26 m² de jaune, puis 13 m² de noir par-dessus', () => {
    const z = zonesDeHachure(ZONE, ['jaune', 'noir'], 'superpose');
    expect(z.map(x => [x.id, x.couleur, x.surfaceM2, !!x.surCouche])).toEqual([
      ['4', 'jaune', 26, false], ['4:2', 'noir', 13, true],
    ]);
  });

  it('moitié chacun : 13 m² de jaune, 13 m² de noir', () => {
    const z = zonesDeHachure(ZONE, ['jaune', 'noir'], 'moitie');
    expect(z.map(x => [x.couleur, x.surfaceM2, !!x.surCouche])).toEqual([['jaune', 13, false], ['noir', 13, false]]);
  });

  it('la couche par-dessus ne reprend ni primaire ni saupoudrage', () => {
    const l = chiffrerZones(CONCRETE, zonesDeHachure(ZONE, ['jaune', 'noir'], 'superpose'));
    const kg = (libelle: string) => l.filter(x => x.composant.libelle === libelle).reduce((s, x) => s + x.quantiteKg, 0);
    expect(kg('Primaire Flowfast 107')).toBe(13);              // 26 m² × 0,5 — pas 39
    expect(kg('Flowfast 319 Unpigmented')).toBe(22.5);         // 6 kits jaune + 3 kits noir × 2,5 kg
    const pigments = l.filter(x => /pigment/i.test(x.composant.role)).map(x => [x.composant.libelle, x.zone?.couleur, x.quantiteKg]);
    expect(pigments).toEqual([['Pigments standards', 'noir', 0.75], ['Pigment jaune', 'jaune', 3]]);
  });

  it('range un système en phases : Primaire, Masse, Finition', () => {
    const p = phasesDuSysteme(CONCRETE);
    expect([...p.values()]).toEqual(['Primaire', 'Primaire', 'Masse', 'Masse', 'Masse', 'Masse', 'Finition']);
  });

  it('« Marquage sur existant » remplace la Masse, sans Primaire', () => {
    expect([...new Set(phasesDuSysteme(MARQUAGE).values())]).toEqual(['Marquage sur existant', 'Finition']);
  });

  it('un saupoudrage après la couche de masse reste de la Masse', () => {
    const composite: Systeme = {
      ...CONCRETE, nom: 'Flowcoat SF41 Composite',
      composants: [
        c({ ordre: 1, libelle: 'Hydraseal DPM', role: 'primaire' }),
        c({ ordre: 2, libelle: 'Quartz 0,4-0,9', role: 'saupoudrage' }),
        c({ ordre: 3, libelle: 'Protop 1000', role: 'couche de masse' }),
        c({ ordre: 4, libelle: 'Flowcoat SF41', role: 'saupoudrage et regarnissage' }),
      ],
    };
    expect([...phasesDuSysteme(composite).values()]).toEqual(['Primaire', 'Primaire', 'Masse', 'Masse']);
  });
});

describe('une ligne de hachures (02/12)', () => {
  const c = (p: Partial<SystemeComposant>): SystemeComposant => ({
    id: p.libelle || 'c', systemeId: 's', ordre: 0, libelle: 'x', role: 'base', obligatoire: true, ...p,
  } as SystemeComposant);
  const CONCRETE: Systeme = {
    id: 's', nom: 'Flowfast 319 Concrete', support: 'béton', actif: true, surfaceKitM2: 5, kitSurfaceMaxM2: 50,
    composants: [
      c({ ordre: 1, libelle: 'Primaire', role: 'primaire', consommation: 0.5 }),
      c({ ordre: 3, libelle: 'Liant', role: 'couche teintée - liant', consommation: 0.5, auKit: true }),
      c({ ordre: 5, libelle: 'Pigments standards', role: 'couche teintée - pigment', consommation: 0.05, auKit: true }),
      c({ ordre: 6, libelle: 'Pigment jaune', role: 'couche teintée - pigment jaune', consommation: 0.1, auKit: true, obligatoire: false }),
    ],
  };

  it('26 m² superposés : primaire sur 26, liant sur 9 kits, pigment jaune et pigment noir', () => {
    const l = lignesDeHachure(CONCRETE, 26, ['jaune', 'noir'], 'superpose');
    expect(l.map(x => [x.composant.libelle, x.couleur ?? '', x.quantiteKg, x.kits ?? 0])).toEqual([
      ['Primaire', '', 13, 0],
      ['Liant', '', 22.5, 9],
      ['Pigments standards', 'noir', 0.75, 3],
      ['Pigment jaune', 'jaune', 3, 6],
    ]);
  });

  /* Règle du 03/12 : 26 m² de jaune + 13 m² de noir = 2 kits jaunes + 1 kit
     noir de 13 m² (319 ≈ 6,5 kg + un sac de SNL Concrete ≈ 3,3 kg par kit). */
  it('kits par teinte : un kit couvre la moitié, sacs de charge à la dose du kit', () => {
    const AVEC_SNL: Systeme = {
      ...CONCRETE,
      composants: [...CONCRETE.composants,
        c({ ordre: 4, libelle: 'SNL Concrete (1,255 kg)', role: 'couche teintée - charge', consommation: 0.251, auKit: true, conditionnementKg: 1.255 })],
    };
    const zones = [{ id: 'h', surfaceM2: 26 }, { id: 'h:2', surfaceM2: 13 }];
    const kits = kitsParDefautHachure(AVEC_SNL, zones);
    expect(kits).toEqual({ h: 2, 'h:2': 1 });
    const l = lignesDeHachure(AVEC_SNL, 26, ['jaune', 'noir'], 'superpose', { kitsParZone: kits });
    const liant = l.find(x => x.composant.libelle === 'Liant')!;
    expect([liant.quantiteKg, liant.kits]).toEqual([19.5, 3]);
    expect(liant.explication).toContain('2 kits de 13 m² + 1 kit de 13 m²');
    const snl = l.find(x => /SNL/.test(x.composant.libelle))!;
    expect(snl.composant.libelle).toBe('SNL Concrete (3,263 kg)');
    expect(snl.contenants).toBe(3);
    expect(snl.explication).toContain('1 sac de 3,263 kg par kit');
    expect(l.find(x => x.couleur === 'jaune')!.quantiteKg).toBe(2.6);
    expect(l.find(x => x.couleur === 'noir')!.quantiteKg).toBe(0.65);
    /* Le nombre se change : 4 kits de jaune font des kits de 6,5 m². */
    const quatre = lignesDeHachure(AVEC_SNL, 26, ['jaune', 'noir'], 'superpose', { kitsParZone: { h: 4, 'h:2': 1 } });
    expect(quatre.find(x => /SNL/.test(x.composant.libelle))!.contenants).toBe(5);
  });

  it('deux teintes sans pigment dédié : deux lignes de pigments standards, identifiants distincts', () => {
    const l = lignesDeHachure(CONCRETE, 20, ['blanc', 'noir'], 'moitie');
    const pig = l.filter(x => x.couleur);
    expect(pig.map(x => [x.composant.libelle, x.couleur])).toEqual([['Pigments standards', 'blanc'], ['Pigments standards', 'noir']]);
    expect(new Set(l.map(x => x.composant.id)).size).toBe(l.length);
  });
});

describe('mélanges plus petits que la fiche (02/12)', () => {
  const c = (p: Partial<SystemeComposant>): SystemeComposant => ({
    id: p.libelle || 'c', systemeId: 'm', ordre: 0, libelle: 'x', role: 'base', obligatoire: true, ...p,
  } as SystemeComposant);
  const MARQUAGE: Systeme = {
    id: 'm', nom: 'Marquage sur existant Flowfast 319 Concrete', support: 'résine', actif: true,
    surfaceKitM2: 5, kitSurfaceMaxM2: 50,
    composants: [
      c({ ordre: 1, libelle: 'Flowfast 319 Unpigmented', role: 'couche teintée - liant', consommation: 0.5, auKit: true, produitId: 'f319' }),
      c({ ordre: 2, libelle: 'SNL Concrete (1,255 kg)', role: 'couche teintée - charge', consommation: 0.251, auKit: true, conditionnementKg: 1.255 }),
      c({ ordre: 3, libelle: 'Pigment jaune', role: 'couche teintée - pigment jaune', consommation: 0.1, auKit: true, produitId: 'p05' }),
    ],
  };
  /* Les sachets du catalogue, poids réels. */
  const CATALOGUE = [
    { id: 'f319', reference: 'FLOWFAST31920', poids: 20 },
    { id: 'snlc1', reference: 'SNLC1', poids: 1.26 },
    { id: 'snlc-1', reference: 'SNLC-1', poids: 0.504 },
    { id: 'snlc-05', reference: 'SNLC-05', poids: 0.252 },
    { id: 'snlc-025', reference: 'SNLC-025', poids: 0.126 },
    { id: 'p02', reference: 'PIGMENT02', poids: 0.2 },
    { id: 'p05', reference: 'PIGMENT05', poids: 0.5 },
    { id: 'p015', reference: 'PIGMENT015', poids: 0.15 },
    { id: 'snlc2', reference: 'SNLC2', poids: 2.52 },
    { id: 'snlc5', reference: 'SNLC5', poids: 5.04 },
    { id: 'snlc10', reference: 'SNLC10', poids: 10.08 },
    { id: 'pkg', reference: 'PIGMENTKG', poids: 1 },
    { id: 'p2kg', reference: 'PIGMENT2KG', poids: 2 },
  ];
  const poids = (id?: string) => CATALOGUE.find(a => a.id === id)?.poids;

  it('propose 40, 20, 10 m², la taille de la fiche, puis 2, 1 et 0,5 m²', () => {
    expect(taillesDeMelange(MARQUAGE)).toEqual([40, 20, 10, 5, 2, 1, 0.5]);
    expect(taillesDeMelange({ surfaceKitM2: 5, kitSurfaceMaxM2: 20 })).toEqual([20, 10, 5, 2, 1, 0.5]);
    expect(taillesDeMelange({ surfaceKitM2: undefined })).toEqual([]);
  });

  it('mélanges de la fiche (5 m²) : un SNLC1 de 1,26 kg par mélange', () => {
    const declinees = declinerSysteme(MARQUAGE, 32, { bande: true, poidsParProduit: poids });
    const charge = sachetsParMelange(declinees, 5, CATALOGUE).find(x => /charge/.test(x.composant.role))!;
    expect(charge.composant.produitId).toBe('snlc1');
    expect(charge.contenants).toBe(7);
  });

  it('mélanges de 40 m² : SNLC10 et un seau de 20 kg par mélange ; 10 m² : SNLC2 et PIGMENTKG', () => {
    const d40 = declinerSysteme({ ...MARQUAGE, surfaceKitM2: 40 }, 80, { bande: true, poidsParProduit: poids });
    const l40 = sachetsParMelange(d40, 40, CATALOGUE);
    const ch40 = l40.find(x => /charge/.test(x.composant.role))!;
    expect(ch40).toMatchObject({ kits: 2, contenants: 2 });
    expect(ch40.composant.produitId).toBe('snlc10');
    const l10 = sachetsParMelange(declinerSysteme({ ...MARQUAGE, surfaceKitM2: 10 }, 30, { bande: true, poidsParProduit: poids }), 10, CATALOGUE);
    expect(l10.find(x => /charge/.test(x.composant.role))!.composant.produitId).toBe('snlc2');
    expect(l10.find(x => /pigment/.test(x.composant.role))!.composant.produitId).toBe('pkg');
  });

  it('32 m² en mélanges de 2 m² : 16 mélanges, un SNLC-1 et un PIGMENT02 par mélange', () => {
    const declinees = declinerSysteme({ ...MARQUAGE, surfaceKitM2: 2 }, 32, { bande: true, poidsParProduit: poids });
    const l = sachetsParMelange(declinees, 2, CATALOGUE);
    const par = Object.fromEntries(l.map(x => [x.composant.role, x]));
    expect(par['couche teintée - liant']).toMatchObject({ kits: 16, quantiteKg: 16, contenants: 1 });
    expect(par['couche teintée - charge']).toMatchObject({ kits: 16, contenants: 16 });
    expect(par['couche teintée - charge'].composant.produitId).toBe('snlc-1');
    expect(par['couche teintée - pigment jaune'].composant.produitId).toBe('p02');
    expect(par['couche teintée - pigment jaune'].contenants).toBe(16);
  });

  it('mélanges de 1 m² : SNLC-05, et le pigment de 0,1 kg qui n\'existe pas se pèse', () => {
    const declinees = declinerSysteme({ ...MARQUAGE, surfaceKitM2: 1 }, 32, { bande: true, poidsParProduit: poids });
    const l = sachetsParMelange(declinees, 1, CATALOGUE);
    const charge = l.find(x => /charge/.test(x.composant.role))!;
    const pigment = l.find(x => /pigment/.test(x.composant.role))!;
    expect(charge.composant.produitId).toBe('snlc-05');
    expect(pigment.composant.produitId).toBe('p05');            // inchangé
    expect(pigment.explication).toContain('à peser');
  });
});

describe('conditionnement choisi à l’écran (03/12)', () => {
  const pigment = { id: 'pj', systemeId: 'm', ordre: 3, libelle: 'Pigment jaune', role: 'couche teintée - pigment jaune', obligatoire: true, consommation: 0.1, auKit: true, produitId: 'p05' } as SystemeComposant;
  const CAT = [
    { id: 'p02', reference: 'PIGMENT02', poids: 0.2 },
    { id: 'p05', reference: 'PIGMENT05', poids: 0.5 },
    { id: 'pkg', reference: 'PIGMENTKG', poids: 1 },
    { id: 'p2kg', reference: 'PIGMENT2KG', poids: 2 },
    { id: 'snlc1', reference: 'SNLC1', poids: 1.26 },
    { id: 'f319', reference: 'FLOWFAST31920', poids: 20 },
  ];
  const ligne = { composant: pigment, quantiteKg: 4, kits: 8, contenants: 8, surfaceKitM2: 5, explication: 'calcul' };

  it('propose les pigments du catalogue, du plus léger au plus lourd', () => {
    expect(conditionnementsPossibles(pigment, CAT).map(a => a.reference)).toEqual(['PIGMENT02', 'PIGMENT05', 'PIGMENTKG', 'PIGMENT2KG']);
  });

  it('un poids qui tombe juste sur la dose : contenants par mélange', () => {
    const l = imposerConditionnement(ligne, CAT[0]);       // 0,5 kg par mélange : pas 0,2 juste
    expect(l.explication).toContain('pesé sur place');
    const l2 = imposerConditionnement({ ...ligne, surfaceKitM2: 2 }, CAT[0]);   // 0,2 kg par mélange
    expect(l2).toMatchObject({ contenants: 8 });
    expect(l2.composant.produitId).toBe('p02');
  });

  it('un gros contenant pesé sur place : de quoi couvrir le chantier', () => {
    const l = imposerConditionnement(ligne, CAT[3]);
    expect(l.contenants).toBe(2);                           // 4 kg ÷ 2 kg
    expect(l.composant).toMatchObject({ produitId: 'p2kg', conditionnementKg: 2 });
    expect(l.explication).toBe("calcul — PIGMENT2KG (2 kg) pesé sur place par l'applicateur : 0,5 kg par mélange");
  });
});

describe('Marquage sur existant Flowfast 319 Unpigmented (deux couches, 03/12)', () => {
  const DEUX_COUCHES: Systeme = {
    id: 'mx2', nom: 'Marquage sur existant Flowfast 319 Unpigmented', support: 'tous', actif: true,
    surfaceKitM2: 5, kitSurfaceMaxM2: 50,
    composants: [
      composant({ id: 'r', libelle: 'Flowfast 319 Unpigmented (2 couches)', role: 'couches teintées - liant', consommation: 0.7, auKit: true, conditionnementKg: 20 }),
      composant({ id: 'p', libelle: 'Pigment (0,4 kg)', role: 'couches teintées - pigment', consommation: 0.07, auKit: true, conditionnementKg: 0.4 }),
    ],
  };
  it('32 m² de bandes : 7 kits, 24,5 kg de résine en 2 seaux, 7 sachets de pigment', () => {
    const [r, p] = declinerSysteme(DEUX_COUCHES, 32, { bande: true });
    expect(r.quantiteKg).toBeCloseTo(24.5);
    expect(r.contenants).toBe(2);
    expect(p.quantiteKg).toBeCloseTo(2.45);
    expect(p.contenants).toBe(7);
  });
  it('se range en « Marquage sur existant »', () => {
    expect([...new Set(phasesDuSysteme(DEUX_COUCHES).values())]).toEqual(['Marquage sur existant']);
  });
});

/* SF41 BLANK pigmenté (règle du 04/12) : 1 kg de pigment par kit de 14 kg,
   le double pour le jaune — Marquage sur existant Flowcoat SF41 filmogène. */
describe('SF41 Blank : 1 kg de pigment par kit de 14 kg, 2 kg en jaune', () => {
  const SF41_MARQUAGE: Systeme = {
    id: 'sf41m', nom: 'Marquage sur existant Flowcoat SF41 filmogène', variante: 'Deux couches', support: 'tous', actif: true,
    composants: [
      composant({ id: 'sf', libelle: 'Flowcoat SF41 Blank (2 couches)', role: 'revêtement - 2 couches', consommation: 0.6, produitId: 'p-sf41b', ordre: 1 }),
      composant({ id: 'pg', libelle: 'Pigment poudre micronisé (1 kg)', role: 'revêtement - pigment', consommation: 0.042857, produitId: 'p-pigkg', ordre: 2 }),
      composant({ id: 'pj', libelle: 'Pigment poudre micronisé (2 kg) — jaune', role: 'revêtement - pigment jaune', consommation: 0.085714, obligatoire: false, produitId: 'p-pig2', ordre: 3 }),
    ],
  };
  const poidsSF = (id?: string) => (id === 'p-sf41b' ? 14 : id === 'p-pigkg' ? 1 : id === 'p-pig2' ? 2 : undefined);
  const l = chiffrerZones(SF41_MARQUAGE, [
    { id: 'zb', libelle: 'Flèches', surfaceM2: 70, bande: false, couleur: 'blanc' },
    { id: 'zj', libelle: 'Bandes jaunes', surfaceM2: 70, bande: false, couleur: 'jaune' },
  ], { poidsParProduit: poidsSF });
  const par = (cle: string) => l.find(x => x.cle === cle);

  it('le jaune seul ne retient pas le standard', () => {
    expect(teinteDuComposant(SF41_MARQUAGE.composants[1])).toBeUndefined();
    expect(teinteDuComposant(SF41_MARQUAGE.composants[2])).toBe('jaune');
    expect(par('pg:zj')).toBeUndefined();
    expect(par('pj:zb')).toBeUndefined();
  });
  it('70 m² : 3 kits de 14 kg, 3 kg de pigment blanc, 3 sachets de 2 kg en jaune', () => {
    expect(par('sf')!.contenants).toBe(6);                 // 84 kg pour les deux zones
    expect(par('pg:zb')!.contenants).toBe(3);              // 3 kg
    expect(par('pj:zj')!.contenants).toBe(3);              // 6 kg en sachets de 2 kg
    expect(par('pj:zj')!.quantiteKg).toBeCloseTo(2 * par('pg:zb')!.quantiteKg, 1);
  });
});
