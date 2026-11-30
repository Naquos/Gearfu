# Extraction locale des icônes d'items Wakfu

Le script `extract-from-game.ps1` extrait les icônes TGA depuis
`contents/gui_jar/gui.jar`, les convertit en PNG et les enregistre dans
`items`. Il ne fait aucune requête réseau et ignore les PNG déjà présents.

Depuis la racine du projet :

```powershell
.\script\getItemImages\extract-from-game.ps1
```

Le chemin du jeu est configuré par défaut sur
`D:\Users\Maxence\jeux\Wakfu`. Pour indiquer une autre installation :

```powershell
.\script\getItemImages\extract-from-game.ps1 -WakfuDirectory "D:\Jeux\Wakfu"
```

Le dossier de sortie peut également être personnalisé avec `-OutputDirectory`.
L'option `-WhatIf` simule les écritures.
