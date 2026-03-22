# Decentralized Weather Data Oracle + Historical Data Subgraph

End-to-end Web3 project that fetches off-chain weather data via Chainlink Any API, stores/verifies reports on-chain, indexes historical events with The Graph, and exposes a minimal React UI for requesting and browsing reports.

## Architecture Overview

- **Smart contract (`WeatherOracle`)**: accepts city requests, emits request/report events, validates Chainlink callbacks, parses weather payload, stores immutable reports by `requestId`.
- **Oracle flow**: `requestWeather(city)` -> Chainlink oracle job -> `fulfill(requestId, weatherData)`.
- **Subgraph**: indexes `WeatherRequested` + `WeatherReported`, persists `WeatherReport` entities queryable by GraphQL.
- **Frontend**: connects MetaMask, submits weather requests, displays tx status, and polls subgraph for indexed historical reports.

## Repository Structure

```
my-weather-dapp/
├── contracts/
│   ├── WeatherOracle.sol
│   └── mocks/
├── scripts/
│   ├── deploy.js
│   └── request-weather.js
├── test/
│   └── WeatherOracle.test.js
├── subgraph/
│   ├── schema.graphql
│   ├── subgraph.yaml
│   ├── abis/WeatherOracle.json
│   └── src/mappings/weather-oracle.ts
├── frontend/
│   ├── src/
│   │   ├── App.js
│   │   ├── components/
│   │   └── contracts/WeatherOracle.json
│   └── index.html
├── docker-compose.yml
├── .env.example
└── README.md
```

## Prerequisites

- Node.js 18+
- npm 9+
- Docker + Docker Compose
- MetaMask
- Testnet ETH + LINK (for real Chainlink requests)
- The Graph Hosted Service account

## Environment Setup

1. Copy `.env.example` to `.env` in the project root.
2. Fill at least:
   - `SEPOLIA_RPC_URL` (or `ALCHEMY_API_KEY`)
   - `PRIVATE_KEY`
   - `LINK_TOKEN_ADDRESS`
   - `CHAINLINK_ORACLE_ADDRESS`
   - `CHAINLINK_JOB_ID`
   - `CHAINLINK_FEE_WEI`
   - `FRONTEND_CONTRACT_ADDRESS`
   - `FRONTEND_SUBGRAPH_URL`
   - `CONTRACT_ADDRESS` (if using `scripts/request-weather.js` directly)

> Never commit real secrets. Keep `.env` private.

## Smart Contract Setup & Testing

Install dependencies:

```bash
npm install
```

Compile:

```bash
npm run compile
```

Run unit tests:

```bash
npm test
```

What tests cover:
- request flow and event emission
- LINK-balance checks
- fulfill callback parse/storage/event behavior
- malformed payload handling
- owner-only configuration updates

## Local Development with Docker

Start local EVM + local Graph stack:

```bash
docker compose up --build
```

Services:
- Hardhat node: `http://localhost:8545`
- Graph Node query endpoint: `http://localhost:8000/subgraphs/name/<subgraph-name>`

## Deployment (Sepolia example)

```bash
npm run deploy:sepolia
```

Copy deployed address into:
- `FRONTEND_CONTRACT_ADDRESS` in root `.env`
- `frontend/.env` as `VITE_CONTRACT_ADDRESS`
- `subgraph/subgraph.yaml` `source.address`

Fund the deployed contract with testnet LINK before calling `requestWeather`.

## Triggering a Weather Request

```bash
npm run request:sepolia
```

The script emits `WeatherRequested`; Chainlink callback emits `WeatherReported` once fulfilled.

## Subgraph Setup & Deployment

From `subgraph/`:

```bash
npm install
npm run codegen
npm run build
```

Before deployment, update `subgraph/subgraph.yaml` with real values:
- `source.address`: deployed `WeatherOracle` address
- `source.startBlock`: deployment block number
- `network`: selected chain (for example `sepolia`)

Authenticate and deploy (Hosted Service):

```bash
export GRAPH_ACCESS_TOKEN=<your_token>
export SUBGRAPH_SLUG=<your_user>/<your_subgraph>
npm run auth
npm run deploy
```

After deploy, set frontend variable:
- `VITE_SUBGRAPH_URL=<hosted_graphql_endpoint>`

Example query:

```graphql
query LatestReports {
   weatherReports(first: 10, orderBy: timestamp, orderDirection: desc) {
      id
      city
      temperature
      description
      timestamp
      requester
   }
}
```

## Frontend Setup

From `frontend/`:

1. Create `.env`:
   ```env
   VITE_CONTRACT_ADDRESS=0xYourDeployedWeatherOracle
   VITE_SUBGRAPH_URL=https://api.thegraph.com/subgraphs/name/<your_user>/<your_subgraph>
   ```
2. Install + run:
   ```bash
   npm install
   npm run dev
   ```

Frontend features:
- MetaMask connection
- account + ETH balance + network display
- request weather form with tx status feedback
- historical report list from subgraph with periodic refresh

## Chainlink Configuration Notes

- `CHAINLINK_ORACLE_ADDRESS` and `CHAINLINK_JOB_ID` must match your selected network and oracle provider.
- `CHAINLINK_FEE_WEI` is LINK-denominated payment value expected by that job.
- Contract checks LINK balance before sending requests.

## Security & Robustness Highlights

- Callback authorization enforced via `recordChainlinkFulfillment`
- Owner-only updates for oracle/jobId/fee
- Input validation for city, oracle/job/fee settings
- Explicit error messages on invalid state and malformed payload
- No hardcoded secrets in source files

## Screenshots (Required in submission)

Add these files before final submission:
- `docs/screenshots/frontend-request.png`
- `docs/screenshots/frontend-history.png`
- `docs/screenshots/subgraph-playground.png`

Reference them in this README once captured.

## Optional Bonus Deliverables

- `ARCHITECTURE.md` (included)
- `SECURITY.md` self-audit checklist (included)
- 2-5 minute demo video link (add here after recording)

## Submission Checklist

- [ ] All code pushed to a **public** GitHub repo
- [ ] README updated with real deployed addresses/endpoints
- [ ] Screenshots added
- [ ] Smart contract tests passing
- [ ] Subgraph endpoint publicly queryable
- [ ] Frontend points to deployed contract + subgraph
