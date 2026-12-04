import { describe, it, expect } from 'vitest';
import { filtrerSystemes } from './filtreSystemes';

const NOMS = [
  'BAO MORTAR', 'Coracoat', 'Corafloor', 'Deckshield ED', 'Deckshield PD (Flowcoat Park Deck)',
  'ETANCHEITE TERRASSE', 'Flowcoat SF41', 'FLOWCOAT PARK DECK', 'Flowfast BC Uni',
  'Flowshield BC Uni', 'Marquage sur existant Flowcoat SF41 filmogène',
];

describe('recherche d\'un système à la frappe', () => {
  it('saisie vide : toute la liste, dans son ordre', () => {
    expect(filtrerSystemes(NOMS, '  ')).toEqual(NOMS);
  });
  it('mot à mot, dans le désordre, sans casse ni accents', () => {
    expect(filtrerSystemes(NOMS, 'sf41 marq')).toEqual(['Marquage sur existant Flowcoat SF41 filmogène']);
    expect(filtrerSystemes(NOMS, 'etancheite')).toEqual(['ETANCHEITE TERRASSE']);
    expect(filtrerSystemes(NOMS, 'filmogene')).toEqual(['Marquage sur existant Flowcoat SF41 filmogène']);
  });
  it('« bc uni » trouve les deux BC Uni', () => {
    expect(filtrerSystemes(NOMS, 'bc uni')).toEqual(['Flowfast BC Uni', 'Flowshield BC Uni']);
  });
  it('le nom qui commence par la saisie passe devant', () => {
    expect(filtrerSystemes(NOMS, 'park deck')[0]).toBe('Deckshield PD (Flowcoat Park Deck)');
    expect(filtrerSystemes(NOMS, 'flowcoat')[0]).toBe('FLOWCOAT PARK DECK');
    expect(filtrerSystemes(NOMS, 'flowcoat')).toContain('Marquage sur existant Flowcoat SF41 filmogène');
  });
  it('rien ne répond : liste vide', () => {
    expect(filtrerSystemes(NOMS, 'zzz')).toEqual([]);
  });
});
