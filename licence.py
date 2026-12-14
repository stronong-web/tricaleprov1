import os
import json
import hmac
import hashlib
import datetime
import urllib.request
import urllib.error

FICHIER_LICENCE_LOCALE = os.path.join(os.path.expanduser("~"), ".tricale_pro_licence.json")
API_WORKER_URL = os.environ.get("TRICALE_API_URL", "https://tricale-pro-licences.votresousdomaine.workers.dev")

OFFRES = {
    "PROMO_AN1": {
        "nom": "Licence Annuelle 1re Année (-55 %)",
        "prix_fcfa": 27000,
        "prix_normal_fcfa": 60000,
        "duree_jours": 365,
    },
    "RENOUVELLEMENT_AN": {
        "nom": "Renouvellement Annuel Standard",
        "prix_fcfa": 60000,
        "prix_normal_fcfa": 60000,
        "duree_jours": 365,
    },
}


def _secret_local() -> bytes:
    cle = os.environ.get("TRICALE_SECRET_KEY", "")
    if not cle:
        raise RuntimeError("Variable d'environnement TRICALE_SECRET_KEY manquante.")
    return cle.encode("utf-8")


def generer_cle_licence(client: str, code_offre: str, code_parrain: str = "DIRECT") -> str:
    if code_offre not in OFFRES:
        raise ValueError(f"Offre inconnue : {code_offre}")
    expire = (datetime.date.today() + datetime.timedelta(days=OFFRES[code_offre]["duree_jours"])).isoformat()
    client_clean = "".join(c for c in client.upper() if c.isalnum() or c == "_")[:20]
    parrain_clean = "".join(c for c in code_parrain.upper() if c.isalnum())[:12] or "DIRECT"
    payload = f"{client_clean}|{code_offre}|{expire}|{parrain_clean}"
    sig = hmac.new(_secret_local(), payload.encode("utf-8"), hashlib.sha256).hexdigest()[:10].upper()
    return f"TRICALE-{client_clean}-{code_offre}-{expire.replace('-', '')}-{parrain_clean}-{sig}"


def _appel_api(endpoint: str, payload: dict) -> dict | None:
    try:
        req = urllib.request.Request(
            f"{API_WORKER_URL}{endpoint}",
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=6) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except Exception:
        return None


def enregistrer_cle_client(cle: str, code_appareil: str = "") -> dict:
    cle = cle.strip().upper()
    # 1. Vérification prioritaire auprès du serveur Cloudflare Worker
    rep_api = _appel_api("/api/verifier", {"code": cle, "deviceId": code_appareil})
    if rep_api is not None:
        if rep_api.get("valide"):
            donnees = {
                "cle": cle,
                "client": rep_api.get("client", "Entreprise"),
                "nom_offre": "Abonnement Annuel TriCale Pro (TP + TR + Cloud)",
                "expiration": rep_api.get("expireLe", "")[:10],
                "code_parrain": rep_api.get("codeParrain", "DIRECT"),
            }
            with open(FICHIER_LICENCE_LOCALE, "w", encoding="utf-8") as f:
                json.dump(donnees, f, indent=2)
            return {"valide": True, **donnees}
        return {"valide": False, "raison": rep_api.get("erreur", "Clé refusée par le serveur.")}

    # 2. Repli hors-ligne si format signé localement (TRICALE-CLIENT-OFFRE-AAAAMMJJ-PARRAIN-SIG)
    parties = cle.split("-")
    if len(parties) == 6 and parties[0] == "TRICALE":
        _, client_clean, code_offre, date_str, parrain_clean, sig = parties
        if code_offre in OFFRES and len(date_str) == 8 and date_str.isdigit():
            expire_iso = f"{date_str[:4]}-{date_str[4:6]}-{date_str[6:8]}"
            if datetime.date.fromisoformat(expire_iso) >= datetime.date.today():
                donnees = {
                    "cle": cle,
                    "client": client_clean,
                    "nom_offre": OFFRES[code_offre]["nom"],
                    "expiration": expire_iso,
                    "code_parrain": parrain_clean,
                }
                with open(FICHIER_LICENCE_LOCALE, "w", encoding="utf-8") as f:
                    json.dump(donnees, f, indent=2)
                return {"valide": True, **donnees}
            return {"valide": False, "raison": "Licence expirée. Renouvellement requis (60 000 FCFA / an)."}

    return {"valide": False, "raison": "Format de clé invalide ou serveur injoignable."}


def verifier_droits_utilisateur(code_appareil: str = "") -> dict:
    if not os.path.exists(FICHIER_LICENCE_LOCALE):
        return {
            "tp_actif": False,
            "tr_actif": False,
            "detail_tp": "Inactif — Abonnement requis (27 000 FCFA 1re année)",
            "detail_tr": "Inactif — Abonnement requis (27 000 FCFA 1re année)",
            "cle": "",
        }

    try:
        with open(FICHIER_LICENCE_LOCALE, "r", encoding="utf-8") as f:
            data = json.load(f)
    except Exception:
        return {
            "tp_actif": False,
            "tr_actif": False,
            "detail_tp": "Erreur de lecture licence",
            "detail_tr": "Erreur de lecture licence",
            "cle": "",
        }

    # Synchro en ligne silencieuse pour détecter une révocation ou un renouvellement
    rep_api = _appel_api("/api/verifier", {"code": data.get("cle", ""), "deviceId": code_appareil})
    if rep_api is not None:
        if not rep_api.get("valide"):
            return {
                "tp_actif": False,
                "tr_actif": False,
                "detail_tp": f"Coupé ({rep_api.get('erreur', 'Expiré')})",
                "detail_tr": f"Coupé ({rep_api.get('erreur', 'Expiré')})",
                "cle": data.get("cle", ""),
            }
        data["expiration"] = rep_api.get("expireLe", data.get("expiration", ""))[:10]
        with open(FICHIER_LICENCE_LOCALE, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2)

    exp = data.get("expiration", "1970-01-01")
    if datetime.date.fromisoformat(exp) < datetime.date.today():
        return {
            "tp_actif": False,
            "tr_actif": False,
            "detail_tp": f"Expiré le {exp} — Renouvellement 60 000 FCFA/an requis",
            "detail_tr": f"Expiré le {exp} — Renouvellement 60 000 FCFA/an requis",
            "cle": data.get("cle", ""),
        }

    msg = f"Actif jusqu'au {exp} ({data.get('client', '')})"
    return {
        "tp_actif": True,
        "tr_actif": True,
        "detail_tp": msg,
        "detail_tr": msg,
        "cle": data.get("cle", ""),
    }