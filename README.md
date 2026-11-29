# hi-keys

FreshRSS extension. [English](#english) · [Français](#français)

## English

Keyboard shortcuts in the style of Inoreader, with arrow-key navigation. Press **h** or **?** in FreshRSS to see them all.

### Features

- **Articles**: `j` / `Space` / `↓` next, `k` / `Shift+Space` / `↑` previous, `n` / `p` (or `Shift+↓` / `Shift+↑`) move the selection without opening, `o` / `Enter` open or close, `v` / `b` open the original in a new tab, `e` share, `t` labels, `q` translate (with [hi-translate](https://github.com/hipertofu/xExtension-hi-translate)).
- **Mark as read**: `m` toggles read, `Shift+A` marks everything read, `Shift+M` marks the articles below, `Ctrl+M` the articles above.
- **View**: `1` `2` `3` normal, reading and global views (they also work on AZERTY keyboards), `Shift+1` unread only, `Shift+2` all articles, `=` / `+` / `-` / `0` text size (remembered by the browser).
- **Feeds and folders**: `→` next feed with unread articles, `Shift+J` / `Shift+K` (or `←`) next and previous feed, `Shift+N` / `Shift+P` highlight a menu item, `Shift+O` open it, `Shift+X` (or `Shift+→` / `Shift+←`) expand or collapse its folder.
- **Go to**: `g` then `a` all articles, `g` then `s` favourites, `g` then `i` important feeds, `.` quick access to any feed or folder by typing its name, `a` add a feed, `/` search, `r` refresh.
- **Arrow keys**, three modes in the settings: *smart* (default: scroll the open article, then move to the next one when you reach its end), *always move* or *always scroll*.
- `Space` on the last article loads more articles, then opens the next feed with unread articles (can be turned off).
- FreshRSS’s other shortcuts (`f` favourite, `s` share, etc.) keep working. No shortcut works while you type in a field.
- Interface in English, French, German, Spanish and Ukrainian (follows the FreshRSS language).

### Installation

1. Go to the `extensions/` folder of your FreshRSS instance.
2. Run `git clone https://github.com/hipertofu/xExtension-hi-keys.git`, or download the archive and unzip it there as a `xExtension-hi-keys` folder.
3. Enable it in **Configuration → Extensions** (it is a *user* extension).

Settings and the full shortcut table are in **Configuration → Extensions → hi-keys**.

`Ctrl+M` mutes the tab in Firefox; hi-keys takes it first while FreshRSS has focus.

Tested with FreshRSS 1.30.4.

## Français

Des raccourcis clavier à la manière d’Inoreader, avec la navigation aux flèches. Appuie sur **h** ou **?** dans FreshRSS pour tous les voir.

### Fonctionnalités

- **Articles** : `j` / `Espace` / `↓` suivant, `k` / `Maj+Espace` / `↑` précédent, `n` / `p` (ou `Maj+↓` / `Maj+↑`) déplacent la sélection sans ouvrir, `o` / `Entrée` ouvre ou ferme, `v` / `b` ouvre l’original dans un nouvel onglet, `e` partager, `t` étiquettes, `q` traduire (avec [hi-translate](https://github.com/hipertofu/xExtension-hi-translate)).
- **Marquer comme lu** : `m` bascule lu / non lu, `Maj+A` marque tout comme lu, `Maj+M` les articles en dessous, `Ctrl+M` ceux au-dessus.
- **Affichage** : `1` `2` `3` vues normale, lecture et globale (ça marche aussi sur un clavier AZERTY), `Maj+1` non lus seulement, `Maj+2` tous les articles, `=` / `+` / `-` / `0` taille du texte (gardée par le navigateur).
- **Flux et dossiers** : `→` flux suivant avec des non lus, `Maj+J` / `Maj+K` (ou `←`) flux suivant et précédent, `Maj+N` / `Maj+P` surligne un élément du menu, `Maj+O` l’ouvre, `Maj+X` (ou `Maj+→` / `Maj+←`) déplie ou replie son dossier.
- **Aller à** : `g` puis `a` tous les articles, `g` puis `s` favoris, `g` puis `i` flux importants, `.` accès rapide à un flux ou un dossier en tapant son nom, `a` ajouter un flux, `/` rechercher, `r` actualiser.
- **Flèches**, trois modes dans les réglages : *malin* (par défaut : fait défiler l’article ouvert, puis passe au suivant quand tu arrives à la fin), *toujours changer d’article* ou *toujours faire défiler*.
- `Espace` sur le dernier article charge la suite, puis ouvre le flux suivant qui a des non lus (désactivable).
- Les autres raccourcis de FreshRSS (`f` favori, `s` partager, etc.) restent actifs. Aucun raccourci ne marche pendant que tu écris dans un champ.
- Interface en anglais, français, allemand, espagnol et ukrainien (suit la langue de FreshRSS).

### Installation

1. Va dans le dossier `extensions/` de ton instance FreshRSS.
2. Lance `git clone https://github.com/hipertofu/xExtension-hi-keys.git`, ou télécharge l’archive et décompresse-la dans un dossier `xExtension-hi-keys`.
3. Active-la dans **Configuration → Extensions** (c’est une extension *utilisateur*).

Les réglages et la table complète des raccourcis sont dans **Configuration → Extensions → hi-keys**.

`Ctrl+M` coupe le son de l’onglet dans Firefox ; hi-keys le prend en premier quand FreshRSS a le focus.

Testé avec FreshRSS 1.30.4.

## License / Licence

[AGPL-3.0](LICENSE), like FreshRSS.
