import React, { useEffect, useMemo, useState } from "react";
import { ethers } from "ethers";
import { ApolloClient, InMemoryCache } from "@apollo/client";
import WeatherOracleABI from "./contracts/WeatherOracle.json";
import WeatherForm from "./components/WeatherForm";
import WeatherReportsList from "./components/WeatherReportsList";

const weatherOracleAddress = import.meta.env.VITE_CONTRACT_ADDRESS;
const subgraphUri = import.meta.env.VITE_SUBGRAPH_URL;

function App() {
  const [provider, setProvider] = useState(null);
  const [contract, setContract] = useState(null);
  const [account, setAccount] = useState(null);
  const [balance, setBalance] = useState("0");
  const [networkName, setNetworkName] = useState("-");
  const [walletError, setWalletError] = useState("");

  const client = useMemo(() => {
    if (!subgraphUri) {
      return null;
    }
    return new ApolloClient({
      uri: subgraphUri,
      cache: new InMemoryCache(),
    });
  }, [subgraphUri]);

  useEffect(() => {
    if (!window.ethereum) {
      setWalletError("MetaMask not detected");
      return;
    }

    const p = new ethers.BrowserProvider(window.ethereum);
    setProvider(p);

    p.listAccounts().then(async (accounts) => {
      if (accounts.length > 0) {
        await connectWalletInternal(p, accounts[0].address);
      }
    });
  }, []);

  const connectWalletInternal = async (inProvider, selectedAddress) => {
    if (!weatherOracleAddress) {
      setWalletError("Missing VITE_CONTRACT_ADDRESS");
      return;
    }

    const signer = await inProvider.getSigner(selectedAddress);
    const c = new ethers.Contract(weatherOracleAddress, WeatherOracleABI, signer);
    const [net, bal] = await Promise.all([inProvider.getNetwork(), inProvider.getBalance(selectedAddress)]);

    setAccount(selectedAddress);
    setContract(c);
    setBalance(ethers.formatEther(bal));
    setNetworkName(net.name || String(net.chainId));
    setWalletError("");
  };

  const connectWallet = async () => {
    try {
      if (!provider) {
        setWalletError("MetaMask not detected");
        return;
      }

      const accounts = await provider.send("eth_requestAccounts", []);
      await connectWalletInternal(provider, accounts[0]);
    } catch (error) {
      setWalletError(error?.shortMessage || error?.message || "Wallet connection failed");
    }
  };

  return (
    <div className="container">
      <h1>Decentralized Weather Oracle</h1>
      {!account ? (
        <button onClick={connectWallet}>Connect Wallet</button>
      ) : (
        <div className="card">
          <p><strong>Account:</strong> {account}</p>
          <p><strong>Balance:</strong> {Number(balance).toFixed(4)} ETH</p>
          <p><strong>Network:</strong> {networkName}</p>
        </div>
      )}

      {walletError && <p className="error">{walletError}</p>}

      {contract && <WeatherForm contract={contract} />}

      {!subgraphUri || !client ? (
        <p className="error">Missing VITE_SUBGRAPH_URL</p>
      ) : (
        <WeatherReportsList client={client} />
      )}
    </div>
  );
}

export default App;
