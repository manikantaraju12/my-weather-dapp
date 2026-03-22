import React, { useState } from "react";

function WeatherForm({ contract }) {
  const [city, setCity] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setStatus("");
    setError("");

    if (!city.trim()) {
      setError("City is required");
      return;
    }

    try {
      setStatus("Submitting transaction...");
      const tx = await contract.requestWeather(city.trim(), { value: 0 });
      setStatus(`Pending confirmation: ${tx.hash}`);
      await tx.wait();
      setStatus("Request submitted and confirmed");
      setCity("");
    } catch (err) {
      setError(err?.shortMessage || err?.reason || err?.message || "Transaction failed");
    }
  };

  return (
    <div className="card">
      <h2>Request Weather</h2>
      <form onSubmit={submit}>
        <input
          value={city}
          onChange={(e) => setCity(e.target.value)}
          placeholder="Enter city"
        />
        <button type="submit">Request</button>
      </form>
      {status && <p className="status">{status}</p>}
      {error && <p className="error">{error}</p>}
    </div>
  );
}

export default WeatherForm;
