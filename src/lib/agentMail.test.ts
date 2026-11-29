import { describe, it, expect } from 'vitest';
import {
  corpsUtile, lireTri, clientDuMail, numerosDevisCites, invitationTri,
  enteteEml, decoderMotsEncodes, dateDuNom, estFichierMail, pieceJointeUtile,
  mailTransfere, dateEnFrancais, emlSynthetique, corpsEtFil,
  triSansModele, motsCherches, texteCherchable, contientTousLesMots, optionsDeFiltre, cleDeFiltre,
  corrigerTriFournisseur, estAdresseFournisseur, montantDuMail, commandeSelonOdoo, type TriMail,
} from './agentMail';
import { decouperFil, coupeSignatures } from './chiffrage';

describe('recherche dans la liste', () => {
  const texte = texteCherchable(['TR: Demande de peinture', 'Blondel Aérologistique', null, undefined, 'Chantier à Méaulte', 'DEV-2026-165']);

  it('ignore la casse et les accents, des deux côtés', () => {
    expect(contientTousLesMots(texte, motsCherches('MEAULTE'))).toBe(true);
    expect(contientTousLesMots(texte, motsCherches('méaulte'))).toBe(true);
  });
  it('exige tous les mots, dans n\'importe quel ordre et n\'importe quel champ', () => {
    expect(contientTousLesMots(texte, motsCherches('meaulte  blondel'))).toBe(true);
    expect(contientTousLesMots(texte, motsCherches('blondel lille'))).toBe(false);
  });
  it('trouve un morceau de numéro de devis', () => {
    expect(contientTousLesMots(texte, motsCherches('2026-165'))).toBe(true);
  });
  it('ne trouve pas un mot au milieu d\'un autre : « top » n\'est pas Christophe', () => {
    const mail = texteCherchable(['VECTEUR du 28/10', 'Christophe VERNOCHET', 'marchés de signalisation']);
    expect(contientTousLesMots(mail, motsCherches('top signalisation'))).toBe(false);
  });
  it('accepte l\'abréviation écrite dans le mail : TOP SIGNA', () => {
    const mail = texteCherchable(['AF040974 TOP SIGNA']);
    expect(contientTousLesMots(mail, motsCherches('top signalisation'))).toBe(true);
    expect(contientTousLesMots(mail, motsCherches('040974'))).toBe(true);
  });
  it('trouve le début d\'un mot', () => {
    expect(contientTousLesMots(texteCherchable(['Top Signalisation']), motsCherches('signal'))).toBe(true);
  });
  it('trouve deux mots collés dans une adresse', () => {
    const mail = texteCherchable(['contact@topsignalisation.fr']);
    expect(contientTousLesMots(mail, motsCherches('top signalisation'))).toBe(true);
    expect(contientTousLesMots(mail, motsCherches('top lille'))).toBe(false);
  });
  it('une saisie blanche ne donne aucun mot', () => {
    expect(motsCherches('   ')).toEqual([]);
  });
});

describe('listes de filtres', () => {
  it('regroupe une même valeur écrite autrement, et compte', () => {
    expect(optionsDeFiltre(['Méaulte', ' MEAULTE ', 'Lille'])).toEqual([
      { cle: 'lille', label: 'Lille', nombre: 1 },
      { cle: 'meaulte', label: 'Méaulte', nombre: 2 },
    ]);
  });
  it('une valeur absente ou blanche ne donne pas d\'entrée', () => {
    expect(optionsDeFiltre([undefined, '', '  '])).toEqual([]);
  });
  it('la clé d\'une ligne est celle de son option', () => {
    expect(cleDeFiltre('  Méaulte')).toBe(optionsDeFiltre(['Méaulte'])[0].cle);
  });
});

describe('corpsUtile', () => {
  it("coupe l'historique cité d'un fil", () => {
    const c = 'Bonjour,\nMerci de chiffrer 10 AB4.\n\nDe : Jean <j@x.fr>\nEnvoyé : lundi\nAncien message';
    expect(corpsUtile(c)).toBe('Bonjour,\nMerci de chiffrer 10 AB4.');
  });
  it('retire les lignes citées par >', () => {
    expect(corpsUtile('Ok pour moi\n> ancien texte')).toBe('Ok pour moi');
  });
  it('borne la longueur', () => {
    expect(corpsUtile('a'.repeat(5000), 100)).toHaveLength(100);
  });
});

describe('lireTri', () => {
  it('range la réponse par identifiant et normalise', () => {
    const t = lireTri('```json\n[{"id":"a","categorie":"demande_devis","confiance":"87.4","resume":" Prix AB4 ","demandes":["10 AB4",""]},{"id":"b","categorie":"spam"}]\n```', ['a', 'b']);
    expect(t.get('a')).toMatchObject({ categorie: 'demande_devis', confiance: 87, resume: 'Prix AB4', demandes: ['10 AB4'] });
    expect(t.get('b')?.categorie).toBe('autre');
  });
  it("ignore un identifiant inconnu et ne devine pas l'absent", () => {
    const t = lireTri('[{"id":"z","categorie":"commande"}]', ['a']);
    expect(t.size).toBe(0);
  });
  it('rend une table vide sur une réponse illisible', () => {
    expect(lireTri('pas de json', ['a']).size).toBe(0);
  });
});

describe('clientDuMail', () => {
  const clients = [
    { id: '1', nom: 'Reflex', email: 'contact@reflex-signalisation.fr', contacts: [{ nom: 'BARAILLER', prenom: 'Thierry', email: 'thierry@reflex-signalisation.fr' }] },
    { id: '2', nom: 'Empreinte', email: 'martialmarliere@empreintesignalisation.fr' },
    { id: '3', nom: 'Particulier', email: 'jean.dupont@gmail.com' },
    { id: '4', nom: 'Agilis A', email: 'a@agilis.net' },
    { id: '5', nom: 'Agilis B', email: 'b@agilis.net' },
  ];
  it("retient l'adresse exacte d'un contact", () => {
    expect(clientDuMail('Thierry@reflex-signalisation.fr', '', clients)).toMatchObject({ comment: 'adresse', client: { id: '1' } });
  });
  it('retrouve la personne sous une autre adresse', () => {
    expect(clientDuMail('martialmarliere@gorez.fr', '', clients)).toMatchObject({ comment: 'personne', client: { id: '2' } });
  });
  it('retient un domaine unique', () => {
    expect(clientDuMail('compta@reflex-signalisation.fr', '', clients)).toMatchObject({ comment: 'domaine', client: { id: '1' } });
  });
  it('un domaine partagé par plusieurs fiches ne tranche pas', () => {
    const r = clientDuMail('c@agilis.net', '', clients);
    expect(r.client).toBeUndefined();
    expect(r.comment).toBe('plusieurs');
  });
  it('une messagerie grand public ne désigne personne', () => {
    expect(clientDuMail('paul.martin@gmail.com', '', clients).comment).toBe('inconnu');
  });
});

describe('numerosDevisCites', () => {
  it('reconnaît les numéros MonCRM', () => {
    expect(numerosDevisCites('RE: devis DEV-2026-112 et dev 2026 045')).toEqual(['DEV-2026-112', 'DEV-2026-045']);
  });
});

describe('invitationTri', () => {
  it("porte l'identifiant, l'expéditeur et les pièces jointes", () => {
    const c = invitationTri([{ id: 'm1', sujet: 'Demande de prix', deNom: 'Jean', deEmail: 'j@x.fr', corps: 'Bonjour', piecesJointes: ['DCE.pdf'] }]);
    const texte = JSON.stringify(c.contents);
    expect(texte).toContain('id: m1');
    expect(texte).toContain('DCE.pdf');
  });
});

describe('enteteEml', () => {
  it('lit objet encodé, expéditeur et date', () => {
    const brut = 'From: =?utf-8?Q?Jos=C3=A9_Martin?= <J.Martin@Reflex-Signalisation.fr>\r\n'
      + 'Subject: =?utf-8?B?RGVtYW5kZSBkZSBwcml4?=\r\n =?utf-8?B?IHBhbm5lYXV4?=\r\n'
      + 'Date: Mon, 12 Oct 2026 09:42:00 +0200\r\n\r\nBonjour';
    const e = enteteEml(brut);
    expect(e).toMatchObject({ sujet: 'Demande de prix panneaux', deNom: 'José Martin', deEmail: 'j.martin@reflex-signalisation.fr' });
    expect(e.date).toBe('2026-10-12T07:42:00.000Z');
  });
  it('accepte une adresse seule', () => {
    expect(enteteEml('From: a@b.fr\nSubject: Test\n\ncorps')).toMatchObject({ deNom: '', deEmail: 'a@b.fr', sujet: 'Test' });
  });
  it('décode le Q-encodage latin-1', () => {
    expect(decoderMotsEncodes('=?iso-8859-1?Q?R=E9sine?=')).toBe('Résine');
  });
});

describe('fichiers de mail', () => {
  it('lit la date posée par la macro', () => {
    expect(new Date(dateDuNom('20261013-0942 - Demande.msg')!).getHours()).toBe(9);
    expect(dateDuNom('Demande.msg')).toBeUndefined();
  });
  it('reconnaît .msg et .eml', () => {
    expect(estFichierMail('a.MSG')).toBe(true);
    expect(estFichierMail('a.pdf')).toBe(false);
  });
  it('écarte les images de signature', () => {
    expect(pieceJointeUtile('image001.png')).toBe(false);
    expect(pieceJointeUtile('Plan chantier.pdf')).toBe(true);
  });
});

describe('mailTransfere', () => {
  it("retrouve l'expéditeur d'origine d'un transfert Outlook mobile", () => {
    const texte = [
      'A chiffrer pour lundi',
      '',
      'Obtenir Outlook pour Android<https://aka.ms/AAb9ysg>',
      '________________________________',
      'De : Yahia ARBANE <yarbane@applic-sol.fr>',
      'Envoyé : vendredi 9 octobre 2026 11:14',
      'À : François MOUHOT <f.mouhot@isosign.fr>',
      'Objet : Demande de prix panneaux',
      '',
      'Bonjour,',
      'Merci de chiffrer 10 AB4.',
    ].join('\n');
    const m = mailTransfere(texte, 'TR: Demande de prix panneaux');
    expect(m).toMatchObject({
      transfere: true, deNom: 'Yahia ARBANE', deEmail: 'yarbane@applic-sol.fr',
      sujet: 'Demande de prix panneaux', note: 'A chiffrer pour lundi',
      corps: 'Bonjour,\nMerci de chiffrer 10 AB4.',
    });
    expect(new Date(m.date!).getDate()).toBe(9);
  });
  it('lit le format anglais et mailto', () => {
    const m = mailTransfere('From: Jean Dupont [mailto:jd@x.fr]\nSent: Friday, October 9, 2026 11:14 AM\nSubject: Prix\n\nCorps', 'FW: Prix');
    expect(m).toMatchObject({ deEmail: 'jd@x.fr', deNom: 'Jean Dupont', sujet: 'Prix', corps: 'Corps' });
  });
  it("ne prend pas une phrase « De : » pour un en-tête", () => {
    const m = mailTransfere('De : 10 à 20 panneaux selon le budget\n\nMerci', 'TR: Demande');
    expect(m.transfere).toBe(false);
    expect(m.sujet).toBe('Demande');
  });
});

describe('dateEnFrancais', () => {
  it('lit les formes abrégées', () => {
    const d = new Date(dateEnFrancais('ven. 9 oct. 2026 à 11:14')!);
    expect([d.getMonth(), d.getDate(), d.getHours(), d.getMinutes()]).toEqual([9, 9, 11, 14]);
  });
});

describe('emlSynthetique', () => {
  it("porte l'expéditeur, l'objet et les pièces", () => {
    const eml = emlSynthetique({
      deNom: 'Yahia ARBANE', deEmail: 'yarbane@applic-sol.fr', sujet: 'Demande de prix',
      texte: 'Bonjour', pieces: [{ nom: 'plan.pdf', type: 'application/pdf', octets: new Uint8Array([37, 80, 68, 70]) }],
    });
    expect(enteteEml(eml)).toMatchObject({ deEmail: 'yarbane@applic-sol.fr', sujet: 'Demande de prix' });
    expect(eml).toContain('filename="plan.pdf"');
    expect(eml).toContain('JVBERg==');
  });
});

describe('le fil des échanges précédents', () => {
  const fil = [
    'Bonjour François,',
    'Peux-tu chiffrer la demande ci-dessous ?',
    'Cordialement',
    'Emmanuelle DIEVAL',
    'Tél. 06 12 34 56 78',
    '',
    'De : Yahia ARBANE <yarbane@applic-sol.fr>',
    'Envoyé : vendredi 9 octobre 2026 11:14',
    'À : Emmanuelle DIEVAL <e.dieval@isosign.fr>',
    'Objet : Panneaux dynamiques',
    '',
    'Bonjour,',
    'Merci de nous chiffrer 12 panneaux AB4 700 et 6 supports 80x40 de 3 m.',
    'Cordialement',
    'Yahia ARBANE',
    '77550 LIMOGES-FOURCHES',
  ].join('\n');

  it('decouperFil sépare le dernier message du précédent', () => {
    const m = decouperFil(fil);
    expect(m).toHaveLength(2);
    expect(m[1]).toMatch(/^De : Yahia ARBANE/);
  });
  it('coupeSignatures garde les produits du message précédent, sans les signatures', () => {
    const t = coupeSignatures(fil);
    expect(t).toContain('12 panneaux AB4 700');
    expect(t).toContain('--- Message précédent ---');
    expect(t).not.toContain('06 12 34 56 78');
    expect(t).not.toContain('77550');
  });
  it("l'invitation au tri porte les échanges précédents", () => {
    const lignes = corpsEtFil(fil);
    expect(lignes.join('\n')).toContain('Échanges précédents :');
    expect(lignes.join('\n')).toContain('6 supports 80x40');
  });
  it('les marques de citation « > » sont retirées', () => {
    const m = decouperFil('Ok\n\nLe 9 oct. 2026 à 11:14, Jean <j@x.fr> a écrit :\n> 10 AB4\n> merci');
    expect(m[1]).toContain('10 AB4\nmerci');
  });
});

describe('triSansModele', () => {
  it('classe un robot sans appeler le modèle', () => {
    expect(triSansModele({ id: 'a', deEmail: 'no-reply@linkedin.com' })?.categorie).toBe('autre');
    expect(triSansModele({ id: 'a', deEmail: 'notifications@odoo.com' })?.categorie).toBe('autre');
    expect(triSansModele({ id: 'a', deEmail: 'MAILER-DAEMON@isosign.fr' })?.categorie).toBe('autre');
  });

  it('laisse au modèle tout ce qui peut être une personne', () => {
    expect(triSansModele({ id: 'a', deEmail: 'thomas.lemiere@signal-eco.fr' })).toBeNull();
    expect(triSansModele({ id: 'a', deEmail: 'noreyna@client.fr' })).toBeNull();
    expect(triSansModele({ id: 'a', deEmail: '' })).toBeNull();
  });
});

describe('devis REÇU d\'un fournisseur', () => {
  const tri = (categorie: TriMail['categorie']): TriMail => ({ id: 'a', categorie, confiance: 90, resume: '', demandes: [] });
  const fournisseurs = [{ email: 'commercial@afc-communication.fr' }, { email: '' }];
  const clients = [{ id: 'c', nom: 'Top', email: 'contact@topsignalisation.fr', contacts: [] }] as never[];

  it('« Devis DV5308 pour ISOSIGN » n\'est pas une demande de devis (AFC, 26/11)', () => {
    const m = { sujet: 'AFC Communication - Devis DV5308 pour ISOSIGN | 26-11-26 Pochoirs alu Viteo', deEmail: 'd.giffard@inconnu.fr' };
    expect(corrigerTriFournisseur(tri('demande_devis'), m, [], [])?.categorie).toBe('devis_fournisseur');
    expect(corrigerTriFournisseur(tri('autre'), m, [], [])?.categorie).toBe('devis_fournisseur');
  });
  it('une demande adressée à ISOSIGN reste une demande', () => {
    const m = { sujet: 'Demande de devis pour ISOSIGN', deEmail: 'x@client.fr' };
    expect(corrigerTriFournisseur(tri('demande_devis'), m, [], [])?.categorie).toBe('demande_devis');
  });
  it('l\'adresse ou le domaine d\'une fiche fournisseur suffit, pas s\'il est aussi client', () => {
    const m = { sujet: 'Votre offre', deEmail: 'david.giffard@afc-communication.fr' };
    expect(corrigerTriFournisseur(tri('demande_devis'), m, fournisseurs, clients)?.categorie).toBe('devis_fournisseur');
    expect(estAdresseFournisseur('x@topsignalisation.fr', [{ email: 'achat@topsignalisation.fr' }], clients)).toBe(false);
    expect(estAdresseFournisseur('x@gmail.com', [{ email: 'y@gmail.com' }], [])).toBe(false);
  });
  it('ne touche ni une suite de devis, ni une commande, ni un mail sans tri', () => {
    const m = { sujet: 'Devis DV1 pour ISOSIGN', deEmail: 'a@b.fr' };
    expect(corrigerTriFournisseur(tri('commande'), m, [], [])?.categorie).toBe('commande');
    expect(corrigerTriFournisseur(tri('suite_devis'), m, [], [])?.categorie).toBe('suite_devis');
    expect(corrigerTriFournisseur(undefined, m, [], [])).toBeUndefined();
  });
  it('le modèle peut la rendre lui-même', () => {
    expect(lireTri('[{"id":"a","categorie":"devis_fournisseur"}]', ['a']).get('a')?.categorie).toBe('devis_fournisseur');
  });
});

describe('montantDuMail — le montant sous le numéro', () => {
  it('« AF042909 / 226,48 € » : le total écrit par Odoo', () => {
    expect(montantDuMail('AF042909\r\n226,48 €\r\n\r\nBonjour Cyril,', 'AF042909')).toBe(226.48);
  });
  it('les milliers espacés ou pointés', () => {
    expect(montantDuMail('Ref P30217\n1 776,65 €', 'P30217')).toBe(1776.65);
    expect(montantDuMail('AF041500\n12.474,86 €', 'AF041500')).toBe(12474.86);
  });
  it('rien si le montant est loin du numéro, ou absent', () => {
    expect(montantDuMail(`AF042909 ${'x'.repeat(60)} 226,48 €`, 'AF042909')).toBeUndefined();
    expect(montantDuMail('Votre commande AF042909 est partie.', 'AF042909')).toBeUndefined();
    expect(montantDuMail('226,48 €', 'AF042909')).toBeUndefined();
  });
});

describe('corrigerTriFournisseur — la commande d’achat P…', () => {
  const tri = (categorie: TriMail['categorie']): TriMail => ({ id: 'x', categorie, confiance: 90, resume: '', demandes: [] });
  const interne = 'e.dieval@isosign.fr';
  it('« ISOSIGN SAS (MS) Commande (Ref P30217) » sort des commandes clients', () => {
    const m = { sujet: 'ISOSIGN SAS (MS) Commande (Ref P30217)', deEmail: interne, corps: '' };
    expect(corrigerTriFournisseur(tri('commande'), m, [], [])?.categorie).toBe('commande_achat');
    expect(corrigerTriFournisseur(tri('autre'), m, [], [])?.categorie).toBe('commande_achat');
  });
  it('l’accusé d’Odoo « Commande (Ref AF041081) » classé « autre » passe en commande client', () => {
    const m = { sujet: 'ISOSIGN SAS (MS) Commande (Ref AF041081) CDF 02111492 (Chantier 24 Butée de parking 900 mm N&J)', deEmail: interne, corps: '' };
    expect(corrigerTriFournisseur(tri('autre'), m, [], [])?.categorie).toBe('commande');
    expect(corrigerTriFournisseur(tri('suite_devis'), m, [], [])?.categorie).toBe('commande');
    expect(corrigerTriFournisseur(tri('demande_devis'), m, [], [])?.categorie).toBe('demande_devis');
    /* Le mot ACHAT devant un P… reste prioritaire. */
    expect(corrigerTriFournisseur(tri('autre'), { ...m, sujet: 'ACHAT P29317 Commande (Ref AF041081)' }, [], [])?.categorie).toBe('commande_achat');
  });
  it('« TR: AFC Communication - Devis DV5261 pour Emmanuelle DIEVAL » : devis fournisseur, jugé sur l’expéditeur d’origine', () => {
    const corps = [
      'Pour info', '',
      'De : Damien GIFFARD <d.giffard@afc-communication.fr>',
      'Envoyé : mardi 4 novembre 2026 14:10',
      'À : Emmanuelle DIEVAL <e.dieval@isosign.fr>',
      'Objet : AFC Communication - Devis DV5261 pour Emmanuelle DIEVAL | Prefa B52',
      '', 'Bonjour, veuillez trouver notre devis.',
    ].join('\n');
    const m = { sujet: 'TR: AFC Communication - Devis DV5261 pour Emmanuelle DIEVAL | Prefa B52', deEmail: 'e.dieval@isosign.fr', corps };
    const afc = [{ email: 'd.giffard@afc-communication.fr' }];
    expect(corrigerTriFournisseur(tri('autre'), m, afc, [])?.categorie).toBe('devis_fournisseur');
    expect(corrigerTriFournisseur(tri('demande_devis'), m, afc, [])?.categorie).toBe('devis_fournisseur');
    /* Sans fiche fournisseur pour l'expéditeur d'origine : rien. */
    expect(corrigerTriFournisseur(tri('autre'), m, [], [])?.categorie).toBe('autre');
    /* L'adresse du collègue seule ne fait pas un fournisseur. */
    expect(corrigerTriFournisseur(tri('autre'), { ...m, corps: 'Pour info' }, afc, [])?.categorie).toBe('autre');
  });
  it('« (Ref AF041868) » + « accusé de réception de commande » envoyé par une assistante : commande client', () => {
    const m = {
      sujet: 'ISOSIGN SAS (MS) (Ref AF041868) (Chantier CD9508 / MONTHERME)',
      deEmail: 'l.soltysiak@isosign.fr',
      corps: 'Bonjour,\nVeuillez trouver ci-joint votre accusé de réception de commande AF041868 et les BAT à valider.',
    };
    expect(corrigerTriFournisseur(tri('autre'), m, [], [])?.categorie).toBe('commande');
    /* Le même texte venu de l'extérieur, ou sans AF… dans l'objet : rien. */
    expect(corrigerTriFournisseur(tri('autre'), { ...m, deEmail: 'adv@fournisseur.fr' }, [], [])?.categorie).toBe('autre');
    expect(corrigerTriFournisseur(tri('autre'), { ...m, sujet: 'Votre commande' }, [], [])?.categorie).toBe('autre');
  });
  it('« ISOSIGN SAS (MS) (Ref AF041868) » : commande client si Odoo dit commande confirmée', () => {
    const t = tri('autre');
    const sujet = 'ISOSIGN SAS (MS) (Ref AF041868) (Chantier CD9508 / MONTHERME)';
    expect(commandeSelonOdoo(t, sujet, () => 'sale')?.categorie).toBe('commande');
    expect(commandeSelonOdoo(t, sujet, () => 'done')?.categorie).toBe('commande');
    expect(commandeSelonOdoo(t, sujet, () => 'sent')?.categorie).toBe('autre');
    expect(commandeSelonOdoo(t, sujet, () => undefined)?.categorie).toBe('autre');
    expect(commandeSelonOdoo(tri('demande_devis'), sujet, () => 'sale')?.categorie).toBe('demande_devis');
    expect(commandeSelonOdoo(t, 'Point chantier AF041868', () => 'sale')?.categorie).toBe('autre');
  });
  it('l’accusé de réception AF… reste une commande client', () => {
    const m = { sujet: 'ISOSIGN SAS (MS) Commande (Ref AF042909) (Chantier BCF28837 - Partie 2)', deEmail: interne, corps: '' };
    expect(corrigerTriFournisseur(tri('commande'), m, [], [])?.categorie).toBe('commande');
  });
  it('« Re: ACHAT P29317- AF041510 » : le mot ACHAT devant le P… tranche, même venant d’une fiche client', () => {
    const m = { sujet: 'Re: ACHAT P29317- AF041510', deEmail: 'contact.qrm@gmail.com', corps: '' };
    const qrm = [{ email: 'contact.qrm@gmail.com' } as never];
    expect(corrigerTriFournisseur(tri('commande'), m, [], qrm)?.categorie).toBe('commande_achat');
    expect(corrigerTriFournisseur(tri('suite_devis'), m, [], qrm)?.categorie).toBe('commande_achat');
    expect(corrigerTriFournisseur(tri('demande_devis'), m, [], qrm)?.categorie).toBe('demande_devis');
  });
  it('sans le mot achat, un mail qui cite les deux, ou un profil P50, n’est pas tranché ici', () => {
    expect(corrigerTriFournisseur(tri('commande'), { sujet: 'Re: P29317- AF041510', deEmail: interne, corps: '' }, [], [])?.categorie).toBe('commande');
    expect(corrigerTriFournisseur(tri('commande'), { sujet: 'Achat de panneaux P50 1000', deEmail: 'a@client.fr', corps: '' }, [], [])?.categorie).toBe('commande');
    expect(corrigerTriFournisseur(tri('commande'), { sujet: 'Commande panneaux P50', deEmail: 'a@client.fr', corps: '' }, [], [])?.categorie).toBe('commande');
  });
  it('dans le corps : seulement pour un mail déjà classé « commande »', () => {
    const m = { sujet: 'Commande', deEmail: interne, corps: 'Veuillez trouver notre commande P30217.' };
    expect(corrigerTriFournisseur(tri('commande'), m, [], [])?.categorie).toBe('commande_achat');
    expect(corrigerTriFournisseur(tri('autre'), m, [], [])?.categorie).toBe('autre');
  });
  it('« Tremco CPG France-Confirmation commande » d’une fiche fournisseur : commande d’achat', () => {
    const m = { sujet: 'Tremco CPG France-Confirmation commande 0700545165', deEmail: 'catherine.lebeau@tremcocpg.com', corps: '' };
    const fournisseurs = [{ email: 'catherine.lebeau@tremcocpg.com' }];
    expect(corrigerTriFournisseur(tri('commande'), m, fournisseurs, [])?.categorie).toBe('commande_achat');
    expect(corrigerTriFournisseur(tri('autre'), m, fournisseurs, [])?.categorie).toBe('commande_achat');
    expect(corrigerTriFournisseur(tri('devis_fournisseur'), m, fournisseurs, [])?.categorie).toBe('commande_achat');
    /* Un même domaine que la fiche suffit. */
    expect(corrigerTriFournisseur(tri('commande'), { ...m, deEmail: 'adv@tremcocpg.com' }, fournisseurs, [])?.categorie).toBe('commande_achat');
  });
  it('sans fiche fournisseur, ou venant d’un client, la commande reste client', () => {
    const m = { sujet: 'Confirmation commande 0700545165', deEmail: 'achat@client.fr', corps: '' };
    expect(corrigerTriFournisseur(tri('commande'), m, [], [])?.categorie).toBe('commande');
    expect(corrigerTriFournisseur(tri('commande'), m, [{ email: 'achat@client.fr' }], [{ email: 'achat@client.fr' } as never])?.categorie).toBe('commande');
  });
  it('un devis de fournisseur sans mot de confirmation reste un devis', () => {
    const m = { sujet: 'Votre devis 4521', deEmail: 'catherine.lebeau@tremcocpg.com', corps: '' };
    expect(corrigerTriFournisseur(tri('devis_fournisseur'), m, [{ email: 'catherine.lebeau@tremcocpg.com' }], [])?.categorie).toBe('devis_fournisseur');
  });
  it('une demande de devis qui cite un P… reste une demande', () => {
    const m = { sujet: 'Demande de prix suite P30217', deEmail: 'a@client.fr', corps: '' };
    expect(corrigerTriFournisseur(tri('demande_devis'), m, [], [])?.categorie).toBe('demande_devis');
  });
});
