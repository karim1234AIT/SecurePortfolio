
const fs = require("fs");
const crypto = require("crypto");

// 1. Lecture du fichier chiffre
const encryptedFile = fs.readFileSync(
    "data/encrypted/candidate-dossier.enc"
);

// 2. Lecture de la cle AES
const key = Buffer.from(
    fs.readFileSync(
        "data/private/candidate-key.hex",
        "utf8"
    ).trim(),
    "hex"
);

// 3. Extraction des composants
const iv = encryptedFile.subarray(0, 12);
const authTag = encryptedFile.subarray(12, 28);
const ciphertext = encryptedFile.subarray(28);

// 4. Initialisation du dechiffrement
const decipher = crypto.createDecipheriv(
    "aes-256-gcm", key, iv
);

decipher.setAuthTag(authTag);

// 5. Dechiffrement et authentification
const decrypted = Buffer.concat([
    decipher.update(ciphertext),
    decipher.final()
]);

// 6. Sauvegarde du dossier dechiffre
fs.mkdirSync("data/decrypted", { recursive: true });

fs.writeFileSync(
    "data/decrypted/candidate-dossier-decrypted.zip",
    decrypted
);

// 7. Comparaison avec le ZIP original
const original = fs.readFileSync(
    "data/encrypted/candidate-dossier.zip"
);

console.log("=== SecurePortfolio - Decryption ===");
console.log("Algorithm: AES-256-GCM");
console.log("Authentication: SUCCESS");
console.log("Decrypted size:", decrypted.length, "bytes");
console.log("Original file identical:", original.equals(decrypted));
console.log("Decryption completed successfully!");
