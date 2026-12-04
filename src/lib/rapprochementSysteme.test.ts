import { describe, it, expect } from 'vitest';
import {
  rapprocherSysteme, nomsCandidats, systemeImpose, composantDemande, precisionDemande, lineaireDeDemande, surfaceDepuisLineaire, surfaceDeDemande, epaisseurDansTexte, surfaceDansTexte, traceDansTexte, zoneDeDemande, surfaceFleche, surfacePictogramme, signaletiqueDansTexte, separerSignaletique,
} from './rapprochementSysteme';
import { declinerSysteme, type Systeme, type SystemeComposant } from './systemes';

function composant(p: Partial<SystemeComposant>): SystemeComposant {
  return {
    id: p.libelle || 'c', systemeId: 's', ordre: 0, libelle: 'x',
    role: 'base', obligatoire: true, ...p,
  } as SystemeComposant;
}

function systeme(nom: string, variante: string, composants: SystemeComposant[] = []): Systeme {
  return {
    id: `${nom}-${variante}`, nom, variante, support: 'tous', actif: true, composants,
  };
}

/* Les deux variantes du Flowshield Comfort, telles que la fiche les donne :
   Hydraseal DPM à 0,3 kg/m², Flowshield LXP Soft à 3 kg/m² pour 2 mm et
   4,5 kg/m² pour 3 mm, finition Peran PU à 0,15 kg/m² par couche. */
const COMFORT_2 = systeme('Flowshield Comfort', '2 mm', [
  composant({ id: 'h', libelle: 'Hydraseal DPM Natural', role: 'primaire', consommation: 0.3, produitId: 'p-hydraseal' }),
  composant({ id: 'l', libelle: 'Flowshield LXP Soft', role: 'couche de masse', consommation: 3, produitId: 'p-lxp' }),
  composant({ id: 'f', libelle: 'Peran PU Pigmented Matte', role: 'finition', consommation: 0.15, produitId: 'p-peranpu' }),
  composant({ id: 'o', libelle: 'Comfort Sealer', role: 'finition (alternative)', consommation: 0.1, obligatoire: false }),
]);
const COMFORT_3 = systeme('Flowshield Comfort', '3 mm', [
  composant({ id: 'h', libelle: 'Hydraseal DPM Natural', role: 'primaire', consommation: 0.3, produitId: 'p-hydraseal' }),
  composant({ id: 'l', libelle: 'Flowshield LXP Soft', role: 'couche de masse', consommation: 4.5, produitId: 'p-lxp' }),
  composant({ id: 'f', libelle: 'Peran PU Pigmented Matte', role: 'finition', consommation: 0.15, produitId: 'p-peranpu' }),
  composant({ id: 'o', libelle: 'Comfort Sealer', role: 'finition (alternative)', consommation: 0.1, obligatoire: false }),
]);
const PERAN_COMFORT = systeme('Peran Comfort', '2,5 mm mat');
const FLOWSHIELD_SL = systeme('Flowshield SL', '2-3 mm');
const PERAN_STB = systeme('Peran STB', 'Compact 3-4 mm');
const PERAN_STB_COMPACT = systeme('Peran STB Compact', 'Compact');
const CORACOAT = systeme('Coracoat', '2,5 mm');

const CATALOGUE = [
  COMFORT_2, COMFORT_3, PERAN_COMFORT, FLOWSHIELD_SL,
  PERAN_STB, PERAN_STB_COMPACT, CORACOAT,
];

describe('lecture des nombres dans une demande', () => {
  it('lit une épaisseur collée à son unité', () => {
    expect(epaisseurDansTexte('SYSTEME flOWSHIELD COMFORT 3MM')).toBe(3);
    expect(epaisseurDansTexte('Peran Comfort 2,5 mm mat')).toBe(2.5);
  });

  it('lit une surface écrite m² comme m2', () => {
    expect(surfaceDansTexte('Flowshield Comfort 3 mm — 30 m²')).toBe(30);
    expect(surfaceDansTexte('120m2 de résine')).toBe(120);
  });

  it("ne prend pas une épaisseur pour une surface", () => {
    expect(surfaceDansTexte('SYSTEME FLOWSHIELD COMFORT 3MM')).toBeUndefined();
  });
});

describe('un système désigné par son seul sigle', () => {
  const EPW = systeme('Flowseal EPW', '2 couches');
  const MAT = systeme('Flowseal EPW Mat', '');
  const BRILLANT = systeme('Flowseal EPW Brillant', '');
  const AVEC_EPW = [...CATALOGUE, EPW, MAT, BRILLANT, systeme('ISOMARK DIAMANT', 'Kit')];

  it('reconnaît « EPW » sans la gamme : sans finition écrite, le Mat', () => {
    const texte = 'peux tu me faire un devis pour 125 m² de EPW ral 5015';
    expect(nomsCandidats(texte, AVEC_EPW)).toEqual(['Flowseal EPW Mat']);
    expect(rapprocherSysteme(texte, AVEC_EPW)?.retenu).toBe(MAT);
    expect(rapprocherSysteme(texte, AVEC_EPW)?.surfaceM2).toBe(125);
  });

  it('le nom complet sans finition part aussi en Mat, et reste choisissable à la main', () => {
    expect(rapprocherSysteme('Flowseal EPW 30 m²', AVEC_EPW)?.retenu).toBe(MAT);
    expect(systemeImpose('Flowseal EPW', 'EPW 30 m²', AVEC_EPW)?.retenu).toBe(EPW);
  });

  it('sans Mat au catalogue, tous les candidats restent proposés', () => {
    const sansMat = [EPW, BRILLANT];
    expect(nomsCandidats('EPW 30 m²', sansMat)).toEqual(['Flowseal EPW', 'Flowseal EPW Brillant']);
  });

  it('la finition écrite désigne le système', () => {
    expect(nomsCandidats('EPW mat 125 m²', AVEC_EPW)).toEqual(['Flowseal EPW Mat']);
    expect(nomsCandidats('EPW brillant', AVEC_EPW)).toEqual(['Flowseal EPW Brillant']);
  });

  it('le nom complet garde la priorité', () => {
    expect(nomsCandidats('Flowseal EPW Mat 30 m²', AVEC_EPW)[0]).toBe('Flowseal EPW Mat');
  });

  it('un mot ordinaire n’est pas un sigle', () => {
    expect(nomsCandidats('dalle en concrete', [...AVEC_EPW, systeme('Flowfast 319 Concrete', '')])).toEqual([]);
    expect(nomsCandidats('un diamant', AVEC_EPW)).toEqual([]);
  });
});

describe('reconnaissance d’un système dans une demande', () => {
  /* Le cas qui a motivé tout ceci : cette ligne partait au rapprochement par
     libellé, qui retenait un SYSTÈME D'ACCROCHE (KIT DE 2 CROCHETS) POUR
     PANNEAU à 0,70 €, chiffré 30 fois. */
  it('reconnaît le système et sa variante malgré la casse et le mot « système »', () => {
    const r = rapprocherSysteme('SYSTEME flOWSHIELD COMFORT 3MM', CATALOGUE)!;
    expect(r.nom).toBe('Flowshield Comfort');
    expect(r.retenu).toBe(COMFORT_3);
    expect(r.epaisseurMm).toBe(3);
  });

  it('ne tranche pas la variante quand la demande ne dit pas l’épaisseur', () => {
    const r = rapprocherSysteme('Flowshield Comfort', CATALOGUE)!;
    expect(r.nom).toBe('Flowshield Comfort');
    expect(r.retenu).toBeUndefined();
    expect(r.variantes).toHaveLength(2);
    expect(r.pourquoi).toMatch(/variante à choisir/);
  });

  it('retient d’office un système à variante unique', () => {
    expect(rapprocherSysteme('Peran Comfort 2,5mm', CATALOGUE)!.retenu).toBe(PERAN_COMFORT);
  });

  it('exige TOUS les mots du nom — « Comfort » ne répond pas pour « SL »', () => {
    expect(rapprocherSysteme('Flowshield Comfort 2mm', CATALOGUE)!.nom).toBe('Flowshield Comfort');
    expect(rapprocherSysteme('Flowshield SL', CATALOGUE)!.nom).toBe('Flowshield SL');
  });

  it('préfère le nom le plus précis', () => {
    // « Peran STB » et « Peran STB Compact » répondent tous deux ; le second
    // reprend davantage de ce que le client a écrit.
    expect(rapprocherSysteme('PERAN STB COMPACT 4 mm', CATALOGUE)!.nom)
      .toBe('Peran STB Compact');
    expect(rapprocherSysteme('Peran STB classic', CATALOGUE)!.nom).toBe('Peran STB');
  });

  it('reconnaît un nom d’un seul mot s’il est distinctif', () => {
    expect(rapprocherSysteme('CORACOAT 2,5mm sur 40 m²', CATALOGUE)!.nom).toBe('Coracoat');
  });

  /* LE FAUX POSITIF EST PIRE QUE L'ABSENCE DE RECONNAISSANCE : il remplace un
     chiffrage par un autre, sans que rien ne le signale. */
  it('ne reconnaît rien dans un article qui porte seulement le mot « système »', () => {
    expect(rapprocherSysteme(
      "SYSTÈME D'ACCROCHE (KIT DE 2 CROCHETS) POUR PANNEAU", CATALOGUE)).toBeNull();
    expect(rapprocherSysteme('MÂT DE PAVOISEMENT CYLINDRIQUE EN ALUMINIUM - AVEC SYSTÈME', CATALOGUE))
      .toBeNull();
  });

  /* « Comfort » chez Flowcrete, « confort » chez ceux qui le vendent : une
     lettre séparait la demande du système, et le rapprochement retombait sur
     un kit de crochets à 0,70 €. */
  it('tient « confort » et « comfort » pour la même chose', () => {
    const fr = rapprocherSysteme('système Flowshield confort 100 m²', CATALOGUE)!;
    expect(fr.nom).toBe('Flowshield Comfort');
    expect(fr.surfaceM2).toBe(100);
    expect(rapprocherSysteme('FLOWSHIELD CONFORT 3MM', CATALOGUE)!.retenu).toBe(COMFORT_3);
    expect(rapprocherSysteme('peran confort 2,5mm', CATALOGUE)!.nom).toBe('Peran Comfort');
  });

  /* La demande EMPREINTE SIGNA du 28/09/2026 : ni le pluriel ni l'infinitif
     du nom en base, et le format dit la variante. */
  it('reconnaît « Pavés à coller » dans « pavé … avec la colle » et lit le format', () => {
    const P1010 = systeme('Pavés à coller', '10x10');
    const P1515 = systeme('Pavés à coller', '15x15');
    const P1520 = systeme('Pavés à coller', '15x20');
    const GEL = systeme('Pavé gel Flowfast 208', 'Pavé / mortier gel');
    const cat = [...CATALOGUE, P1010, P1515, P1520, GEL];
    const r = rapprocherSysteme(
      'Pavé rustique 15×20 jaune clair avec la colle et la silice pour les joints', cat)!;
    expect(r.nom).toBe('Pavés à coller');
    expect(r.retenu).toBe(P1520);
    expect(r.pourquoi).toMatch(/format lu/);
    expect(rapprocherSysteme('Pavés rustiques 15 x 15 à coller', cat)!.retenu).toBe(P1515);
    /* Sans format, la variante reste à choisir. */
    expect(rapprocherSysteme('pavés collés, 12 m²', cat)!.retenu).toBeUndefined();
    /* Le pavé gel n'a rien d'un pavé collé. */
    expect(rapprocherSysteme('Pavé gel Flowfast 208', cat)!.nom).toBe('Pavé gel Flowfast 208');
    expect(rapprocherSysteme('pavé autobloquant 10x10', cat)).toBeNull();
  });

  it('impose un système choisi à la main, variante lue dans la demande', () => {
    const P1520 = systeme('Pavés à coller', '15x20');
    const cat = [...CATALOGUE, systeme('Pavés à coller', '10x10'), P1520];
    const r = systemeImpose('Pavés à coller', 'Pavé rustique jaune 15 x 20, 4 m²', cat)!;
    expect(r.retenu).toBe(P1520);
    expect(r.surfaceM2).toBe(4);
    expect(r.pourquoi).toMatch(/choisi à la main/);
    expect(systemeImpose('Inconnu', 'pavé', cat)).toBeNull();
  });

  it('coche l’option que la demande réclame, par son rôle', () => {
    const demande = 'Pavé rustique 15×20 avec la colle et la silice pour les joints';
    expect(composantDemande('silice', demande)).toBe(true);
    expect(composantDemande('primaire', demande)).toBe(false);
    expect(composantDemande('finition (alternative)', demande)).toBe(false);
  });

  it('ne reconnaît rien sans systèmes en base', () => {
    expect(rapprocherSysteme('Flowshield Comfort 3mm', [])).toBeNull();
    expect(rapprocherSysteme('', CATALOGUE)).toBeNull();
  });
});

describe('surface à chiffrer', () => {
  it('préfère la surface écrite dans la demande', () => {
    const r = rapprocherSysteme('Flowshield Comfort 3 mm sur 45 m²', CATALOGUE);
    expect(surfaceDeDemande(r, 1)).toBe(45);
  });

  /* Un système ne se commande pas à l'unité : la quantité EST la surface. */
  it('retombe sur la quantité de la ligne quand la demande ne dit pas la surface', () => {
    const r = rapprocherSysteme('SYSTEME flOWSHIELD COMFORT 3MM', CATALOGUE);
    expect(surfaceDeDemande(r, 30)).toBe(30);
  });

  it('ne chiffre rien sans surface ni quantité', () => {
    expect(surfaceDeDemande(null, 0)).toBe(0);
  });
});

/* ── Le chiffrage HORUS, de bout en bout ─────────────────────────────────── */

describe('chiffrage du devis DEV-2026-052 — HORUS, 30 m²', () => {
  const POIDS: Record<string, number> = {
    'p-hydraseal': 12,   // HYDRASEAL DPM (12 kg)
    'p-lxp': 19,         // Flowshield LXP Soft A 15 kg + B 4 kg
    'p-peranpu': 5,      // Peran PU Pigmented Matt (TP600) A+B 5 kg
  };
  /* Tarif public de la fiche, remise revendeur de 30 % déjà appliquée. */
  const PRIX: Record<string, number> = {
    'p-hydraseal': 185.29, 'p-lxp': 207.50, 'p-peranpu': 134.77,
  };

  it('retrouve les contenants et le total du devis établi à la main', () => {
    const r = rapprocherSysteme('SYSTEME flOWSHIELD COMFORT 3MM', CATALOGUE)!;
    const surface = surfaceDeDemande(r, 30);
    const lignes = declinerSysteme(r.retenu!, surface, {
      poidsParProduit: (id) => (id ? POIDS[id] : undefined),
    });

    const par = (id: string) => lignes.find(l => l.composant.id === id)!;
    expect(par('h').quantiteKg).toBeCloseTo(9);      // 0,3 × 30
    expect(par('h').contenants).toBe(1);             // un seau de 12 kg
    expect(par('l').quantiteKg).toBeCloseTo(135);    // 4,5 × 30
    expect(par('l').contenants).toBe(8);             // 135 / 19 = 7,10 → 8
    expect(par('f').quantiteKg).toBeCloseTo(4.5);    // 0,15 × 30
    expect(par('f').contenants).toBe(1);

    // Le Comfort Sealer est facultatif : il ne s'invite pas au devis.
    expect(lignes.find(l => l.composant.id === 'o')).toBeUndefined();

    const total = lignes.reduce(
      (s, l) => s + (l.contenants ?? 0) * (PRIX[l.composant.produitId ?? ''] ?? 0), 0);
    /* Exactement le devis DEV-2026-052 : 185,29 + 8 × 207,50 + 134,77. */
    expect(total).toBeCloseTo(1980.06, 2);
    expect(total / surface).toBeCloseTo(66.00, 2);
  });

  it('la variante 2 mm ne coûte pas la même chose — d’où le refus de deviner', () => {
    const lignes = declinerSysteme(COMFORT_2, 30, {
      poidsParProduit: (id) => (id ? POIDS[id] : undefined),
    });
    // 3 kg/m² × 30 = 90 kg → 5 seaux, contre 8 en 3 mm.
    expect(lignes.find(l => l.composant.id === 'l')!.contenants).toBe(5);
    const total = lignes.reduce(
      (s, l) => s + (l.contenants ?? 0) * (PRIX[l.composant.produitId ?? ''] ?? 0), 0);
    expect(total).toBeCloseTo(1357.56, 2);
  });
});

describe('tracés : la surface d’une bande', () => {
  it('« Ligne jaune 0,10 m de largeur x 965ml » fait 96,5 m², en bande', () => {
    const t = traceDansTexte('Ligne jaune 0,10 m de largeur x 965ml');
    expect(t).toMatchObject({ longueurMl: 965, largeurM: 0.1, nombre: 1, surfaceM2: 96.5, bande: true });
    expect(t?.calcul).toBe('965 ml × 0,1 m = 96,5 m²');
  });

  it('« 0.10m » s’écrit aussi collé', () => {
    expect(traceDansTexte('Ligne blanche 0.10m de largeur x 485 ml')?.surfaceM2).toBe(48.5);
  });

  it('une largeur en centimètres, ou sous-entendue après « bande »', () => {
    expect(traceDansTexte('bande de 12 cm sur 100 ml')?.surfaceM2).toBe(12);
    expect(traceDansTexte('bande 0,12 x 100 ml')?.surfaceM2).toBe(12);
  });

  it('des flèches se comptent, et ne sont pas des bandes', () => {
    const t = traceDansTexte('Flèches bleu dimension 3ml x 1,40m x 16 unités');
    expect(t).toMatchObject({ surfaceM2: 67.2, nombre: 16, bande: false });
  });

  it('pas de largeur, pas de surface : on ne la devine pas', () => {
    expect(traceDansTexte('ligne jaune 965 ml')).toBeUndefined();
  });

  it('le système reconnu porte la surface du tracé', () => {
    const concrete = systeme('Flowfast 319 Concrete', 'Aspect béton');
    const route = systeme('Flowfast 319 Route', 'Marquage sur enrobé');
    const r = rapprocherSysteme('Flowfast 319 Concrete ligne jaune 0,10 m de largeur x 965ml', [route, concrete]);
    expect(r?.nom).toBe('Flowfast 319 Concrete');
    expect(r?.trace?.bande).toBe(true);
    expect(surfaceDeDemande(r, 1)).toBe(96.5);
  });
});

describe('zones d’un système nommé dans l’en-tête', () => {
  it('la longueur rangée dans la quantité', () => {
    expect(zoneDeDemande('Ligne jaune 0,10 m de largeur', 965))
      .toMatchObject({ surfaceM2: 96.5, bande: true, couleur: 'jaune', maximum: false });
    expect(zoneDeDemande('Ligne blanche 0.10m de largeur', 485)?.couleur).toBe('blanc');
  });

  /* Métré sur plan (Chiffrage ISOSIGN) : la surface PEINTE arrive telle quelle. */
  it('une surface donnée en m² : la zone elle-même, avec sa teinte', () => {
    expect(zoneDeDemande('Zone — Zébra / hachures teinte jaune (vide + plein, partie peinte seule) : 205 m²', 1))
      .toMatchObject({ surfaceM2: 205, bande: false, couleur: 'jaune', maximum: false });
    expect(zoneDeDemande('Îlot / zone piétonne teinte verte', 17.5, 'm²'))
      .toMatchObject({ surfaceM2: 17.5, couleur: 'vert' });
    expect(zoneDeDemande('Zébra teinte jaune', 205, 'm2')?.surfaceM2).toBe(205);
    // quantité en m² avec une largeur écrite : la surface, pas « largeur × quantité »
    expect(zoneDeDemande('Bande continue blanche 0,10 m de largeur', 91.7, 'm²')?.surfaceM2).toBe(91.7);
    // la longueur en ml reste chiffrée en bande
    expect(zoneDeDemande('Zone — Bande continue teinte blanche 0,10 m de largeur', 917, 'ml'))
      .toMatchObject({ surfaceM2: 91.7, bande: true, couleur: 'blanc' });
  });

  it('le tracé complet, la quantité ne compte qu’une fois', () => {
    expect(zoneDeDemande('Ligne jaune 0,10 m de largeur x 965ml', 965)?.surfaceM2).toBe(96.5);
    expect(zoneDeDemande('Ligne jaune 0,10 m de largeur x 965ml', 1)?.surfaceM2).toBe(96.5);
  });

  /* 0,123 m² pour une flèche de 1 400 mm, au carré de la longueur :
     0,123 × (3000 / 1400)² = 0,564, retenu 0,56 m² par flèche de 3 m. */
  it('des flèches : leur surface peinte, pas leur rectangle', () => {
    expect(surfaceFleche(3)).toBe(0.56);
    expect(zoneDeDemande('Flèches bleu dimension 3ml x 1,40m', 16))
      .toMatchObject({ surfaceM2: 8.96, bande: false, couleur: 'bleu', maximum: false });
    expect(zoneDeDemande('Flèches bleu dimension 3ml x 1,40m x 16 unités', 1)?.surfaceM2).toBe(8.96);
    expect(zoneDeDemande('flèche 3000 x 1400 mm', 2)?.surfaceM2).toBe(1.12);
  });

  /* Logo piéton : 0,129 m² de blanc pour 1 000 mm de haut. */
  it('des logos piéton : leur surface peinte', () => {
    expect(surfacePictogramme('logo piéton', 1)).toBe(0.129);
    expect(zoneDeDemande('logo piéton 1000×400mm', 20))
      .toMatchObject({ surfaceM2: 2.58, maximum: false });
    expect(surfacePictogramme('logo piéton', 2)).toBe(0.516);
  });

  it('un logo inconnu reste compté à son rectangle, un maximum', () => {
    expect(zoneDeDemande('logo vélo 1000×400mm', 20))
      .toMatchObject({ surfaceM2: 8, maximum: true });
  });

  it('un seau de primaire n’est pas une zone', () => {
    expect(zoneDeDemande('Flowfast 107 primaire 20 kg', 4)).toBeUndefined();
  });

  /* Règle du 03/12/2026 : sans cote, flèche de 1 m, piéton de 1 000 mm. */
  it('flèches et piétons comptés sans cote : taille par défaut, modifiable', () => {
    const texte = 'Signalétique au sol : 2 flèches directionnelles + minimum 10 pictogrammes piétons';
    const z = zoneDeDemande(texte, 1);
    expect(z?.signaletique).toMatchObject([
      { genre: 'fleche', nombre: 2, tailleM: 1, defaut: true, unitaireM2: 0.06 },
      { genre: 'pieton', nombre: 10, tailleM: 1, defaut: true, unitaireM2: 0.129 },
    ]);
    expect(z?.surfaceM2).toBe(1.41);
    expect(z?.calcul).toBe('2 flèches de 1 m × 0,06 m² + 10 piétons de 1 m × 0,129 m² = 1,41 m²');
    const grand = zoneDeDemande(texte, 1, null, { fleche: 3, pieton: 2 });
    expect(grand?.signaletique?.map(e => [e.tailleM, e.defaut])).toEqual([[3, false], [2, false]]);
    expect(grand?.surfaceM2).toBe(6.28);
  });

  it('une seule sorte de pièce sans nombre écrit : la quantité de la ligne', () => {
    expect(signaletiqueDansTexte('Flèches directionnelles', 4)?.elements[0]).toMatchObject({ nombre: 4 });
    /* Deux sortes, aucun nombre : rien n'est supposé. */
    expect(signaletiqueDansTexte('flèches et pictogrammes piétons', 4)).toBeUndefined();
    /* Un passage piéton n'est pas un pictogramme ; une cote écrite garde son calcul. */
    expect(signaletiqueDansTexte('Passages piétons jaune', 2)).toBeUndefined();
    expect(signaletiqueDansTexte('2 flèches de 3 m', 1)).toBeUndefined();
  });
});

describe('la précision de la demande sous les pavés', () => {
  it('reprend l’aspect et la teinte du client', () => {
    expect(precisionDemande(
      'Pavé rustique 15×20 jaune clair avec la colle et la silice pour les joints', 'Pavé'))
      .toBe('Pavé rustique couleur Jaune clair');
    expect(precisionDemande('pavés coupe droite rouge brun 10x10', 'Pavé'))
      .toBe('Pavé coupe droite couleur Rouge brun');
    expect(precisionDemande('pavés gris foncé', 'Pavé')).toBe('Pavé couleur Gris foncé');
  });

  it('ne dit rien quand la demande ne précise ni aspect ni teinte', () => {
    expect(precisionDemande('pavés à coller 15x20, 12 m²', 'Pavé')).toBeUndefined();
  });
});

describe('des mètres linéaires de pavés', () => {
  it('lit les ml dans l’unité, la ligne ou le document', () => {
    expect(lineaireDeDemande({ texteLigne: 'Pavé rustique 15×20', quantite: 22, unite: 'ml' })).toBe(22);
    expect(lineaireDeDemande({ texteLigne: 'Pavé rustique 15×20 — 22 ml', quantite: 1 })).toBe(22);
    expect(lineaireDeDemande({
      texteLigne: 'Pavé rustique 15×20 jaune clair', quantite: 22,
      texteDocument: 'Bonjour, merci de chiffrer 22ml de pavé rustique 15x20',
    })).toBe(22);
    expect(lineaireDeDemande({ texteLigne: 'Pavé 15x20', quantite: 22, unite: 'm²' })).toBeUndefined();
    expect(lineaireDeDemande({
      texteLigne: 'Pavé 15x20', quantite: 22, texteDocument: '122 ml de bordure',
    })).toBeUndefined();
  });

  it('convertit en m² sur le plus petit côté du format', () => {
    const s = surfaceDepuisLineaire(22, '15x20')!;
    expect(s.largeurM).toBe(0.15);
    expect(s.surfaceM2).toBeCloseTo(3.3);
    expect(s.calcul).toBe('22 ml × 0,15 m = 3,3 m²');
    expect(surfaceDepuisLineaire(22, '2 mm')).toBeUndefined();
  });
});

describe('bande dont la largeur reste à définir (02/12)', () => {
  it('reconnaît « Bandes de délimitation (jaune) » sans largeur écrite', async () => {
    const { estDemandeDeBande } = await import('./rapprochementSysteme');
    expect(estDemandeDeBande('Bandes de délimitation (jaune)')).toBe(true);
    expect(estDemandeDeBande('Marquage jaune', 'ml')).toBe(true);
  });

  it('écarte une largeur écrite, une surface écrite, ou ce qui n\'est pas une bande', async () => {
    const { estDemandeDeBande } = await import('./rapprochementSysteme');
    expect(estDemandeDeBande('Ligne jaune 0,10 m de largeur x 965 ml')).toBe(false);
    expect(estDemandeDeBande('Bandes jaunes 120 m²')).toBe(false);
    expect(estDemandeDeBande('Sol de l\'atelier, gris')).toBe(false);
  });

  it('400 ml × 8 cm = 32 m², une bande étroite', async () => {
    const { surfaceDeBande } = await import('./rapprochementSysteme');
    expect(surfaceDeBande(400, 0.08)).toEqual({
      longueurMl: 400, largeurM: 0.08, surfaceM2: 32, bande: true, calcul: '400 ml × 0,08 m = 32 m²',
    });
    expect(surfaceDeBande(400, 0.3)?.bande).toBe(false);
  });

  it('ne rend rien sans les deux cotes', async () => {
    const { surfaceDeBande } = await import('./rapprochementSysteme');
    expect(surfaceDeBande(400, undefined)).toBeUndefined();
    expect(surfaceDeBande(undefined, 0.08)).toBeUndefined();
  });
});

describe('hachures à deux teintes (02/12)', () => {
  it('lit les deux teintes d\'une hachure, dans l\'ordre', async () => {
    const { hachureDansTexte, zoneDeDemande } = await import('./rapprochementSysteme');
    expect(hachureDansTexte('Zonage de sécurité piéton (hachures jaune/noir)')).toEqual(['jaune', 'noir']);
    expect(hachureDansTexte('zébra noir et jaune')).toEqual(['noir', 'jaune']);
    expect(zoneDeDemande('Zonage de sécurité piéton (hachures jaune/noir)', 26, 'm²')?.hachure).toEqual(['jaune', 'noir']);
  });

  it('rien sans mot de hachure, ni avec une seule teinte', async () => {
    const { hachureDansTexte } = await import('./rapprochementSysteme');
    expect(hachureDansTexte('Bandes jaunes et blanches')).toBeUndefined();
    expect(hachureDansTexte('Hachures jaunes')).toBeUndefined();
  });
});

describe('deux couleurs nommées sur une ligne (02/12)', () => {
  it('« Passages piétons (jaune et noir) » nomme deux teintes, dans l\'ordre', async () => {
    const { couleursDansTexte } = await import('./rapprochementSysteme');
    expect(couleursDansTexte('Passages piétons (jaune et noir)')).toEqual(['jaune', 'noir']);
    expect(couleursDansTexte('Bandes de délimitation (jaune)')).toEqual(['jaune']);
  });
});

describe('flèches et pictogrammes en blanc par défaut', () => {
  it('sans couleur écrite : blanc, signalé comme défaut', () => {
    const z = zoneDeDemande('Signalétique au sol : 2 flèches directionnelles + minimum 10 pictogrammes piétons', 1);
    expect(z).toMatchObject({ couleur: 'blanc', couleurParDefaut: true });
  });
  it('une couleur écrite fait foi', () => {
    expect(zoneDeDemande('2 flèches jaunes', 2)).toMatchObject({ couleur: 'jaune' });
    expect(zoneDeDemande('2 flèches jaunes', 2)?.couleurParDefaut).toBeUndefined();
  });
  it('un passage piéton ou des hachures ne passent pas en blanc', () => {
    expect(zoneDeDemande('Zonage de sécurité piéton (hachures jaune/noir) : 26 m²', 26, 'm²')?.couleurParDefaut).toBeUndefined();
    expect(zoneDeDemande('Passage piéton 4 m x 3 m', 1)?.couleur).toBeUndefined();
  });
});

describe('separerSignaletique', () => {
  it('coupe la ligne en flèches et piétons, mots du client, en-tête gardé', () => {
    const r = separerSignaletique('Signalétique au sol : 2 flèches directionnelles + minimum 10 pictogrammes piétons');
    expect(r).toEqual({
      fleche: 'Signalétique au sol : 2 flèches directionnelles',
      pieton: 'Signalétique au sol : minimum 10 pictogrammes piétons',
    });
    expect(signaletiqueDansTexte(r!.fleche)?.surfaceM2).toBeCloseTo(0.12);
    expect(signaletiqueDansTexte(r!.pieton)?.elements[0].nombre).toBe(10);
  });
  it('rien à couper sur une ligne d\'une seule sorte', () => {
    expect(separerSignaletique('2 flèches directionnelles')).toBeUndefined();
  });
});

describe('Flowcoat SF41 : la demande nomme la variante (03/12)', () => {
  const SF41 = [
    systeme('Flowcoat SF41', 'Filmogène 0,35-0,43 mm'),
    systeme('Flowcoat SF41', '0,5-1 mm'),
    systeme('Flowcoat SF41', 'Antidérapant quartzé ≈ 1-1,5 mm'),
    systeme('Flowcoat SF41', 'Composite 2-3 mm'),
  ];
  it('« composite », « antidérapant », « filmogène » retiennent leur variante', () => {
    expect(rapprocherSysteme('150 m² Flowcoat SF41 composite', SF41)!.retenu?.variante).toBe('Composite 2-3 mm');
    expect(rapprocherSysteme('Flowcoat SF41 antidérapant zone lavage', SF41)!.retenu?.variante).toBe('Antidérapant quartzé ≈ 1-1,5 mm');
    expect(rapprocherSysteme('peinture flowcoat SF41 filmogène', SF41)!.retenu?.variante).toBe('Filmogène 0,35-0,43 mm');
  });
  it('sans mot de variante : les quatre restent à choisir', () => {
    const r = rapprocherSysteme('Flowcoat SF41 atelier', SF41)!;
    expect(r.retenu).toBeUndefined();
    expect(r.variantes).toHaveLength(4);
  });
});

describe('Flowshield BC Uni : primaire Flowprime LW ou Peran STC au choix (04/12)', () => {
  const BC_UNI = [
    systeme('Flowshield BC Uni', "Couche d'usure quartzée, primaire Flowprime LW"),
    systeme('Flowshield BC Uni', "Couche d'usure quartzée, primaire Peran STC"),
  ];
  it('le primaire écrit retient sa variante', () => {
    expect(rapprocherSysteme('Flowshield BC Uni primaire Peran STC 300 m²', BC_UNI)!.retenu?.variante)
      .toBe("Couche d'usure quartzée, primaire Peran STC");
    expect(rapprocherSysteme('Flowshield BC Uni avec Flowprime LW', BC_UNI)!.retenu?.variante)
      .toBe("Couche d'usure quartzée, primaire Flowprime LW");
  });
  it('« primaire » seul ne tranche pas : les deux restent à choisir', () => {
    const r = rapprocherSysteme('Flowshield BC Uni avec primaire', BC_UNI)!;
    expect(r.retenu).toBeUndefined();
    expect(r.variantes).toHaveLength(2);
  });
});
