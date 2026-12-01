"""Étiquettes des petits kits SNLC (SNLC-025, SNLC-05, SNLC-1), tirées de
l'étiquette SNLC_1.pdf (WeasyPrint) : on retire le texte qui dépend du kit et
on le réécrit, même police DejaVu, même ligne de base, même centrage. Cadre,
tableau, case rouge, pictogramme et mentions de danger restent ceux du modèle.

Règles reprises des étiquettes existantes / de SNLC_etiquettes.xlsx :
- kit = 2 m² par kg de résine (2,5 kg → 5 m²) ;
- charge SNL Concrete = 0,504 × résine ;
- Catalyst C2 = % × résine, arrondi par défaut au gramme (FLOOR du
  classeur) ; dès que cet arrondi retire PLUS DE 5 % de la dose, elle
  s'écrit au dixième de gramme (règle du 01/12/2026) — 12,75 g ne devient
  pas 12 g ;
- pigments = 10 % de la résine (règle du 01/12/2026 : les 0,2 kg pour
  2,5 kg de l'ancienne SNLC_1, soit 8 %, étaient une erreur) ;
- poids du kit = résine + charge + pigments, 2 décimales.
"""
import sys
from decimal import Decimal, ROUND_FLOOR
from pathlib import Path
import fitz
import matplotlib

MODELE, SORTIE = Path(sys.argv[1]), Path(sys.argv[2])
TTF = Path(matplotlib.__file__).parent / 'mpl-data' / 'fonts' / 'ttf'
POLICES = {'B': TTF / 'DejaVuSans-Bold.ttf', 'BO': TTF / 'DejaVuSans-BoldOblique.ttf', 'R': TTF / 'DejaVuSans.ttf'}
FONTES = {k: fitz.Font(fontfile=str(v)) for k, v in POLICES.items()}
ROUGE, NOIR, BLANC = (0.7529, 0, 0), (0, 0, 0), (1, 1, 1)
CENTRE, CENTRE_COL3, LARGEUR = 134.65, 211.915, 243.0
NBSP = ' '

TEMPERATURES = [Decimal(x) for x in ('0.01', '0.01', '0.012', '0.015', '0.018', '0.0225', '0.0255', '0.03', '0.04')]
LIGNES_TABLE = [83.24, 95.14, 107.03, 118.93, 130.83, 142.72, 154.62, 166.52, 178.41]

KITS = [  # nom du fichier, résine (kg)
    ('SNLC-025', Decimal('0.25')),
    ('SNLC-05', Decimal('0.5')),
    ('SNLC-1', Decimal('1')),
    ('SNLC_1', Decimal('2.5')),  # SNLC1 1,26 kg : refaite à 10 % de pigments
]
# Le modèle est la SNLC_1 d'origine (WeasyPrint) : la passer en premier
# argument depuis une copie, la SNLC_1 du dossier étant elle-même refaite.


def fr(x: Decimal, dec: int | None = None) -> str:
    s = f'{x:.{dec}f}' if dec is not None else format(x.normalize(), 'f')
    return s.replace('.', ',')


def grammes(pct: Decimal, resine: Decimal) -> str:
    g = pct * resine * 1000
    entier = g.to_integral_value(ROUND_FLOOR)
    if (g - entier) / g <= Decimal('0.05'):
        return fr(entier) + ' g'
    precis = (g * 10).to_integral_value(ROUND_FLOOR) / 10
    return fr(precis.normalize()) + ' g'


def largeur(segments, taille):
    return sum(FONTES[f].text_length(t, taille) for t, f, _ in segments)


def couper(segments, taille):
    """Retour à la ligne au mot, comme le navigateur, sur des segments colorés."""
    mots = []  # (texte, police, couleur) avec l'espace qui précède
    for t, f, c in segments:
        for i, m in enumerate(t.split(' ')):
            if i and mots:
                mots.append((' ', f, c))
            if m:
                mots.append((m, f, c))
    lignes, cour = [], []
    for m in mots:
        essai = cour + [m]
        if m[0] != ' ' and cour and largeur(essai, taille) > LARGEUR:
            while cour and cour[-1][0] == ' ':
                cour.pop()
            lignes.append(cour)
            cour = [m]
        elif not (m[0] == ' ' and not cour):
            cour = essai
    lignes.append(cour)
    return lignes


def ecrire(page, segments, y, taille, centre):
    x = centre - largeur(segments, taille) / 2
    for t, f, c in segments:
        page.insert_text((x, y), t, fontname=f, fontsize=taille, color=c)
        x += FONTES[f].text_length(t, taille)


def etiquette(code, resine):
    charge = resine * Decimal('0.504')
    pigment = resine * Decimal('0.1')
    surface = resine * 2
    total = resine + charge + pigment

    doc = fitz.open(MODELE)
    page = doc[0]
    for r in [(11, 11, 258.5, 46.3), (166, 65.5, 258.3, 74), (166, 75.5, 258.3, 181.3), (11, 183, 258.5, 204.6)]:
        page.add_redact_annot(fitz.Rect(*r), fill=False, cross_out=False)
    page.apply_redactions(images=fitz.PDF_REDACT_IMAGE_NONE,
                          graphics=fitz.PDF_REDACT_LINE_ART_NONE,
                          text=fitz.PDF_REDACT_TEXT_REMOVE)
    for nom, fichier in POLICES.items():
        page.insert_font(fontname=nom, fontfile=str(fichier))

    titre = [('Flowfast', 'BO', ROUGE), (f' 319 Concrete (SNLC {fr(charge)} kg) (B)', 'BO', NOIR)]
    if largeur(titre, 10) > LARGEUR:
        raise SystemExit(f'{code} : titre trop long')
    ecrire(page, titre, 21.64, 10, CENTRE)

    entete = couper([(f'Kit {fr(surface)} m² (', 'B', NOIR), (f'{fr(charge)} kg', 'B', ROUGE),
                     (f' SNL Concrete / {fr(resine)} kg Flowfast 319 Unp.)', 'B', NOIR)], 8.3)
    if len(entete) != 2:
        raise SystemExit(f'{code} : en-tête sur {len(entete)} lignes')
    for ligne, y in zip(entete, (32.45, 42.11)):
        ecrire(page, ligne, y, 8.3, CENTRE)

    ecrire(page, [(f'{fr(resine)} kg de résine', 'B', NOIR)], 71.49, 7.0, CENTRE_COL3)
    for i, (pct, y) in enumerate(zip(TEMPERATURES, LIGNES_TABLE)):
        if i == 0:
            ecrire(page, [(grammes(pct, resine) + ' minimum', 'B', BLANC)], y, 7.6, CENTRE_COL3)
        else:
            ecrire(page, [(grammes(pct, resine), 'R', NOIR)], y, 7.6, CENTRE_COL3)

    # Les chiffres à trois décimales allongent la composition : elle doit
    # tenir sur les deux lignes du cadre, quitte à réduire un peu le corps.
    texte_kit = (f'kit ≈ {fr(total, 2)} kg{NBSP}: (a) {fr(resine)} kg Flowfast 319 Unpigmented'
                 f' + (B) {fr(charge)} kg SNL Concrete + (c) {fr(pigment)} kg Pigments*')
    for corps in (8.0, 7.8, 7.6, 7.4, 7.2):
        kit = couper([(texte_kit, 'B', NOIR)], corps)
        if len(kit) == 2:
            break
    else:
        raise SystemExit(f'{code} : composition sur {len(kit)} lignes')
    for ligne, y in zip(kit, (193.0, 202.32)):
        ecrire(page, ligne, y, corps, CENTRE)
    if corps != 8.0:
        print(f'  {code} : composition en corps {corps} au lieu de 8')

    sortie = SORTIE / f'{code}.pdf'
    doc.subset_fonts()  # sans quoi les trois DejaVu entières font 1,2 Mo
    doc.save(sortie, garbage=4, deflate=True)
    doc[0].get_pixmap(dpi=200).save(SORTIE / f'{code}.png')
    print(sortie, [s for s in page.get_text().splitlines()[:5]])


# contrôle : la police donne bien les largeurs du modèle
assert abs(FONTES['BO'].text_length('Flowfast 319 Concrete (SNLC 1,26 kg) (B)', 10) - (251.72 - 17.57)) < 0.3
for code, resine in KITS:
    etiquette(code, resine)
