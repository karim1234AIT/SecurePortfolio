\# SecurePortfolio



Plateforme décentralisée de gestion sécurisée des portfolios professionnels pour le recrutement.



Projet académique réalisé dans le cadre du module Technologie Blockchain à l'ENIAD — Université Mohammed Premier.



\## Fonctionnalités



\- Création et gestion des dossiers de candidature.

\- Génération du portfolio JSON et intégration des PDF.

\- Compression ZIP et chiffrement AES-256-GCM.

\- Stockage des dossiers chiffrés sur IPFS via Pinata.

\- Vérification d'intégrité avec Keccak-256.

\- Enregistrement des métadonnées sur zkSync Era Sepolia.

\- Autorisation et révocation des recruteurs.

\- Gestion de l'historique des versions.

\- Partage sécurisé de la clé AES avec RSA-OAEP/SHA-256.

\- Consultation et déchiffrement des documents depuis le navigateur.



\## Technologies



Solidity, Remix IDE, MetaMask, zkSync Era Sepolia, Ethers.js, Node.js, Express.js, IPFS, Pinata, HTML, CSS et JavaScript.



\## Architecture



Le smart contract conserve les métadonnées et les autorisations. Les documents sont chiffrés côté client avant leur stockage sur IPFS. Les clés de déchiffrement restent hors blockchain.



\## Smart contract



\- Réseau : zkSync Era Sepolia Testnet

\- Chain ID : 300

\- Adresse : `0xff40c0d8f0d78df78c5e9da12e9a0af2f3da3b1e`



\## Structure du projet



\- `contracts/` : smart contract Solidity.

\- `public/` : interface Web et ABI.

\- `scripts/` : génération, chiffrement, déchiffrement et vérification.

\- `server.js` : serveur Express et intégration IPFS.

\- `.env.example` : modèle de configuration.



\## Installation



Prérequis : Node.js, npm, MetaMask et un compte Pinata.



```bash

npm install

```



Créer un fichier `.env` à partir de `.env.example` et renseigner les paramètres Pinata.



```bash

node server.js

```



Accéder à l'application : `http://localhost:3000`



\## Tests réalisés



| Test | Résultat |

|---|---|

| Création du portfolio | Réussi |

| Mise à jour du portfolio | Réussi |

| Chiffrement et déchiffrement | Réussi |

| Upload et récupération IPFS | Réussi |

| Consultation autorisée | Réussi |

| Révocation | Réussi |

| Consultation après révocation | Refusée |

| Consultation par un compte non autorisé | Refusée |

| Intégrité du fichier original | Valide |

| Intégrité du fichier altéré | Non valide |



\## Sécurité et limites



Ce projet constitue un démonstrateur académique sur un réseau de test. Les clés secrètes et les documents personnels ne doivent pas être publiés dans le dépôt.



Les métadonnées blockchain restent publiques. La révocation ne permet pas de supprimer les documents ou les clés précéd

