
const fs = require("fs");
const { keccak256 } = require("ethers");

// Lecture du fichier chiffre
const encryptedFile = fs.readFileSync(
    "data/encrypted/candidate-dossier.enc"
);

// Calcul de l'empreinte Keccak-256
const portfolioHash = keccak256(encryptedFile);

// Conservation du hash
fs.writeFileSync(
    "data/encrypted/portfolio-hash.txt",
    portfolioHash
);

console.log("=== SecurePortfolio - Integrity ===");
console.log("File: candidate-dossier.enc");
console.log("File size:", encryptedFile.length, "bytes");
console.log("Algorithm: Keccak-256");
console.log("Hash size: 256 bits");
console.log("Portfolio hash:", portfolioHash);
console.log("Hash generated successfully!");
