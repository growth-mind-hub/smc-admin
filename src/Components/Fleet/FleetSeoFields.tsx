"use client";

import React from "react";
import { Search, Sparkles } from "lucide-react";

interface FleetSeoFieldsProps {
  vehicleName: string;
  vehicleDescription: string;
  slug: string;
  metaTitle: string;
  metaDescription: string;
  onMetaTitleChange: (value: string) => void;
  onMetaDescriptionChange: (value: string) => void;
}

const RECOMMENDED_TITLE_MAX = 60;
const RECOMMENDED_DESC_MAX = 160;

/**
 * Shared SEO metadata editor (meta_title, meta_description, and search snippet preview)
 * used by both AddVehicleModal and EditVehicleModal.
 */
export default function FleetSeoFields({
  vehicleName,
  vehicleDescription,
  slug,
  metaTitle,
  metaDescription,
  onMetaTitleChange,
  onMetaDescriptionChange,
}: FleetSeoFieldsProps) {
  const titleLen = metaTitle.trim().length;
  const descLen = metaDescription.trim().length;

  const previewTitle =
    metaTitle.trim() ||
    (vehicleName.trim()
      ? `${vehicleName.trim()} | Singapore Maxicabs`
      : "Vehicle Title | Singapore Maxicabs");

  const previewDesc =
    metaDescription.trim() ||
    vehicleDescription.trim() ||
    "Add a custom meta description to control how this fleet vehicle appears on Google search results.";

  return (
    <div className="self-stretch p-3.5 bg-stone-50/80 border border-color-border-subtle rounded-xl flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-color-input-placeholder text-[11px] font-bold uppercase tracking-wider">
          <Search className="size-3.5 text-amber-600" />
          <span>SEO Meta Tags</span>
          <span className="text-[10px] font-normal lowercase text-slate-400">
            (optional)
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            if (vehicleName.trim()) {
              onMetaTitleChange(`${vehicleName.trim()} | Singapore Maxicabs`);
            }
            if (!metaDescription.trim() && vehicleDescription.trim()) {
              onMetaDescriptionChange(vehicleDescription.trim().slice(0, RECOMMENDED_DESC_MAX));
            }
          }}
          title="Suggest meta tags from vehicle name & description"
          className="text-[11px] text-amber-700 hover:text-amber-900 font-semibold flex items-center gap-1 transition-colors cursor-pointer px-1.5 py-0.5 rounded hover:bg-amber-100/60"
        >
          <Sparkles className="size-3 text-amber-600" />
          <span>Suggest</span>
        </button>
      </div>

      {/* Meta Title */}
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between">
          <label className="text-color-input-placeholder text-xs font-semibold uppercase tracking-wide">
            Meta Title
          </label>
          <span
            className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
              titleLen > RECOMMENDED_TITLE_MAX
                ? "text-amber-700 bg-amber-50 border border-amber-200"
                : "text-slate-400"
            }`}
          >
            {titleLen} / {RECOMMENDED_TITLE_MAX} chars
          </span>
        </div>
        <input
          type="text"
          value={metaTitle}
          onChange={(e) => onMetaTitleChange(e.target.value)}
          maxLength={120}
          placeholder={
            vehicleName.trim()
              ? `e.g. ${vehicleName.trim()} Charter & Airport Transfer | Singapore Maxicabs`
              : "e.g. Mercedes E Class Limousine | Singapore Maxicabs"
          }
          className="self-stretch h-10 px-3 py-2 bg-white rounded-lg outline outline-1 outline-offset-[-1px] outline-color-border-subtle text-xs text-color-text-primary font-normal focus:outline-none focus:ring-1 focus:ring-amber-500 transition-all"
        />
      </div>

      {/* Meta Description */}
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between">
          <label className="text-color-input-placeholder text-xs font-semibold uppercase tracking-wide">
            Meta Description
          </label>
          <span
            className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
              descLen > RECOMMENDED_DESC_MAX
                ? "text-amber-700 bg-amber-50 border border-amber-200"
                : "text-slate-400"
            }`}
          >
            {descLen} / {RECOMMENDED_DESC_MAX} chars
          </span>
        </div>
        <textarea
          value={metaDescription}
          onChange={(e) => onMetaDescriptionChange(e.target.value)}
          maxLength={320}
          rows={2}
          placeholder="Concise summary for search engines (recommended 120–160 characters)..."
          className="self-stretch p-2.5 bg-white rounded-lg outline outline-1 outline-offset-[-1px] outline-color-border-subtle text-xs text-color-text-primary font-normal focus:outline-none focus:ring-1 focus:ring-amber-500 resize-none leading-relaxed transition-all"
        />
      </div>

      {/* Live Search Result Snippet Preview */}
      <div className="p-3 bg-white rounded-lg border border-slate-200/80 flex flex-col gap-0.5">
        <span className="text-[10px] uppercase tracking-wider font-semibold text-slate-400 mb-0.5">
          Google Search Preview
        </span>
        <span className="text-[11px] text-emerald-700 font-mono truncate">
          https://singaporemaxicabs.com.sg/fleets/{slug || "..."}
        </span>
        <span className="text-xs font-semibold text-blue-700 leading-snug truncate">
          {previewTitle}
        </span>
        <p className="text-[11px] text-slate-600 leading-snug line-clamp-2">
          {previewDesc}
        </p>
      </div>
    </div>
  );
}
