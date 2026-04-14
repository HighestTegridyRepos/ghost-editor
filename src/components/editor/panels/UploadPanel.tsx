"use client";

import { useRef, useState } from "react";
import { useEditorStore } from "@/stores/editor-store";
import { addImageFromFile } from "@/lib/canvas/objects";
import { Button } from "@/components/ui/button";
import { Upload, X, Image } from "lucide-react";

interface UploadedFile {
  name: string;
  url: string;
  type: string;
}

export function UploadPanel() {
  const { canvas } = useEditorStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploads, setUploads] = useState<UploadedFile[]>([]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const newUploads: UploadedFile[] = [];

    for (const file of Array.from(e.target.files)) {
      const url = URL.createObjectURL(file);
      newUploads.push({ name: file.name, url, type: file.type });
    }

    setUploads((prev) => [...prev, ...newUploads]);
    if (fileRef.current) fileRef.current.value = "";
  };

  const handleAddToCanvas = async (upload: UploadedFile) => {
    if (!canvas) return;
    // Re-read from URL
    const { addImageFromUrl } = await import("@/lib/canvas/objects");
    await addImageFromUrl(canvas, upload.url);
  };

  const handleRemove = (index: number) => {
    setUploads((prev) => {
      const newUploads = [...prev];
      URL.revokeObjectURL(newUploads[index].url);
      newUploads.splice(index, 1);
      return newUploads;
    });
  };

  return (
    <div className="p-3">
      <h3 className="text-sm font-medium text-neutral-200 mb-3">Uploads</h3>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={handleUpload}
      />

      <Button
        variant="outline"
        className="w-full h-20 border-dashed border-neutral-600 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 flex flex-col gap-2"
        onClick={() => fileRef.current?.click()}
      >
        <Upload className="h-6 w-6" />
        <span className="text-xs">Upload Files</span>
      </Button>

      {uploads.length > 0 && (
        <div className="mt-3 grid grid-cols-2 gap-2">
          {uploads.map((upload, i) => (
            <div
              key={i}
              className="group relative cursor-pointer rounded-lg overflow-hidden border border-neutral-700 hover:border-indigo-500"
              onClick={() => handleAddToCanvas(upload)}
            >
              <img
                src={upload.url}
                alt={upload.name}
                className="w-full aspect-square object-cover"
              />
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleRemove(i);
                }}
                className="absolute top-1 right-1 h-5 w-5 bg-black/60 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <X className="h-3 w-3 text-white" />
              </button>
              <p className="text-[9px] text-neutral-500 p-1 truncate">
                {upload.name}
              </p>
            </div>
          ))}
        </div>
      )}

      {uploads.length === 0 && (
        <div className="mt-6 text-center">
          <Image className="h-8 w-8 text-neutral-600 mx-auto mb-2" />
          <p className="text-[10px] text-neutral-500">
            Upload images to use across your designs
          </p>
        </div>
      )}
    </div>
  );
}
