# NeuroStim Facturation - regles de travail (a lire avant toute modification)

Application : un seul fichier `index.html` (React compile/minifie), hebergee sur GitHub Pages.
Les medecins, cabinets, secretaires et "autres actes" sont dans la config distante (Apps Script), PAS dans le code.

## Regle no 1 - source de verite = le depot GitHub, jamais une copie de session
Le 16/11/2026, un correctif a ete refait a partir d'une ancienne copie trouvee dans la session
(pieces jointes, dossier outputs). Resultat : 4 correctifs deja en ligne ont disparu pendant 3 semaines.
Interdit de repartir d'un fichier de session, d'une piece jointe ou d'un fichier "livre precedemment".

Procedure obligatoire :
1. `git fetch origin main` puis travailler sur le HEAD de `origin/main` (clone dans /home/claude/neurostim-facturation).
2. Modifier avec des remplacements cibles (python `str.replace` avec `assert count == 1`), jamais en reecrivant le fichier.
3. Lancer `python3 verify_features.py --vs HEAD` : aucune ligne MANQUANT/REGRESSION, syntaxe OK.
4. Verifier `git diff --stat` : seules les lignes attendues changent (le fichier a ~330 lignes, une fonction = une tres longue ligne).
5. Pousser soi-meme sur `main` (acces GitHub accorde). Ne plus demander a l'utilisateur de televerser un fichier.
6. Toute nouvelle fonction : ajouter son marqueur dans `verify_features.py` dans le meme commit.

## Regle no 2 - la config distante prime
Ne jamais remettre `{...po,...p}` (fusion) : un medecin supprime en admin reapparaissait, un medecin ajoute disparaissait.
`po` dans le code n'est qu'un secours si Apps Script ne repond pas. Ne pas le "mettre a jour" sans que l'utilisateur
colle le JSON de `...exec?action=getConfig`.

## Regle no 3 - filtre medecin = filtre par CONSULTATION
Une facture peut contenir des consultations de plusieurs medecins (meme patient). Le filtre medecin garde les factures
qui contiennent le medecin, mais tout calcul de consultations doit passer par `zcons(facture)` (Total, Par medecin,
cabinet, CSV, Detail, releve). Ne jamais sommer `b.consultations` directement dans le composant `w1`.
Les actes rTMS et "autres actes" sont rattaches a la facture (pas a un medecin) : ils ne sont pas filtres par medecin.

## Contraintes techniques du fichier minifie
- Pas de commentaires `//` dans les template literals (casse le CSS @import).
- Pas de `...` spread dans les children React : utiliser `.concat()` ou `Object.assign()`.
- Pas de `toISOString()` dans le code neuf (decalage de date) : utiliser `ba()` (date locale).
- Pas de caracteres non ASCII dans les props JSX / chaines JS : echappements `\xE9`, `—`...
- Equilibre des accolades critique. Test de syntaxe : `new Function(code)` (pas `node --check`).
- Noms de variables courts : verifier qu'un nouveau nom n'existe pas deja (`grep -c`) avant de l'utiliser.

## Memento des erreurs passees
- 16/11 : regression de 4 correctifs (Detail filtre, tri des colonnes, medecins A-Z, mois precedent) -> regle no 1.
- Medecins fantomes / disparus a chaque mise a jour -> regle no 2.
- Lignes d'un autre medecin dans le Detail et dans "Par medecin" -> regle no 3.
