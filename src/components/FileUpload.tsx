import React, { useRef, useState } from "react";
import { UploadCloud, FileText, X, AlertCircle } from "lucide-react";

interface FileUploadProps {
  onUpload: (file: File) => void;
  label: string;
  hint?: string;
  accept?: string;
  error?: string | null;
  fileName?: string | null;
  onClear?: () => void;
}

export default function FileUpload({
  onUpload,
  label,
  hint,
  accept = ".csv",
  error,
  fileName,
  onClear,
}: FileUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const handleFile = (file: File) => {
    if (!file.name.endsWith(".csv")) {
      alert("Please upload a .csv file");
      return;
    }
    onUpload(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  return (
    <div className="w-full">
      {fileName ? (
        <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3">
          <FileText className="h-5 w-5 shrink-0 text-emerald-600" />
          <span className="flex-1 truncate text-sm font-medium text-emerald-800">
            {fileName}
          </span>
          <button
            onClick={onClear}
            className="rounded-full p-1 text-emerald-600 hover:bg-emerald-100 transition-colors"
            title="Remove file"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <div
          className={`relative flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-6 py-8 transition-all cursor-pointer ${
            dragging
              ? "border-orange-400 bg-orange-50"
              : "border-slate-200 bg-slate-50 hover:border-orange-300 hover:bg-orange-50/40"
          }`}
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-orange-100 text-orange-500">
            <UploadCloud className="h-6 w-6" />
          </div>
          <div className="text-center">
            <p className="text-sm font-semibold text-slate-700">{label}</p>
            {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
            <p className="mt-2 text-xs text-slate-400">
              Drag & drop or{" "}
              <span className="text-orange-500 font-medium">browse</span>
            </p>
          </div>
          <input
            ref={inputRef}
            type="file"
            accept={accept}
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFile(f);
              e.target.value = "";
            }}
          />
        </div>
      )}
      {error && (
        <div className="mt-2 flex items-center gap-2 text-xs text-red-600">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          {error}
        </div>
      )}
    </div>
  );
}
