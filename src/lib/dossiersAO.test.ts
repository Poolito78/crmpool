import { describe, it, expect } from 'vitest';
import { estSuiviMarche, dossierAOPropose, libelleDossier, dossiersAO, nomDossierValide } from './dossiersAO';

const CHEMINS = [
  'ISO AO',
  'ISO AO\\00 - CLIENTS',
  'ISO AO\\27 - Montivilliers',
  'ISO AO\\77 - Melun Com Agglo',
  'ISO AO\\62 - Calais',
  'ISO AO\\62 - LIEVIN',
  'ISO AO\\76 - ROUEN Métropole',
  'ISO AO\\77 - TZEN 2 MELUN',
  'ISO AO\\93 - fontenay ss bois',
  'ISO AO\\94 - Valenton',
  'ISO AO\\95 - SAINT BRICE SS FORET',
  'ISO ACHAT\\Calais',
];

describe('estSuiviMarche', () => {
  it('« AO MC MDT Ville de Calais », « Appel d’offres »', () => {
    expect(estSuiviMarche('AO MC MDT Ville de Calais')).toBe(true);
    expect(estSuiviMarche('RE: AO MC MDT CA Hénin Carvin')).toBe(true);
    expect(estSuiviMarche("Appel d'offres signalisation 2027")).toBe(true);
  });
  it('ni « Ao » en minuscules, ni AO dans un mot', () => {
    expect(estSuiviMarche('Rdv Ao Nguyen')).toBe(false);
    expect(estSuiviMarche('Devis KAOLIN')).toBe(false);
    expect(estSuiviMarche('Commande AF042909')).toBe(false);
  });
});

describe('dossierAOPropose', () => {
  it('Calais → ISO AO\\62 - Calais (pas le dossier ISO ACHAT)', () => {
    expect(dossierAOPropose('AO MC MDT Ville de Calais Ville de Calais', CHEMINS)).toBe('ISO AO\\62 - Calais');
  });
  it('accents et casse ignorés', () => {
    expect(dossierAOPropose('AO Rouen metropole', CHEMINS)).toBe('ISO AO\\76 - ROUEN Métropole');
    expect(dossierAOPropose('AO Lievin', CHEMINS)).toBe('ISO AO\\62 - LIEVIN');
  });
  it('deux dossiers à égalité (« Melun ») : rien de proposé', () => {
    expect(dossierAOPropose('AO Melun voirie', CHEMINS)).toBeUndefined();
  });
  it('le plus de mots l’emporte : « TZEN 2 Melun »', () => {
    expect(dossierAOPropose('AO TZEN Melun', CHEMINS)).toBe('ISO AO\\77 - TZEN 2 MELUN');
  });
  it('Hénin Carvin : aucun dossier, rien d’inventé', () => {
    expect(dossierAOPropose('AO MC MDT CA Hénin Carvin', CHEMINS)).toBeUndefined();
  });
  it('les mots génériques ne suffisent pas (« Ville », « Saint »)', () => {
    expect(dossierAOPropose('AO Ville de Saint-Denis', CHEMINS)).toBeUndefined();
  });
});

describe('outils', () => {
  it('libellé, liste et nom valide', () => {
    expect(libelleDossier('ISO AO\\62 - Calais')).toBe('Calais');
    expect(dossiersAO(CHEMINS)).not.toContain('ISO AO');
    expect(dossiersAO(CHEMINS)).not.toContain('ISO ACHAT\\Calais');
    expect(nomDossierValide(' 62 - Hénin\\Carvin? ')).toBe('62 - Hénin Carvin');
  });
});
