# Simple Health Check Service

A resilient, Node.js-based application health monitoring service designed to aggregate the status of multiple downstream endpoints and expose a unified metrics payload.

## Architecture

This service acts as a health aggregator. Instead of performing synchronous downstream checks on every incoming request (which can lead to rate-limiting and high latencies), it features a **Background Polling Agent** that runs asynchronously.

### Key Features
- **Concurrent Polling:** Reaches out to multiple targets concurrently using `Promise.all`.
- **In-Memory Caching:** Results are cached globally. The `/health` endpoint serves results instantly without waiting for network I/O.
- **Dynamic HTTP Status Codes:** Returns HTTP `200 OK` when all targets are up, and HTTP `503 Service Unavailable` when any target experiences degradation.
- **Graceful Shutdown:** Intercepts `SIGINT`/`SIGTERM` to allow pending requests to clear before exiting the Node environment.
- **Observability:** Includes millisecond-accurate latency tracking and lastCheck timestamps for every monitored resource

## Setup & Local Development

1. **Configure Environment**: 
   Copy the example environment file and update it with your target URLs:
   ```bash
   cp .env.example .env
   ```

2. Install dependencies:
```bash
npm install
```

3. Run the service:
```bash
node index.js
```

## Production Analysis
### What happens when an endpoint goes down?
When a monitored target goes offline or times out (exceeds 5000ms), the background polling job flags that specific metric as `status: "DOWN"` and captures the error latency. 
The aggregator detects this and flips the `overallStatus` of the service to `"Degraded"`. The `/health` route immediately begins returning an HTTP Standard `503 Service Unavailable` response containing the fault details.

### How to detect this in Production?
In a live environment, detection happens through automated observability:
1. **Synthetic Monitoring** (AWS Cloudwatch Synthetics, Pingdom) will hit the `/health` endpoint natively. A `503` status will automatically trigger an alarm.
2. **Metrics Scraping** tool (like Prometheus) will ingest the JSON payload. Grafana dashboards can be used to track specific service downtimes.
3. **Automated Alerting** via PagerDuty or Opsgenie will wake an on-call engineer and parse the specific downed component logged in the health JSON payload.
