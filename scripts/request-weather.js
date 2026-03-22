const hre = require("hardhat");
require("dotenv").config();

async function main() {
  const contractAddress = process.env.FRONTEND_CONTRACT_ADDRESS || process.env.CONTRACT_ADDRESS;
  const city = process.env.CITY || process.argv[2] || process.env.DEFAULT_CITY || "London";

  if (!contractAddress) {
    throw new Error("Set FRONTEND_CONTRACT_ADDRESS or CONTRACT_ADDRESS in .env");
  }

  const WeatherOracle = await hre.ethers.getContractFactory("WeatherOracle");
  const weatherOracle = WeatherOracle.attach(contractAddress);

  const tx = await weatherOracle.requestWeather(city, { value: 0 });
  console.log("requestWeather tx:", tx.hash);
  const receipt = await tx.wait();
  console.log("Mined in block:", receipt.blockNumber);

  const event = receipt.logs.find((log) => log.fragment && log.fragment.name === "WeatherRequested");
  if (event) {
    console.log("Request ID:", event.args.requestId);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
