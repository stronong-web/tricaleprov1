/**
 * enterprise.js — Modules Métier TriCale Pro v1.0.0 (CoPrASaU COOP-CA / Viliosoft)
 * - Gestion entrepôt & alertes de palier de stock
 * - Facturation client PDF avec mention IFU / RCCM
 * - Historique filtrable par Mois & Année
 * - Sauvegarde & Restauration Cloud (Cloudflare KV)
 * - Paliers fiscaux & échéances de dépôt de bilan par pays
 * - Kit de formation complet (Règle des Trois Calebasses, TP, TR, Stock, Fiscalité)
 */

window.LICENCE_API_URL = window.LICENCE_API_URL || "https://tricale-pro-licences.votresousdomaine.workers.dev";

const DONNEES_FISCALES_PAYS = {
  BJ: {
    pays: "Bénin (DGI / SYSCOHADA)",
    devise: "FCFA",
    tvaStandard: "18 % (exigible dès 50 millions FCFA de CA annuel)",
    dateBilan: "Au plus tard le 30 avril de l'année N+1 (télédéclaration sur le portail e-services DGI / SIGIBE).",
    paliers: [
      {
        regime: "Taxe Professionnelle Synthétique (TPS)",
        seuil: "CA annuel ≤ 50 000 000 FCFA",
        obligations: "Comptabilité allégée (SMT), paiement forfaitaire annuel ou trimestriel, pas de TVA facturée."
      },
      {
        regime: "Régime du Réel Simplifié / Normal",
        seuil: "CA annuel > 50 000 000 FCFA",
        obligations: "États financiers SYSCOHADA complets (Bilan, Compte de résultat, TFT, Notes annexes), TVA 18 %, IS (25 % à 30 %) ou IBA."
      }
    ]
  },
  CI: {
    pays: "Côte d'Ivoire (DGI / SYSCOHADA)",
    devise: "FCFA",
    tvaStandard: "18 % (réduit 9 % sur certains produits)",
    dateBilan: "30 mai (entreprises soumises à certification) ou 30 juin (autres entreprises) de l'année N+1.",
    paliers: [
      {
        regime: "Régime de l'Entreprenant / Microentreprise",
        seuil: "CA annuel ≤ 50 000 000 FCFA",
        obligations: "Impôt synthétique ou taxe d'État de l'entreprenant, Système Minimal de Trésorerie (SMT)."
      },
      {
        regime: "Régime du Réel Simplifié (RSI)",
        seuil: "50 000 000 < CA ≤ 200 000 000 FCFA",
        obligations: "Liasse fiscale SYSCOHADA allégée, déclarations mensuelles de TVA."
      },
      {
        regime: "Régime du Réel Normal (RNI)",
        seuil: "CA annuel > 200 000 000 FCFA",
        obligations: "Liasse fiscale SYSCOHADA normale, états financiers certifiés selon seuils."
      }
    ]
  },
  SN: {
    pays: "Sénégal (DGID / SYSCOHADA)",
    devise: "FCFA",
    tvaStandard: "18 % (seuil d'assujettissement : 50 millions FCFA)",
    dateBilan: "Au plus tard le 30 avril de l'année N+1 auprès de la DGID.",
    paliers: [
      {
        regime: "Contribution Globale Unique (CGU)",
        seuil: "CA annuel ≤ 50 000 000 FCFA",
        obligations: "Impôt synthétique libératoire (commerce et prestations), comptabilité simplifiée."
      },
      {
        regime: "Régime du Réel Simplifié",
        seuil: "50 000 000 < CA ≤ 100 000 000 FCFA",
        obligations: "Bilan et compte de résultat SYSCOHADA, déclaration TVA mensuelle."
      },
      {
        regime: "Régime du Réel Normal",
        seuil: "CA annuel > 100 000 000 FCFA",
        obligations: "États financiers complets SYSCOHADA, IS 30 %."
      }
    ]
  },
  TG: {
    pays: "Togo (OTR / SYSCOHADA)",
    devise: "FCFA",
    tvaStandard: "18 % (seuil : 60 millions FCFA)",
    dateBilan: "31 mars (entreprises individuelles) / 30 avril (sociétés) de l'année N+1.",
    paliers: [
      {
        regime: "Taxe Professionnelle Unique (TPU)",
        seuil: "CA annuel ≤ 60 000 000 FCFA",
        obligations: "Régime déclaratif ou forfaitaire selon CA, Système Minimal de Trésorerie."
      },
      {
        regime: "Régime du Réel (Simplifié / Normal)",
        seuil: "CA annuel > 60 000 000 FCFA",
        obligations: "Liasse SYSCOHADA complète déposée à l'OTR, TVA 18 %, IS 27 %."
      }
    ]
  },
  CM: {
    pays: "Cameroun (DGI / OHADA)",
    devise: "FCFA",
    tvaStandard: "19,25 % (17,5 % + 10 % CAC)",
    dateBilan: "Au plus tard le 15 mars de l'année N+1 (Déclaration Statistique et Fiscale - DSF).",
    paliers: [
      {
        regime: "Impôt Libératoire",
        seuil: "CA annuel < 10 000 000 FCFA",
        obligations: "Paiement trimestriel forfaitaire auprès de la commune/centre des impôts."
      },
      {
        regime: "Régime Simplifié",
        seuil: "10 000 000 ≤ CA < 50 000 000 FCFA",
        obligations: "DSF simplifiée OHADA, acomptes mensuels d'impôt sur le revenu."
      },
      {
        regime: "Régime du Réel",
        seuil: "CA annuel ≥ 50 000 000 FCFA",
        obligations: "DSF complète OHADA, facturation obligatoire de la TVA à 19,25 %."
      }
    ]
  },
  FR: {
    pays: "France (DGFiP / PCG)",
    devise: "EUR (€)",
    tvaStandard: "20 % (franchise en base selon seuils ventes / services)",
    dateBilan: "2e jour ouvré suivant le 1er mai (liasse fiscale) + dépôt au greffe sous 1 mois après AGO.",
    paliers: [
      {
        regime: "Micro-entreprise",
        seuil: "CA ≤ 188 700 € (ventes) / 77 700 € (services)",
        obligations: "Livre des recettes, déclaration URSSAF mensuelle ou trimestrielle, pas de bilan comptable."
      },
      {
        regime: "Régime Réel Simplifié (RSI)",
        seuil: "CA ≤ 840 000 € (ventes) / 254 000 € (services)",
        obligations: "Bilan et compte de résultat simplifiés (liasse 2033), acomptes semestriels de TVA."
      },
      {
        regime: "Régime Réel Normal (RN)",
        seuil: "CA > 840 000 € (ventes) / 254 000 € (services)",
        obligations: "Liasse fiscale complète (2050-2059), déclarations mensuelles de TVA."
      }
    ]
  }
};

const MODULES_FORMATION = [
  {
    titre: "Module 1 : Tableau de Prospérité (TP) & Règle des 3 Calebasses",
    duree: "6 min",
    etapes: [
      "Saisissez chaque article (Libellé), la Quantité (QTE), le Prix de Production/Achat Unitaire (PPU/PAU) et le Prix de Vente Unitaire (PVU).",
      "Le logiciel calcule automatiquement le Revenu Brut (RB), la Dépense (D) et le Bénéfice Brut (BB = RB - D).",
      "La Règle des Trois Calebasses (RTC) répartit 30 % du BB en 3 parts égales : Salaire Fixe (SF), Épargnes (E) et Croissances (C). Les 70 % restants forment le Bénéfice Net (BN), ventilé entre Planification de Vie (PV selon la taille de famille X) et Fond de Trésorerie (FT)."
    ]
  },
  {
    titre: "Module 2 : Tableau de Remboursement des Dettes (TR)",
    duree: "5 min",
    etapes: [
      "Utilisez le Tableau de Remboursement dès que votre entreprise a des créanciers ou emprunts à apurer.",
      "Sur les 30 % du Bénéfice Brut, deux tiers (2/3) sont automatiquement alloués au Remboursement de Dette mensuel (RD Mois) avec projection annuelle (RD Années = Mois × 12).",
      "Le tiers restant (1/3) alimente équitablement les trois calebasses (SF, E, C), tandis que les 70 % de Bénéfice Net préservent votre trésorerie."
    ]
  },
  {
    titre: "Module 3 : Gestion des Stocks, Paliers d'Alerte & Entrepôt",
    duree: "4 min",
    etapes: [
      "Enregistrez chaque article dans l'onglet Entrepôt & Stock avec son prix unitaire en FCFA et son stock initial.",
      "Définissez un Palier d'Alerte (seuil minimum) : dès que la quantité atteint ou passe sous ce seuil, une alerte rouge apparaît automatiquement.",
      "Configurez vos rayonnages et utilisez le module Calepinage pour optimiser le chargement de vos palettes et conteneurs."
    ]
  },
  {
    titre: "Module 4 : Facturation PDF, Historique Mois/Année & Fiscalité",
    duree: "5 min",
    etapes: [
      "Renseignez votre Raison Sociale et votre N° IFU / RCCM dans l'onglet Entrepôt pour personnaliser vos factures.",
      "Éditez vos factures avec TVA et exportez-les en PDF : chaque facture est archivée dans l'historique filtrable par Mois et Année.",
      "Consultez l'onglet Paliers Fiscaux & Bilan selon votre pays (Bénin, Côte d'Ivoire, Sénégal, Togo, Cameroun, France) et sauvegardez régulièrement vos données dans le Cloud."
    ]
  }
];

function echapperHTML(str) {
  return String(str ?? "")
    .replace(/&/g, "&")
    .replace(/</g, "<")
    .replace(/>/g, ">")
    .replace(/"/g, """);
}

window.TriCaleEnterprise = {
  state: {
    profil: { raisonSociale: "", ifu: "" },
    stocks: [],
    racks: [],
    historique: [],
    factureLignes: []
  },

  init() {
    this.capturerParrainURL();
    this.chargerLocal();
    this.bindEvents();
    this.rafraichirStock();
    this.rafraichirRacks();
    this.rafraichirHistorique();
    this.afficherFiscalite("BJ");
    this.afficherFormation();
    this.initFacturation();
  },

  capturerParrainURL() {
    try {
      const params = new URLSearchParams(window.location.search);
      const ref = (params.get("ref") || params.get("parrain") || "").trim().toUpperCase();
      if (ref) {
        localStorage.setItem("tricale_code_parrain", ref);
      }
      const savedRef = localStorage.getItem("tricale_code_parrain") || "";
      const inputParrain = document.getElementById("paywallParrainInput");
      if (inputParrain && savedRef) {
        inputParrain.value = savedRef;
      }
    } catch (e) {
      console.warn("Lecture paramètre parrain ignorée:", e);
    }
  },

  chargerLocal() {
    try {
      const saved = localStorage.getItem("tricale_ent_data_v2");
      if (saved) {
        const parsed = JSON.parse(saved);
        this.state = { ...this.state, ...parsed };
      }
    } catch (e) {
      console.warn("Erreur lecture stockage local entreprise:", e);
    }

    const inputRS = document.getElementById("entRaisonSociale");
    const inputIfu = document.getElementById("entIdentifiantFiscal");
    if (inputRS) inputRS.value = this.state.profil.raisonSociale || "";
    if (inputIfu) inputIfu.value = this.state.profil.ifu || "";
  },

  sauvegarderLocal() {
    localStorage.setItem("tricale_ent_data_v2", JSON.stringify(this.state));
  },

  ajouterHistorique(type, detail, valeurTexte) {
    const now = new Date();
    const yyyy = String(now.getFullYear());
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");

    this.state.historique.unshift({
      id: Date.now(),
      dateISO: `${yyyy}-${mm}-${dd}`,
      annee: yyyy,
      mois: mm,
      type,
      detail,
      valeur: valeurTexte
    });
    this.sauvegarderLocal();
    this.rafraichirHistorique();
  },

  bindEvents() {
    const saveProfil = () => {
      this.state.profil.raisonSociale = document.getElementById("entRaisonSociale")?.value.trim() || "";
      this.state.profil.ifu = document.getElementById("entIdentifiantFiscal")?.value.trim() || "";
      this.sauvegarderLocal();
      this.majApercuFacture();
    };
    document.getElementById("entRaisonSociale")?.addEventListener("input", saveProfil);
    document.getElementById("entIdentifiantFiscal")?.addEventListener("input", saveProfil);

    document.getElementById("btnAjouterStock")?.addEventListener("click", () => {
      const nom = document.getElementById("stkNom").value.trim();
      const prix = parseFloat(document.getElementById("stkPrix").value) || 0;
      const qte = parseInt(document.getElementById("stkQte").value, 10) || 0;
      const seuil = parseInt(document.getElementById("stkSeuilAlerte").value, 10) || 0;
      const unite = document.getElementById("stkUnite").value.trim() || "unités";
      if (!nom) return alert("Veuillez saisir la désignation de l'article.");

      const existant = this.state.stocks.find((s) => s.nom.toLowerCase() === nom.toLowerCase());
      if (existant) {
        existant.prix = prix;
        existant.qte = qte;
        existant.seuil = seuil;
        existant.unite = unite;
      } else {
        this.state.stocks.push({ id: Date.now(), nom, prix, qte, seuil, unite });
      }
      this.ajouterHistorique("Stock", `Mise à jour stock : ${nom}`, `${qte} ${unite}`);
      this.sauvegarderLocal();
      this.rafraichirStock();
      document.getElementById("stkNom").value = "";
    });

    document.getElementById("btnAjouterRack")?.addEventListener("click", () => {
      const nom = document.getElementById("rackNom").value.trim();
      const capacite = parseInt(document.getElementById("rackCapacite").value, 10) || 1;
      const occupees = parseInt(document.getElementById("rackOccupees").value, 10) || 0;
      if (!nom) return alert("Veuillez nommer le rayonnage.");

      this.state.racks.push({ id: Date.now(), nom, capacite, occupees: Math.min(occupees, capacite) });
      this.ajouterHistorique("Entrepôt", `Ajout rayonnage : ${nom}`, `${occupees}/${capacite} pal.`);
      this.sauvegarderLocal();
      this.rafraichirRacks();
      document.getElementById("rackNom").value = "";
    });

    document.getElementById("btnAjouterLigneFacture")?.addEventListener("click", () => {
      const desc = document.getElementById("facLigneDesc").value.trim();
      const qte = parseFloat(document.getElementById("facLigneQte").value) || 1;
      const pu = parseFloat(document.getElementById("facLignePU").value) || 0;
      if (!desc) return alert("Saisissez la désignation de la ligne.");

      this.state.factureLignes.push({ desc, qte, pu });
      document.getElementById("facLigneDesc").value = "";
      this.majApercuFacture();
    });

    ["facNumero", "facDate", "facClientNom", "facClientContact", "facTva"].forEach((id) => {
      document.getElementById(id)?.addEventListener("input", () => this.majApercuFacture());
    });

    document.getElementById("btnResetFacture")?.addEventListener("click", () => {
      this.state.factureLignes = [];
      this.majApercuFacture();
    });

    document.getElementById("btnValiderEtImprimerFacture")?.addEventListener("click", () => {
      if (this.state.factureLignes.length === 0) {
        return alert("Ajoutez au moins une ligne à la facture avant de générer le PDF.");
      }
      const num = document.getElementById("facNumero").value || "FAC-001";
      const client = document.getElementById("facClientNom").value || "Client";
      const totalTTC = document.getElementById("prevTotalTTC").textContent;
      this.ajouterHistorique("Facture PDF", `${num} — Client : ${client}`, totalTTC);
      window.print();
    });

    document.getElementById("filtreAnnee")?.addEventListener("change", () => this.rafraichirHistorique());
    document.getElementById("filtreMois")?.addEventListener("change", () => this.rafraichirHistorique());

    document.getElementById("btnCloudBackup")?.addEventListener("click", () => this.sauvegarderCloud());
    document.getElementById("btnCloudRestore")?.addEventListener("click", () => this.restaurerCloud());
    document.getElementById("btnSyncCloudHeader")?.addEventListener("click", () => this.sauvegarderCloud());

    document.getElementById("selectPaysFiscal")?.addEventListener("change", (e) => {
      this.afficherFiscalite(e.target.value);
    });
  },

  rafraichirStock() {
    const tbody = document.getElementById("tableStockBody");
    const zoneAlertes = document.getElementById("zoneAlertesStock");
    if (!tbody || !zoneAlertes) return;

    const alertes = this.state.stocks.filter((s) => s.qte <= s.seuil);
    if (alertes.length > 0) {
      zoneAlertes.innerHTML = `
        <div class="alert-box alert-danger">
          <strong>⚠️ ALERTE PALIER DE STOCK (${alertes.length} référence(s) critique(s)) :</strong>
          ${alertes.map((a) => `${echapperHTML(a.nom)} (${a.qte} ${echapperHTML(a.unite)} restants / seuil ${a.seuil})`).join(" • ")}
        </div>`;
    } else if (this.state.stocks.length > 0) {
      zoneAlertes.innerHTML = `<div class="alert-box alert-ok">✅ Tous les niveaux de stock sont au-dessus de leurs paliers d'alerte.</div>`;
    } else {
      zoneAlertes.innerHTML = "";
    }

    if (this.state.stocks.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5" style="color:var(--text-muted); text-align:center;">Aucun article enregistré.</td></tr>`;
      return;
    }

    tbody.innerHTML = this.state.stocks
      .map((s) => {
        const critique = s.qte <= s.seuil;
        return `
          <tr>
            <td><strong>${echapperHTML(s.nom)}</strong><br><span style="font-size:0.75rem; color:var(--text-muted);">${s.prix.toLocaleString("fr-FR")} FCFA</span></td>
            <td><strong>${s.qte}</strong> ${echapperHTML(s.unite)}</td>
            <td>${s.seuil} ${echapperHTML(s.unite)}</td>
            <td>${critique ? '<span style="color:#fca5a5; font-weight:700;">🔴 Palier atteint</span>' : '<span style="color:#34d399;">🟢 Normal</span>'}</td>
            <td>
              <button class="btn-sm" onclick="TriCaleEnterprise.ajusterStock(${s.id}, -1)">-1</button>
              <button class="btn-sm" onclick="TriCaleEnterprise.ajusterStock(${s.id}, 1)">+1</button>
              <button class="btn-sm btn-danger" onclick="TriCaleEnterprise.supprimerStock(${s.id})">✕</button>
            </td>
          </tr>`;
      })
      .join("");
  },

  ajusterStock(id, delta) {
    const item = this.state.stocks.find((s) => s.id === id);
    if (!item) return;
    item.qte = Math.max(0, item.qte + delta);
    this.sauvegarderLocal();
    this.rafraichirStock();
  },

  supprimerStock(id) {
    this.state.stocks = this.state.stocks.filter((s) => s.id !== id);
    this.sauvegarderLocal();
    this.rafraichirStock();
  },

  rafraichirRacks() {
    const container = document.getElementById("listeRayonsContainer");
    if (!container) return;
    if (this.state.racks.length === 0) {
      container.innerHTML = `<p style="color:var(--text-muted); font-size:0.85rem;">Aucun rayonnage configuré.</p>`;
      return;
    }
    container.innerHTML = this.state.racks
      .map((r) => {
        const taux = Math.round((r.occupees / r.capacite) * 100);
        return `
          <div style="background:var(--bg); border:1px solid var(--border); border-radius:8px; padding:10px; margin-bottom:8px; display:flex; justify-content:space-between; align-items:center;">
            <div>
              <strong>${echapperHTML(r.nom)}</strong>
              <div style="font-size:0.8rem; color:var(--text-muted);">Occupation : ${r.occupees} / ${r.capacite} palettes (${taux}%)</div>
            </div>
            <button class="btn-sm btn-danger" onclick="TriCaleEnterprise.supprimerRack(${r.id})">Supprimer</button>
          </div>`;
      })
      .join("");
  },

  supprimerRack(id) {
    this.state.racks = this.state.racks.filter((r) => r.id !== id);
    this.sauvegarderLocal();
    this.rafraichirRacks();
  },

  initFacturation() {
    const dateInput = document.getElementById("facDate");
    if (dateInput && !dateInput.value) {
      dateInput.value = new Date().toISOString().slice(0, 10);
    }
    this.majApercuFacture();
  },

  majApercuFacture() {
    const setTxt = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };
    setTxt("prevEmetteurNom", this.state.profil.raisonSociale || "VOTRE ENTREPRISE");
    setTxt("prevEmetteurIfu", `IFU / RCCM : ${this.state.profil.ifu || "Non renseigné"}`);
    setTxt("prevFacNum", `N° ${document.getElementById("facNumero")?.value || "FAC-2026-001"}`);
    setTxt("prevFacDate", `Date : ${document.getElementById("facDate")?.value || ""}`);
    setTxt("prevClientNom", document.getElementById("facClientNom")?.value || "—");
    setTxt("prevClientContact", document.getElementById("facClientContact")?.value || "—");

    const tauxTva = parseFloat(document.getElementById("facTva")?.value) || 0;
    setTxt("prevTauxTva", tauxTva);

    const tbody = document.getElementById("prevFacLignes");
    if (!tbody) return;
    let totalHT = 0;

    tbody.innerHTML = this.state.factureLignes
      .map((l, idx) => {
        const sousTotal = l.qte * l.pu;
        totalHT += sousTotal;
        return `
          <tr>
            <td>${echapperHTML(l.desc)}</td>
            <td>${l.qte}</td>
            <td>${l.pu.toLocaleString("fr-FR")} FCFA</td>
            <td>${sousTotal.toLocaleString("fr-FR")} FCFA <button class="btn-sm btn-danger" style="margin-left:6px;" onclick="TriCaleEnterprise.supprimerLigneFacture(${idx})">✕</button></td>
          </tr>`;
      })
      .join("");

    const montantTva = Math.round((totalHT * tauxTva) / 100);
    const totalTTC = totalHT + montantTva;

    setTxt("prevTotalHT", `${totalHT.toLocaleString("fr-FR")} FCFA`);
    setTxt("prevMontantTva", `${montantTva.toLocaleString("fr-FR")} FCFA`);
    setTxt("prevTotalTTC", `${totalTTC.toLocaleString("fr-FR")} FCFA`);
  },

  supprimerLigneFacture(idx) {
    this.state.factureLignes.splice(idx, 1);
    this.majApercuFacture();
  },

  rafraichirHistorique() {
    const tbody = document.getElementById("tableHistoriqueBody");
    if (!tbody) return;

    const anneeSel = document.getElementById("filtreAnnee")?.value || "ALL";
    const moisSel = document.getElementById("filtreMois")?.value || "ALL";

    const listeFiltree = this.state.historique.filter((item) => {
      const okAnnee = anneeSel === "ALL" || item.annee === anneeSel;
      const okMois = moisSel === "ALL" || item.mois === moisSel;
      return okAnnee && okMois;
    });

    if (listeFiltree.length === 0) {
      tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; color:var(--text-muted);">Aucune opération enregistrée pour cette période.</td></tr>`;
      return;
    }

    tbody.innerHTML = listeFiltree
      .map(
        (h) => `
        <tr>
          <td>${echapperHTML(h.dateISO)}</td>
          <td><strong>${echapperHTML(h.type)}</strong></td>
          <td>${echapperHTML(h.detail)}</td>
          <td>${echapperHTML(h.valeur)}</td>
        </tr>`
      )
      .join("");
  },

  async sauvegarderCloud() {
    const code = localStorage.getItem("tricale_licence_code");
    const statusEl = document.getElementById("cloudStatusMsg");
    if (!code) return alert("Aucune licence active détectée.");

    if (statusEl) statusEl.textContent = "⏳ Sauvegarde Cloud en cours...";
    try {
      const snapshot = {
        enterprise: this.state,
        calepinageColis: JSON.parse(localStorage.getItem("tricale_colis_v2") || "[]")
      };
      const res = await fetch(`${window.LICENCE_API_URL}/api/cloud/backup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, snapshot })
      });
      const data = await res.json();
      if (!data.succes) throw new Error(data.erreur || "Erreur Cloud");

      const msg = `☁️ Sauvegarde Cloud réussie le ${new Date(data.sauvegardeLe).toLocaleString("fr-FR")}`;
      if (statusEl) statusEl.textContent = msg;
      alert(msg);
    } catch (err) {
      if (statusEl) statusEl.textContent = `❌ ${err.message}`;
      alert(`Erreur sauvegarde Cloud : ${err.message}`);
    }
  },

  async restaurerCloud() {
    const code = localStorage.getItem("tricale_licence_code");
    const statusEl = document.getElementById("cloudStatusMsg");
    if (!code) return alert("Aucune licence active détectée.");

    if (!confirm("Restaurer les données depuis le Cloud remplacera les données locales actuelles. Continuer ?")) return;

    if (statusEl) statusEl.textContent = "⏳ Restauration depuis le Cloud...";
    try {
      const res = await fetch(`${window.LICENCE_API_URL}/api/cloud/restore`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code })
      });
      const data = await res.json();
      if (!data.succes) throw new Error(data.erreur || "Aucune sauvegarde trouvée");

      if (data.snapshot?.enterprise) {
        this.state = { ...this.state, ...data.snapshot.enterprise };
        this.sauvegarderLocal();
      }
      if (data.snapshot?.calepinageColis) {
        localStorage.setItem("tricale_colis_v2", JSON.stringify(data.snapshot.calepinageColis));
      }
      this.chargerLocal();
      this.rafraichirStock();
      this.rafraichirRacks();
      this.rafraichirHistorique();
      this.majApercuFacture();

      const msg = `✅ Restauration réussie (archive du ${new Date(data.sauvegardeLe).toLocaleString("fr-FR")})`;
      if (statusEl) statusEl.textContent = msg;
      alert(msg);
    } catch (err) {
      if (statusEl) statusEl.textContent = `❌ ${err.message}`;
      alert(`Erreur restauration Cloud : ${err.message}`);
    }
  },

  afficherFiscalite(codePays) {
    const info = DONNEES_FISCALES_PAYS[codePays] || DONNEES_FISCALES_PAYS.BJ;
    const container = document.getElementById("contenuFiscalPays");
    if (!container) return;

    container.innerHTML = `
      <div style="background:var(--bg); padding:14px; border-radius:8px; border:1px solid var(--border); margin-bottom:14px;">
        <h3 style="margin-bottom:6px; color:#60a5fa;">${info.pays}</h3>
        <p style="font-size:0.88rem; margin-bottom:4px;"><strong>📅 Date limite de dépôt de bilan :</strong> ${info.dateBilan}</p>
        <p style="font-size:0.88rem;"><strong>🧾 TVA applicable :</strong> ${info.tvaStandard}</p>
      </div>
      <table>
        <thead>
          <tr><th>Régime Fiscal</th><th>Seuil de Chiffre d'Affaires</th><th>Obligations Comptables & Fiscales</th></tr>
        </thead>
        <tbody>
          ${info.paliers
            .map(
              (p) => `
              <tr>
                <td><strong>${p.regime}</strong></td>
                <td><span style="color:#34d399; font-weight:600;">${p.seuil}</span></td>
                <td>${p.obligations}</td>
              </tr>`
            )
            .join("")}
        </tbody>
      </table>`;
  },

  afficherFormation() {
    const container = document.getElementById("contenuKitFormation");
    if (!container) return;

    container.innerHTML = MODULES_FORMATION.map(
      (m) => `
      <div style="background:var(--bg); border:1px solid var(--border); border-radius:10px; padding:14px;">
        <div style="display:flex; justify-content:space-between; margin-bottom:8px;">
          <strong style="color:#60a5fa;">${m.titre}</strong>
          <span style="font-size:0.75rem; background:var(--surface-2); padding:2px 8px; border-radius:999px;">⏱ ${m.duree}</span>
        </div>
        <ol style="padding-left:18px; font-size:0.84rem; color:var(--text-muted);">
          ${m.etapes.map((e) => `<li style="margin-bottom:6px;">${e}</li>`).join("")}
        </ol>
      </div>`
    ).join("");
  }
};