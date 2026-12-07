#!/usr/bin/env python3
"""Controle anti-regression de index.html. A lancer AVANT chaque commit/push.

    python3 verify_features.py            (verifie ./index.html)
    python3 verify_features.py --vs HEAD  (compare aussi aux marqueurs de la version en ligne)

Si une ligne affiche MANQUANT : NE PAS POUSSER. Une fonction a ete perdue.
Quand une nouvelle fonction est ajoutee a l'app, AJOUTER son marqueur ci-dessous
dans le meme commit.
"""
import re
import subprocess
import sys

MARQUEURS = {
    "Detail consultations : un medecin filtre = seulement ses lignes": 'medF==="all"||T.medecin===medF',
    "Detail consultations : en-tetes triables": 'toggleSort("date")',
    "Filtre medecin (Gestion) trie A-Z": 'a.nom.localeCompare(b.nom,"fr")',
    "Filtre par consultation (totaux, Par medecin, CSV)": "zcons=function(b)",
    "Secretaires : factures du mois precedent": "Facturations du mois pr\\xE9c\\xE9dent",
    "Secretaires : saisie libre Autres actes": "Autre (saisie libre)",
    "Admin : tableau medecins triable": "mdSC",
    "Admin : liste medecins reductible": "mdOp",
    "Releve par medecin": "function relMed",
    "Config : la config distante (Apps Script) prime, plus de fusion avec po": "p?e(p):await CA(po)",
    "Enregistrement confirme par Google (3 essais + relecture)": "async function nsDo(go,verify)",
    "Factures non envoyees gardees en attente (nst_pending)": "nst_pending",
    "Bandeau rouge + bouton Reessayer l'envoi": "R\\xE9essayer l'envoi",
    "Modification : la date de saisie d'origine est conservee": "dateValidation:$?(l.find(It=>It.id===$)||{}).dateValidation||ba():ba()",
    "Config admin confirmee par Google": "nsSaveConfig(p).then",
}

# Appels INTERDITS : toute ecriture vers Google passe par nsSaveEntry / nsDelete / nsSaveConfig.
INTERDITS = {
    "xA(it); (envoi sans verification)": "Fn(\"entries\",ut),xA(it)",
    "xA(S) (envoi sans verification)": "xA(S),i()",
    "UA(U) direct": "Fn(\"entries\",j),UA(U)",
    "CA(p) direct dans l'admin": "Fn(\"config\",p),CA(p)",
    "dateValidation:ba() sans condition": "invoiceNumber:Z,dateValidation:ba(),",
    "fusion config {...po,...p}": "{...po,...p}",
}


def syntaxe_ok(html):
    ok = True
    for i, sc in enumerate(re.findall(r"<script[^>]*>(.*?)</script>", html, re.S)):
        if len(sc) < 1000:
            continue
        open("/tmp/_verif.js", "w").write(sc)
        r = subprocess.run(
            ["node", "-e", 'const c=require("fs").readFileSync("/tmp/_verif.js","utf8");try{new Function(c)}catch(e){console.log(e.message);process.exit(1)}'],
            capture_output=True, text=True)
        if r.returncode:
            print(f"SYNTAXE INVALIDE (script {i}) : {r.stdout.strip()}")
            ok = False
    return ok


def main():
    html = open("index.html", encoding="utf-8").read()
    erreurs = 0
    for nom, m in MARQUEURS.items():
        present = m in html
        print(("OK        " if present else "MANQUANT  ") + nom)
        erreurs += 0 if present else 1
    for nom, m in INTERDITS.items():
        if m in html:
            print("INTERDIT   " + nom)
            erreurs += 1
    if "--vs" in sys.argv:
        ref = sys.argv[sys.argv.index("--vs") + 1]
        ancien = subprocess.run(["git", "show", f"{ref}:index.html"], capture_output=True, text=True).stdout
        for nom, m in MARQUEURS.items():
            if m in ancien and m not in html:
                print(f"REGRESSION vs {ref} : {nom}")
                erreurs += 1
    if not syntaxe_ok(html):
        erreurs += 1
    print("\nRESULTAT :", "TOUT BON" if not erreurs else f"{erreurs} PROBLEME(S) - NE PAS POUSSER")
    sys.exit(1 if erreurs else 0)


main()
