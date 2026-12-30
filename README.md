# G02 · Swarm-Coordinated City Traffic Grid (Step 1)

Responsive, dark-themed presentation dashboard built with **React**, **Vite**, and **Tailwind CSS**.

> **Note:** Step 1 is a **UI shell only**. All displayed values are clearly labeled static sample data. No backend, 3D rendering engine, AI detection, or traffic simulation is connected yet.

## Component Structure

- `src/components/DashboardHeader.jsx` — Brand header, `SAMPLE DATA` indicator, snapshot label, and fullscreen presentation toggle
- `src/components/TrafficMapPlaceholder.jsx` — Large central canvas reserved for the future 3D traffic map (flat schematic preview only)
- `src/components/JunctionsPanel.jsx` — Right-side panel housing the three monitored junctions
- `src/components/JunctionCard.jsx` — Individual junction card with signal indicator, phase, queue, wait, throughput, and load bar
- `src/components/PerformanceMetrics.jsx` — Bottom full-width before-and-after performance comparison section
- `src/components/MetricComparisonCard.jsx` — Individual before-vs-after metric card with horizontal comparison bars
- `src/components/DashboardFooter.jsx` — Scope & sample-data disclaimer bar
- `src/data/sampleTrafficData.js` — Static representative sample fixtures

## Run Locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (by default `http://localhost:5173`).

## Build for Production

```bash
npm run build
npm run preview
```
