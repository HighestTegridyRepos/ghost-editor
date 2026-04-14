"use client";

import { useState, useEffect, useRef } from "react";
import { useEditorStore } from "@/stores/editor-store";
import type { BrandKit } from "@/types/editor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { googleFonts } from "@/data/fonts";
import { loadFont } from "@/lib/canvas/fonts";
import { addImageFromUrl } from "@/lib/canvas/objects";
import { Plus, Trash2 } from "lucide-react";

const STORAGE_KEY = "ghost-editor-brand-kits";

function loadBrandKits(): BrandKit[] {
  if (typeof window === "undefined") return [];
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

function saveBrandKits(kits: BrandKit[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(kits));
}

export function BrandKitPanel() {
  const { canvas } = useEditorStore();
  const [kits, setKits] = useState<BrandKit[]>([]);
  const [activeKit, setActiveKit] = useState<BrandKit | null>(null);
  const [editing, setEditing] = useState(false);
  const logoRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const loaded = loadBrandKits();
    setKits(loaded);
    if (loaded.length > 0) setActiveKit(loaded[0]);
  }, []);

  const handleSave = () => {
    if (!activeKit) return;
    const idx = kits.findIndex((k) => k.id === activeKit.id);
    const updated = [...kits];
    if (idx >= 0) {
      updated[idx] = activeKit;
    } else {
      updated.push(activeKit);
    }
    setKits(updated);
    saveBrandKits(updated);
    setEditing(false);
  };

  const handleNew = () => {
    const newKit: BrandKit = {
      id: `brand-${Date.now()}`,
      name: "New Brand",
      primaryColor: "#4f46e5",
      secondaryColor: "#1e293b",
      accentColor: "#f59e0b",
      headingFont: "Inter",
      bodyFont: "Inter",
    };
    setActiveKit(newKit);
    setEditing(true);
  };

  const handleDelete = (id: string) => {
    const updated = kits.filter((k) => k.id !== id);
    setKits(updated);
    saveBrandKits(updated);
    if (activeKit?.id === id) {
      setActiveKit(updated.length > 0 ? updated[0] : null);
    }
  };

  const applyColor = (color: string) => {
    if (!canvas) return;
    const active = canvas.getActiveObject();
    if (active) {
      active.set("fill", color);
      canvas.renderAll();
    }
  };

  const applyFont = async (font: string) => {
    if (!canvas) return;
    await loadFont(font);
    const active = canvas.getActiveObject();
    if (active && "fontFamily" in active) {
      (active as { fontFamily: string }).fontFamily = font;
      canvas.renderAll();
    }
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.[0] || !activeKit) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setActiveKit({ ...activeKit, logoUrl: ev.target?.result as string });
    };
    reader.readAsDataURL(e.target.files[0]);
  };

  const addLogoToCanvas = async () => {
    if (!canvas || !activeKit?.logoUrl) return;
    await addImageFromUrl(canvas, activeKit.logoUrl);
  };

  return (
    <div className="p-3">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-medium text-neutral-200">Brand Kit</h3>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleNew}
          className="text-neutral-400 hover:text-white h-7 w-7 p-0"
        >
          <Plus className="h-4 w-4" />
        </Button>
      </div>

      {/* Kit Selector */}
      {kits.length > 0 && (
        <Select
          value={activeKit?.id || ""}
          onValueChange={(id: string | null) => {
            if (!id) return;
            setActiveKit(kits.find((k) => k.id === id) || null);
            setEditing(false);
          }}
        >
          <SelectTrigger className="h-7 text-xs bg-neutral-800 border-neutral-700 text-neutral-200 mb-3">
            <SelectValue placeholder="Select brand" />
          </SelectTrigger>
          <SelectContent>
            {kits.map((kit) => (
              <SelectItem key={kit.id} value={kit.id}>
                {kit.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {activeKit && (
        <div className="space-y-3">
          {editing ? (
            <>
              <Input
                value={activeKit.name}
                onChange={(e) =>
                  setActiveKit({ ...activeKit, name: e.target.value })
                }
                className="h-7 text-xs bg-neutral-800 border-neutral-700 text-neutral-200"
                placeholder="Brand name"
              />

              <div className="space-y-2">
                <h4 className="text-[11px] text-neutral-400">Colors</h4>
                {(
                  [
                    ["primaryColor", "Primary"],
                    ["secondaryColor", "Secondary"],
                    ["accentColor", "Accent"],
                  ] as const
                ).map(([key, label]) => (
                  <div key={key} className="flex items-center gap-2">
                    <input
                      type="color"
                      value={activeKit[key]}
                      onChange={(e) =>
                        setActiveKit({ ...activeKit, [key]: e.target.value })
                      }
                      className="w-7 h-7 rounded border border-neutral-700 cursor-pointer"
                    />
                    <span className="text-[10px] text-neutral-400 w-16">
                      {label}
                    </span>
                    <Input
                      value={activeKit[key]}
                      onChange={(e) =>
                        setActiveKit({ ...activeKit, [key]: e.target.value })
                      }
                      className="h-7 text-xs bg-neutral-800 border-neutral-700 text-neutral-200 flex-1"
                    />
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <h4 className="text-[11px] text-neutral-400">Fonts</h4>
                {(
                  [
                    ["headingFont", "Heading"],
                    ["bodyFont", "Body"],
                  ] as const
                ).map(([key, label]) => (
                  <div key={key}>
                    <label className="text-[10px] text-neutral-500">
                      {label}
                    </label>
                    <Select
                      value={activeKit[key]}
                      onValueChange={(v: string | null) =>
                        v && setActiveKit({ ...activeKit, [key]: v })
                      }
                    >
                      <SelectTrigger className="h-7 text-xs bg-neutral-800 border-neutral-700 text-neutral-200">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="max-h-48">
                        {googleFonts.map((font) => (
                          <SelectItem key={font} value={font}>
                            {font}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ))}
              </div>

              <div>
                <h4 className="text-[11px] text-neutral-400 mb-1">Logo</h4>
                <input
                  ref={logoRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleLogoUpload}
                />
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full text-xs bg-neutral-800 border-neutral-700"
                  onClick={() => logoRef.current?.click()}
                >
                  Upload Logo
                </Button>
                {activeKit.logoUrl && (
                  <img
                    src={activeKit.logoUrl}
                    alt="Logo"
                    className="mt-2 h-12 object-contain"
                  />
                )}
              </div>

              <div className="flex gap-2">
                <Button onClick={handleSave} size="sm" className="flex-1 text-xs">
                  Save
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setEditing(false)}
                  className="text-xs"
                >
                  Cancel
                </Button>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <span className="text-sm text-neutral-200">
                  {activeKit.name}
                </span>
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setEditing(true)}
                    className="text-[10px] text-neutral-400 h-6 px-2"
                  >
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(activeKit.id)}
                    className="text-neutral-400 hover:text-red-400 h-6 w-6 p-0"
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </div>

              <Separator className="bg-neutral-700" />

              <div>
                <h4 className="text-[11px] text-neutral-400 mb-2">
                  Brand Colors
                </h4>
                <div className="flex gap-2">
                  {[
                    activeKit.primaryColor,
                    activeKit.secondaryColor,
                    activeKit.accentColor,
                  ].map((color, i) => (
                    <button
                      key={i}
                      onClick={() => applyColor(color)}
                      className="w-10 h-10 rounded-lg border border-neutral-700 hover:scale-110 transition-transform"
                      style={{ backgroundColor: color }}
                      title={`Apply ${color} to selected`}
                    />
                  ))}
                </div>
              </div>

              <div>
                <h4 className="text-[11px] text-neutral-400 mb-2">Fonts</h4>
                <div className="space-y-1">
                  <button
                    onClick={() => applyFont(activeKit.headingFont)}
                    className="w-full text-left px-2 py-1.5 rounded text-sm text-neutral-200 hover:bg-neutral-800"
                  >
                    <span className="text-[10px] text-neutral-500 block">
                      Heading
                    </span>
                    {activeKit.headingFont}
                  </button>
                  <button
                    onClick={() => applyFont(activeKit.bodyFont)}
                    className="w-full text-left px-2 py-1.5 rounded text-sm text-neutral-200 hover:bg-neutral-800"
                  >
                    <span className="text-[10px] text-neutral-500 block">
                      Body
                    </span>
                    {activeKit.bodyFont}
                  </button>
                </div>
              </div>

              {activeKit.logoUrl && (
                <div>
                  <h4 className="text-[11px] text-neutral-400 mb-2">Logo</h4>
                  <button
                    onClick={addLogoToCanvas}
                    className="border border-neutral-700 rounded-lg p-2 hover:border-indigo-500 transition-colors"
                  >
                    <img
                      src={activeKit.logoUrl}
                      alt="Logo"
                      className="h-10 object-contain"
                    />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {!activeKit && kits.length === 0 && (
        <div className="text-center mt-6">
          <p className="text-[10px] text-neutral-500 mb-2">
            No brand kits yet. Create one to save your brand colors, fonts, and
            logo.
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={handleNew}
            className="text-xs"
          >
            Create Brand Kit
          </Button>
        </div>
      )}
    </div>
  );
}
