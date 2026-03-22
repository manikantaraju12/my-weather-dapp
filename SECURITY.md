# Security Self-Audit Checklist

## Access Control

- [x] Oracle/job/fee updates are owner-only.
- [x] LINK withdrawal is owner-only.
- [x] Non-zero checks for critical addresses and values.

## Chainlink Callback Safety

- [x] `recordChainlinkFulfillment` validates callback sender/request association.
- [x] Unknown request IDs rejected.

## Input Validation

- [x] `requestWeather` requires non-empty city.
- [x] LINK balance checked before request.
- [x] Payload parsing validates expected keys and formats.

## Known Risks / Assumptions

- Parsing assumes normalized adapter output format.
- If adapter output changes schema, fulfill will revert until format restored.
- Weather data integrity relies on oracle + adapter trust model.

## Mitigation Recommendations

- Use dedicated audited external adapter with strict schema.
- Add monitoring/alerts for repeated fulfill failures.
- Optionally include staleness and source metadata in events.
