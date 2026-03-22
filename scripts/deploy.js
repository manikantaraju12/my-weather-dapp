const hre = require("hardhat");
require("dotenv").config();

async function main() {
  const [deployer] = await hre.ethers.getSigners();

  const linkToken = process.env.LINK_TOKEN_ADDRESS;
  const oracle = process.env.CHAINLINK_ORACLE_ADDRESS;
  const jobIdRaw = process.env.CHAINLINK_JOB_ID;
  const fee = process.env.CHAINLINK_FEE_WEI;

  if (!linkToken || !oracle || !jobIdRaw || !fee) {
    throw new Error("Missing env vars: LINK_TOKEN_ADDRESS, CHAINLINK_ORACLE_ADDRESS, CHAINLINK_JOB_ID, CHAINLINK_FEE_WEI");
  }

  const jobId = normalizeJobId(jobIdRaw);
  if (!hre.ethers.isAddress(linkToken)) {
    throw new Error("LINK_TOKEN_ADDRESS is not a valid address");
  }
  if (!hre.ethers.isAddress(oracle)) {
    throw new Error("CHAINLINK_ORACLE_ADDRESS is not a valid address");
  }
  if (BigInt(fee) <= 0n) {
    throw new Error("CHAINLINK_FEE_WEI must be greater than 0");
  }

  const WeatherOracle = await hre.ethers.getContractFactory("WeatherOracle");
  const weatherOracle = await WeatherOracle.deploy(linkToken, oracle, jobId, fee);
  await weatherOracle.waitForDeployment();

  const address = await weatherOracle.getAddress();
  console.log("Deployer:", deployer.address);
  console.log("WeatherOracle deployed to:", address);
}

function normalizeJobId(input) {
  const cleaned = input.replace(/-/g, "").trim();

  if (cleaned.startsWith("0x") && cleaned.length === 66) {
    return cleaned;
  }

  if (cleaned.length === 32) {
    return `0x${cleaned}`;
  }

  throw new Error("CHAINLINK_JOB_ID must be bytes32 hex (0x...) or 32-char ID");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
