
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const JSZip = require("jszip");

const source = "data/Candidate_Dossier";
const output = "data/encrypted";
const secrets = "data/private";

async function encryptPortfolio() {

    // 1. Creation des dossiers de sortie
    fs.mkdirSync(output, { recursive: true });
    fs.mkdirSync(secrets, { recursive: true });

    const keyPath = path.join(secrets, "candidate-key.hex");
    const encPath = path.join(output, "candidate-dossier.enc");
    const zipPath = path.join(output, "candidate-dossier.zip");

    if ([keyPath, encPath, zipPath].some(p => fs.existsSync(p))) {
        throw new Error("Output files already exist.");
    }

    // 2. Lecture du portfolio JSON
    const portfolio = JSON.parse(
        fs.readFileSync(
            path.join(source, "candidate-portfolio.json"),
            "utf8"
        )
    );

    // 3. Compression des documents
    const zip = new JSZip();

    zip.file(
        "candidate-portfolio.json",
        fs.readFileSync(
            path.join(source, "candidate-portfolio.json")
        )
    );

    for (const doc of portfolio.documents) {
        zip.file(doc, fs.readFileSync(path.join(source, doc)));
    }

    const archive = await zip.generateAsync({
        type: "nodebuffer",
        compression: "DEFLATE"
    });

    fs.writeFileSync(zipPath, archive);

    // 4. Generation de la cle AES et de l'IV
    const key = crypto.randomBytes(32);
    const iv = crypto.randomBytes(12);

    // 5. Chiffrement AES-256-GCM
    const cipher = crypto.createCipheriv(
        "aes-256-gcm", key, iv
    );

    const encrypted = Buffer.concat([
        cipher.update(archive),
        cipher.final()
    ]);

    const authTag = cipher.getAuthTag();

    // 6. Enregistrement du fichier chiffre
    const finalData = Buffer.concat([
        iv, authTag, encrypted
    ]);

    fs.writeFileSync(encPath, finalData, { flag: "wx" });

    // 7. Conservation separee de la cle
    fs.writeFileSync(keyPath, key.toString("hex"), {
        flag: "wx",
        mode: 0o600
    });

    // 8. Affichage des resultats
    console.log("=== SecurePortfolio ===");
    console.log("Documents:", portfolio.documents.length);
    console.log("Algorithm: AES-256-GCM");
    console.log("Key size:", key.length * 8, "bits");
    console.log("IV size:", iv.length * 8, "bits");
    console.log("Auth Tag:", authTag.length * 8, "bits");
    console.log("ZIP size:", archive.length, "bytes");
    console.log("Encrypted size:", finalData.length, "bytes");
    console.log("Encryption successful!");
    console.log("Secret key saved locally.");
}

encryptPortfolio().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
});
