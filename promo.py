import tkinter as tk
from tkinter import ttk

COORDONNEES_PAIEMENT_TEXTE = (
    "MTN MoMo : +229 01 97 32 49 71 | MOOV : 01 60 99 12 14 | "
    "CELTIIS : 01 47 49 72 52 | ECOBANK : 0021543592"
)


class PopupPromoRemboursement(tk.Toplevel):
    def __init__(self, parent, code_appareil: str, on_copier_demande):
        super().__init__(parent)
        self.title("Offre Annuelle KoraLedger — CoPrASaU")
        self.geometry("540x360")
        self.resizable(False, False)
        self.configure(bg="white")

        tk.Label(
            self,
            text="OFFRE DE LANCEMENT : -55 % LA 1RE ANNÉE",
            font=("Calibri", 14, "bold"),
            fg="white",
            bg="#1B365D",
            pady=12,
        ).pack(fill="x")

        corps = tk.Frame(self, bg="white", padx=20, pady=15)
        corps.pack(fill="both", expand=True)

        texte = (
            "• 1re année (-55 %) : 27 000 FCFA / an (au lieu de 60 000 FCFA)\n"
            "• Années suivantes : 60 000 FCFA / an\n"
            "• Inclus : Tableau de Prospérité (TP), Tableau Remboursement (TR),\n"
            "  Suivi Mensuel & Annuel, Facturation, Alertes Stock, Fiscalité & Cloud.\n\n"
            f"Votre Code Appareil : {code_appareil}\n\n"
            f"Règlement :\n{COORDONNEES_PAIEMENT_TEXTE}"
        )
        tk.Label(corps, text=texte, font=("Calibri", 10), bg="white", justify="left").pack(anchor="w")

        barre = tk.Frame(corps, bg="white")
        barre.pack(fill="x", pady=(18, 0))
        ttk.Button(
            barre,
            text="Copier la demande (27 000 FCFA - 1re année)",
            command=lambda: on_copier_demande("27 000 FCFA / 1re année (-55 %)"),
        ).pack(side="left")
        ttk.Button(barre, text="Fermer", command=self.destroy).pack(side="right")