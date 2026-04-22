# GeoJSON Editor

![App screenshot](doc/print.png)

A small web app to view, draw, and edit GeoJSON features (e.g., neighborhood polygons) on an interactive map. It runs fully in the browser: you can load a local `.geojson` file, modify geometries/properties, and export the updated file.

## Features

- Load a GeoJSON FeatureCollection from a local file
- Browse and search features (by `properties.name`)
- Select features on the map and focus the view
- Draw new polygons and edit existing geometries (Leaflet Geoman)
- Edit feature properties and export the updated GeoJSON

## Tech stack

- Next.js (App Router) + React
- Leaflet + React-Leaflet
- @geoman-io/leaflet-geoman-free (drawing/editing tools)
- Tailwind CSS

## Getting started

Prerequisites: Node.js 18+.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Scripts

- `npm run dev` — start the development server
- `npm run build` — build for production
- `npm run start` — run the production server
- `npm run lint` — run ESLint (Next.js)
