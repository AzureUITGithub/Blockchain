const { mnemonicToSeedSync } = require("ethereum-cryptography/bip39");
const { wordlist } = require("ethereum-cryptography/bip39/wordlists/english"); // optional
const { HDKey } = require("ethereum-cryptography/hdkey");
const { secp256k1 } = require("ethereum-cryptography/secp256k1");
const { keccak256 } = require("ethereum-cryptography/keccak");
const { bytesToHex } = require("ethereum-cryptography/utils");
const { writeFileSync } = require("fs");

function deriveAccountFromMnemonic(mnemonic, accountIndex = 0) {
  if (!mnemonic || typeof mnemonic !== "string") {
    throw new Error("Mnemonic must be provided as a string.");
  }

  const seed = mnemonicToSeedSync(mnemonic); 

  const hdRootKey = HDKey.fromMasterSeed(seed);

  const derivationPath = `m/44'/60'/0'/0/${accountIndex}`;
  const derived = hdRootKey.derive(derivationPath);

  const privateKey = derived.privateKey;
  if (!privateKey) throw new Error("Failed to derive private key.");

  const publicKey = secp256k1.getPublicKey(privateKey, false);

  const addressBytes = keccak256(publicKey.slice(1)).slice(-20);

  return {
    privateKeyHex: bytesToHex(privateKey),
    publicKeyHex: bytesToHex(publicKey),
    addressHex: "0x" + bytesToHex(addressBytes),
    derivationPath,
  };
}

async function main() {
  const mnemonic = process.argv[2];
  if (!mnemonic) {
    console.error("Usage: node restorewallet.js \"<your mnemonic here>\"");
    process.exit(1);
  }

  try {
    const acc = deriveAccountFromMnemonic(mnemonic, 0);
    console.log(`Account One Wallet Address: ${acc.addressHex}`);

    const accountObj = {
      derivationPath: acc.derivationPath,
      privateKey: acc.privateKeyHex,
      publicKey: acc.publicKeyHex,
      address: acc.addressHex,
    };

    writeFileSync("accountrestore.json", JSON.stringify(accountObj, null, 2), { flag: "w" });
    console.log("Saved accountrestore.json (DON'T commit this file; keep it secret).");
  } catch (err) {
    console.error("Error:", err);
    process.exit(1);
  }
}

main();
