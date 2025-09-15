const { generateMnemonic, mnemonicToSeedSync } = require("ethereum-cryptography/bip39");
const { wordlist } = require("ethereum-cryptography/bip39/wordlists/english");
const { HDKey } = require("ethereum-cryptography/hdkey");
const { secp256k1 } = require("ethereum-cryptography/secp256k1");
const { keccak256 } = require("ethereum-cryptography/keccak");
const { bytesToHex } = require("ethereum-cryptography/utils");
const { writeFileSync } = require("fs");

function _generateMnemonic() {
  const strength = 256; 
  const mnemonic = generateMnemonic(wordlist, strength);
  return mnemonic;
}

function _getHdRootKey(mnemonic) {
  const seed = mnemonicToSeedSync(mnemonic); 
  return HDKey.fromMasterSeed(seed);
}

function _generatePrivateKey(_hdRootKey, _accountIndex) {
  const derivationPath = `m/44'/60'/0'/0/${_accountIndex}`;
  return _hdRootKey.derive(derivationPath).privateKey;
}

function _getPublicKey(_privateKey) {
  return secp256k1.getPublicKey(_privateKey, false); 
}

function _getEthAddress(_publicKey) {
  const pubKey = _publicKey.slice(1);
  return keccak256(pubKey).slice(-20); 
}

function _store(_privateKey, _publicKey, _address) {
  const account = {
    privateKey: bytesToHex(_privateKey),
    publicKey: bytesToHex(_publicKey),
    address: "0x" + bytesToHex(_address),
  };
  writeFileSync("account.json", JSON.stringify(account, null, 2));
  console.log("Account saved to account.json");
}

async function main() {
  const mnemonic = _generateMnemonic();
  console.log(`Never disclose your Seed Phrase:\n${mnemonic}\n`);

  const hdRootKey = _getHdRootKey(mnemonic);

  const accountIndex = 0; 
  const accountPrivateKey = _generatePrivateKey(hdRootKey, accountIndex);

  const accountPublicKey = _getPublicKey(accountPrivateKey);

  const accountAddress = _getEthAddress(accountPublicKey);

  console.log(`Ethereum Wallet Address: 0x${bytesToHex(accountAddress)}`);

  _store(accountPrivateKey, accountPublicKey, accountAddress);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
