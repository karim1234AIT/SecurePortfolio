# SecurePortfolio V2

**Portfolio professionnel décentralisé · Blockchain · Cryptographie · IPFS**

`Solidity` · `zkSync Era Sepolia` · `AES-256-GCM` · `RSA-OAEP` · `Node.js`

Projet académique — ENIAD, Université Mohammed Premier.

![Interface SecurePortfolio](docs/screenshots/01-dashboard.png)

## Objectif

Permettre à un candidat de préparer un dossier, de chiffrer ses documents et de gérer les autorisations de consultation des recruteurs sur un réseau de test.

## Architecture

```mermaid
flowchart LR
    A[Candidat] --> B[ZIP + AES-256-GCM]
    B --> C[IPFS / Pinata]
    B --> D[Keccak-256]
    C --> E[Smart contract zkSync]
    D --> E
    E --> F[Contrôle des autorisations]
    F --> G[Recruteur]
    A --> H[Enveloppe RSA-OAEP]
    H --> G
    C --> G
```

## Fonctionnalités

- Création et mise à jour du portfolio, avec historique.
- Chiffrement dans le navigateur et stockage IPFS via Pinata.
- Autorisation et révocation des recruteurs.
- Partage de la clé AES via RSA-OAEP/SHA-256.
- Vérification Keccak-256 et déchiffrement local.

## Démonstration

### Préparation et chiffrement du dossier

![Préparation et chiffrement du dossier](docs/screenshots/02-encryption.png)

### Portfolio version 2 et récupération IPFS vérifiée

![Portfolio version 2 et récupération IPFS vérifiée](docs/screenshots/03-ipfs.png)

### Intégrité du fichier original : valid = true

![Intégrité du fichier original : valid = true](docs/screenshots/04-integrity-valid.png)

### Intégrité du fichier altéré : valid = false

![Intégrité du fichier altéré : valid = false](docs/screenshots/05-integrity-tampered.png)

### Consultation refusée après révocation

![Consultation refusée après révocation](docs/screenshots/06-access-denied.png)

## Installation locale

Prérequis : Node.js, npm, MetaMask et un compte Pinata.

```powershell
npm ci
Copy-Item .env.example .env
```

Renseigner les paramètres Pinata dans `.env` localement, puis :

```powershell
node server.js
```

Ouvrir `http://localhost:3000`.

## Smart contract

| Paramètre | Valeur |
|---|---|
| Réseau | zkSync Era Sepolia (testnet) |
| Chain ID | 300 |
| Contrat | `0xff40c0d8f0d78df78c5e9da12e9a0af2f3da3b1e` |

## Structure

- `contracts/` : Solidity.
- `public/` : interface Web et ABI.
- `scripts/` : génération, chiffrement, déchiffrement et vérification.
- `server.js` : serveur Express et intégration IPFS.
- `docs/screenshots/` : illustrations de la démonstration.

## Sécurité et limites

Démonstrateur académique sur testnet, non destiné à la production. Utiliser exclusivement des documents fictifs. Les métadonnées blockchain restent publiques. La révocation ne retire pas les copies ou clés déjà obtenues. La vérification d'intégrité ne prouve pas l'authenticité académique des documents. Ne jamais publier les clés privées, les clés AES ou les secrets Pinata.

## Équipe

AIT MBAREK Karim · IDCHAOUDI Youssef · TAHRI Mohammed

**Encadrant :** M. Fartitchou  
**Module :** Technologie Blockchain — IRSI 3  
**Année universitaire :** 2026–2027
