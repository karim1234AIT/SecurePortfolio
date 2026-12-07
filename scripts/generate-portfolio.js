
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "../data/Candidate_Dossier");

function getDocuments(dir) {
    return fs.readdirSync(dir, { withFileTypes: true })
        .flatMap(file => {
            const fullPath = path.join(dir, file.name);

            if (file.isDirectory()) {
                return getDocuments(fullPath);
            }

            return file.name.toLowerCase().endsWith(".pdf")
                ? [path.relative(root, fullPath).replace(/\\/g, "/")]
                : [];
        });
}

const portfolio = {
    personalInformation: {
        fullName: "Candidate Demo",
        email: "candidate@example.com"
    },
    academicInformation: {
        institution: "ENIAD",
        field: "IRSI",
        level: "Cycle ingenieur"
    },
    professionalInformation: {
        specialization: "Cybersecurite et Blockchain",
        skills: ["Solidity", "Linux", "Python", "Cryptography"]
    },
    documents: getDocuments(root),
    version: 1
};

fs.writeFileSync(
    path.join(root, "candidate-portfolio.json"),
    JSON.stringify(portfolio, null, 4)
);

console.log("Portfolio JSON generated successfully.");
console.log("Documents found:", portfolio.documents.length);
console.log(portfolio.documents);
