import { Address } from "@graphprotocol/graph-ts";
import {
  WeatherRequested,
  WeatherReported,
} from "../../generated/WeatherOracle/WeatherOracle";
import { PendingRequest, WeatherReport } from "../../generated/schema";

export function handleWeatherRequested(event: WeatherRequested): void {
  let pending = new PendingRequest(event.params.requestId);
  pending.city = event.params.city;
  pending.requester = event.params.requester;
  pending.save();
}

export function handleWeatherReported(event: WeatherReported): void {
  let existing = WeatherReport.load(event.params.requestId);
  let report = new WeatherReport(event.params.requestId);
  let pending = PendingRequest.load(event.params.requestId);

  report.city = event.params.city;
  report.temperature = event.params.temperature.toI32();
  report.description = event.params.description;
  report.timestamp = event.params.timestamp;
  if (pending) {
    report.requester = pending.requester;
  } else if (existing) {
    report.requester = existing.requester;
  } else {
    report.requester = Address.zero();
  }
  report.save();

  if (pending) {
    pending.city = event.params.city;
    pending.save();
  }
}
