# Panache

Un jeu de duel à l'arme blanche, à deux : un coup suffit pour tuer. Passe ton adversaire, cours jusqu'à ton but, et recommence s'il te rattrape.

![Aperçu du jeu](capture.jpg)

- Six armes, chacune avec ses forces : sabre, fleuret, katana, poignard, épée à deux mains, arc
- Huit arènes, quatorze personnages, et un thème manga au katana : « Lune d'encre »
- Contre l'ordinateur (quatre niveaux et l'Ascension), à deux sur le même écran, en ligne, ou en tournoi entre amis
- Clavier ou manette

Le jeu contient du sang et des morts exagérées.

## Jouer

Télécharge le dossier (bouton **Code**, puis **Download ZIP**), extrais-le et ouvre `index.html` dans un navigateur récent. Il n'y a rien à installer.

| | Joueur de gauche | Joueur de droite |
|---|---|---|
| Se déplacer, changer de garde | ZQSD | Flèches |
| Attaquer | F | K ou 1 (pavé numérique) |
| Sauter | G ou Espace | L ou 2 (pavé numérique) |

L'aide du jeu explique les gardes, les parades et les lancers. Pour jouer en ligne, les deux joueurs doivent avoir la même version.

## Tests

`node tests/test.js`

## Composants tiers

- [PeerJS](https://peerjs.com) pour le jeu en ligne, licence MIT (`vendor/peerjs.LICENSE`)
- Polices Grenze Gotisch et Alegreya Sans, licence SIL OFL (`fonts/OFL-*.txt`)
