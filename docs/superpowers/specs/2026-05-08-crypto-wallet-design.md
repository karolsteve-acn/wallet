# Crypto Wallet — Design Spec

Date: 2026-05-08

## Objectif

Wallet crypto personnel multi-chain (Ethereum + Bitcoin), construit à des fins d'apprentissage et d'usage réel. Application web (Vite + React + TypeScript), clés chiffrées localement avec mot de passe.

---

## Stack technique

| Rôle | Librairie |
|---|---|
| Build | Vite |
| UI | React + TypeScript + TailwindCSS |
| Ethereum | ethers.js v6 |
| Bitcoin | bitcoinjs-lib + tiny-secp256k1 |
| Chiffrement | Web Crypto API (natif navigateur) |
| État global | Zustand |
| QR codes | qrcode |
| Prix | CoinGecko API (gratuit) |
| RPC Ethereum | Alchemy (ou Infura) |
| RPC Bitcoin | Mempool.space API (gratuit) |
| Config | Variables d'environnement via `.env` (clé API Alchemy) |

---

## Architecture

```
src/
  crypto/
    ethereum.ts     # génération clés ETH, signature, broadcast
    bitcoin.ts      # génération clés BTC, signature, broadcast
    keystore.ts     # chiffrement/déchiffrement AES-256-GCM
  api/
    prices.ts       # CoinGecko — prix ETH/BTC en USD/EUR
    ethereum.ts     # Alchemy — soldes, historique transactions ETH
    bitcoin.ts      # Mempool.space — soldes, historique transactions BTC
  store/
    walletStore.ts  # état global : compte actif, soldes, prix
  components/       # composants UI réutilisables
  pages/
    Unlock.tsx      # déverrouillage / création du wallet
    Portfolio.tsx   # soldes + valeur totale
    Send.tsx        # formulaire envoi
    Receive.tsx     # adresses + QR codes
    History.tsx     # historique des transactions
    Accounts.tsx    # gestion des comptes
  App.tsx
  main.tsx
```

### Principe d'isolation des clés

Les clés privées en clair ne transitent que dans `src/crypto/`. Tous les autres modules (API, store, UI) travaillent exclusivement avec des adresses publiques. La clé déchiffrée existe uniquement en mémoire le temps d'une session ; elle n'est jamais persistée en clair.

---

## Gestion des clés & sécurité

### Génération
- **ETH :** `ethers.Wallet.createRandom()` — génère une clé privée aléatoire 256 bits
- **BTC :** `ECPair.makeRandom()` de bitcoinjs-lib — clé privée indépendante

### Chiffrement (Keystore)
1. Dérivation de clé : PBKDF2-SHA256, 100 000 itérations, salt aléatoire 16 bytes
2. Chiffrement : AES-256-GCM, IV aléatoire 12 bytes
3. Format stocké dans `localStorage` :
   ```json
   {
     "id": "uuid",
     "name": "Compte 1",
     "eth": { "address": "0x...", "iv": "...", "salt": "...", "ciphertext": "..." },
     "btc": { "address": "bc1q...", "iv": "...", "salt": "...", "ciphertext": "..." }
   }
   ```

### Import
Accepte une clé privée existante (hex pour ETH, WIF pour BTC) — même flux de chiffrement que la génération.

### Multi-compte
Plusieurs keystores indexés dans `localStorage`. Un seul compte actif à la fois, sélectionnable depuis l'UI.

---

## Fonctionnalités

### Écran de démarrage (Unlock)
- Premier lancement : créer un wallet (génération) ou importer une clé
- Lancements suivants : saisie du mot de passe pour déverrouiller le compte actif
- Aucune donnée sensible ne passe par le réseau à cette étape

### Onglet Portfolio
- Soldes ETH et BTC en temps réel (polling toutes les 60s)
- Valeur en USD et EUR via CoinGecko (refresh toutes les 60s)
- Valeur totale du portfolio affiché en haut
- Sélecteur de compte actif

### Onglet Envoyer
- Champs : chaîne (ETH/BTC), adresse destinataire, montant
- Estimation des frais avant confirmation (gas ETH via EIP-1559 `eth_maxFeePerGas`/`eth_maxPriorityFeePerGas`, fee BTC via Mempool.space)
- Confirmation explicite avant signature
- Signature locale, broadcast via RPC
- Feedback : hash de transaction + lien vers l'explorer

### Onglet Recevoir
- Adresses ETH et BTC du compte actif
- QR code pour chaque adresse
- Bouton copier dans le presse-papiers

### Onglet Historique
- 20 dernières transactions ETH + BTC (paginées si besoin)
- Colonnes : date, chaîne, montant, direction (envoyé/reçu), statut (confirmé/pending)
- Lien vers Etherscan / Mempool.space pour chaque tx

### Gestion des comptes
- Créer un nouveau compte (génération ou import)
- Renommer un compte
- Supprimer un compte (confirmation requise)
- Affichage : nom + adresses ETH/BTC tronquées

---

## Flux de données

```
UI (pages) → store (Zustand) → api/ (lectures réseau)
                             ↘ crypto/ (opérations clés, seulement pour sign/broadcast)
```

- Le store expose des données publiques uniquement (adresses, soldes, historique, prix)
- La clé privée est chargée depuis le keystore uniquement au moment de signer une transaction, puis oubliée

---

## Gestion des erreurs

| Cas | Comportement |
|---|---|
| Mot de passe incorrect | Message d'erreur, pas de limite de tentatives (éducatif) |
| RPC indisponible | Afficher le dernier solde connu + indicateur "hors ligne" |
| Transaction rejetée | Afficher le message d'erreur de la chaîne |
| Adresse destinataire invalide | Validation inline avant soumission |
| Fonds insuffisants | Vérification avant confirmation (solde < montant + frais) |

---

## Ce qui est hors scope (v1)

- Seed phrase / BIP39 / BIP44 (hiérarchique deterministic wallet)
- Support d'autres chaînes (Polygon, Solana, etc.)
- Tokens ERC-20 / NFTs
- WalletConnect ou connexion à des dApps
- Backend / synchronisation cloud
- Tests automatisés (à ajouter en v2)
