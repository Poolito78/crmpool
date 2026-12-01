"""Étiquettes SNLR (charge Flowfast 319 Road) dessinées au modèle visuel des
étiquettes SNLC (SNLC_1.pdf, WeasyPrint) : même page 95 × 116 mm, même
cadre, mêmes filets, bandes grises, case rouge du minimum, polices DejaVu,
pictogramme et mentions de danger. Le CONTENU est celui des étiquettes SNLR
(classeur ETIQUETTE SNLR.xlsx et PDF SNLR AD / SNLR T) — rien n'y est ajouté :
ni surface de kit, ni note RAL (règle du 01/12/2026).

Le tableau garde la ligne « < 0°C + 404 Accelerator » des SNLR, sur deux
lignes dans sa case : le cadre s'allonge d'autant.

Usage : python etiquettes_snlr.py <SNLC_1.pdf d'origine> <dossier de sortie>
"""
import sys
from decimal import Decimal, ROUND_FLOOR, ROUND_HALF_UP
from pathlib import Path
import fitz
import matplotlib

MODELE, SORTIE = Path(sys.argv[1]), Path(sys.argv[2])
TTF = Path(matplotlib.__file__).parent / 'mpl-data' / 'fonts' / 'ttf'
POLICES = {'B': TTF / 'DejaVuSans-Bold.ttf', 'BO': TTF / 'DejaVuSans-BoldOblique.ttf', 'R': TTF / 'DejaVuSans.ttf'}
FONTES = {k: fitz.Font(fontfile=str(v)) for k, v in POLICES.items()}
NOIR, ROUGE, BLANC, GRIS = (0, 0, 0), (0.7529, 0, 0), (1, 1, 1), (0.9059, 0.9059, 0.9059)
NBSP = ' '

# Géométrie relevée sur SNLC_1.pdf (points)
LARGEUR_PAGE, HAUTEUR_PAGE = 269.2914, 328.8189
EXT_G, EXT_D, INT_G, INT_D = 8.5, 260.79, 10.1, 259.19
COLS = [10.5, 86.6, 165.04, 258.79]
CENTRES = [(COLS[i] + COLS[i + 1]) / 2 for i in range(3)]
CENTRE = 134.65
LARGEUR_TEXTE = 243.0

TEMPERATURES = [('+30°C', '0.01'), ('+25°C', '0.01'), ('23°C', '0.012'), ('+20°C', '0.015'), ('18°C', '0.018'),
                ('+15°C', '0.0225'), ('13°C', '0.0255'), ('+10°C', '0.03'), ('0°C', '0.04'),
                ('< 0°C\n+ 404 Accelerator', '0.05')]

RISQUES = [
    [('H372', 'B'), (' Cause des dommages aux voies respiratoire', 'R')],
    [("en cas d'exposition prolongée ou répétée", 'R')],
    None,
    [('P260', 'B'), (' Ne pas respirer la poussière', 'R')],
    None,
    [('P285', 'B'), (' En cas de ventilation insuffisante porter une', 'R')],
    [('protection respiratoire', 'R')],
    None,
    [('P501', 'B'), (' Éliminer le contenu/récipient conformément à', 'R')],
    [('la réglementation locale (éviter la génération de', 'R')],
    [('poussière)', 'R')],
]


def fr(x, dec=None):
    x = Decimal(str(x))
    if dec is not None:  # arrondi commercial : 2,265 → 2,27 (le format seul rendrait 2,26)
        x = x.quantize(Decimal(1).scaleb(-dec), ROUND_HALF_UP)
        return f'{x:.{dec}f}'.replace('.', ',')
    return format(x.normalize(), 'f').replace('.', ',')


def grammes(pct, resine):
    """Catalyst : au gramme inférieur, au dixième si l'arrondi retire > 5 %."""
    g = Decimal(pct) * resine * 1000
    entier = g.to_integral_value(ROUND_FLOOR)
    if (g - entier) / g <= Decimal('0.05'):
        return f'{entier} g'
    return fr((g * 10).to_integral_value(ROUND_FLOOR) / 10) + ' g'


def largeur(segs, taille):
    return sum(FONTES[f].text_length(t, taille) for t, f, _ in segs)


def couper(segs, taille):
    """Coupe aux espaces seulement : un mot peut changer de couleur sans se
    couper (« (2 × 5,825 kg » : la parenthèse restait seule en fin de ligne)."""
    mots = [[]]  # un mot = liste de morceaux (texte, police, couleur)
    for t, f, c in segs:
        for i, m in enumerate(t.split(' ')):
            if i:
                mots.append([])
            if m:
                mots[-1].append((m, f, c))
    mots = [m for m in mots if m]
    lignes, cour = [], []
    for m in mots:
        essai = cour + ([(' ',) + m[0][1:]] if cour else []) + m
        if cour and largeur(essai, taille) > LARGEUR_TEXTE:
            lignes.append(cour)
            cour = list(m)
        else:
            cour = essai
    lignes.append(cour)
    return lignes


def ecrire(page, segs, y, taille, centre=None, x=None):
    if x is None:
        x = centre - largeur(segs, taille) / 2
    for t, f, c in segs:
        page.insert_text((x, y), t, fontname=f, fontsize=taille, color=c)
        x += FONTES[f].text_length(t, taille)


def pictogramme():
    doc = fitz.open(MODELE)
    xref = doc[0].get_images(full=True)[0][0]
    return doc.extract_image(xref)['image']


def etiquette(fichier, titre, sous_titre, resine, kit, picto):
    doc = fitz.open()
    page = doc.new_page(width=LARGEUR_PAGE, height=HAUTEUR_PAGE)
    for nom, f in POLICES.items():
        page.insert_font(fontname=nom, fontfile=str(f))
    remplir = lambda r, c: page.draw_rect(fitz.Rect(*r), color=None, fill=c, width=0)
    filet = lambda x0, y0, x1, y1: page.draw_line((x0, y0), (x1, y1), color=NOIR, width=0.8)

    # En-tête : titre + sous-titre centrés, filet épais dessous
    y = 21.64
    corps_titre = 10.0  # « SNLR AD 5,825 kg » sortait du cadre en corps 10
    while largeur(titre, corps_titre) > LARGEUR_TEXTE:
        corps_titre = round(corps_titre - 0.2, 1)
    if corps_titre != 10.0:
        print(f'  {fichier} : titre en corps {corps_titre} au lieu de 10')
    ecrire(page, titre, y, corps_titre, CENTRE)
    for corps_st in (8.3, 8.1, 7.9, 7.7, 7.5):  # sous-titre sur deux lignes au plus
        lignes_st = couper(sous_titre, corps_st)
        if len(lignes_st) <= 2:
            break
    if corps_st != 8.3:
        print(f'  {fichier} : sous-titre en corps {corps_st} au lieu de 8,3')
    for ligne in lignes_st:
        y += 10.81 if y == 21.64 else 9.66
        ecrire(page, ligne, y, corps_st, CENTRE)
    haut_filet = y + 3.46
    remplir((INT_G, haut_filet, INT_D, haut_filet + 1.2), NOIR)

    # Tableau du Catalyst
    t0 = haut_filet + 1.6
    lignes_h = [t0, t0 + 27.5]
    for i, mots in enumerate([['Température'], ['Pourcentage', '(en poids) de', 'Catalyst C2'],
                              ['Quantité', '(en poids) pour', f'{fr(resine)} kg de résine']]):
        for k, m in enumerate(mots):
            yb = t0 + 8.02 + 8.15 * (k + (1 if len(mots) == 1 else 0))
            ecrire(page, [(m, 'B', NOIR)], yb, 7.0, CENTRES[i])
    y = t0 + 27.5
    for n, (temp, pct) in enumerate(TEMPERATURES):
        temps = temp.split('\n')
        h = 11.9 + 8.36 * (len(temps) - 1)
        if n == 0:
            remplir((COLS[2], y, COLS[3], y + h), ROUGE)
        elif n % 2:
            remplir((COLS[0], y, COLS[3], y + h), GRIS)
        base = y + 8.57
        milieu = y + (h - 11.9) / 2 + 8.57
        police, couleur = ('B', ROUGE) if n == 0 else ('R', NOIR)
        for k, t in enumerate(temps):
            ecrire(page, [(t, police, couleur)], base + 8.36 * k, 7.6 if k == 0 else 6.8, CENTRES[0])
        p = Decimal(pct) * 100
        ecrire(page, [(fr(p, 2 if p != p.quantize(Decimal('0.1')) else 1) + '%', police, couleur)], milieu, 7.6, CENTRES[1])
        dose = grammes(pct, resine) + (' minimum' if n == 0 else '')
        ecrire(page, [(dose, police, BLANC if n == 0 else NOIR)], milieu, 7.6, CENTRES[2])
        y += h
        lignes_h.append(y)
    for yl in lignes_h:
        filet(INT_G, yl, INT_D, yl)
    for x in COLS:
        filet(x, t0 - 0.4, x, y + 0.4)

    # Composition du kit
    remplir((INT_G, y + 0.43, INT_D, y + 1.63), NOIR)
    yk = y + 0.43 + 10.87
    # Deux lignes au plus, comme sur les SNLC : le corps se réduit un peu
    # plutôt que d'allonger l'étiquette (SNLC-025 est en 7,8).
    for corps in (8.0, 7.8, 7.6, 7.4, 7.2):
        lignes_kit = couper([(kit, 'B', NOIR)], corps)
        if len(lignes_kit) <= 2:
            break
    if corps != 8.0:
        print(f'  {fichier} : composition en corps {corps} au lieu de 8')
    for k, ligne in enumerate(lignes_kit):
        ecrire(page, ligne, yk + 9.32 * k, corps, CENTRE)
    yk += 9.32 * k
    bas_kit = yk + 4.9
    remplir((INT_G, bas_kit, INT_D, bas_kit + 1.2), NOIR)

    # Risques et précautions
    yr = bas_kit + 1.2 + 9.3
    ecrire(page, [('Risques et précautions', 'B', NOIR)], yr, 7.6, CENTRE)
    yr += 10.85
    haut_picto = yr - 6.81
    for k, segs in enumerate(RISQUES):
        if segs is None:
            yr += 10.24 - 8.36
            continue
        if k:
            yr += 8.36
        ecrire(page, [(t, f, NOIR) for t, f in segs], yr, 7.6, x=13.85)
    page.insert_image(fitz.Rect(221.13, haut_picto, 255.24, haut_picto + 34.5), stream=picto)

    # Cadre extérieur
    bas = yr + 5.67
    if bas + 1.6 > HAUTEUR_PAGE - 4:
        raise SystemExit(f'{fichier} : l\'étiquette dépasse la page')
    remplir((EXT_G, EXT_G, EXT_D, EXT_G + 1.6), NOIR)
    remplir((EXT_G, bas, EXT_D, bas + 1.6), NOIR)
    remplir((EXT_G, EXT_G, INT_G, bas + 1.6), NOIR)
    remplir((INT_D, EXT_G, EXT_D, bas + 1.6), NOIR)

    doc.subset_fonts()
    doc.save(SORTIE / f'{fichier}.pdf', garbage=4, deflate=True)
    doc[0].get_pixmap(dpi=200).save(SORTIE / f'{fichier}.png')
    print(fichier, 'bas du cadre', round(bas + 1.6, 1), '/', round(HAUTEUR_PAGE, 1))


def titre(nom, sac):
    return [('Flowfast', 'BO', ROUGE), (f' 319 Road{nom} ({sac}) (B)', 'BO', NOIR)]


CONSO_ROAD = Decimal(1)  # kg de mélange par m² : règle du calculateur Flowfast (Road)


def standard(fichier, charge, resine):
    """Sac SNLR : charge = 1,165 × résine, pigments 10 %. La surface du kit
    (règle du 01/12/2026, comme « Kit 5 m² » des SNLC) = mélange ÷ 1 kg/m²,
    arrondie au dixième INFÉRIEUR : l'étiquette ne promet pas plus que le
    kit ne couvre."""
    charge, resine = Decimal(charge), Decimal(resine)
    total = resine + charge + resine / 10
    surface = (total / CONSO_ROAD * 10).to_integral_value(ROUND_FLOOR) / 10
    etiquette(fichier, titre('', f'SNLR {fr(charge)} kg'),
              [(f'Kit {fr(surface)} m² (', 'B', NOIR), (f'{fr(charge)}{NBSP}kg', 'B', ROUGE),
               (f' SNL Road / {fr(resine)} kg Flowfast 319 Unp.)', 'B', NOIR)], resine,
              f'kit ≈ {fr(total, 2)} kg{NBSP}: (a) {fr(resine)} kg Flowfast 319 Unpigmented'
              f' + (B) {fr(charge)} kg SNL Road + (c) {fr(resine / 10)} kg Pigments', PICTO)


def formule(fichier, code, libelle):
    """SNLR AD / T : 2 sacs de 5,825 kg pour 10 kg de résine. Surface à
    1 kg/m² comme le Road standard (règle du 01/12/2026) : 22,65 kg → 22,6 m²."""
    surface = (Decimal('22.65') / CONSO_ROAD * 10).to_integral_value(ROUND_FLOOR) / 10
    etiquette(fichier, titre(f' {code}', f'SNLR {code} 5,825 kg'),
              [(f'{libelle} · Kit {fr(surface)} m² (', 'B', NOIR), (f'2{NBSP}×{NBSP}5,825{NBSP}kg', 'B', ROUGE),  # insécable : « 2 × » restait seul en fin de ligne
               (f' SNL Road {code} / 10 kg Flowfast 319 Unp.)', 'B', NOIR)], Decimal(10),
              f'kit ≈ 22,65 kg{NBSP}: (a) 10 kg Flowfast 319 Unpigmented + (B) 2 × 5,825 kg SNL Road {code}'
              f' + (c) 2 × 0,5 kg Pigments', PICTO)


PICTO = pictogramme()
assert abs(FONTES['BO'].text_length('Flowfast 319 Concrete (SNLC 1,26 kg) (B)', 10) - (251.72 - 17.57)) < 0.3
standard('SNLR_11', '11.65', '10')
standard('SNLR_5', '5.825', '5')
standard('SNLR_2', '2.91', '2.5')
standard('SNLR_1', '1.455', '1.25')  # article SNLR1 (≠ SNLR-1)
standard('SNLR-1', '1.165', '1')
standard('SNLR-05', '0.583', '0.5')
standard('SNLR-025', '0.291', '0.25')
formule('SNLR_AD', 'AD', 'Formule Anti Dérapante 1,3 mm')
formule('SNLR_T', 'T', 'Formule Texture 0,8 mm')
