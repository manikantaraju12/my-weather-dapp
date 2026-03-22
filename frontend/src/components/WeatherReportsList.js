import React, { useEffect, useState } from "react";
import { gql } from "@apollo/client";

const WEATHER_REPORTS_QUERY = gql`
  query WeatherReports {
    weatherReports(orderBy: timestamp, orderDirection: desc, first: 20) {
      id
      city
      temperature
      description
      timestamp
      requester
    }
  }
`;

function WeatherReportsList({ client }) {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      try {
        setLoading(true);
        const { data } = await client.query({
          query: WEATHER_REPORTS_QUERY,
          fetchPolicy: "network-only",
        });
        if (!mounted) {
          return;
        }
        setReports(data?.weatherReports || []);
        setError("");
      } catch (err) {
        if (!mounted) {
          return;
        }
        setError(err?.message || "Failed to fetch weather reports");
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    load();
    const interval = setInterval(load, 10000);
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, [client]);

  return (
    <div className="card">
      <h2>Historical Reports</h2>
      {loading && <p>Loading reports...</p>}
      {error && <p className="error">{error}</p>}
      {!loading && !error && reports.length === 0 && <p>No reports indexed yet.</p>}
      {!loading && reports.length > 0 && (
        <ul>
          {reports.map((report) => (
            <li key={report.id}>
              <strong>{report.city}</strong> - {report.temperature} C - {report.description} - requester: {report.requester} - {new Date(Number(report.timestamp) * 1000).toLocaleString()}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default WeatherReportsList;
