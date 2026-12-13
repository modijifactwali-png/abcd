import React, { useRef, useState } from 'react';
import { Upload, Plus } from 'lucide-react';

interface FileDropzoneProps {
  accept: string;
  multiple?: boolean;
  label?: string;
  hint?: string;
  title?: string;
  subtitle?: string;
  maxSizeBytes?: number;
  onFiles: (files: File[]) => void;
  disabled?: boolean;
  compact?: boolean;
}

export function FileDropzone({
  accept,
  multiple = false,
  label,
  hint,
  title,
  subtitle,
  maxSizeBytes,
  onFiles,
  disabled = false,
  compact = false,
}: FileDropzoneProps) {
  const displayLabel = label ?? title ?? 'Drop files here';
  const displayHint = hint ?? subtitle ?? '';
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const emitFiles = (list: FileList) => {
    const arr = Array.from(list);
    const filtered = maxSizeBytes ? arr.filter((f) => f.size <= maxSizeBytes) : arr;
    if (filtered.length > 0) {
      onFiles(filtered);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!disabled) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      emitFiles(e.dataTransfer.files);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      emitFiles(e.target.files);
      e.target.value = '';
    }
  };

  const handleTrigger = () => {
    if (!disabled) inputRef.current?.click();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!disabled && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      inputRef.current?.click();
    }
  };

  if (compact) {
    return (
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-label={displayLabel}
        aria-disabled={disabled}
        onClick={handleTrigger}
        onKeyDown={handleKeyDown}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed px-4 py-3.5 transition-all cursor-pointer ${
          isDragging
            ? 'border-[#2563EB] bg-blue-50/70 ring-4 ring-[#2563EB]/10'
            : 'border-slate-300 bg-[#F8FAFC] hover:border-[#2563EB]/70 hover:bg-blue-50/30'
        } ${disabled ? 'opacity-60 pointer-events-none' : ''}`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          onChange={handleChange}
          className="sr-only"
          tabIndex={-1}
        />
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-[#2563EB] shadow-2xs">
            <Plus className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-[#0F172A]">{displayLabel}</p>
            <p className="truncate text-xs text-[#64748B]">{displayHint}</p>
          </div>
        </div>
        <span className="btn-secondary pointer-events-none py-1.5 px-3.5 text-xs">
          Add {multiple ? 'Files' : 'File'}
        </span>
      </div>
    );
  }

  return (
    <div
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-label={displayLabel}
      aria-disabled={disabled}
      onClick={handleTrigger}
      onKeyDown={handleKeyDown}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`group flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-5 py-9 sm:px-6 sm:py-11 text-center transition-all cursor-pointer ${
        isDragging
          ? 'border-[#2563EB] bg-blue-50/70 ring-4 ring-[#2563EB]/10'
          : 'border-slate-300 bg-[#F8FAFC] hover:border-[#2563EB]/70 hover:bg-blue-50/25'
      } ${disabled ? 'opacity-60 pointer-events-none' : ''}`}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={handleChange}
        className="sr-only"
        tabIndex={-1}
      />
      <span
        className={`flex h-12 w-12 items-center justify-center rounded-xl border bg-white text-[#2563EB] shadow-xs transition-transform duration-150 ${
          isDragging
            ? 'border-[#2563EB] -translate-y-0.5'
            : 'border-slate-200 group-hover:border-blue-200 group-hover:-translate-y-0.5'
        }`}
      >
        <Upload className="h-5 w-5" aria-hidden="true" />
      </span>
      <p className="mt-4 text-sm sm:text-[15px] font-semibold text-[#0F172A]">{displayLabel}</p>
      <p className="mt-1.5 max-w-lg text-xs leading-relaxed text-[#64748B]">{displayHint}</p>
      <span className="btn-primary mt-5 pointer-events-none text-xs sm:text-sm py-2 px-4">
        Select {multiple ? 'Files' : 'File'}
      </span>
    </div>
  );
}
