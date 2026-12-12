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

## Regle no 4 - jamais de "enregistre" sans confirmation de Google
Contexte : des ecarts de plusieurs centaines d'euros par medecin en nov. 2026. Cause : `xA()` etait lance "a l'aveugle"
(erreurs avalees par `je`), le message vert s'affichait meme si Google n'avait rien recu, et modifier une facture
remettait la date de saisie a aujourd'hui. Le logiciel de cartes vitales ne permettra plus de recoupement a partir de
janvier : cette app est la SEULE source de verite comptable.
- Toute ecriture vers Google passe par `nsSaveEntry` (facture), `nsDelete` (suppression), `nsSaveConfig` (admin).
  Appeler directement `xA` / `UA` / `CA` est INTERDIT (verify_features.py le detecte).
- Ces fonctions font 3 essais + relecture du serveur pour confirmer ; une facture non confirmee reste dans
  `localStorage["nst_pending"]`, bandeau rouge + bouton "Reessayer l'envoi", renvoi automatique au chargement.
- Le message de succes (vert / "enregistree") ne s'affiche QUE si la fonction renvoie `true`.
- Modifier une facture conserve `dateValidation` d'origine.
- Test de la logique : voir `test_envoi.js` (simulateur de serveur : OK, erreur, reponse illisible, coupure reseau).

## Contraintes techniques du fichier minifie
- Pas de commentaires `//` dans les template literals (casse le CSS @import).
- Pas de `...` spread dans les children React : utiliser `.concat()` ou `Object.assign()`.
- Pas de `toISOString()` dans le code neuf (decalage de date) : utiliser `ba()` (date locale).
- Pas de caracteres non ASCII dans les props JSX / chaines JS : echappements `\xE9`, `—`...
- Equilibre des accolades critique. Test de syntaxe : `new Function(code)` (pas `node --check`).
- Noms de variables courts : verifier qu'un nouveau nom n'existe pas deja (`grep -c`) avant de l'utiliser.
- `APP_VERSION` (script du haut de index.html) : si elle change, TOUT le localStorage est vide, y compris `nst_pending` (factures pas encore envoyees a Google). Ne jamais la modifier sans verifier qu'aucune facture n'est en attente.

## Memento des erreurs passees
- 16/11 : regression de 4 correctifs (Detail filtre, tri des colonnes, medecins A-Z, mois precedent) -> regle no 1.
- Medecins fantomes / disparus a chaque mise a jour -> regle no 2.
- Lignes d'un autre medecin dans le Detail et dans "Par medecin" -> regle no 3.
- Factures "enregistrees" mais absentes de Google / date de saisie ecrasee a la modification -> regle no 4.
