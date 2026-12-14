(function () {
  "use strict";

  const STORAGE_KEY = "tricale_pro_state_v1";

  const DEFAULT_STATE = {
    support: {
      L: 1200,
      W: 800,
      H: 1800,
      poidsMax: 1000,
      tare: 25
    },
    colis: [
      {
        id: "c-1",
        nom: "Carton Standard A",
        L: 400,
        W: 300,
        H: 250,
        poids: 12,
        qte: 40,
        couleur: "#3b82f6"
      }
    ],
    stock: [
      {
        id: "s-1",
        nom: "Sac Riz 50kg",
        prix: 22000,
        qte: 25,
        seuilAlerte: 10,
        unite: "sacs"
      }
    ],
    entreprise: {
      raisonSociale: "COPrASaU COOP-CA / TriCale Pro",
      identifiantFiscal: "0 2020 1179 5765"
    },
    rayons: [
      { id: "r-1", nom: "Allée A - Rack 1", capacite: 36, occupees: 12 }
    ],
    facture: {
      numero: "FAC-2026-001",
      date: new Date().toISOString().slice(0, 10),
      clientNom: "",
      clientContact: "",
      tva: 18,
      lignes: []
    },
    historique: [
      {
        date: new Date().toISOString().slice(0, 10),
        type: "Initialisation",
        detail: "Ouverture de l'espace TriCale Pro",
        montant: "0 FCFA"
      }
    ]
  };

  const FISCALITE_PAYS = {
    BJ: {
      titre: "🇧🇯 Bénin — DGI / SYSCOHADA",
      echeance: "Dépôt des états financiers au plus tard le 30 avril (ou 30 juin selon régime/forme juridique).",
      paliers: [
        "TPS / Micro-entreprise : forfait / pourcentage selon seuil d'activité.",
        "Régime réel simplifié / normal : IS (en général 25 % à 30 % selon activité et barème en vigueur).",
        "TVA standard : 18 % (à vérifier selon exonérations)."
      ]
    },
    CI: {
      titre: "🇨🇮 Côte d'Ivoire — DGI / SYSCOHADA",
      echeance: "Dépôt des états financiers annuels : 30 mai (personnes morales soumises au réel).",
      paliers: [
        "Impôt synthétique / Micro : régimes dédiés aux petits CA.",
        "Impôt sur les bénéfices industriels et commerciaux (IS / BIC) : taux selon barème DGI.",
        "TVA standard : 18 %."
      ]
    },
    SN: {
      titre: "🇸🇳 Sénégal — DGID / SYSCOHADA",
      echeance: "Déclaration annuelle des résultats / états financiers : 30 avril.",
      paliers: [
        "Contribution globale unique (CGU) / Synthétique selon seuils.",
        "IS / IR : selon régime fiscal applicable.",
        "TVA standard : 18 %."
      ]
    },
    TG: {
      titre: "🇹🇬 Togo — OTR / SYSCOHADA",
      echeance: "Dépôt des états financiers : généralement avant le 31 mars / 30 avril selon statut.",
      paliers: [
        "Taxe professionnelle unique (TPU) pour petites structures.",
        "IS : selon barème OTR en vigueur.",
        "TVA standard : 18 %."
      ]
    },
    CM: {
      titre: "🇨🇲 Cameroun — DGI / OHADA",
      echeance: "Déclaration statistique et fiscale (DSF) : au plus tard le 15 mars.",
      paliers: [
        "Impôt libératoire / Régime simplifié / Régime réel selon CA.",
        "IS : taux standard et minimum de perception selon loi de finances.",
        "TVA : 19,25 % (centimes additionnels inclus)."
      ]
    },
    FR: {
      titre: "🇫🇷 France — DGFiP / PCG",
      echeance: "Clôture au 31/12 : liasse fiscale en mai (télédéclaration).",
      paliers: [
        "Micro-entreprise : abattement forfaitaire selon activité.",
        "IS : taux réduit PME sous conditions, puis taux normal.",
        "TVA : 20 % (taux réduits selon catégories)."
      ]
    }
  };

  const KIT_FORMATION = [
    {
      titre: "1. Calepinage & Charges",
      texte: "Sélectionnez le support (Palette Europe, Conteneur 20'/40'), ajoutez vos colis avec dimensions et poids, puis archivez le schéma dans l'historique."
    },
    {
      titre: "2. Stock & Paliers d'Alerte",
      texte: "Définissez un seuil d'alerte par article. Les ruptures ou stocks bas apparaissent automatiquement en rouge dans l'onglet Entrepôt."
    },
    {
      titre: "3. Facturation PDF",
      texte: "Renseignez les coordonnées de votre société dans l'onglet Entrepôt, ajoutez vos lignes de facture, puis imprimez ou enregistrez en PDF."
    },
    {
      titre: "4. Sauvegarde Cloud & Renouvellement",
      texte: "Utilisez votre clé active pour sauvegarder et restaurer vos données sur le Cloud. Avant l'échéance annuelle, effectuez le renouvellement manuel."
    }
  ];

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(DEFAULT_STATE);
      const parsed = JSON.parse(raw);
      return {
        ...structuredClone(DEFAULT_STATE),
        ...parsed,
        support: { ...DEFAULT_STATE.support, ...(parsed.support || {}) },
        entreprise: { ...DEFAULT_STATE.entreprise, ...(parsed.entreprise || {}) },
        facture: { ...DEFAULT_STATE.facture, ...(parsed.facture || {}) }
      };
    } catch (_) {
      return structuredClone(DEFAULT_STATE);
    }
  }

  let state = loadState();

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  function formatFcfa(n) {
    return `${Math.round(Number(n) || 0).toLocaleString("fr-FR")} FCFA`;
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&")
      .replace(/</g, "<")
      .replace(/>/g, ">")
      .replace(/"/g, """);
  }

  function ajouterHistorique(type, detail, montant, dateStr) {
    const d = dateStr || new Date().toISOString().slice(0, 10);
    state.historique.unshift({ date: d, type, detail, montant });
    saveState();
    renderHistorique();
  }

  // --- Navigation par onglets ---
  function initNavigation() {
    const tabs = document.querySelectorAll(".nav-tab[data-view]");
    const sections = document.querySelectorAll(".view-section");
    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        const target = tab.dataset.view;
        tabs.forEach((t) => t.classList.toggle("active", t === tab));
        sections.forEach((sec) => sec.classList.toggle("active", sec.id === `view-${target}`));
        if (target === "calepinage") renderCalepinage();
        if (target === "entrepot") renderEntrepot();
        if (target === "facturation") renderFacture();
        if (target === "historique") renderHistorique();
        if (target === "fiscalite") renderFiscalite();
        if (target === "formation") renderFormation();
      });
    });
  }

  // --- Calepinage ---
  function initCalepinage() {
    const preset = document.getElementById("presetSupport");
    const ids = ["supL", "supW", "supH", "supPoidsMax", "supTare"];

    document.getElementById("supL").value = state.support.L;
    document.getElementById("supW").value = state.support.W;
    document.getElementById("supH").value = state.support.H;
    document.getElementById("supPoidsMax").value = state.support.poidsMax;
    document.getElementById("supTare").value = state.support.tare;

    preset?.addEventListener("change", () => {
      if (preset.value === "custom") return;
      const [L, W, H] = preset.value.split("x").map(Number);
      state.support.L = L;
      state.support.W = W;
      state.support.H = H;
      document.getElementById("supL").value = L;
      document.getElementById("supW").value = W;
      document.getElementById("supH").value = H;
      saveState();
      renderCalepinage();
    });

    ids.forEach((id) => {
      document.getElementById(id)?.addEventListener("input", () => {
        state.support.L = Math.max(1, Number(document.getElementById("supL").value) || 1200);
        state.support.W = Math.max(1, Number(document.getElementById("supW").value) || 800);
        state.support.H = Math.max(1, Number(document.getElementById("supH").value) || 1800);
        state.support.poidsMax = Math.max(1, Number(document.getElementById("supPoidsMax").value) || 1000);
        state.support.tare = Math.max(0, Number(document.getElementById("supTare").value) || 0);
        saveState();
        renderCalepinage();
      });
    });

    document.getElementById("btnAjouterColis")?.addEventListener("click", () => {
      const nom = (document.getElementById("colisNom").value || "Colis").trim();
      const L = Math.max(1, Number(document.getElementById("colisL").value) || 300);
      const W = Math.max(1, Number(document.getElementById("colisW").value) || 200);
      const H = Math.max(1, Number(document.getElementById("colisH").value) || 200);
      const poids = Math.max(0, Number(document.getElementById("colisPoids").value) || 0);
      const qte = Math.max(1, Number(document.getElementById("colisQte").value) || 1);
      const couleur = document.getElementById("colisCouleur").value || "#3b82f6";

      state.colis.push({ id: `c-${Date.now()}`, nom, L, W, H, poids, qte, couleur });
      saveState();
      renderCalepinage();
    });

    document.getElementById("btnEnregistrerCalepinageHisto")?.addEventListener("click", () => {
      const totalQte = state.colis.reduce((acc, c) => acc + c.qte, 0);
      const totalPoids = state.colis.reduce((acc, c) => acc + c.qte * c.poids, 0) + state.support.tare;
      ajouterHistorique("Calepinage", `${state.colis.length} type(s) de colis (${totalQte} u.)`, `${totalPoids.toFixed(1)} kg`);
      alert("Calepinage archivé dans l'historique.");
    });
  }

  function renderCalepinage() {
    const listEl = document.getElementById("listeColisContainer");
    if (listEl) {
      listEl.innerHTML = state.colis
        .map(
          (c) => `
          <div style="display:flex; justify-content:space-between; align-items:center; padding:6px 8px; border:1px solid var(--border); border-radius:8px; margin-bottom:6px; font-size:0.82rem;">
            <span><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${escapeHtml(c.couleur)};margin-right:6px;"></span><strong>${escapeHtml(c.nom)}</strong> (${c.L}×${c.W}×${c.H} mm • ${c.qte} u.)</span>
            <button class="btn-danger btn-sm" data-del-colis="${c.id}">✕</button>
          </div>`
        )
        .join("");
      listEl.querySelectorAll("[data-del-colis]").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.colis = state.colis.filter((item) => item.id !== btn.dataset.delColis);
          saveState();
          renderCalepinage();
        });
      });
    }

    const sup = state.support;
    const volSupport = sup.L * sup.W * sup.H;
    let totalDemande = 0;
    let totalPlaces = 0;
    let volColisPlaces = 0;
    let poidsMarchandises = 0;
    let maxHauteur = 0;
    let maxCouches = 0;

    const placements = [];

    state.colis.forEach((c) => {
      totalDemande += c.qte;
      const perRow = Math.max(1, Math.floor(sup.L / c.L));
      const perCol = Math.max(1, Math.floor(sup.W / c.W));
      const couchesMax = Math.max(1, Math.floor(sup.H / c.H));
      const capParSupport = perRow * perCol * couchesMax;
      const places = Math.min(c.qte, capParSupport);

      totalPlaces += places;
      volColisPlaces += places * (c.L * c.W * c.H);
      poidsMarchandises += places * c.poids;

      const couchesUtilisees = places > 0 ? Math.min(couchesMax, Math.ceil(places / Math.max(1, perRow * perCol))) : 0;
      maxCouches = Math.max(maxCouches, couchesUtilisees);
      maxHauteur = Math.max(maxHauteur, couchesUtilisees * c.H);

      placements.push({ ...c, places, perRow, perCol, couchesUtilisees });
    });

    const poidsTotal = poidsMarchandises + sup.tare;
    const pctVol = volSupport > 0 ? Math.min(100, (volColisPlaces / volSupport) * 100) : 0;
    const nbSupports = Math.max(1, Math.ceil(totalDemande / Math.max(1, placements.reduce((a, p) => a + (p.perRow * p.perCol * Math.max(1, Math.floor(sup.H / p.H))), 0) || 1)));

    document.getElementById("kpiPlaces").textContent = `${totalPlaces} / ${totalDemande}`;
    document.getElementById("kpiSupports").textContent = `${nbSupports} support(s) estimé(s)`;
    document.getElementById("kpiVolume").textContent = `${pctVol.toFixed(1)} %`;
    document.getElementById("kpiPoids").textContent = `${poidsTotal.toFixed(1)} kg`;
    const statutEl = document.getElementById("kpiPoidsStatut");
    if (poidsTotal > sup.poidsMax) {
      statutEl.textContent = `Dépassement (${sup.poidsMax} kg max)`;
      statutEl.style.color = "#f87171";
    } else {
      statutEl.textContent = "Conforme";
      statutEl.style.color = "#34d399";
    }
    document.getElementById("kpiHauteur").textContent = `${maxHauteur} mm`;
    document.getElementById("kpiCouches").textContent = `${maxCouches} couche(s)`;

    const canvas = document.getElementById("calepinageCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const pad = 40;
    const scale = Math.min((canvas.width - pad * 2) / sup.L, (canvas.height - pad * 2) / sup.W);
    const drawW = sup.L * scale;
    const drawH = sup.W * scale;
    const ox = (canvas.width - drawW) / 2;
    const oy = (canvas.height - drawH) / 2;

    ctx.fillStyle = "#1e293b";
    ctx.fillRect(ox, oy, drawW, drawH);
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 2;
    ctx.strokeRect(ox, oy, drawW, drawH);

    let cursorX = ox;
    let cursorY = oy;
    placements.forEach((p) => {
      const boxW = Math.min(drawW, p.L * scale);
      const boxH = Math.min(drawH, p.W * scale);
      const countDraw = Math.min(p.places, p.perRow * p.perCol);
      for (let i = 0; i < countDraw; i++) {
        if (cursorX + boxW > ox + drawW + 1) {
          cursorX = ox;
          cursorY += boxH + 2;
        }
        if (cursorY + boxH > oy + drawH + 1) break;
        ctx.fillStyle = p.couleur;
        ctx.globalAlpha = 0.85;
        ctx.fillRect(cursorX + 1, cursorY + 1, Math.max(2, boxW - 2), Math.max(2, boxH - 2));
        ctx.globalAlpha = 1;
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 1;
        ctx.strokeRect(cursorX + 1, cursorY + 1, Math.max(2, boxW - 2), Math.max(2, boxH - 2));
        cursorX += boxW;
      }
    });
  }

  // --- Entrepôt & Stock ---
  function initEntrepot() {
    document.getElementById("entRaisonSociale").value = state.entreprise.raisonSociale;
    document.getElementById("entIdentifiantFiscal").value = state.entreprise.identifiantFiscal;

    ["entRaisonSociale", "entIdentifiantFiscal"].forEach((id) => {
      document.getElementById(id)?.addEventListener("input", () => {
        state.entreprise.raisonSociale = document.getElementById("entRaisonSociale").value;
        state.entreprise.identifiantFiscal = document.getElementById("entIdentifiantFiscal").value;
        saveState();
        renderFacture();
      });
    });

    document.getElementById("btnAjouterStock")?.addEventListener("click", () => {
      const nom = (document.getElementById("stkNom").value || "").trim();
      if (!nom) return alert("Veuillez saisir une désignation d'article.");
      const prix = Math.max(0, Number(document.getElementById("stkPrix").value) || 0);
      const qte = Math.max(0, Number(document.getElementById("stkQte").value) || 0);
      const seuilAlerte = Math.max(0, Number(document.getElementById("stkSeuilAlerte").value) || 0);
      const unite = (document.getElementById("stkUnite").value || "unités").trim();

      const existant = state.stock.find((s) => s.nom.toLowerCase() === nom.toLowerCase());
      if (existant) {
        existant.prix = prix;
        existant.qte = qte;
        existant.seuilAlerte = seuilAlerte;
        existant.unite = unite;
      } else {
        state.stock.push({ id: `s-${Date.now()}`, nom, prix, qte, seuilAlerte, unite });
      }
      saveState();
      ajouterHistorique("Stock", `Mise à jour : ${nom} (${qte} ${unite})`, formatFcfa(prix * qte));
      renderEntrepot();
    });

    document.getElementById("btnAjouterRack")?.addEventListener("click", () => {
      const nom = (document.getElementById("rackNom").value || "Rack").trim();
      const capacite = Math.max(1, Number(document.getElementById("rackCapacite").value) || 10);
      const occupees = Math.max(0, Math.min(capacite, Number(document.getElementById("rackOccupees").value) || 0));
      state.rayons.push({ id: `r-${Date.now()}`, nom, capacite, occupees });
      saveState();
      renderEntrepot();
    });
  }

  function renderEntrepot() {
    const alertZone = document.getElementById("zoneAlertesStock");
    const bas = state.stock.filter((s) => s.qte <= s.seuilAlerte);
    if (alertZone) {
      alertZone.innerHTML = bas.length
        ? `<div class="alert-box alert-danger">⚠️ <strong>Alerte de stock :</strong> ${bas.map((s) => `${escapeHtml(s.nom)} (${s.qte}/${s.seuilAlerte} ${escapeHtml(s.unite)})`).join(", ")}</div>`
        : `<div class="alert-box alert-ok">✅ Tous les articles sont au-dessus de leur palier d'alerte.</div>`;
    }

    const tbody = document.getElementById("tableStockBody");
    if (tbody) {
      tbody.innerHTML = state.stock
        .map((s) => {
          const alerte = s.qte <= s.seuilAlerte;
          return `
            <tr>
              <td><strong>${escapeHtml(s.nom)}</strong><br><span style="color:var(--text-muted);font-size:0.76rem;">${formatFcfa(s.prix)} / ${escapeHtml(s.unite)}</span></td>
              <td>${s.qte} ${escapeHtml(s.unite)}</td>
              <td>${s.seuilAlerte}</td>
              <td><span style="color:${alerte ? "#f87171" : "#34d399"};font-weight:700;">${alerte ? "ALERTE" : "OK"}</span></td>
              <td><button class="btn-danger btn-sm" data-del-stock="${s.id}">✕</button></td>
            </tr>`;
        })
        .join("");
      tbody.querySelectorAll("[data-del-stock]").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.stock = state.stock.filter((item) => item.id !== btn.dataset.delStock);
          saveState();
          renderEntrepot();
        });
      });
    }

    const racksEl = document.getElementById("listeRayonsContainer");
    if (racksEl) {
      racksEl.innerHTML = state.rayons
        .map((r) => {
          const pct = Math.round((r.occupees / Math.max(1, r.capacite)) * 100);
          return `
            <div style="padding:10px;border:1px solid var(--border);border-radius:8px;margin-bottom:8px;">
              <div style="display:flex;justify-content:space-between;font-size:0.86rem;">
                <strong>${escapeHtml(r.nom)}</strong>
                <span>${r.occupees} / ${r.capacite} (${pct}%)</span>
              </div>
              <div style="background:var(--bg);height:8px;border-radius:999px;margin-top:6px;overflow:hidden;">
                <div style="width:${pct}%;height:100%;background:var(--primary);"></div>
              </div>
            </div>`;
        })
        .join("");
    }
  }

  // --- Facturation PDF ---
  function initFacturation() {
    document.getElementById("facNumero").value = state.facture.numero;
    document.getElementById("facDate").value = state.facture.date;
    document.getElementById("facClientNom").value = state.facture.clientNom;
    document.getElementById("facClientContact").value = state.facture.clientContact;
    document.getElementById("facTva").value = state.facture.tva;

    ["facNumero", "facDate", "facClientNom", "facClientContact", "facTva"].forEach((id) => {
      document.getElementById(id)?.addEventListener("input", () => {
        state.facture.numero = document.getElementById("facNumero").value;
        state.facture.date = document.getElementById("facDate").value;
        state.facture.clientNom = document.getElementById("facClientNom").value;
        state.facture.clientContact = document.getElementById("facClientContact").value;
        state.facture.tva = Math.max(0, Number(document.getElementById("facTva").value) || 0);
        saveState();
        renderFacture();
      });
    });

    document.getElementById("btnAjouterLigneFacture")?.addEventListener("click", () => {
      const desc = (document.getElementById("facLigneDesc").value || "Prestation").trim();
      const qte = Math.max(1, Number(document.getElementById("facLigneQte").value) || 1);
      const pu = Math.max(0, Number(document.getElementById("facLignePU").value) || 0);
      state.facture.lignes.push({ desc, qte, pu });
      saveState();
      renderFacture();
    });

    document.getElementById("btnResetFacture")?.addEventListener("click", () => {
      state.facture.lignes = [];
      saveState();
      renderFacture();
    });

    document.getElementById("btnValiderEtImprimerFacture")?.addEventListener("click", () => {
      const totalHT = state.facture.lignes.reduce((acc, l) => acc + l.qte * l.pu, 0);
      const totalTTC = totalHT * (1 + state.facture.tva / 100);
      ajouterHistorique(
        "Facture",
        `${state.facture.numero} — ${state.facture.clientNom || "Client"}`,
        formatFcfa(totalTTC),
        state.facture.date
      );
      window.print();
    });
  }

  function renderFacture() {
    document.getElementById("prevEmetteurNom").textContent = state.entreprise.raisonSociale || "VOTRE ENTREPRISE";
    document.getElementById("prevEmetteurIfu").textContent = `IFU / RCCM : ${state.entreprise.identifiantFiscal || "Non renseigné"}`;
    document.getElementById("prevFacNum").textContent = `N° ${state.facture.numero || "FAC-001"}`;
    document.getElementById("prevFacDate").textContent = state.facture.date || "";
    document.getElementById("prevClientNom").textContent = state.facture.clientNom || "—";
    document.getElementById("prevClientContact").textContent = state.facture.clientContact || "—";

    const tbody = document.getElementById("prevFacLignes");
    let totalHT = 0;
    if (tbody) {
      tbody.innerHTML = state.facture.lignes
        .map((l) => {
          const ht = l.qte * l.pu;
          totalHT += ht;
          return `
            <tr>
              <td style="color:#0f172a;">${escapeHtml(l.desc)}</td>
              <td style="color:#0f172a;">${l.qte}</td>
              <td style="color:#0f172a;">${formatFcfa(l.pu)}</td>
              <td style="color:#0f172a;">${formatFcfa(ht)}</td>
            </tr>`;
        })
        .join("");
    }
    const taux = state.facture.tva || 0;
    const montantTva = totalHT * (taux / 100);
    const totalTTC = totalHT + montantTva;

    document.getElementById("prevTauxTva").textContent = taux;
    document.getElementById("prevTotalHT").textContent = formatFcfa(totalHT);
    document.getElementById("prevMontantTva").textContent = formatFcfa(montantTva);
    document.getElementById("prevTotalTTC").textContent = formatFcfa(totalTTC);
  }

  // --- Historique & Cloud ---
  function getWorkerBaseUrl() {
    if (typeof window.TRICALE_WORKER_URL === "string" && window.TRICALE_WORKER_URL.trim()) {
      return window.TRICALE_WORKER_URL.replace(/\/+$/, "");
    }
    return "https://tricale-pro-api.workers.dev";
  }

  function getActiveLicenceCode() {
    return (
      localStorage.getItem("tricale_licence_code") ||
      document.getElementById("paywallCodeInput")?.value ||
      ""
    )
      .trim()
      .toUpperCase();
  }

  async function cloudBackup() {
    const code = getActiveLicenceCode();
    const msgEl = document.getElementById("cloudStatusMsg");
    if (!code) {
      alert("Activez d'abord votre clé de licence pour sauvegarder sur le Cloud.");
      return;
    }
    if (msgEl) msgEl.textContent = "Sauvegarde Cloud en cours...";
    try {
      const resp = await fetch(`${getWorkerBaseUrl()}/api/cloud/backup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, snapshot: state })
      });
      const data = await resp.json();
      if (!resp.ok || !data.succes) {
        if (msgEl) msgEl.textContent = data.erreur || "Échec de la sauvegarde Cloud.";
        return;
      }
      if (msgEl) msgEl.textContent = `✅ Sauvegarde Cloud réussie (${data.sauvegardeLe}).`;
    } catch (_) {
      if (msgEl) msgEl.textContent = "Erreur réseau lors de la sauvegarde Cloud.";
    }
  }

  async function cloudRestore() {
    const code = getActiveLicenceCode();
    const msgEl = document.getElementById("cloudStatusMsg");
    if (!code) {
      alert("Activez d'abord votre clé de licence pour restaurer depuis le Cloud.");
      return;
    }
    if (msgEl) msgEl.textContent = "Restauration Cloud en cours...";
    try {
      const resp = await fetch(`${getWorkerBaseUrl()}/api/cloud/restore`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code })
      });
      const data = await resp.json();
      if (!resp.ok || !data.succes || !data.snapshot) {
        if (msgEl) msgEl.textContent = data.erreur || "Aucune sauvegarde Cloud trouvée.";
        return;
      }
      state = { ...structuredClone(DEFAULT_STATE), ...data.snapshot };
      saveState();
      renderAll();
      if (msgEl) msgEl.textContent = `✅ Données restaurées (${data.sauvegardeLe}).`;
    } catch (_) {
      if (msgEl) msgEl.textContent = "Erreur réseau lors de la restauration Cloud.";
    }
  }

  function initHistorique() {
    document.getElementById("filtreAnnee")?.addEventListener("change", renderHistorique);
    document.getElementById("filtreMois")?.addEventListener("change", renderHistorique);
    document.getElementById("btnCloudBackup")?.addEventListener("click", cloudBackup);
    document.getElementById("btnSyncCloudHeader")?.addEventListener("click", cloudBackup);
    document.getElementById("btnCloudRestore")?.addEventListener("click", cloudRestore);
  }

  function renderHistorique() {
    const an = document.getElementById("filtreAnnee")?.value || "ALL";
    const mois = document.getElementById("filtreMois")?.value || "ALL";
    const tbody = document.getElementById("tableHistoriqueBody");
    if (!tbody) return;

    const rows = state.historique.filter((item) => {
      const d = String(item.date || "");
      const [y, m] = d.split("-");
      if (an !== "ALL" && y !== an) return false;
      if (mois !== "ALL" && m !== mois) return false;
      return true;
    });

    tbody.innerHTML = rows.length
      ? rows
          .map(
            (r) => `
            <tr>
              <td>${escapeHtml(r.date)}</td>
              <td><strong>${escapeHtml(r.type)}</strong></td>
              <td>${escapeHtml(r.detail)}</td>
              <td>${escapeHtml(r.montant)}</td>
            </tr>`
          )
          .join("")
      : `<tr><td colspan="4" style="color:var(--text-muted);text-align:center;">Aucune opération pour cette période.</td></tr>`;
  }

  // --- Fiscalité & Formation ---
  function initFiscalite() {
    document.getElementById("selectPaysFiscal")?.addEventListener("change", renderFiscalite);
  }

  function renderFiscalite() {
    const code = document.getElementById("selectPaysFiscal")?.value || "BJ";
    const info = FISCALITE_PAYS[code] || FISCALITE_PAYS.BJ;
    const container = document.getElementById("contenuFiscalPays");
    if (!container) return;
    container.innerHTML = `
      <h3 style="margin-bottom:8px;">${escapeHtml(info.titre)}</h3>
      <p style="margin-bottom:10px;color:var(--accent);"><strong>Échéance bilan :</strong> ${escapeHtml(info.echeance)}</p>
      <ul style="padding-left:18px;line-height:1.8;">
        ${info.paliers.map((p) => `<li>${escapeHtml(p)}</li>`).join("")}
      </ul>`;
  }

  function renderFormation() {
    const container = document.getElementById("contenuKitFormation");
    if (!container) return;
    container.innerHTML = KIT_FORMATION.map(
      (m) => `
        <div style="background:var(--bg);border:1px solid var(--border);border-radius:10px;padding:14px;">
          <h3 style="font-size:0.95rem;margin-bottom:6px;">${escapeHtml(m.titre)}</h3>
          <p style="font-size:0.85rem;color:var(--text-muted);">${escapeHtml(m.texte)}</p>
        </div>`
    ).join("");
  }

  // --- Déblocage & Téléchargement OS (paiement manuel vérifié) ---
  function initPaywall() {
    const paywall = document.getElementById("globalPaywall");
    const errEl = document.getElementById("paywallErreurMsg");
    const dlBox = document.getElementById("zoneTelechargementOS");
    const btnDebloquer = document.getElementById("btnDebloquerLogiciel");

    function applyUnlockedUi(data) {
      if (data?.downloads) {
        const winEl = document.getElementById("dlWindows");
        const macEl = document.getElementById("dlMacOS");
        const linEl = document.getElementById("dlLinux");
        if (winEl && data.downloads.windows) winEl.href = data.downloads.windows;
        if (macEl && data.downloads.macos) macEl.href = data.downloads.macos;
        if (linEl && data.downloads.linux) linEl.href = data.downloads.linux;
        dlBox?.classList.add("visible");
      }
      const badge = document.getElementById("badgeAbonnement");
      if (badge && data?.joursRestants !== undefined) {
        badge.textContent = `Actif (${data.joursRestants} j)`;
      }
      paywall?.classList.add("unlocked");
    }

    btnDebloquer?.addEventListener("click", async () => {
      const code = (document.getElementById("paywallCodeInput")?.value || "").trim().toUpperCase();
      if (!code) {
        if (errEl) errEl.textContent = "Veuillez saisir votre clé d'activation.";
        return;
      }
      if (errEl) errEl.textContent = "Vérification de la licence...";

      const deviceId =
        localStorage.getItem("tricale_device_id") ||
        `WEB-${Math.random().toString(36).substring(2, 10).toUpperCase()}`;
      localStorage.setItem("tricale_device_id", deviceId);

      try {
        const resp = await fetch(`${getWorkerBaseUrl()}/api/verifier`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code, deviceId })
        });
        const data = await resp.json();
        if (!resp.ok || !data.valide) {
          if (errEl) errEl.textContent = data.erreur || "Clé invalide ou expirée.";
          return;
        }
        localStorage.setItem("tricale_licence_code", code);
        if (errEl) errEl.textContent = "";
        applyUnlockedUi(data);
      } catch (_) {
        if (errEl) errEl.textContent = "Connexion impossible au serveur de vérification.";
      }
    });

    window.afficherInfosAbonnement = function () {
      const code = localStorage.getItem("tricale_licence_code") || "Non activée";
      alert(`Licence : ${code}\nTarif : 27 000 FCFA (1re année -55 %), puis 60 000 FCFA / an.`);
    };
  }

  function renderAll() {
    renderCalepinage();
    renderEntrepot();
    renderFacture();
    renderHistorique();
    renderFiscalite();
    renderFormation();
  }

  document.addEventListener("DOMContentLoaded", () => {
    initNavigation();
    initCalepinage();
    initEntrepot();
    initFacturation();
    initHistorique();
    initFiscalite();
    initPaywall();
    renderAll();
  });
})();