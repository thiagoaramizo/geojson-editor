"use client";

import { GeoFeature } from "@/lib/types";

interface FeatureListProps {
  features: GeoFeature[];
  allCount: number;
  selectedId: string | null;
  search: string;
  onSearch: (q: string) => void;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
}

export default function FeatureList({
  features,
  allCount,
  selectedId,
  search,
  onSearch,
  onSelect,
  onDelete,
}: FeatureListProps) {
  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-3 border-b border-[#30363d] flex-shrink-0">
        <div className="flex items-center justify-between mb-2.5">
          <span className="text-[10px] font-bold text-[#7d8590] uppercase tracking-[0.12em] font-[var(--font-syne)]">
            Features
          </span>
          <span className="text-[10px] font-[var(--font-mono)] text-[#484f58] bg-[#21262d] px-1.5 py-0.5 rounded">
            {features.length}/{allCount}
          </span>
        </div>
        <div className="relative">
          <svg
            className="absolute left-2 top-1/2 -translate-y-1/2 text-[#484f58]"
            width="12"
            height="12"
            viewBox="0 0 12 12"
            fill="none"
          >
            <circle cx="5" cy="5" r="3.5" stroke="currentColor" strokeWidth="1.2" />
            <path d="M8 8L10.5 10.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
          </svg>
          <input
            type="text"
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            placeholder="Buscar por nome..."
            className="w-full pl-7 pr-3 py-1.5 text-[11px] bg-[#0d1117] border border-[#30363d] rounded-md text-[#e6edf3] placeholder-[#484f58] focus:outline-none focus:border-emerald-500/40 focus:ring-1 focus:ring-emerald-500/20 font-[var(--font-mono)] transition-colors"
          />
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto">
        {features.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full gap-3 px-6 py-12">
            <div className="w-10 h-10 rounded-xl bg-[#21262d] flex items-center justify-center">
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <path
                  d="M3 13.5L6.75 6L11 10.5L13 8L15 13.5H3Z"
                  stroke="#484f58"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                  fill="none"
                />
              </svg>
            </div>
            <p className="text-[11px] text-[#484f58] font-[var(--font-mono)] text-center leading-relaxed">
              {search ? "Nenhum resultado" : "Abra um arquivo\n.geojson para começar"}
            </p>
          </div>
        ) : (
          <ul className="py-1">
            {features.map((feature, index) => {
              const name =
                String(feature.properties?.name || "").trim() ||
                `Feature ${index + 1}`;
              const isSelected = feature.id === selectedId;

              return (
                <li
                  key={feature.id}
                  onClick={() => onSelect(feature.id)}
                  className={`group flex items-center gap-2 px-3 py-2 cursor-pointer transition-all duration-100 border-l-2 ${
                    isSelected
                      ? "bg-amber-500/10 border-amber-400 text-[#e6edf3]"
                      : "border-transparent hover:bg-[#21262d] hover:border-emerald-500/30 text-[#7d8590] hover:text-[#e6edf3]"
                  }`}
                >
                  <div
                    className={`w-1.5 h-1.5 rounded-sm flex-shrink-0 transition-colors ${
                      isSelected
                        ? "bg-amber-400"
                        : "bg-emerald-500/40 group-hover:bg-emerald-500"
                    }`}
                  />
                  <span className="flex-1 truncate text-[11px] font-[var(--font-mono)] leading-none py-0.5">
                    {name}
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDelete(feature.id);
                    }}
                    className="opacity-0 group-hover:opacity-100 flex-shrink-0 w-4 h-4 rounded flex items-center justify-center text-red-400/60 hover:text-red-400 hover:bg-red-400/10 transition-all"
                    title="Excluir feature"
                  >
                    <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                      <path d="M1 1L7 7M7 1L1 7" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                    </svg>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
