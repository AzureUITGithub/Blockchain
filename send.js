const ethers = require("ethers"); 
const { readFileSync } = require("fs");
const path = require("path");

async function main(_account, _receiverAddress, _ethAmount) {
  if (!_account || !_receiverAddress || !_ethAmount) {
    console.error("Usage: node send.js <accountType> <receiverAddress> <amountInEther>");
    console.error("accountType: new | restore");
    process.exit(1);
  }

  const network = "sepolia";
  const alchemyKey = process.env.ALCHEMY_API_KEY || process.env.ALCHEMY;
  const infuraKey = process.env.INFURA_API_KEY || process.env.INFURA;

  let provider;
  if (alchemyKey) {
    provider = new ethers.providers.AlchemyProvider(network, alchemyKey);
  } else if (infuraKey) {
    provider = new ethers.providers.InfuraProvider(network, infuraKey);
  } else {
    provider = ethers.getDefaultProvider(network);
  }

  const cwd = process.cwd();
  const accountFile =
    _account === "restore"
      ? path.join(cwd, "accountrestore.json")
      : path.join(cwd, "account.json");

  let accountRawData;
  try {
    accountRawData = readFileSync(accountFile, "utf8");
    console.log(`Loaded account file: ${accountFile}`);
  } catch (e) {
    console.error(`Could not find ${accountFile}.`);
    process.exit(1);
  }

  const accountData = JSON.parse(accountRawData);

  let privateKey = accountData.privateKey || accountData.privateKeyHex;
  if (!privateKey) {
    console.error("Private key not found in account file.");
    process.exit(1);
  }
  if (!privateKey.startsWith("0x")) privateKey = "0x" + privateKey;

  let signer;
  try {
    signer = new ethers.Wallet(privateKey, provider);
  } catch (err) {
    console.error("Failed to create wallet from private key:", err.message || err);
    process.exit(1);
  }

  console.log("Using wallet address:", await signer.getAddress());
  console.log(`Sending ${_ethAmount} ETH to ${_receiverAddress} on ${network}...`);

  try {
    const txResponse = await signer.sendTransaction({
      to: _receiverAddress,
      value: ethers.parseEther(String(_ethAmount)),
    });

    console.log("Transaction submitted. Hash:", txResponse.hash);
    console.log("Waiting for confirmation...");
    const receipt = await txResponse.wait(1);
    console.log("Transaction confirmed in block", receipt.blockNumber);
  } catch (err) {
    console.error("Error sending transaction:", err);
    process.exit(1);
  }
}

main(process.argv[2], process.argv[3], process.argv[4])
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
