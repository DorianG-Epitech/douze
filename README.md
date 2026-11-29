# Douze

Douze jeux coopératifs de raisonnement, jouables en ligne. Chacun est sur son écran : les rôles, les notes et les angles morts restent privés, pendant que la table — votes, grilles, salon — se synchronise en direct.

Signal Perdu, Angle Mort, Fréquence Fantôme, Paradoxe, Le Dernier Témoin, Incompatibles, Le Musée Invisible, Chaîne Causale, L’Intrus Logique, Mémoire Collective, Contre-Intuition, Cartographie Mentale.

Le dépôt prévu est [github.com/DorianG-Epitech/douze](https://github.com/DorianG-Epitech/douze), servi ensuite sur [doriang-epitech.github.io/douze](https://doriang-epitech.github.io/douze/). Le workflow est dans le projet ; il faut un compte GitHub connecté pour créer le dépôt et lancer la publication.

## Lancer en local

Il faut Node.js 22.

```bash
npm install
npm run dev
```

Le site de développement est sur [http://localhost:4317](http://localhost:4317).

```bash
npm test
npm run build
npm start
```

`npm start` sert l’export statique du dossier `out/` (port `PORT`, 4317 par défaut). Pour un site servi dans un sous-chemin, construire avec `BASE_PATH=/douze`.

Ouvrir un jeu, créer une table, transmettre le code de quatre lettres. Les autres rejoignent depuis leur téléphone ou un autre navigateur. Le même navigateur partage la place, parce que le siège est mémorisé. Pour essayer deux joueurs sur une seule machine, utilisez une fenêtre de navigation privée.

Les tests vérifient que les donnes de logique (Dernier Témoin, Incompatibles, Cartographie mentale, Intrus) n’ont qu’une solution, qu’aucune main ne suffit seule, et qu’une partie complète peut être jouée pour chacun des douze jeux.

## Comment les joueurs se parlent

Il n’y a pas de serveur de jeu. La personne qui ouvre la table est l’hôte : son navigateur fait tourner la partie et garde tout l’état (solutions, notes, mains, salon). Les autres s’y relient en pair-à-pair, par WebRTC. Le courtier public de PeerJS (`0.peerjs.com`) ne sert qu’à se présenter ; ensuite les messages passent directement d’un navigateur à l’autre. Le code de quatre lettres est l’identifiant de l’hôte (`douze-` suivi du code).

Chaque invité ne reçoit que sa propre vue. Le navigateur de l’hôte, lui, voit tout : quelqu’un qui inspecte la page de l’hôte peut lire les secrets de la partie. C’est le prix d’un site entièrement statique, sans machine de confiance au milieu. Fermer l’onglet de l’hôte éteint la table. S’il recharge la page, la partie reprend depuis ce navigateur (le journal de la donne y est gardé) et les autres se rattachent avec le même code.

Le code des jeux est dans le site, donc public. Ce qui reste privé, c’est la donne de cette table, et elle ne l’est que vis-à-vis des invités.

## Déployer

GitHub Pages sert le site depuis la branche `gh-pages`, à l’adresse `https://doriang-epitech.github.io/douze/`. Le workflow `.github/workflows/pages.yml` lance les tests, construit l’export avec `BASE_PATH=/douze`, puis pousse le dossier `out/` sur cette branche avec le jeton du dépôt. Dans les réglages du dépôt, la source Pages doit être la branche `gh-pages` (racine). Un fichier `.nojekyll` vide est posé à la racine pour que le dossier `_next` soit bien publié.

```bash
docker build -t douze .
docker run -p 4317:4317 douze
```

L’image construit le même export statique et le sert. Elle n’héberge pas de partie : les tables vivent toujours dans le navigateur de l’hôte.

## Comment c’est fait

Next.js en export statique. Les règles des douze jeux sont des fonctions pures (`server/games/`) exécutées dans le navigateur de l’hôte. Les joueurs échangent par PeerJS. Les jeux de déduction sont générés puis contrôlés par un solveur avant d’être distribués. Paradoxe répond oui ou non à partir d’un prédicat, jamais d’une phrase. Fréquence Fantôme joue ses signaux avec l’API Web Audio du navigateur.
