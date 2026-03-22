require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();

const {
  ALCHEMY_API_KEY,
  PRIVATE_KEY,
  ETHERSCAN_API_KEY,
  SEPOLIA_RPC_URL,
} = process.env;

const resolvedSepoliaRpc =
  SEPOLIA_RPC_URL ||
  (ALCHEMY_API_KEY ? `https://eth-sepolia.g.alchemy.com/v2/${ALCHEMY_API_KEY}` : undefined);

module.exports = {
  solidity: {
    version: "0.8.19",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200,
      },
    },
  },
  networks: {
    localhost: {
      url: "http://127.0.0.1:8545",
    },
    ...(resolvedSepoliaRpc && PRIVATE_KEY
      ? {
          sepolia: {
            url: resolvedSepoliaRpc,
            accounts: [PRIVATE_KEY],
          },
        }
      : {}),
  },
  etherscan: {
    apiKey: ETHERSCAN_API_KEY || "",
  },
};