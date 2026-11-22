"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import { ChevronDown, Search, Check } from "lucide-react";

export interface CountryCodeItem {
  code: string;
  name: string;
  dialCode: string;
  flag: string;
  example: string;
}

export const COUNTRIES: CountryCodeItem[] = [
  { code: "SG", name: "Singapore", dialCode: "+65", flag: "🇸🇬", example: "9123 4567" },
  { code: "MY", name: "Malaysia", dialCode: "+60", flag: "🇲🇾", example: "12 345 6789" },
  { code: "ID", name: "Indonesia", dialCode: "+62", flag: "🇮🇩", example: "812 3456 7890" },
  { code: "TH", name: "Thailand", dialCode: "+66", flag: "🇹🇭", example: "81 234 5678" },
  { code: "PH", name: "Philippines", dialCode: "+63", flag: "🇵🇭", example: "917 123 4567" },
  { code: "VN", name: "Vietnam", dialCode: "+84", flag: "🇻🇳", example: "91 234 5678" },
  { code: "AU", name: "Australia", dialCode: "+61", flag: "🇦🇺", example: "412 345 678" },
  { code: "NZ", name: "New Zealand", dialCode: "+64", flag: "🇳🇿", example: "21 123 4567" },
  { code: "GB", name: "United Kingdom", dialCode: "+44", flag: "🇬🇧", example: "7911 123456" },
  { code: "US", name: "United States", dialCode: "+1", flag: "🇺🇸", example: "202 555 0123" },
  { code: "CA", name: "Canada", dialCode: "+1", flag: "🇨🇦", example: "416 555 0123" },
  { code: "IN", name: "India", dialCode: "+91", flag: "🇮🇳", example: "98765 43210" },
  { code: "CN", name: "China", dialCode: "+86", flag: "🇨🇳", example: "138 0013 8000" },
  { code: "HK", name: "Hong Kong", dialCode: "+852", flag: "🇭🇰", example: "9123 4567" },
  { code: "TW", name: "Taiwan", dialCode: "+886", flag: "🇹🇼", example: "912 345 678" },
  { code: "JP", name: "Japan", dialCode: "+81", flag: "🇯🇵", example: "90 1234 5678" },
  { code: "KR", name: "South Korea", dialCode: "+82", flag: "🇰🇷", example: "10 1234 5678" },
  { code: "AE", name: "UAE", dialCode: "+971", flag: "🇦🇪", example: "50 123 4567" },
  { code: "SA", name: "Saudi Arabia", dialCode: "+966", flag: "🇸🇦", example: "50 123 4567" },
  { code: "DE", name: "Germany", dialCode: "+49", flag: "🇩🇪", example: "151 12345678" },
  { code: "FR", name: "France", dialCode: "+33", flag: "🇫🇷", example: "6 12 34 56 78" },
  { code: "NL", name: "Netherlands", dialCode: "+31", flag: "🇳🇱", example: "6 12345678" },
  { code: "CH", name: "Switzerland", dialCode: "+41", flag: "🇨🇭", example: "79 123 45 67" },
];

/**
 * Parses any incoming phone string into dialCode and nationalNumber
 */
export function parsePhoneNumber(raw: string = "", defaultCountryCode = "+65") {
  const trimmed = (raw || "").trim();
  if (!trimmed) {
    const defaultCountry = COUNTRIES.find((c) => c.dialCode === defaultCountryCode) || COUNTRIES[0];
    return { country: defaultCountry, nationalNumber: "" };
  }

  // Sort dial codes by length descending so +852 matches before +85 or +8
  const sorted = [...COUNTRIES].sort((a, b) => b.dialCode.length - a.dialCode.length);

  for (const c of sorted) {
    if (trimmed.startsWith(c.dialCode)) {
      const rest = trimmed.slice(c.dialCode.length).trim();
      return { country: c, nationalNumber: rest };
    }
  }

  // Handle numbers starting with country code without plus sign
  for (const c of sorted) {
    const digitsOnlyDial = c.dialCode.replace("+", "");
    if (trimmed.startsWith(digitsOnlyDial) && trimmed.length > digitsOnlyDial.length + 3) {
      const rest = trimmed.slice(digitsOnlyDial.length).trim();
      return { country: c, nationalNumber: rest };
    }
  }

  // Default to Singapore
  const defaultCountry = COUNTRIES.find((c) => c.dialCode === defaultCountryCode) || COUNTRIES[0];
  const cleaned = trimmed.replace(/^\+/, "");
  return { country: defaultCountry, nationalNumber: cleaned };
}

interface PhoneInputProps {
  value: string;
  onChange: (fullNumber: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  disabled?: boolean;
  hasError?: boolean;
  className?: string;
  size?: "sm" | "md";
  defaultCountryCode?: string;
}

export default function PhoneInput({
  value,
  onChange,
  onBlur,
  placeholder,
  disabled = false,
  hasError = false,
  className = "",
  size = "md",
  defaultCountryCode = "+65",
}: PhoneInputProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const numberInputRef = useRef<HTMLInputElement>(null);

  const { country: selectedCountry, nationalNumber } = useMemo(() => {
    return parsePhoneNumber(value, defaultCountryCode);
  }, [value, defaultCountryCode]);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      // Focus search input when dropdown opens
      setTimeout(() => searchInputRef.current?.focus(), 50);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const filteredCountries = useMemo(() => {
    if (!search.trim()) return COUNTRIES;
    const q = search.toLowerCase().trim();
    return COUNTRIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.dialCode.includes(q) ||
        c.code.toLowerCase().includes(q)
    );
  }, [search]);

  const handleSelectCountry = (country: CountryCodeItem) => {
    const full = nationalNumber ? `${country.dialCode} ${nationalNumber}` : `${country.dialCode} `;
    onChange(full);
    setIsOpen(false);
    setSearch("");
    numberInputRef.current?.focus();
  };

  const handleNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Keep numbers and spacing, strip random letters/symbols
    const rawInput = e.target.value.replace(/[^0-9\s-]/g, "");
    const full = rawInput ? `${selectedCountry.dialCode} ${rawInput}` : "";
    onChange(full);
  };

  const heightClass = size === "sm" ? "h-8" : "h-10";

  return (
    <div className={`relative w-full ${className}`} ref={dropdownRef}>
      <div
        className={`w-full ${heightClass} rounded-lg flex items-center transition-all outline outline-1 outline-offset-[-1px] ${
          hasError
            ? "bg-red-50/50 outline-red-400 focus-within:ring-1 focus-within:ring-red-400"
            : "bg-stone-100 outline-color-border-subtle focus-within:ring-1 focus-within:ring-amber-500 focus-within:bg-white"
        } ${disabled ? "opacity-60 pointer-events-none" : ""}`}
      >
        {/* Country Selector Dropdown Trigger */}
        <button
          type="button"
          disabled={disabled}
          onClick={() => setIsOpen((prev) => !prev)}
          className={`h-full flex items-center gap-1.5 px-2.5 bg-stone-200/60 hover:bg-stone-200 text-slate-800 rounded-l-lg border-r border-stone-200 transition-colors select-none flex-shrink-0 cursor-pointer ${
            size === "sm" ? "text-[11px]" : "text-xs"
          }`}
          title={`${selectedCountry.name} (${selectedCountry.dialCode})`}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
        >
          <span className="text-sm leading-none">{selectedCountry.flag}</span>
          <span className="font-semibold text-slate-900 tracking-tight">
            {selectedCountry.dialCode}
          </span>
          <ChevronDown
            className={`size-3 text-slate-400 transition-transform duration-150 ${
              isOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        {/* Local Number Input */}
        <input
          ref={numberInputRef}
          type="tel"
          disabled={disabled}
          value={nationalNumber}
          onChange={handleNumberChange}
          onBlur={onBlur}
          placeholder={placeholder || selectedCountry.example}
          className={`flex-1 w-full h-full px-3 bg-transparent text-slate-900 placeholder:text-slate-400 focus:outline-none ${
            size === "sm" ? "text-[11px]" : "text-xs"
          }`}
        />
      </div>

      {/* Floating Country Code Selector Popup */}
      {isOpen && (
        <div className="absolute left-0 top-full mt-1.5 w-64 bg-white rounded-xl shadow-xl border border-slate-200 z-50 overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150">
          {/* Search box inside dropdown */}
          <div className="p-2 border-b border-slate-100 bg-stone-50">
            <div className="relative flex items-center">
              <Search className="size-3.5 absolute left-2.5 text-slate-400 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search country or code..."
                className="w-full h-8 pl-8 pr-2.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-amber-500"
              />
            </div>
          </div>

          {/* List of Countries */}
          <div className="max-h-56 overflow-y-auto divide-y divide-slate-50 py-1">
            {filteredCountries.length === 0 ? (
              <div className="py-4 text-center text-xs text-slate-400">
                No countries found
              </div>
            ) : (
              filteredCountries.map((c) => {
                const isSelected = c.code === selectedCountry.code;
                return (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => handleSelectCountry(c)}
                    className={`w-full px-3 py-2 flex items-center justify-between text-xs text-left transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-amber-50 text-amber-900 font-semibold"
                        : "hover:bg-stone-50 text-slate-800"
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-base">{c.flag}</span>
                      <span className="truncate">{c.name}</span>
                    </div>
                    <div className="flex items-center gap-1.5 ml-2 flex-shrink-0">
                      <span className="text-slate-500 text-[11px] font-mono">
                        {c.dialCode}
                      </span>
                      {isSelected && <Check className="size-3 text-amber-600" />}
                    </div>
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

