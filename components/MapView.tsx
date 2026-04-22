"use client";

import { useEffect, useRef, useState } from "react";
import { MapContainer, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "@geoman-io/leaflet-geoman-free";
import "@geoman-io/leaflet-geoman-free/dist/leaflet-geoman.css";
import { GeoFeature } from "@/lib/types";

export interface MapViewProps {
  features: GeoFeature[];
  selectedId: string | null;
  editingId: string | null;
  drawingMode: boolean;
  fitBoundsKey: number;
  onFeatureSelect: (id: string) => void;
  onFeatureUpdate: (id: string, geometry: GeoFeature["geometry"]) => void;
  onFeatureCreate: (geometry: GeoFeature["geometry"]) => void;
  onDrawingComplete: () => void;
  onDrawingCancel: () => void;
}

function featureStyle(
  featureId: string,
  selectedId: string | null,
  editingId: string | null
): L.PathOptions {
  if (featureId === editingId) {
    return {
      color: "#f59e0b",
      weight: 2.5,
      fillColor: "#f59e0b",
      fillOpacity: 0.18,
      opacity: 1,
      dashArray: undefined,
    };
  }
  if (featureId === selectedId) {
    return {
      color: "#fbbf24",
      weight: 2,
      fillColor: "#fbbf24",
      fillOpacity: 0.12,
      opacity: 0.9,
    };
  }
  return {
    color: "#10b981",
    weight: 1.5,
    fillColor: "#10b981",
    fillOpacity: 0.07,
    opacity: 0.65,
  };
}

// ── Inner component that has access to the Leaflet map instance ──────────────
function MapController(props: MapViewProps) {
  const {
    features,
    selectedId,
    editingId,
    drawingMode,
    fitBoundsKey,
    onFeatureSelect,
    onFeatureUpdate,
    onFeatureCreate,
    onDrawingComplete,
    onDrawingCancel,
  } = props;

  const map = useMap();
  const layersRef = useRef<Record<string, L.GeoJSON>>({});
  const selectedIdRef = useRef(selectedId);
  const editingIdRef = useRef(editingId);
  // Keep latest callbacks stable in refs so effects don't stale-close
  const onFeatureSelectRef = useRef(onFeatureSelect);
  const onFeatureUpdateRef = useRef(onFeatureUpdate);
  const onFeatureCreateRef = useRef(onFeatureCreate);
  const onDrawingCompleteRef = useRef(onDrawingComplete);
  const onDrawingCancelRef = useRef(onDrawingCancel);

  useEffect(() => { selectedIdRef.current = selectedId; }, [selectedId]);
  useEffect(() => { editingIdRef.current = editingId; }, [editingId]);
  useEffect(() => { onFeatureSelectRef.current = onFeatureSelect; }, [onFeatureSelect]);
  useEffect(() => { onFeatureUpdateRef.current = onFeatureUpdate; }, [onFeatureUpdate]);
  useEffect(() => { onFeatureCreateRef.current = onFeatureCreate; }, [onFeatureCreate]);
  useEffect(() => { onDrawingCompleteRef.current = onDrawingComplete; }, [onDrawingComplete]);
  useEffect(() => { onDrawingCancelRef.current = onDrawingCancel; }, [onDrawingCancel]);

  // ── Init geoman (once) ───────────────────────────────────────────────────
  useEffect(() => {
    (map as any).pm.setGlobalOptions({ pmIgnore: false, snappable: true, snapDistance: 15 });
  }, [map]);

  // ── Sync layers with features ────────────────────────────────────────────
  useEffect(() => {
    const currentIds = new Set(features.map((f) => f.id));
    const layerIds = Object.keys(layersRef.current);

    // Remove deleted layers
    layerIds.forEach((id) => {
      if (!currentIds.has(id)) {
        map.removeLayer(layersRef.current[id]);
        delete layersRef.current[id];
      }
    });

    // Add new features as layers
    features.forEach((feature) => {
      if (layersRef.current[feature.id]) return; // already on map

      const layer = L.geoJSON(feature as unknown as GeoJSON.GeoJsonObject, {
        style: () =>
          featureStyle(feature.id, selectedIdRef.current, editingIdRef.current),
      } as L.GeoJSONOptions);

      layer.on("click", (e) => {
        L.DomEvent.stopPropagation(e);
        if (editingIdRef.current) return;
        onFeatureSelectRef.current(feature.id);
      });

      layer.on("mouseover", () => {
        if (
          feature.id !== selectedIdRef.current &&
          feature.id !== editingIdRef.current
        ) {
          layer.setStyle({ fillOpacity: 0.18, weight: 2, opacity: 0.9 });
        }
      });

      layer.on("mouseout", () => {
        layer.setStyle(
          featureStyle(feature.id, selectedIdRef.current, editingIdRef.current)
        );
      });

      layer.addTo(map);
      layersRef.current[feature.id] = layer;
    });
  }, [features, map]);

  // ── Update styles when selection / editing changes ───────────────────────
  useEffect(() => {
    Object.entries(layersRef.current).forEach(([id, layer]) => {
      layer.setStyle(featureStyle(id, selectedId, editingId));
    });
  }, [selectedId, editingId]);

  // ── Fit bounds when requested ────────────────────────────────────────────
  useEffect(() => {
    if (fitBoundsKey === 0) return;
    const layers = Object.values(layersRef.current);
    if (layers.length === 0) return;
    try {
      const group = L.featureGroup(layers);
      const bounds = group.getBounds();
      if (bounds.isValid()) map.fitBounds(bounds.pad(0.08));
    } catch {}
  }, [fitBoundsKey, map]);

  // ── Polygon editing via geoman ───────────────────────────────────────────
  useEffect(() => {
    if (!editingId) return;
    const geoJsonLayer = layersRef.current[editingId];
    if (!geoJsonLayer) return;

    const capturedId = editingId;

    geoJsonLayer.eachLayer((inner: L.Layer) => {
      (inner as any).pm?.enable({ allowSelfIntersection: false });
    });

    return () => {
      geoJsonLayer.eachLayer((inner: L.Layer) => {
        (inner as any).pm?.disable();
      });

      // Save geometry on editing end
      try {
        const geoJSON = geoJsonLayer.toGeoJSON() as GeoJSON.FeatureCollection | GeoJSON.Feature;
        let geometry: GeoFeature["geometry"] | undefined;
        if ("features" in geoJSON && geoJSON.features[0]) {
          geometry = geoJSON.features[0].geometry as GeoFeature["geometry"];
        } else if ("geometry" in geoJSON) {
          geometry = (geoJSON as GeoJSON.Feature).geometry as GeoFeature["geometry"];
        }
        if (geometry) onFeatureUpdateRef.current(capturedId, geometry);
      } catch {}
    };
  }, [editingId]);

  // ── Drawing mode ─────────────────────────────────────────────────────────
  useEffect(() => {
    if (!drawingMode) return;

    let created = false;

    (map as any).pm.enableDraw("Polygon", {
      snappable: true,
      snapDistance: 15,
      allowSelfIntersection: false,
      finishOn: "dblclick",
      pathOptions: {
        color: "#10b981",
        weight: 2,
        fillColor: "#10b981",
        fillOpacity: 0.12,
        dashArray: "6 4",
      },
    });

    const handleCreate = (e: any) => {
      created = true;
      const geojson = (e.layer as L.Layer & { toGeoJSON: () => GeoJSON.Feature }).toGeoJSON();
      map.removeLayer(e.layer);
      onFeatureCreateRef.current(geojson.geometry as GeoFeature["geometry"]);
      onDrawingCompleteRef.current();
    };

    const handleDrawEnd = () => {
      if (!created) onDrawingCancelRef.current();
    };

    map.on("pm:create", handleCreate);
    map.on("pm:drawend", handleDrawEnd);

    return () => {
      (map as any).pm.disableDraw("Polygon");
      map.off("pm:create", handleCreate);
      map.off("pm:drawend", handleDrawEnd);
    };
  }, [drawingMode, map]);

  return null;
}

// ── Outer component: renders the MapContainer ────────────────────────────────
export default function MapView(props: MapViewProps) {
  const center: L.LatLngExpression = [-18.9186, -48.2772];
  const [mapKey] = useState(() => Math.random().toString(36).slice(2));

  return (
    <MapContainer
      key={mapKey}
      center={center}
      zoom={12}
      className="w-full h-full"
      zoomControl
      attributionControl
    >
      <TileLayer
        url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
        maxZoom={20}
      />
      <MapController {...props} />
    </MapContainer>
  );
}
