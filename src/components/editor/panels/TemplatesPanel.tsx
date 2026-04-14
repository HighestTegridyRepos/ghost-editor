"use client";

import { useState } from "react";
import { useEditorStore } from "@/stores/editor-store";
import { useHistoryStore } from "@/stores/history-store";
import {
  getBuiltinTemplates,
  getSavedTemplates,
  loadTemplate,
  deleteTemplate,
} from "@/lib/canvas/templates";
import { loadFonts } from "@/lib/canvas/fonts";
import type { Template } from "@/types/editor";
import { Button } from "@/components/ui/button";
import { Trash2 } from "lucide-react";

export function TemplatesPanel() {
  const { canvas, setCanvasSize, isDirty, setIsDirty } = useEditorStore();
  const { clear: clearHistory, saveState } = useHistoryStore();
  const [filter, setFilter] = useState<string>("all");
  const [confirmTemplate, setConfirmTemplate] = useState<Template | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  // refreshKey in deps forces re-computation after delete
  const builtin = getBuiltinTemplates();
  const saved = typeof window !== "undefined" ? getSavedTemplates() : [];
  const all = [...builtin, ...saved];
  void refreshKey; // read to satisfy React

  const filtered =
    filter === "all" ? all : all.filter((t) => t.category === filter);

  const categories = ["all", ...new Set(all.map((t) => t.category))];

  const handleLoad = async (template: Template) => {
    if (!canvas) return;
    // If canvas has unsaved work, confirm before replacing
    if (isDirty) {
      setConfirmTemplate(template);
      return;
    }
    await applyTemplate(template);
  };

  const applyTemplate = async (template: Template) => {
    if (!canvas) return;
    // Load fonts first
    if (template.fonts.length > 0) {
      await loadFonts(template.fonts);
    }
    await loadTemplate(canvas, template);
    setCanvasSize({ width: template.width, height: template.height });
    // Clear history and start fresh
    clearHistory();
    saveState(canvas);
    setIsDirty(false);
    setConfirmTemplate(null);
  };

  const handleDelete = (id: string) => {
    deleteTemplate(id);
    setRefreshKey((k) => k + 1);
  };

  return (
    <div className="p-3">
      <h3 className="text-sm font-medium text-neutral-200 mb-3">Templates</h3>

      {/* Unsaved changes confirmation */}
      {confirmTemplate && (
        <div className="mb-3 p-2 bg-amber-900/30 border border-amber-700/50 rounded-lg">
          <p className="text-[11px] text-amber-200 mb-2">
            You have unsaved changes. Load &ldquo;{confirmTemplate.name}&rdquo; anyway?
          </p>
          <div className="flex gap-1.5">
            <Button
              size="sm"
              className="flex-1 h-6 text-[10px] bg-amber-600 hover:bg-amber-500"
              onClick={() => applyTemplate(confirmTemplate)}
            >
              Replace
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="flex-1 h-6 text-[10px] text-neutral-400"
              onClick={() => setConfirmTemplate(null)}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* Category Filter */}
      <div className="flex flex-wrap gap-1 mb-3">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setFilter(cat)}
            className={`px-2 py-0.5 text-[10px] rounded-full transition-colors ${
              filter === cat
                ? "bg-indigo-600 text-white"
                : "bg-neutral-800 text-neutral-400 hover:text-neutral-200"
            }`}
          >
            {cat === "all" ? "All" : cat.charAt(0).toUpperCase() + cat.slice(1)}
          </button>
        ))}
      </div>

      {/* Template Grid */}
      <div className="grid grid-cols-2 gap-2">
        {filtered.map((template) => (
          <div
            key={template.id}
            className="group relative cursor-pointer"
            onClick={() => handleLoad(template)}
          >
            <div
              className="aspect-square rounded-lg border border-neutral-700 overflow-hidden bg-neutral-800 hover:border-indigo-500 transition-colors flex items-center justify-center"
            >
              {template.thumbnail ? (
                <img
                  src={template.thumbnail}
                  alt={template.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="text-neutral-500 text-[10px] text-center p-2">
                  {template.name}
                </div>
              )}
            </div>
            <p className="text-[10px] text-neutral-400 mt-1 truncate">
              {template.name}
            </p>
            <p className="text-[9px] text-neutral-600">
              {template.width}×{template.height}
            </p>
            {template.id.startsWith("user-") && (
              <Button
                variant="ghost"
                size="sm"
                className="absolute top-1 right-1 h-5 w-5 p-0 opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-300"
                onClick={(e) => {
                  e.stopPropagation();
                  handleDelete(template.id);
                }}
              >
                <Trash2 className="h-3 w-3" />
              </Button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
