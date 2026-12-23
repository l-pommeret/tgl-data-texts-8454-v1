# The Greek Library — données des éditions

Le site de lecture et les URL de citation restent sur [les Pages de Paris-Saclay](https://thegreeklibrary.pages.lisn.upsaclay.fr/).

Les données sont dans des branches épinglées par leur commit dans `snapshot.json` :

- [corpus-8454-v1](https://github.com/l-pommeret/tgl-data-texts-8454-v1/tree/corpus-8454-v1) : textes, index de recherche, annotations et phrases analysées, avec leurs empreintes SHA-256 ;
- [donnees-2](https://github.com/l-pommeret/tgl-data-texts-8454-v1/tree/donnees-2) : les mêmes annotations et phrases rangées par édition, dans des fichiers plus petits, avec le nombre d’occurrences de chaque forme et l’index des couples de mots ;
- [ajouts-1](https://github.com/l-pommeret/tgl-data-texts-8454-v1/tree/ajouts-1) : les éditions ajoutées depuis.

Le workflow manuel vérifie chaque fichier des deux premières, puis publie sur GitHub Pages les textes, les index, les annotations par édition et les comptes par forme. L’application lit les phrases analysées et l’index des couples de mots au même commit, par raw.githubusercontent.com.

[Procédure et contrôles](https://github.com/l-pommeret/thegreeklibrary.org/blob/main/docs/publication-donnees.md).
