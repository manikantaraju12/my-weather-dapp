# Architecture Notes

## 1) Smart Contract Design

- `WeatherOracle` uses Chainlink Any API request/fulfillment pattern.
- `WeatherRequested` and `WeatherReported` events are the primary indexing interface for The Graph.
- Report storage is keyed by `requestId` to ensure deterministic lookups and idempotent indexing.
- Owner controls only mutable Chainlink config (`oracle`, `jobId`, `fee`), reducing privilege surface.

## 2) Data Flow

1. User calls `requestWeather(city)`.
2. Contract validates config and LINK balance.
3. Chainlink oracle is called with city parameter.
4. Oracle invokes `fulfill(requestId, weatherData)`.
5. Contract parses payload, stores report, emits `WeatherReported`.
6. Subgraph indexes event and serves GraphQL queries.

## 3) Parsing Strategy

- The contract expects normalized payload shape with at least:
  - `temperature` (integer)
  - `description` (string)
- Lightweight byte scanning avoids storing full payload and reduces gas compared to richer parsing abstractions.

## 4) Subgraph Indexing Strategy

- `WeatherRequested` writes a `PendingRequest` entity to preserve requester.
- `WeatherReported` writes immutable `WeatherReport` entity using `requestId` as id.
- Reprocessing same event overwrites the same entity id (idempotent behavior).

## 5) Frontend Strategy

- Ethers BrowserProvider + MetaMask for user interactions.
- Apollo Client for subgraph reads.
- Polling-based list refresh keeps UX simple and deterministic.

## 6) Gas/Operational Considerations

- Avoids dynamic arrays on-chain for historical traversal.
- Event-based historical retrieval offloads indexing to The Graph.
- Parsing keeps to required fields only.
