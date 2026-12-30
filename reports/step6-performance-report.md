# G02 Step 6 — Performance Test Report

Isolated, deterministic simulation comparison between **Fixed Timing** and **Adaptive Timing** across Low, Medium, and High Traffic.

- **Seed:** `20260601` (identical initial vehicles, arrival schedule, types, and speeds for both trials)
- **Simulated Duration:** `180s` per trial (`dt = 1/30s`, sampled at 5 Hz)
- **Zero-Baseline Handling:** `evaluateMetricChange(0, 5, true)` → `N/A` (Worsened)
- **Live Dashboard Impact:** None (runs completely headless in Node via `npm run test:perf`)

## Low Traffic

Initial vehicles: `14` · Matched start: `true` · Deterministic: `true`

| Metric | Fixed Timing | Adaptive Timing | Change (%) | Outcome |
| --- | ---: | ---: | ---: | --- |
| Average Waiting Time (s) | 20.58 | 15.30 | −25.7% | **Improved** |
| Average Queue Length (veh) | 9.37 | 8.15 | −13.0% | **Improved** |
| Vehicles Exited (count) | 69 | 84 | +21.7% | **Improved** |

Safety checks — Fixed: `overlaps=0, boxConflicts=0, greenConflicts=0` · Adaptive: `overlaps=0, boxConflicts=0, greenConflicts=0`

## Medium Traffic

Initial vehicles: `18` · Matched start: `true` · Deterministic: `true`

| Metric | Fixed Timing | Adaptive Timing | Change (%) | Outcome |
| --- | ---: | ---: | ---: | --- |
| Average Waiting Time (s) | 22.21 | 23.94 | +7.8% | **Worsened** |
| Average Queue Length (veh) | 17.33 | 18.97 | +9.5% | **Worsened** |
| Vehicles Exited (count) | 121 | 120 | −0.8% | **Worsened** |

Safety checks — Fixed: `overlaps=0, boxConflicts=0, greenConflicts=0` · Adaptive: `overlaps=0, boxConflicts=0, greenConflicts=0`

## High Traffic

Initial vehicles: `28` · Matched start: `true` · Deterministic: `true`

| Metric | Fixed Timing | Adaptive Timing | Change (%) | Outcome |
| --- | ---: | ---: | ---: | --- |
| Average Waiting Time (s) | 31.33 | 47.08 | +50.3% | **Worsened** |
| Average Queue Length (veh) | 27.88 | 32.02 | +14.8% | **Worsened** |
| Vehicles Exited (count) | 138 | 95 | −31.2% | **Worsened** |

Safety checks — Fixed: `overlaps=0, boxConflicts=0, greenConflicts=0` · Adaptive: `overlaps=0, boxConflicts=0, greenConflicts=0`
