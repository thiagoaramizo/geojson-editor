"use client";

import { useState, useCallback, useRef } from "react";
import dynamic from "next/dynamic";
import { v4 as uuidv4 } from "uuid";
import { GeoFeature } from "@/lib/types";
import FeatureList from "./FeatureList";
import PropertyPanel from "./PropertyPanel";

const MapView = dynamic(() => import("./MapView"), { ssr: false });

type EditorMode = "view" | "editing" | "drawing";

// ── Icons ────────────────────────────────────────────────────────────────────
const IconMap = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
    <path d="M2 12.5L5.5 4.5L9.5 9L12 6.5L14 12.5H2Z" stroke="#10b981" strokeWidth="1.4" strokeLinejoin="round" fill="#10b981" fillOpacity="0.2" />
  </svg>
);

const IconFolder = () => (
  <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
    <path d="M1.5 11.5V3.5H5.5L7 5H12.5V11.5H1.5Z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" fill="none" />
  </svg>
);

const IconDownload = () => (
  <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
    <path d="M7 2V9M4.5 6.5L7 9L9.5 6.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M2.5 11.5H11.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
  </svg>
);

const IconTarget = () => (
  <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
    <circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.2" />
    <circle cx="7" cy="7" r="1.5" fill="currentColor" />
    <path d="M7 1.5V3.5M7 10.5V12.5M1.5 7H3.5M10.5 7H12.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
  </svg>
);

// ── Main component ────────────────────────────────────────────────────────────
export default function GeoJSONEditor() {
  const [features, setFeatures] = useState<GeoFeature[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [mode, setMode] = useState<EditorMode>("view");
  const [fileName, setFileName] = useState<string>("sem arquivo");
  const [search, setSearch] = useState("");
  const [fitBoundsKey, setFitBoundsKey] = useState(0);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedFeature = features.find((f) => f.id === selectedId) ?? null;

  // ── File handling ──────────────────────────────────────────────────────────
  const handleFileLoad = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      setFileName(file.name);

      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const raw = JSON.parse(ev.target?.result as string);
          const loaded: GeoFeature[] = (raw.features ?? []).map(
            (f: GeoFeature) => ({
              ...f,
              id: String(f.id ?? uuidv4()),
            })
          );
          setFeatures(loaded);
          setSelectedId(null);
          setEditingId(null);
          setMode("view");
          // Zoom to fit after load
          setFitBoundsKey((k) => k + 1);
        } catch {
          alert("Arquivo GeoJSON inválido.");
        }
      };
      reader.readAsText(file);
      e.target.value = "";
    },
    []
  );

  const handleDownload = useCallback(() => {
    // Strip internal id before export (GeoJSON spec allows it but it may conflict)
    const outFeatures = features.map(({ id: _id, ...rest }) => rest);
    const geojson = {
      type: "FeatureCollection",
      name: fileName.replace(/\.(geojson|json)$/i, ""),
      features: outFeatures,
    };
    const blob = new Blob([JSON.stringify(geojson, null, 2)], {
      type: "application/geo+json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName.endsWith(".geojson") ? fileName : `${fileName}.geojson`;
    a.click();
    URL.revokeObjectURL(url);
  }, [features, fileName]);

  // ── Selection ──────────────────────────────────────────────────────────────
  const handleFeatureSelect = useCallback(
    (id: string) => {
      if (mode === "editing" || mode === "drawing") return;
      setSelectedId(id);
    },
    [mode]
  );

  // ── CRUD ───────────────────────────────────────────────────────────────────
  const handleFeatureUpdate = useCallback(
    (id: string, geometry: GeoFeature["geometry"]) => {
      setFeatures((prev) =>
        prev.map((f) => (f.id === id ? { ...f, geometry } : f))
      );
    },
    []
  );

  const handlePropertiesUpdate = useCallback(
    (id: string, properties: Record<string, string | number | boolean | null>) => {
      setFeatures((prev) =>
        prev.map((f) => (f.id === id ? { ...f, properties } : f))
      );
    },
    []
  );

  const handleFeatureCreate = useCallback((geometry: GeoFeature["geometry"]) => {
    const newFeature: GeoFeature = {
      id: uuidv4(),
      type: "Feature",
      properties: { name: "Novo Bairro" },
      geometry,
    };
    setFeatures((prev) => [...prev, newFeature]);
    setSelectedId(newFeature.id);
  }, []);

  const handleFeatureDelete = useCallback(
    (id: string) => {
      setFeatures((prev) => prev.filter((f) => f.id !== id));
      if (selectedId === id) setSelectedId(null);
      if (editingId === id) {
        setEditingId(null);
        setMode("view");
      }
    },
    [selectedId, editingId]
  );

  // ── Edit mode ──────────────────────────────────────────────────────────────
  const handleStartEditing = useCallback(() => {
    if (!selectedId) return;
    setEditingId(selectedId);
    setMode("editing");
  }, [selectedId]);

  const handleStopEditing = useCallback(() => {
    setEditingId(null);
    setMode("view");
  }, []);

  // ── Draw mode ──────────────────────────────────────────────────────────────
  const handleStartDrawing = useCallback(() => {
    setSelectedId(null);
    setEditingId(null);
    setMode("drawing");
  }, []);

  const handleDrawingComplete = useCallback(() => {
    setMode("view");
  }, []);

  const handleDrawingCancel = useCallback(() => {
    setMode("view");
  }, []);

  // ── Fit bounds ─────────────────────────────────────────────────────────────
  const handleFitBounds = useCallback(() => {
    setFitBoundsKey((k) => k + 1);
  }, []);

  // ── Filtered list ──────────────────────────────────────────────────────────
  const filteredFeatures = features.filter((f) =>
    String(f.properties?.name ?? "")
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const isDrawing = mode === "drawing";
  const isEditing = mode === "editing";

  return (
    <div className="h-screen flex flex-col bg-[#0d1117]">
      {/* ── Toolbar ──────────────────────────────────────────────────────── */}
      <header className="h-12 flex items-center justify-between px-4 border-b border-[#30363d] bg-[#161b22] flex-shrink-0 z-10">
        {/* Logo + file name */}
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-lg bg-emerald-500/15 border border-emerald-500/20 flex items-center justify-center">
            <IconMap />
          </div>
          <div className="hidden sm:block">
            <h1 className="font-[var(--font-syne)] font-bold text-[13px] text-[#e6edf3] leading-none">
              GeoJSON Editor
            </h1>
            <p className="font-[var(--font-mono)] text-[10px] text-[#484f58] leading-none mt-0.5 max-w-[200px] truncate">
              {fileName}
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1.5">
          {/* Feature count */}
          <span className="font-[var(--font-mono)] text-[10px] text-[#484f58] bg-[#21262d] border border-[#30363d] px-2 py-1 rounded-md">
            {features.length} feat.
          </span>

          {/* Fit bounds */}
          <button
            onClick={handleFitBounds}
            disabled={features.length === 0}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium rounded-md bg-[#21262d] text-[#7d8590] border border-[#30363d] hover:bg-[#2d333b] hover:text-[#e6edf3] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            title="Centralizar mapa"
          >
            <IconTarget />
          </button>

          {/* Draw / cancel */}
          {isDrawing ? (
            <button
              onClick={handleDrawingCancel}
              className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold rounded-md bg-red-500/15 text-red-400 border border-red-500/30 hover:bg-red-500/25 transition-colors font-[var(--font-syne)]"
            >
              ✕ Cancelar
            </button>
          ) : (
            <button
              onClick={handleStartDrawing}
              disabled={isEditing}
              className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold rounded-md bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/25 disabled:opacity-30 disabled:cursor-not-allowed transition-colors font-[var(--font-syne)]"
            >
              + Novo Polígono
            </button>
          )}

          {/* Open file */}
          <input
            ref={fileInputRef}
            type="file"
            accept=".geojson,.json"
            className="hidden"
            onChange={handleFileLoad}
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-medium rounded-md bg-[#21262d] text-[#e6edf3] border border-[#30363d] hover:bg-[#2d333b] transition-colors"
          >
            <IconFolder />
            Abrir
          </button>

          {/* Download */}
          <button
            onClick={handleDownload}
            disabled={features.length === 0}
            className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-medium rounded-md bg-[#21262d] text-[#e6edf3] border border-[#30363d] hover:bg-[#2d333b] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            <IconDownload />
            Baixar
          </button>
        </div>
      </header>

      {/* ── Main layout ───────────────────────────────────────────────────── */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left sidebar */}
        <div className="w-64 flex-shrink-0 border-r border-[#30363d] bg-[#161b22] flex flex-col">
          <FeatureList
            features={filteredFeatures}
            allCount={features.length}
            selectedId={selectedId}
            search={search}
            onSearch={setSearch}
            onSelect={handleFeatureSelect}
            onDelete={handleFeatureDelete}
          />
        </div>

        {/* Map */}
        <div className="flex-1 relative overflow-hidden">
          {/* Drawing hint */}
          {isDrawing && (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[1000] pointer-events-none">
              <div className="bg-amber-500 text-black text-[11px] font-bold px-4 py-2 rounded-full shadow-lg font-[var(--font-syne)] tracking-wide whitespace-nowrap">
                Clique para adicionar pontos · Duplo clique para finalizar · ESC para cancelar
              </div>
            </div>
          )}

          {/* Editing hint */}
          {isEditing && (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[1000]">
              <div className="flex items-center gap-3 bg-amber-500 text-black text-[11px] font-bold px-4 py-2 rounded-full shadow-lg font-[var(--font-syne)] tracking-wide">
                <span>Arraste os vértices para editar o polígono</span>
                <button
                  onClick={handleStopEditing}
                  className="bg-black/20 hover:bg-black/30 rounded-full px-2 py-0.5 transition-colors"
                >
                  ✓ Concluir
                </button>
              </div>
            </div>
          )}

          <MapView
            features={features}
            selectedId={selectedId}
            editingId={editingId}
            drawingMode={isDrawing}
            fitBoundsKey={fitBoundsKey}
            onFeatureSelect={handleFeatureSelect}
            onFeatureUpdate={handleFeatureUpdate}
            onFeatureCreate={handleFeatureCreate}
            onDrawingComplete={handleDrawingComplete}
            onDrawingCancel={handleDrawingCancel}
          />
        </div>

        {/* Right panel: property editor */}
        {selectedFeature && !isDrawing && (
          <div className="w-64 flex-shrink-0 border-l border-[#30363d] bg-[#161b22] flex flex-col overflow-hidden">
            <PropertyPanel
              key={selectedFeature.id}
              feature={selectedFeature}
              isEditing={isEditing}
              onPropertiesUpdate={(props) =>
                handlePropertiesUpdate(selectedFeature.id, props)
              }
              onStartEditing={handleStartEditing}
              onStopEditing={handleStopEditing}
              onDelete={() => handleFeatureDelete(selectedFeature.id)}
            />
          </div>
        )}
      </div>
    </div>
  );
}
