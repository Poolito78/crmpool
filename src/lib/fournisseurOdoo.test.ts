import { describe, it, expect, vi, beforeEach } from 'vitest';

const invoke = vi.fn();
vi.mock('@/integrations/supabase/client', () => ({ supabase: { functions: { invoke: (...a: unknown[]) => invoke(...a) } } }));

import {
  fournisseurDepuisPartenaire, fournisseurDepuisClient, clientsPourFournisseur,
  chercherPartenairesOdooParMots, motsDistinctifs, type PartenaireOdoo,
} from './fournisseurOdoo';
import type { Client, Fournisseur } from './store';

const partenaire = (p: Partial<PartenaireOdoo> = {}): PartenaireOdoo => ({
  id: 42, nom: 'CHANET PEINTURES', email: 'saisie@gc-coatings.com', ville: 'MONTLOUIS SUR LOIRE', codePostal: '37270',
  adresse: '1 rue X', telephone: '+33 2 47 45 05 84', mobile: '', tva: '', estSociete: true, societeMere: '', contrat: '', ...p,
});
const f = (p: Partial<Fournisseur>): Fournisseur => ({
  id: 'f1', nom: '', email: '', telephone: '', adresse: '', ville: '', codePostal: '', societe: '', francoPort: 0, coutTransport: 0, delaiReglement: '', dateCreation: '', ...p,
});

describe('fournisseurDepuisPartenaire', () => {
  it('recopie la fiche Odoo, conditions commerciales à zéro, id Odoo dans les notes', () => {
    const { fournisseur, existant } = fournisseurDepuisPartenaire(partenaire(), [], () => 'neuf');
    expect(existant).toBe(false);
    expect(fournisseur).toMatchObject({ id: 'neuf', societe: 'CHANET PEINTURES', nom: '', codePostal: '37270', telephone: '+33 2 47 45 05 84', francoPort: 0 });
    expect(fournisseur.notes).toContain('partenaire #42');
  });

  it('un contact rattaché : sa société mère, son nom en contact', () => {
    const { fournisseur } = fournisseurDepuisPartenaire(partenaire({ nom: 'Aurélie BIENVAULT', estSociete: false, societeMere: 'CHANET PEINTURES' }), [], () => 'neuf');
    expect(fournisseur.societe).toBe('CHANET PEINTURES');
    expect(fournisseur.nom).toBe('Aurélie BIENVAULT');
  });

  it('réutilise le fournisseur déjà présent (courriel ou raison sociale)', () => {
    expect(fournisseurDepuisPartenaire(partenaire(), [f({ societe: 'chanet peintures ' })], () => 'neuf')).toMatchObject({ existant: true, fournisseur: { id: 'f1' } });
    expect(fournisseurDepuisPartenaire(partenaire(), [f({ id: 'f2', societe: 'Autre', email: 'SAISIE@gc-coatings.com' })], () => 'neuf').fournisseur.id).toBe('f2');
  });
});

const client = (p: Partial<Client>): Client => ({
  id: 'c1', nom: '', email: '', telephone: '', adresse: '', ville: '', codePostal: '', dateCreation: '', adressesLivraison: [], ...p,
});

describe('motsDistinctifs', () => {
  it("retire l'apostrophe, la forme juridique et le métier commun", () => {
    expect(motsDistinctifs("REFLEX' SIGNALISATION SARL")).toEqual(['REFLEX']);
    expect(motsDistinctifs('Société Côte d’Opale')).toEqual(['Côte', 'Opale']);
  });
});

describe('clientsPourFournisseur', () => {
  const clients = [
    client({ id: 'a', societe: 'REFLEX SIGNALISATION', email: 'contact@reflex-signa.fr' }),
    client({ id: 'b', societe: 'AXIMUM SIGNALISATION' }),
    client({ id: 'c', societe: 'Réflex Route', nom: 'Jean MARTIN' }),
  ];
  it('propose les clients qui portent un mot distinctif, jamais sur « signalisation »', () => {
    const r = clientsPourFournisseur("REFLEX' SIGNALISATION", clients);
    expect(r.map(c => c.client.id).sort()).toEqual(['a', 'c']);
    expect(r[0].mots).toEqual(['reflex']);
  });
  it('rien quand le nom ne porte que des mots communs', () => {
    expect(clientsPourFournisseur('SIGNALISATION SAS', clients)).toEqual([]);
  });
});

describe('fournisseurDepuisClient', () => {
  const c = client({ id: 'a', societe: 'REFLEX SIGNALISATION', nom: 'REFLEX SIGNALISATION', email: 'contact@reflex.fr', telephone: '01 02', adresse: '1 rue A', ville: 'LYON', codePostal: '69001', tvaIntra: 'FR12', siret: '123' });
  it('recopie les coordonnées du client, conditions à zéro, TVA et SIRET en note', () => {
    const { fournisseur, existant } = fournisseurDepuisClient(c, [], () => 'neuf');
    expect(existant).toBe(false);
    expect(fournisseur).toMatchObject({ id: 'neuf', societe: 'REFLEX SIGNALISATION', nom: '', email: 'contact@reflex.fr', ville: 'LYON', codePostal: '69001', francoPort: 0, delaiReglement: '' });
    expect(fournisseur.notes).toContain('également client');
    expect(fournisseur.notes).toContain('TVA FR12');
  });
  it('réutilise le fournisseur déjà présent', () => {
    expect(fournisseurDepuisClient(c, [f({ id: 'f9', societe: 'Reflex Signalisation' })], () => 'neuf')).toMatchObject({ existant: true, fournisseur: { id: 'f9' } });
  });
});

describe('chercherPartenairesOdooParMots', () => {
  beforeEach(() => invoke.mockReset());
  it("cherche sans l'apostrophe, puis mot distinctif par mot distinctif", async () => {
    invoke.mockImplementation(async (_f: string, o?: { body: { rechercheClient: string } }) => ({
      data: { partenaires: o?.body.rechercheClient === 'REFLEX' ? [partenaire({ id: 7, nom: 'REFLEX' })] : [] },
      error: null,
    }));
    const r = await chercherPartenairesOdooParMots("REFLEX' SIGNALISATION");
    expect(invoke.mock.calls.map(a => a[1].body.rechercheClient)).toEqual(['REFLEX SIGNALISATION', 'REFLEX']);
    expect(r.partenaires.map(p => p.id)).toEqual([7]);
    expect(r.motsRetenus).toEqual(['REFLEX']);
  });
  it('le nom entier trouvé : pas de recherche approchante', async () => {
    invoke.mockResolvedValue({ data: { partenaires: [partenaire()] }, error: null });
    const r = await chercherPartenairesOdooParMots('CHANET PEINTURES');
    expect(invoke).toHaveBeenCalledTimes(1);
    expect(r.motsRetenus).toBeUndefined();
  });
});
