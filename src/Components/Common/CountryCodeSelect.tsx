"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import { COUNTRY_CODES, CountryCodeOption } from "@/data/countryCodes";

interface CountryCodeSelectProps {
  value: string;
  onChange: (dialCode: string) => void;
  compact?: boolean;
  hasError?: boolean;
}

/** Searchable country dial-code dropdown matching the customer portal design. */
export default function CountryCodeSelect({
  value,
  onChange,
  compact = false,
  hasError = false,
}: CountryCodeSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [openUpward, setOpenUpward] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOption: CountryCodeOption = useMemo(() => {
    return COUNTRY_CODES.find((c) => c.dial === value) || COUNTRY_CODES[0];
  }, [value]);

  const filteredCountries = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return COUNTRY_CODES;
    return COUNTRY_CODES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.iso.toLowerCase().includes(q) ||
        c.dial.toLowerCase().includes(q)
    );
  }, [query]);

  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  const toggleOpen = () => {
    if (!isOpen && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      setOpenUpward(spaceBelow < 270 && rect.top > 270);
    }
    setIsOpen((prev) => !prev);
    setQuery("");
  };

  return (
    <div
      ref={containerRef}
      className={`relative shrink-0 ${compact ? "w-[88px]" : "w-[96px] sm:w-[104px]"}`}
    >
      <button
        type="button"
        onClick={toggleOpen}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        className={`w-full px-2.5 bg-white rounded-lg border flex items-center justify-between gap-1 text-xs font-bold font-['Manrope'] text-slate-900 outline-none cursor-pointer transition-colors ${
          compact ? "h-8" : "h-10"
        } ${
          hasError
            ? "border-red-400 hover:border-red-500 focus:border-red-500"
            : isOpen
            ? "border-amber-500 ring-1 ring-amber-500"
            : "border-slate-300 hover:border-amber-500 focus:border-amber-500"
        }`}
      >
        <span className="truncate">
          {selectedOption.iso} {selectedOption.dial}
        </span>
        <ChevronDown className="w-3.5 h-3.5 text-slate-500 shrink-0" />
      </button>

      {isOpen && (
        <div
          className={`absolute left-0 w-64 sm:w-72 bg-white rounded-xl border border-slate-200 shadow-2xl z-50 overflow-hidden animate-in fade-in duration-150 ${
            openUpward ? "bottom-full mb-1.5" : "top-full mt-1.5"
          }`}
        >
          <div className="p-2 border-b border-slate-100 flex items-center gap-2 bg-stone-50">
            <Search className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search country or +code..."
              className="w-full text-xs font-['Manrope'] text-slate-900 placeholder:text-slate-400 bg-transparent outline-none"
            />
          </div>

          <div
            role="listbox"
            className="max-h-56 overflow-y-auto py-1 [scrollbar-width:thin] [scrollbar-color:#C6A45A_transparent]"
          >
            {filteredCountries.length === 0 ? (
              <div className="px-3 py-4 text-center text-xs text-slate-500 font-['Manrope']">
                No country matched &quot;{query}&quot;
              </div>
            ) : (
              filteredCountries.map((c) => {
                const isSelected = c.dial === value && c.iso === selectedOption.iso;
                return (
                  <button
                    key={`${c.iso}-${c.dial}`}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      onChange(c.dial);
                      setIsOpen(false);
                      setQuery("");
                    }}
                    className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2 text-xs font-['Manrope'] transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-amber-50 text-slate-900 font-bold"
                        : "text-slate-800 hover:bg-slate-50 font-medium"
                    }`}
                  >
                    <span className="truncate">
                      <span className="text-[11px] font-bold text-slate-500 mr-1.5">
                        {c.iso}
                      </span>
                      {c.name}
                    </span>
                    <span className="text-amber-700 font-bold shrink-0">{c.dial}</span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
