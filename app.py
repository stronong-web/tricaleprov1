import os
import sys
import json
import base64
import hashlib
import platform
import subprocess
import urllib.request
import tkinter as tk
from tkinter import ttk, messagebox, filedialog

from licence import verifier_droits_utilisateur, enregistrer_cle_client, API_WORKER_URL
from generer_tricale import creer_tricale_hors_ligne
from promo import PopupPromoRemboursement, COORDONNEES_PAIEMENT_TEXTE

COORDONNEES_PAIEMENT = (
    "Moyens de paiement TriCale Pro :\n"
    "• MTN MoMo : +229 01 97 32 49 71\n"
    "• MOOV Money : 01 60 99 12 14\n"
    "• CELTIIS Cash : 01 47 49 72 52\n"
    "• Wave : +229 01 97 32 49 71\n"
    "• Banque ECOBANK : 0021543592\n\n"
    "• Titulaire : Karl Strong COMLAN\n\n"
    "Tarifs :\n"
    "• 1re année (-55 %) : 27 000 FCFA / an\n"
    "• Années suivantes : 60 000 FCFA / an"
)


def obtenir_code_appareil() -> str:
    raw = f"{platform.node()}|{os.environ.get('USERNAME', '')}|{sys.platform}".encode("utf-8")
    return "TC-" + hashlib.sha256(raw).hexdigest()[:8].upper()


def ouvrir_fichier(chemin: str):
    if sys.platform.startswith("win"):
        os.startfile(chemin)
    elif sys.platform == "darwin":
        subprocess.run(["open", chemin], check=False)
    else:
        subprocess.run(["xdg-open", chemin], check=False)


class TriCaleApp(tk.Tk):
    def __init__(self):
        super().__init__()
        self.title("TriCale Pro v1.0.0 — CoPrASaU COOP-CA / Viliosoft")
        self.geometry("715x635")
        self.resizable(False, False)
        self.configure(bg="#F4F6F9")
        self.code_appareil = obtenir_code_appareil()

        self.construire_interface()
        self.rafraichir_statut()

    def construire_interface(self):
        header = tk.Frame(self, bg="#1B365D", height=74)
        header.pack(fill="x")
        tk.Label(header, text="TRICALE PRO v1.0.0", font=("Calibri", 20, "bold"), fg="white", bg="#1B365D").pack(pady=(10, 0))
        tk.Label(
            header,
            text="Licence en ligne obligatoire • 27 000 FCFA (1re année -55 %) puis 60 000 FCFA / an",
            font=("Calibri", 10),
            fg="#DCE6F1",
            bg="#1B365D",
        ).pack(pady=(0, 10))

        corps = tk.Frame(self, bg="#F4F6F9", padx=22, pady=12)
        corps.pack(fill="both", expand=True)

        cadre_statut = tk.LabelFrame(corps, text=" Statut de votre abonnement ", font=("Calibri", 11, "bold"), bg="white", padx=14, pady=10)
        cadre_statut.pack(fill="x", pady=(0, 10))
        self.lbl_tp = tk.Label(cadre_statut, text="", font=("Calibri", 10, "bold"), bg="white", anchor="w")
        self.lbl_tp.pack(fill="x", pady=2)
        self.lbl_tr = tk.Label(cadre_statut, text="", font=("Calibri", 10, "bold"), bg="white", anchor="w")
        self.lbl_tr.pack(fill="x", pady=2)

        cadre_pay = tk.LabelFrame(corps, text=" Paiement manuel & Parrainage ", font=("Calibri", 11, "bold"), bg="white", padx=14, pady=10)
        cadre_pay.pack(fill="x", pady=(0, 10))

        ligne_id = tk.Frame(cadre_pay, bg="white")
        ligne_id.pack(fill="x", pady=(0, 6))
        tk.Label(ligne_id, text="Code Appareil :", font=("Calibri", 10), bg="white").pack(side="left")
        tk.Label(ligne_id, text=self.code_appareil, font=("Consolas", 10, "bold"), bg="#EDF6F9", padx=8, pady=2).pack(side="left", padx=8)
        ttk.Button(ligne_id, text="Offre -55 %", command=self.ouvrir_popup_promo).pack(side="right")
        ttk.Button(ligne_id, text="Copier demande", command=self.copier_demande_cle).pack(side="right", padx=(0, 6))
        ttk.Button(ligne_id, text="Voir paiements", command=self.afficher_paiements).pack(side="right", padx=(0, 6))

        ligne_ref = tk.Frame(cadre_pay, bg="white")
        ligne_ref.pack(fill="x")
        tk.Label(ligne_ref, text="Code Agent / Parrain (optionnel) :", font=("Calibri", 10), bg="white").pack(side="left")
        self.entry_parrain = ttk.Entry(ligne_ref, font=("Consolas", 10), width=18)
        self.entry_parrain.pack(side="left", padx=8)

        cadre_cle = tk.LabelFrame(
            corps,
            text=" Activer une clé (27 000 FCFA 1re année -55 % • 60 000 FCFA / an ensuite) ",
            font=("Calibri", 10, "bold"),
            bg="white",
            padx=14,
            pady=10,
        )
        cadre_cle.pack(fill="x", pady=(0, 10))

        ligne_cle = tk.Frame(cadre_cle, bg="white")
        ligne_cle.pack(fill="x")
        self.entry_cle = ttk.Entry(ligne_cle, font=("Consolas", 10))
        self.entry_cle.pack(side="left", fill="x", expand=True, padx=(0, 8))
        ttk.Button(ligne_cle, text="Activer la clé", command=self.action_activer_cle).pack(side="right")

        cadre_gen = tk.LabelFrame(corps, text=" Classeur Excel & Sauvegarde Cloud ", font=("Calibri", 11, "bold"), bg="white", padx=14, pady=12)
        cadre_gen.pack(fill="x")

        ligne_x = tk.Frame(cadre_gen, bg="white")
        ligne_x.pack(fill="x", pady=(0, 10))
        tk.Label(ligne_x, text="Nombre de personnes dans la famille (X) :", font=("Calibri", 10), bg="white").pack(side="left")
        self.spin_x = tk.Spinbox(ligne_x, from_=1, to=16, width=5, font=("Calibri", 11, "bold"))
        self.spin_x.delete(0, "end")
        self.spin_x.insert(0, "4")
        self.spin_x.pack(side="left", padx=10)

        tk.Button(
            cadre_gen,
            text="CRÉER ET OUVRIR MON FICHIER TRICALE PRO (.XLSX)",
            font=("Calibri", 11, "bold"),
            bg="#006D77",
            fg="white",
            relief="flat",
            padx=15,
            pady=10,
            cursor="hand2",
            command=self.action_generer,
        ).pack(fill="x", pady=(0, 8))

        barre_cloud = tk.Frame(cadre_gen, bg="white")
        barre_cloud.pack(fill="x")
        ttk.Button(barre_cloud, text="☁️ Sauvegarder mon .xlsx dans le Cloud", command=self.sauvegarder_xlsx_cloud).pack(side="left", expand=True, fill="x", padx=(0, 5))
        ttk.Button(barre_cloud, text="⬇️ Restaurer mon .xlsx depuis le Cloud", command=self.restaurer_xlsx_cloud).pack(side="right", expand=True, fill="x", padx=(5, 0))

        bandeau = tk.Label(
            self,
            text=f"💳 {COORDONNEES_PAIEMENT_TEXTE}",
            font=("Calibri", 9, "bold"),
            fg="#FFE66D",
            bg="#7F4F24",
            pady=7,
            padx=10,
            wraplength=690,
        )
        bandeau.pack(fill="x", side="bottom")

    def ouvrir_popup_promo(self):
        PopupPromoRemboursement(
            self,
            code_appareil=self.code_appareil,
            on_copier_demande=lambda offre_suggeree="27 000 FCFA / 1re année (-55 %)": self.copier_demande_cle(offre_suggeree),
        )

    def afficher_paiements(self):
        messagebox.showinfo("Paiement Manuel & Activation", COORDONNEES_PAIEMENT)

    def copier_demande_cle(self, offre_suggeree: str = "27 000 FCFA / 1re année (-55 %)"):
        parrain = self.entry_parrain.get().strip().upper() or "DIRECT"
        texte = (
            "Bonjour Karl Strong COMLAN, je souhaite activer TriCale Pro (paiement manuel).\n"
            f"Code appareil : {self.code_appareil}\n"
            f"Code parrain : {parrain}\n"
            f"Offre : {offre_suggeree} (puis 60 000 FCFA / an)\n"
            "Moyen de paiement : [Wave / MTN +229 0197324971 / MOOV 0160991214 / CELTIIS 0147497252 / ECOBANK 0021543592]"
        )
        self.clipboard_clear()
        self.clipboard_append(texte)
        messagebox.showinfo("Message copié", "Demande d'activation manuelle copiée.")

    def rafraichir_statut(self):
        droits = verifier_droits_utilisateur(self.code_appareil)
        actif = bool(droits.get("tp_actif") and droits.get("tr_actif"))
        self.lbl_tp.config(text=f"• Tableau Prospérité (TP) : {droits['detail_tp']}", fg="#2D6A4F" if actif else "#9B2226")
        self.lbl_tr.config(text=f"• Tableau Remboursement (TR) : {droits['detail_tr']}", fg="#2D6A4F" if actif else "#9B2226")
        return droits

    def action_activer_cle(self):
        cle = self.entry_cle.get().strip().upper()
        if not cle.startswith("TRICALE-"):
            messagebox.showwarning("Clé attendue", "Collez une clé officielle TRICALE-... remise après validation du paiement.")
            return
        res = enregistrer_cle_client(cle, code_appareil=self.code_appareil)
        if res.get("valide"):
            messagebox.showinfo("Activation réussie", f"{res['nom_offre']}\nValide jusqu'au : {res['expiration']}")
            self.entry_cle.delete(0, "end")
            self.rafraichir_statut()
        else:
            messagebox.showerror("Accès refusé", f"Impossible d'activer la clé : {res.get('raison')}")

    def action_generer(self):
        droits = self.rafraichir_statut()
        if not droits.get("tp_actif") or not droits.get("tr_actif"):
            messagebox.showwarning("Abonnement requis", "Connexion et abonnement actif requis.\n\n" + COORDONNEES_PAIEMENT)
            return
        chemin = filedialog.asksaveasfilename(
            title="Enregistrer votre fichier TriCale Pro",
            defaultextension=".xlsx",
            initialfile="Mon_Entreprise_TriCale_Pro.xlsx",
            filetypes=[("Classeur Excel", "*.xlsx")],
        )
        if not chemin:
            return
        creer_tricale_hors_ligne(chemin_sortie=chemin, nb_famille=int(self.spin_x.get()), droits=droits)
        messagebox.showinfo("Fichier prêt", f"Votre outil TriCale Pro a été généré :\n{chemin}")
        ouvrir_fichier(chemin)

    def sauvegarder_xlsx_cloud(self):
        droits = self.rafraichir_statut()
        if not droits.get("tp_actif"):
            messagebox.showwarning("Abonnement requis", "Activez votre licence avant d'utiliser le Cloud.")
            return
        chemin = filedialog.askopenfilename(title="Choisir le fichier .xlsx à sauvegarder", filetypes=[("Excel", "*.xlsx")])
        if not chemin:
            return
        with open(chemin, "rb") as f:
            b64 = base64.b64encode(f.read()).decode("ascii")
        payload = {"code": droits["cle"], "snapshot": {"xlsx_base64": b64, "nom": os.path.basename(chemin)}}
        try:
            req = urllib.request.Request(f"{API_WORKER_URL}/api/cloud/backup", data=json.dumps(payload).encode("utf-8"), headers={"Content-Type": "application/json"}, method="POST")
            with urllib.request.urlopen(req, timeout=15) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            if data.get("succes"):
                messagebox.showinfo("Cloud", f"Sauvegarde réussie le {data.get('sauvegardeLe')}.")
            else:
                messagebox.showerror("Cloud", data.get("erreur", "Erreur inconnue"))
        except Exception as e:
            messagebox.showerror("Cloud", f"Échec de connexion Cloud : {e}")

    def restaurer_xlsx_cloud(self):
        droits = self.rafraichir_statut()
        if not droits.get("tp_actif"):
            messagebox.showwarning("Abonnement requis", "Activez votre licence avant d'utiliser le Cloud.")
            return
        try:
            req = urllib.request.Request(f"{API_WORKER_URL}/api/cloud/restore", data=json.dumps({"code": droits["cle"]}).encode("utf-8"), headers={"Content-Type": "application/json"}, method="POST")
            with urllib.request.urlopen(req, timeout=15) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            b64 = data.get("snapshot", {}).get("xlsx_base64")
            if not data.get("succes") or not b64:
                messagebox.showerror("Cloud", data.get("erreur", "Aucune archive Excel trouvée."))
                return
            chemin = filedialog.asksaveasfilename(title="Enregistrer le fichier restauré", defaultextension=".xlsx", initialfile=data["snapshot"].get("nom", "Restauration_TriCale_Pro.xlsx"), filetypes=[("Excel", "*.xlsx")])
            if not chemin:
                return
            with open(chemin, "wb") as f:
                f.write(base64.b64decode(b64))
            messagebox.showinfo("Cloud", f"Fichier restauré depuis la sauvegarde du {data.get('sauvegardeLe')}.")
            ouvrir_fichier(chemin)
        except Exception as e:
            messagebox.showerror("Cloud", f"Échec restauration Cloud : {e}")


if __name__ == "__main__":
    app = TriCaleApp()
    app.mainloop()