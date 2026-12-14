import os
import datetime
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side, Protection
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.table import Table, TableStyleInfo


def styliser_cellule(cell, font, fill=None, border=None, align=None, num_fmt=None, locked=True, hidden=True):
    cell.font = font
    if fill:
        cell.fill = fill
    if border:
        cell.border = border
    if align:
        cell.alignment = align
    if num_fmt:
        cell.number_format = num_fmt
    cell.protection = Protection(locked=locked, hidden=hidden if locked else False)


def creer_ecran_verrouille(ws, titre_banniere, raison, mot_de_passe, fill_banniere):
    font_titre = Font(name="Calibri", size=14, bold=True, color="FFFFFF")
    font_bold = Font(name="Calibri", size=11, bold=True, color="000000")
    font_data = Font(name="Calibri", size=11, color="000000")
    fill_total = PatternFill(start_color="E2ECE9", end_color="E2ECE9", fill_type="solid")
    fill_input = PatternFill(start_color="FFFDF0", end_color="FFFDF0", fill_type="solid")
    thin = Side(border_style="thin", color="CCCCCC")
    border = Border(left=thin, right=thin, top=thin, bottom=thin)

    ws.merge_cells("A1:F1")
    ws["A1"] = titre_banniere
    styliser_cellule(ws["A1"], font_titre, fill_banniere, align=Alignment(horizontal="center", vertical="center"))
    ws.row_dimensions[1].height = 32

    lignes = [
        ("Statut du module", raison),
        ("Pack Business Supermarché", "250 000 à 600 000 FCFA / an (paiement manuel validé)."),
        ("Moyens de paiement", "Wave / MTN MoMo : +229 01 97 32 49 71 • MOOV : 01 60 99 12 14 • CELTIIS : 01 47 49 72 52 • ECOBANK : 0021543592"),
        ("Titulaire & Contact", "Karl Strong COMLAN — entrepreneuragricole@yahoo.fr"),
    ]
    for idx, (lbl, txt) in enumerate(lignes, start=3):
        ws.row_dimensions[idx].height = 28
        c1 = ws.cell(row=idx, column=1, value=lbl)
        c2 = ws.cell(row=idx, column=2, value=txt)
        ws.merge_cells(start_row=idx, start_column=2, end_row=idx, end_column=6)
        styliser_cellule(c1, font_bold, fill=fill_total, border=border, align=Alignment(horizontal="left", vertical="center"))
        styliser_cellule(c2, font_data, fill=fill_input, border=border, align=Alignment(horizontal="left", vertical="center"))

    ws.column_dimensions["A"].width = 24
    for col_l in ("B", "C", "D", "E", "F"):
        ws.column_dimensions[col_l].width = 22

    ws.protection.sheet = True
    ws.protection.password = mot_de_passe
    ws.protection.enable()


def creer_tricale_hors_ligne(
    chemin_sortie="output/TriCale_Pro_v1.xlsx",
    nb_famille=4,
    droits=None,
    nb_lignes_initial=300,
    mot_de_passe_feuille="TriCale2026_Securise",
):
    if droits is None:
        droits = {"tp_actif": True, "tr_actif": True, "detail_tp": "Actif", "detail_tr": "Actif"}

    wb = openpyxl.Workbook()

    font_titre = Font(name="Calibri", size=14, bold=True, color="FFFFFF")
    font_header = Font(name="Calibri", size=11, bold=True, color="FFFFFF")
    font_sub = Font(name="Calibri", size=10, bold=True, color="1B365D")
    font_data = Font(name="Calibri", size=11, color="000000")
    font_bold = Font(name="Calibri", size=11, bold=True, color="000000")
    font_alert = Font(name="Calibri", size=11, bold=True, color="9B2226")

    fill_navy = PatternFill(start_color="1B365D", end_color="1B365D", fill_type="solid")
    fill_teal = PatternFill(start_color="006D77", end_color="006D77", fill_type="solid")
    fill_debt = PatternFill(start_color="7F4F24", end_color="7F4F24", fill_type="solid")
    fill_hist = PatternFill(start_color="2D6A4F", end_color="2D6A4F", fill_type="solid")
    fill_input = PatternFill(start_color="FFFDF0", end_color="FFFDF0", fill_type="solid")
    fill_total = PatternFill(start_color="E2ECE9", end_color="E2ECE9", fill_type="solid")
    fill_notice = PatternFill(start_color="EDF6F9", end_color="EDF6F9", fill_type="solid")

    thin_side = Side(border_style="thin", color="CCCCCC")
    border_cell = Border(left=thin_side, right=thin_side, top=thin_side, bottom=thin_side)

    align_center = Alignment(horizontal="center", vertical="center", wrap_text=True)
    align_left = Alignment(horizontal="left", vertical="center", wrap_text=True)
    align_right = Alignment(horizontal="right", vertical="center")

    fmt_fcfa = '#,##0 "FCFA"'
    fmt_int = '#,##0'
    fmt_date = "yyyy-mm-dd"

    # FEUILLE 1 : PARAMETRES
    ws_param = wb.active
    ws_param.title = "Parametres"
    ws_param.merge_cells("A1:C1")
    ws_param["A1"] = "TRICALE PRO v1.0.0 — CONFIGURATION (CoPrASaU COOP-CA / VILIOSOFT)"
    styliser_cellule(ws_param["A1"], font_titre, fill_navy, align=align_center)
    ws_param.row_dimensions[1].height = 32

    for col_idx, text in enumerate(["Paramètre", "Valeur", "Information"], start=1):
        styliser_cellule(ws_param.cell(row=3, column=col_idx, value=text), font_header, fill_teal, border_cell, align_center)
    ws_param.row_dimensions[3].height = 26

    parametres = [
        ("Nombre de personnes (X)", nb_famille, "Saisir le nombre de personnes dans la famille (1 à 16)", fmt_int, False),
        ("Paramètre système A", 0.30, "Répartition interne verrouillée (RTC)", None, True),
        ("Paramètre système B", 0.06, "Coefficient familial verrouillé", None, True),
        ("Statut d'équilibre", '=IF(B4>16,"ALERTE : X > 16 dépasse la capacité du Bénéfice Net !","OK — Configuration valide")', "Vérification automatique", None, True),
        ("Année de démarrage", datetime.date.today().year, "Première année du suivi", fmt_int, False),
        ("Licence Prospérité", droits.get("detail_tp", ""), "Statut hors ligne TP", None, True),
        ("Licence Remboursement", droits.get("detail_tr", ""), "Statut hors ligne TR", None, True),
    ]
    for idx, (nom, val, desc, num_fmt, est_verrouille) in enumerate(parametres, start=4):
        ws_param.row_dimensions[idx].height = 24
        styliser_cellule(ws_param.cell(row=idx, column=1, value=nom), font_bold, border=border_cell, align=align_left)
        styliser_cellule(
            ws_param.cell(row=idx, column=2, value=val),
            font_alert if idx == 7 else (font_bold if not est_verrouille else font_data),
            fill=fill_input if not est_verrouille else None,
            border=border_cell,
            align=align_center if idx in (7, 9, 10) else align_right,
            num_fmt=num_fmt,
            locked=est_verrouille,
        )
        styliser_cellule(ws_param.cell(row=idx, column=3, value=desc), font_data, border=border_cell, align=align_left)

    ws_param.row_dimensions[5].hidden = True
    ws_param.row_dimensions[6].hidden = True
    ws_param.column_dimensions["A"].width = 28
    ws_param.column_dimensions["B"].width = 42
    ws_param.column_dimensions["C"].width = 52
    ws_param.protection.sheet = True
    ws_param.protection.password = mot_de_passe_feuille
    ws_param.protection.enable()

    debut_ligne = 5
    fin_ligne = debut_ligne + nb_lignes_initial - 1

    # FEUILLE 2 : PROSPERITE (avec Mois AAAA-MM)
    ws_tp = wb.create_sheet(title="Prosperite")
    if not droits.get("tp_actif"):
        creer_ecran_verrouille(ws_tp, "TABLEAU DE PROSPÉRITÉ (TP) — ABONNEMENT REQUIS", droits.get("detail_tp", ""), mot_de_passe_feuille, fill_navy)
    else:
        ws_tp.merge_cells("A1:P1")
        ws_tp["A1"] = "TABLEAU DE PROSPÉRITÉ (TP) — GESTION & DISPATCHING"
        styliser_cellule(ws_tp["A1"], font_titre, fill_navy, align=align_center)
        ws_tp.row_dimensions[1].height = 30

        ws_tp.row_dimensions[2].height = 25
        styliser_cellule(ws_tp.cell(row=2, column=1, value="TOTAL GÉNÉRAL"), font_bold, fill_total, border_cell, align_left)
        for col_idx in range(2, 17):
            col_lettre = get_column_letter(col_idx)
            cell = ws_tp.cell(row=2, column=col_idx)
            if col_idx in (2, 3, 4, 6, 7):
                cell.value = "—"
                styliser_cellule(cell, font_bold, fill_total, border_cell, align_center)
            else:
                cell.value = f"=SUM({col_lettre}5:{col_lettre}50000)"
                styliser_cellule(cell, font_bold, fill_total, border_cell, align_right, fmt_int if col_idx == 5 else fmt_fcfa)

        colonnes_tp = [
            "Date", "Année", "Mois (AAAA-MM)", "Libellé", "QTE", "PPU / PAU", "PVU",
            "Revenus Brut (RB)", "Dépense (D)", "Bénéfices Brut (BB)",
            "Salaire fixe (SF)", "Épargnes (E)", "Croissances (C)",
            "Bénéfices Net (BN)", "Planification de vie (PV)", "Fond de trésorerie (FT)",
        ]
        ws_tp.row_dimensions[4].height = 34
        for col_idx, titre in enumerate(colonnes_tp, start=1):
            styliser_cellule(ws_tp.cell(row=4, column=col_idx, value=titre), font_header, fill_teal, border_cell, align_center)

        for r in range(debut_ligne, fin_ligne + 1):
            ws_tp.row_dimensions[r].height = 22
            styliser_cellule(ws_tp.cell(row=r, column=1), font_data, fill=fill_input, border=border_cell, align=align_center, num_fmt=fmt_date, locked=False)
            styliser_cellule(ws_tp.cell(row=r, column=2, value=f'=IF(A{r}="","",YEAR(A{r}))'), font_data, border=border_cell, align=align_center, num_fmt="0")
            styliser_cellule(ws_tp.cell(row=r, column=3, value=f'=IF(A{r}="","",TEXT(A{r},"yyyy-mm"))'), font_data, border=border_cell, align=align_center)
            styliser_cellule(ws_tp.cell(row=r, column=4), font_data, fill=fill_input, border=border_cell, align=align_left, locked=False)
            for c, fmt in ((5, fmt_int), (6, fmt_fcfa), (7, fmt_fcfa)):
                styliser_cellule(ws_tp.cell(row=r, column=c), font_data, fill=fill_input, border=border_cell, align=align_right, num_fmt=fmt, locked=False)

            formules_tp = {
                8:  f"=IF(E{r}=\"\",0,G{r}*E{r})",
                9:  f"=IF(E{r}=\"\",0,F{r}*E{r})",
                10: f"=H{r}-I{r}",
                11: f"=(J{r}*Parametres!$B$5)/3",
                12: f"=(J{r}*Parametres!$B$5)/3",
                13: f"=(J{r}*Parametres!$B$5)/3",
                14: f"=J{r}-(K{r}+L{r}+M{r})",
                15: f"=N{r}*MIN(0.5,Parametres!$B$6*Parametres!$B$4)",
                16: f"=N{r}-O{r}",
            }
            for col_idx, formule in formules_tp.items():
                styliser_cellule(ws_tp.cell(row=r, column=col_idx, value=formule), font_data, border=border_cell, align=align_right, num_fmt=fmt_fcfa)

        ws_tp["A5"] = datetime.date.today()
        ws_tp["D5"] = "Exemple : Laitue (lot)"
        ws_tp["E5"] = 50
        ws_tp["F5"] = 300
        ws_tp["G5"] = 500

        table_tp = Table(displayName="TableauProsperite", ref=f"A4:P{fin_ligne}")
        table_tp.tableStyleInfo = TableStyleInfo(name="TableStyleMedium2", showRowStripes=True)
        ws_tp.add_table(table_tp)
        ws_tp.freeze_panes = "E5"
        ws_tp.protection.sheet = True
        ws_tp.protection.password = mot_de_passe_feuille
        ws_tp.protection.enable()

    # FEUILLE 3 : REMBOURSEMENT (avec Mois AAAA-MM)
    ws_tr = wb.create_sheet(title="Remboursement")
    if not droits.get("tr_actif"):
        creer_ecran_verrouille(ws_tr, "TABLEAU DE REMBOURSEMENT (TR) — ABONNEMENT REQUIS", droits.get("detail_tr", ""), mot_de_passe_feuille, fill_debt)
    else:
        ws_tr.merge_cells("A1:R1")
        ws_tr["A1"] = "TABLEAU DE REMBOURSEMENT DES DETTES (TR) — MODULE PREMIUM"
        styliser_cellule(ws_tr["A1"], font_titre, fill_debt, align=align_center)
        ws_tr.row_dimensions[1].height = 30

        ws_tr.row_dimensions[2].height = 25
        styliser_cellule(ws_tr.cell(row=2, column=1, value="TOTAL GÉNÉRAL"), font_bold, fill_total, border_cell, align_left)
        for col_idx in range(2, 19):
            col_lettre = get_column_letter(col_idx)
            cell = ws_tr.cell(row=2, column=col_idx)
            if col_idx in (2, 3, 4, 6, 7):
                cell.value = "—"
                styliser_cellule(cell, font_bold, fill_total, border_cell, align_center)
            else:
                cell.value = f"=SUM({col_lettre}5:{col_lettre}50000)"
                styliser_cellule(cell, font_bold, fill_total, border_cell, align_right, fmt_int if col_idx == 5 else fmt_fcfa)

        colonnes_tr = [
            "Date", "Année", "Mois (AAAA-MM)", "Libellé", "QTE", "PPU / PAU", "PVU",
            "Revenus Brut (RB)", "Dépense (D)", "Bénéfices Brut (BB)",
            "RD — Mois", "RD — Années",
            "Salaire fixe (SF)", "Épargnes (E)", "Croissances (C)",
            "Bénéfices Net (BN)", "Planification de vie (PV)", "Fond de trésorerie (FT)",
        ]
        ws_tr.row_dimensions[4].height = 34
        for col_idx, titre in enumerate(colonnes_tr, start=1):
            fill_h = fill_debt if col_idx in (11, 12) else fill_teal
            styliser_cellule(ws_tr.cell(row=4, column=col_idx, value=titre), font_header, fill_h, border_cell, align_center)

        for r in range(debut_ligne, fin_ligne + 1):
            ws_tr.row_dimensions[r].height = 22
            styliser_cellule(ws_tr.cell(row=r, column=1), font_data, fill=fill_input, border=border_cell, align=align_center, num_fmt=fmt_date, locked=False)
            styliser_cellule(ws_tr.cell(row=r, column=2, value=f'=IF(A{r}="","",YEAR(A{r}))'), font_data, border=border_cell, align=align_center, num_fmt="0")
            styliser_cellule(ws_tr.cell(row=r, column=3, value=f'=IF(A{r}="","",TEXT(A{r},"yyyy-mm"))'), font_data, border=border_cell, align=align_center)
            styliser_cellule(ws_tr.cell(row=r, column=4), font_data, fill=fill_input, border=border_cell, align=align_left, locked=False)
            for c, fmt in ((5, fmt_int), (6, fmt_fcfa), (7, fmt_fcfa)):
                styliser_cellule(ws_tr.cell(row=r, column=c), font_data, fill=fill_input, border=border_cell, align=align_right, num_fmt=fmt, locked=False)

            formules_tr = {
                8:  f"=IF(E{r}=\"\",0,G{r}*E{r})",
                9:  f"=IF(E{r}=\"\",0,F{r}*E{r})",
                10: f"=H{r}-I{r}",
                11: f"=(J{r}*Parametres!$B$5)*(2/3)",
                12: f"=K{r}*12",
                13: f"=((J{r}*Parametres!$B$5)*(1/3))/3",
                14: f"=((J{r}*Parametres!$B$5)*(1/3))/3",
                15: f"=((J{r}*Parametres!$B$5)*(1/3))/3",
                16: f"=J{r}-(K{r}+M{r}+N{r}+O{r})",
                17: f"=P{r}*MIN(0.5,Parametres!$B$6*Parametres!$B$4)",
                18: f"=P{r}-Q{r}",
            }
            for col_idx, formule in formules_tr.items():
                styliser_cellule(ws_tr.cell(row=r, column=col_idx, value=formule), font_data, border=border_cell, align=align_right, num_fmt=fmt_fcfa)

        ws_tr["A5"] = datetime.date.today()
        ws_tr["D5"] = "Exemple : Téléphone Samsung"
        ws_tr["E5"] = 10
        ws_tr["F5"] = 60000
        ws_tr["G5"] = 90000

        table_tr = Table(displayName="TableauRemboursement", ref=f"A4:R{fin_ligne}")
        table_tr.tableStyleInfo = TableStyleInfo(name="TableStyleMedium7", showRowStripes=True)
        ws_tr.add_table(table_tr)
        ws_tr.freeze_panes = "E5"
        ws_tr.protection.sheet = True
        ws_tr.protection.password = mot_de_passe_feuille
        ws_tr.protection.enable()

    # FEUILLE 4 : HISTORIQUE_MENSUEL
    ws_mois = wb.create_sheet(title="Historique_Mensuel")
    ws_mois.merge_cells("A1:E1")
    ws_mois["A1"] = "SUIVI HISTORIQUE MENSUEL (TP + TR)"
    styliser_cellule(ws_mois["A1"], font_titre, fill_teal, align=align_center)
    ws_mois.row_dimensions[1].height = 30
    for col_idx, titre in enumerate(["Mois (AAAA-MM)", "RB Total", "Bénéfices Bruts", "RD Mois", "Fond de Trésorerie"], start=1):
        styliser_cellule(ws_mois.cell(row=3, column=col_idx, value=titre), font_header, fill_teal, border_cell, align_center)

    annee_base = datetime.date.today().year
    for idx in range(60):
        r = 4 + idx
        an = annee_base + (idx // 12)
        mois = (idx % 12) + 1
        code_m = f"{an}-{mois:02d}"
        styliser_cellule(ws_mois.cell(row=r, column=1, value=code_m), font_bold, fill=fill_total, border=border_cell, align_center)
        styliser_cellule(ws_mois.cell(row=r, column=2, value=f"=SUMIFS(Prosperite!$H$5:$H$50000,Prosperite!$C$5:$C$50000,A{r})+SUMIFS(Remboursement!$H$5:$H$50000,Remboursement!$C$5:$C$50000,A{r})"), font_data, border=border_cell, align_right, fmt_fcfa)
        styliser_cellule(ws_mois.cell(row=r, column=3, value=f"=SUMIFS(Prosperite!$J$5:$J$50000,Prosperite!$C$5:$C$50000,A{r})+SUMIFS(Remboursement!$J$5:$J$50000,Remboursement!$C$5:$C$50000,A{r})"), font_data, border=border_cell, align_right, fmt_fcfa)
        styliser_cellule(ws_mois.cell(row=r, column=4, value=f"=SUMIFS(Remboursement!$K$5:$K$50000,Remboursement!$C$5:$C$50000,A{r})"), font_data, border=border_cell, align_right, fmt_fcfa)
        styliser_cellule(ws_mois.cell(row=r, column=5, value=f"=SUMIFS(Prosperite!$P$5:$P$50000,Prosperite!$C$5:$C$50000,A{r})+SUMIFS(Remboursement!$R$5:$R$50000,Remboursement!$C$5:$C$50000,A{r})"), font_data, border=border_cell, align_right, fmt_fcfa)

    for col_idx, w in enumerate([18, 22, 22, 22, 24], start=1):
        ws_mois.column_dimensions[get_column_letter(col_idx)].width = w
    ws_mois.protection.sheet = True
    ws_mois.protection.password = mot_de_passe_feuille
    ws_mois.protection.enable()

    # FEUILLE 5 : HISTORIQUE_SUIVI (ANNUEL)
    ws_hist = wb.create_sheet(title="Historique_Suivi")
    ws_hist.merge_cells("A1:K1")
    ws_hist["A1"] = "SUIVI HISTORIQUE MULTI-ANNÉES (CONSOLIDATION GLOBALE)"
    styliser_cellule(ws_hist["A1"], font_titre, fill_hist, align=align_center)
    ws_hist.row_dimensions[1].height = 30

    headers_hist = [
        "Année", "RB Total (TP + TR)", "Dépenses Totales", "Bénéfices Bruts Totaux",
        "RD (Mois cumulés)", "Salaire Fixe Cumulé", "Épargnes Cumulées",
        "Croissances Cumulées", "Bénéfices Nets Totaux", "Planification de Vie Cumulée",
        "Fond de Trésorerie Cumulé",
    ]
    for col_idx, titre in enumerate(headers_hist, start=1):
        styliser_cellule(ws_hist.cell(row=3, column=col_idx, value=titre), font_header, fill_hist, border_cell, align_center)

    for i in range(100):
        r = 4 + i
        styliser_cellule(ws_hist.cell(row=r, column=1, value="=Parametres!$B$8" if i == 0 else f"=A{r-1}+1"), font_bold, fill=fill_total, border=border_cell, align_center, num_fmt="0")
        mapping = {
            2:  f"=SUMIFS(Prosperite!$H$5:$H$50000,Prosperite!$B$5:$B$50000,A{r})+SUMIFS(Remboursement!$H$5:$H$50000,Remboursement!$B$5:$B$50000,A{r})",
            3:  f"=SUMIFS(Prosperite!$I$5:$I$50000,Prosperite!$B$5:$B$50000,A{r})+SUMIFS(Remboursement!$I$5:$I$50000,Remboursement!$B$5:$B$50000,A{r})",
            4:  f"=SUMIFS(Prosperite!$J$5:$J$50000,Prosperite!$B$5:$B$50000,A{r})+SUMIFS(Remboursement!$J$5:$J$50000,Remboursement!$B$5:$B$50000,A{r})",
            5:  f"=SUMIFS(Remboursement!$K$5:$K$50000,Remboursement!$B$5:$B$50000,A{r})",
            6:  f"=SUMIFS(Prosperite!$K$5:$K$50000,Prosperite!$B$5:$B$50000,A{r})+SUMIFS(Remboursement!$M$5:$M$50000,Remboursement!$B$5:$B$50000,A{r})",
            7:  f"=SUMIFS(Prosperite!$L$5:$L$50000,Prosperite!$B$5:$B$50000,A{r})+SUMIFS(Remboursement!$N$5:$N$50000,Remboursement!$B$5:$B$50000,A{r})",
            8:  f"=SUMIFS(Prosperite!$M$5:$M$50000,Prosperite!$B$5:$B$50000,A{r})+SUMIFS(Remboursement!$O$5:$O$50000,Remboursement!$B$5:$B$50000,A{r})",
            9:  f"=SUMIFS(Prosperite!$N$5:$N$50000,Prosperite!$B$5:$B$50000,A{r})+SUMIFS(Remboursement!$P$5:$P$50000,Remboursement!$B$5:$B$50000,A{r})",
            10: f"=SUMIFS(Prosperite!$O$5:$O$50000,Prosperite!$B$5:$B$50000,A{r})+SUMIFS(Remboursement!$Q$5:$Q$50000,Remboursement!$B$5:$B$50000,A{r})",
            11: f"=SUMIFS(Prosperite!$P$5:$P$50000,Prosperite!$B$5:$B$50000,A{r})+SUMIFS(Remboursement!$R$5:$R$50000,Remboursement!$B$5:$B$50000,A{r})",
        }
        for col_idx, formule in mapping.items():
            styliser_cellule(ws_hist.cell(row=r, column=col_idx, value=formule), font_data, border=border_cell, align=align_right, num_fmt=fmt_fcfa)

    for idx, w in enumerate([12, 20, 20, 22, 24, 20, 20, 20, 22, 22, 24], start=1):
        ws_hist.column_dimensions[get_column_letter(idx)].width = w
    ws_hist.protection.sheet = True
    ws_hist.protection.password = mot_de_passe_feuille
    ws_hist.protection.enable()

    os.makedirs(os.path.dirname(os.path.abspath(chemin_sortie)), exist_ok=True)
    wb.save(chemin_sortie)
    print(f"Fichier généré avec succès : {chemin_sortie}")


if __name__ == "__main__":
    creer_tricale_hors_ligne()