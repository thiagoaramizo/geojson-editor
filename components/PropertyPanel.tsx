"use client";

import { useState } from "react";
import { GeoFeature } from "@/lib/types";

interface PropertyPanelProps {
  feature: GeoFeature;
  isEditing: boolean;
  onPropertiesUpdate: (props: Record<string, string | number | boolean | null>) => void;
  onStartEditing: () => void;
  onStopEditing: () => void;
  onDelete: () => void;
}

export default function PropertyPanel({
  feature,
  isEditing,
  onPropertiesUpdate,
  onStartEditing,
  onStopEditing,
  onDelete,
}: PropertyPanelProps) {
  const [localProps, setLocalProps] = useState(() => feature.properties);
  const [showAddProp, setShowAddProp] = useState(false);
  const [newKey, setNewKey] = useState("");
  const [newValue, setNewValue] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handlePropChange = (key: string, value: string) => {
    const updated = { ...localProps, [key]: value };
    setLocalProps(updated);
    onPropertiesUpdate(updated);
  };

  const handleDeleteProp = (key: string) => {
    const updated = { ...localProps };
    delete updated[key];
    setLocalProps(updated);
    onPropertiesUpdate(updated);
  };

  const handleAddProp = () => {
    const trimmedKey = newKey.trim();
    if (!trimmedKey) return;
    const updated = { ...localProps, [trimmedKey]: newValue };
    setLocalProps(updated);
    onPropertiesUpdate(updated);
    setNewKey("");
    setNewValue("");
    setShowAddProp(false);
  };

  const coordCount = (() => {
    const g = feature.geometry;
    if (g.type === "Polygon") return (g.coordinates as number[][][])[0]?.length ?? 0;
    return ((g.coordinates as number[][][][]).flat(1)[0]?.length ?? 0);
  })();

  const propEntries = Object.entries(localProps);

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-3 border-b border-[#30363d] flex-shrink-0">
        <div className="flex items-center justify-between mb-2.5">
          <span className="text-[10px] font-bold text-[#7d8590] uppercase tracking-[0.12em] font-[var(--font-syne)]">
            Propriedades
          </span>
          {confirmDelete ? (
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] text-red-400 font-[var(--font-mono)]">Confirmar?</span>
              <button
                onClick={onDelete}
                className="text-[10px] text-red-400 border border-red-400/30 px-1.5 py-0.5 rounded hover:bg-red-400/10 transition-colors font-[var(--font-mono)]"
              >
                Sim
              </button>
              <button
                onClick={() => setConfirmDelete(false)}
                className="text-[10px] text-[#7d8590] border border-[#30363d] px-1.5 py-0.5 rounded hover:text-[#e6edf3] transition-colors font-[var(--font-mono)]"
              >
                Não
              </button>
            </div>
          ) : (
            <button
              onClick={() => setConfirmDelete(true)}
              className="text-[10px] text-red-400/50 hover:text-red-400 transition-colors font-[var(--font-mono)]"
            >
              Excluir feature
            </button>
          )}
        </div>

        {/* Geometry info chip */}
        <div className="flex items-center gap-2 bg-[#0d1117] rounded-md px-2 py-1.5">
          <div className="w-1.5 h-1.5 rounded-sm bg-emerald-500 flex-shrink-0" />
          <span className="text-[10px] font-[var(--font-mono)] text-emerald-400">
            {feature.geometry.type}
          </span>
          <span className="text-[10px] font-[var(--font-mono)] text-[#484f58]">·</span>
          <span className="text-[10px] font-[var(--font-mono)] text-[#7d8590]">
            {coordCount} vértices
          </span>
        </div>
      </div>

      {/* Properties list */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {propEntries.length === 0 && !showAddProp && (
          <p className="text-[11px] text-[#484f58] font-[var(--font-mono)] py-2">
            Nenhuma propriedade
          </p>
        )}

        {propEntries.map(([key, value]) => (
          <div key={key} className="group">
            <label className="block text-[10px] text-[#7d8590] font-[var(--font-syne)] font-medium mb-1 uppercase tracking-wide">
              {key}
            </label>
            <div className="flex gap-1">
              <input
                type="text"
                value={String(value ?? "")}
                onChange={(e) => handlePropChange(key, e.target.value)}
                className="flex-1 px-2.5 py-1.5 text-[11px] bg-[#0d1117] border border-[#30363d] rounded-md text-[#e6edf3] focus:outline-none focus:border-amber-500/40 focus:ring-1 focus:ring-amber-500/20 font-[var(--font-mono)] transition-colors min-w-0"
              />
              <button
                onClick={() => handleDeleteProp(key)}
                className="flex-shrink-0 w-7 rounded-md border border-[#30363d] text-red-400/30 hover:text-red-400 hover:border-red-400/30 hover:bg-red-400/5 opacity-0 group-hover:opacity-100 transition-all flex items-center justify-center"
                title="Remover propriedade"
              >
                <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                  <path d="M1 1L7 7M7 1L1 7" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                </svg>
              </button>
            </div>
          </div>
        ))}

        {/* Add property form */}
        {showAddProp ? (
          <div className="border border-dashed border-[#30363d] rounded-md p-2.5 space-y-2">
            <input
              type="text"
              value={newKey}
              onChange={(e) => setNewKey(e.target.value)}
              placeholder="nome_da_chave"
              autoFocus
              onKeyDown={(e) => e.key === "Enter" && handleAddProp()}
              className="w-full px-2.5 py-1.5 text-[11px] bg-[#0d1117] border border-[#30363d] rounded-md text-[#e6edf3] placeholder-[#484f58] focus:outline-none focus:border-emerald-500/40 font-[var(--font-mono)] transition-colors"
            />
            <input
              type="text"
              value={newValue}
              onChange={(e) => setNewValue(e.target.value)}
              placeholder="valor"
              onKeyDown={(e) => e.key === "Enter" && handleAddProp()}
              className="w-full px-2.5 py-1.5 text-[11px] bg-[#0d1117] border border-[#30363d] rounded-md text-[#e6edf3] placeholder-[#484f58] focus:outline-none focus:border-emerald-500/40 font-[var(--font-mono)] transition-colors"
            />
            <div className="flex gap-1.5">
              <button
                onClick={handleAddProp}
                className="flex-1 py-1.5 text-[11px] font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 rounded-md hover:bg-emerald-500/25 transition-colors font-[var(--font-syne)]"
              >
                Adicionar
              </button>
              <button
                onClick={() => {
                  setShowAddProp(false);
                  setNewKey("");
                  setNewValue("");
                }}
                className="px-3 text-[11px] text-[#7d8590] border border-[#30363d] rounded-md hover:text-[#e6edf3] transition-colors"
              >
                ✕
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setShowAddProp(true)}
            className="w-full py-2 text-[11px] text-[#484f58] border border-dashed border-[#30363d] rounded-md hover:border-emerald-500/30 hover:text-emerald-400 transition-colors font-[var(--font-syne)]"
          >
            + Adicionar propriedade
          </button>
        )}
      </div>

      {/* Edit shape button */}
      <div className="p-3 border-t border-[#30363d] flex-shrink-0">
        {isEditing ? (
          <button
            onClick={onStopEditing}
            className="w-full py-2.5 text-xs font-bold bg-amber-500 text-black rounded-md hover:bg-amber-400 transition-colors font-[var(--font-syne)] tracking-wide"
          >
            ✓ Concluir Edição do Polígono
          </button>
        ) : (
          <button
            onClick={onStartEditing}
            className="w-full py-2.5 text-xs font-semibold bg-[#21262d] text-[#e6edf3] border border-[#30363d] rounded-md hover:border-amber-500/40 hover:bg-[#2d333b] transition-colors font-[var(--font-syne)] tracking-wide"
          >
            ✎ Editar Polígono
          </button>
        )}
      </div>
    </div>
  );
}
