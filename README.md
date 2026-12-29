# Plume, app de révision du CP à la 1re

Version de test (janvier 2027) d'une app web de révision pour les élèves du CP à la 1re, en maths, français et anglais : mission du jour de 3 exercices, fiches de cours, cahier où l'élève écrit au stylet, au doigt ou au clavier (l'IA lit l'écriture si le parent l'accepte), objectif fixé par le parent, accompagnants, badges et récompenses données en vrai.

- `index.html` : l'app complète, en un seul fichier (aucune dépendance à installer).
- `videos/` : les deux vidéos de présentation (parents et élèves).
- `tests/` : tests automatiques avec Playwright (`npm install`, `npx playwright install chromium webkit`, puis `node tests/run.js`).

Les données des exemples sont fictives (élève « Léa »). La page « Conditions du test et confidentialité » est un brouillon à faire valider par un juriste.

En ligne : https://yrogui.github.io/plume-prototype/
