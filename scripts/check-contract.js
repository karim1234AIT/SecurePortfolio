
const { ethers } = require("ethers");
const fs = require("fs");

const RPC = "https://sepolia.era.zksync.dev";

const ADDRESS = "0xFF40C0d8f0d78dF78C5e9dA12e9A0Af2f3Da3b1e".toLowerCase();

const ABI = JSON.parse(
    fs.readFileSync("public/abi.json", "utf8")
);

async function main() {

    const provider = new ethers.JsonRpcProvider(RPC);

    const network = await provider.getNetwork();
    const code = await provider.getCode(ADDRESS);

    console.log("=== SecurePortfolio - Blockchain ===");
    console.log("Network: zkSync Sepolia (expected)");
    console.log("Chain ID:", network.chainId.toString());
    console.log("Contract address:", ADDRESS);
    console.log("Contract deployed:", code !== "0x");

    console.log(
        "ABI functions:",
        ABI.filter(x => x.type === "function").length
    );

    if (network.chainId !== 300n || code === "0x") {
        throw new Error("Network or contract invalid.");
    }

    console.log("Blockchain connection successful!");
}

main().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
});
