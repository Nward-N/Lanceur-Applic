<div align="center">

# APPLIC_

**Vos démos web, lancées en un clic.**<br>
Un lanceur local pour démarrer frontend et backend sans ouvrir d’éditeur ni de terminal.

![Systèmes](https://img.shields.io/badge/Windows%20%7C%20macOS%20%7C%20Linux-000?style=flat-square)
![Node.js](https://img.shields.io/badge/Node.js-18%2B-000?style=flat-square&logo=nodedotjs)
![Dépendances](https://img.shields.io/badge/d%C3%A9pendances%20npm-0-000?style=flat-square)
![Licence](https://img.shields.io/badge/licence-MIT-000?style=flat-square)

[Aperçu](#-aperçu) · [Fonctionnalités](#-fonctionnalités) · [Installation](#-installation) · [Utilisation](#-utilisation) · [Dépannage](#-dépannage)

</div>

---

## 📸 Aperçu

![Mode Liste](captures/1-mode-liste.png)

| Mode Cartes | Nouvelle application |
|---|---|
| ![Mode Cartes](captures/2-mode-cartes.png) | ![Nouvelle application](captures/3-nouvelle-application.png) |

## 💡 Pourquoi Applic ?

Avant une démo, il faut souvent ouvrir un éditeur, plusieurs terminaux et retrouver les bonnes commandes. Applic enregistre tout une seule fois : ensuite, un clic suffit.

## ✨ Fonctionnalités

| | Fonctionnalité | Description |
|---|---|---|
| ▶️ | **Démarrage en un clic** | Lance et arrête le frontend et le backend ensemble |
| 🧩 | **Multi-commandes** | Plusieurs commandes par service, exécutées en parallèle |
| 🖥️ | **Terminal en direct** | Succès, alertes et erreurs repérés par couleurs et icônes |
| 🔗 | **URLs détectées** | Adresses locales et réseau prêtes à copier |
| 🗂️ | **Cartes ou liste** | Deux vues, avec recherche instantanée |
| 🖼️ | **Logo par projet** | Image ajoutée par clic ou glisser-déposer |
| 🌑 | **Thème sombre** | Style « Terminal Tactique » en noir et blanc |
| 📴 | **Hors ligne** | Node.js natif, sans `npm install` |

## 🚀 Installation

**Prérequis :** Windows, macOS ou Linux, [Node.js](https://nodejs.org) 18 ou plus récent, et les outils de vos projets (npm, PHP, Python…).

```bash
git clone https://github.com/Nward-N/Lanceur-Applic.git
cd Lanceur-Applic
```

### Démarrer Applic

| Méthode | Quand l’utiliser |
|---|---|
| Double-clic sur `Lanceur-windows-dash.vbs` | Méthode principale, sans fenêtre |
| Double-clic sur `Lanceur-windows-dash.bat` | Si le `.vbs` est bloqué ou désactivé (une fenêtre apparaît brièvement) |
| `./Lanceur-linux-macos-dash.sh` | Linux |
| Double-clic sur `Lanceur.command` | macOS |
| `node server.js` | En dernier recours, puis ouvrez <http://localhost:4545> |

Sous macOS ou Linux, autorisez une fois les scripts : `chmod +x Lanceur-linux-macos-dash.sh Lanceur.command`.

> Astuce (Windows) : clic droit sur le lanceur, puis **Envoyer vers → Bureau (créer un raccourci)**.

## 🎮 Utilisation

1. Cliquez sur **Nouvelle Application**.
2. Indiquez le nom, les services (dossiers et commandes), puis **Enregistrer**.
3. Cliquez sur **Start**, puis sur **Ouvrir l’app**.
4. Après la démo, cliquez sur **Quitter** pour arrêter tous les projets.

Pour un accès depuis le réseau local, vos serveurs doivent écouter sur le réseau, par exemple `npm run dev -- --host` (Vite) ou `php artisan serve --host=0.0.0.0` (Laravel), puis utilisez l’IP du PC (`ipconfig`).

## 🗃️ Structure

```
server.js              Serveur et gestion des processus
index.html             Interface
Lanceur-windows-dash.vbs   Lanceur principal
Lanceur-windows-dash.bat   Lanceur de secours
Lanceur-linux-macos-dash.sh              Lanceur Linux
Lanceur.command     Lanceur macOS
projects.json          Vos applications (créé automatiquement)
```

## 🔒 Sécurité

- Applic exécute les commandes que vous saisissez : n’ajoutez que des commandes de confiance.
- Le tableau de bord n’est accessible que depuis votre PC (`127.0.0.1`).
- `projects.json` peut contenir des chemins ou des noms de clients : ne le publiez pas.

## 🛠️ Dépannage

| Problème | Solution |
|---|---|
| Rien ne s’ouvre | Vérifiez `node -v`, puis lancez `node server.js` pour voir l’erreur |
| Le `.vbs` ne démarre pas | Utilisez `Lanceur-windows-dash.bat` |
| Port occupé (macOS / Linux) | `lsof -i :PORT`, puis `kill numero` |
| Port occupé (Windows) | `netstat -ano \| findstr :PORT`, puis `taskkill /PID numero /T /F` |
| Un projet ne démarre pas | Vérifiez le dossier, la commande et le terminal d’Applic |

---

<div align="center">

Licence MIT · Copyright © 2027 **Nward-N / Nehemia Andriamandimby**

Si Applic vous est utile, laissez une ⭐ sur le dépôt !

</div>
