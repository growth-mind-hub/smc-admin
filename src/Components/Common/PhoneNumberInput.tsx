"use client";

import React, { useEffect, useState } from "react";
import CountryCodeSelect from "@/Components/Common/CountryCodeSelect";
import { combinePhoneNumber, splitPhoneNumber } from "@/data/countryCodes";

interface PhoneNumberInputProps {
  value: string;
  onChange: (fullPhone: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  hasError?: boolean;
  compact?: boolean;
  inputClassName?: string;
}

/** Combined searchable country code selector + phone number input producing E.164 values. */
export default function PhoneNumberInput({
  value,
  onChange,
  onBlur,
  placeholder = "9123 4567",
  hasError = false,
  compact = false,
  inputClassName,
}: PhoneNumberInputProps) {
  const initial = splitPhoneNumber(value);
  const [countryCode, setCountryCode] = useState(initial.countryCode);
  const [localNumber, setLocalNumber] = useState(initial.localNumber);

  useEffect(() => {
    const currentCombined = combinePhoneNumber(countryCode, localNumber);
    const incomingNormalized = (value || "").trim();
    if (!incomingNormalized && !localNumber) return;

    const incomingDigits = incomingNormalized.replace(/[^0-9]/g, "");
    const currentDigits = currentCombined.replace(/[^0-9]/g, "");
    if (incomingNormalized === "" && localNumber !== "") {
      setLocalNumber("");
      return;
    }
    if (incomingDigits !== currentDigits) {
      const parsed = splitPhoneNumber(incomingNormalized, countryCode);
      setCountryCode(parsed.countryCode);
      setLocalNumber(parsed.localNumber);
    }
  }, [value, countryCode, localNumber]);

  const handleDialChange = (newDial: string) => {
    setCountryCode(newDial);
    onChange(combinePhoneNumber(newDial, localNumber));
  };

  const handleLocalChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/[^0-9+\s()-]/g, "");
    if (raw.trim().startsWith("+")) {
      const parsed = splitPhoneNumber(raw, countryCode);
      setCountryCode(parsed.countryCode);
      setLocalNumber(parsed.localNumber);
      onChange(combinePhoneNumber(parsed.countryCode, parsed.localNumber));
      return;
    }
    setLocalNumber(raw);
    onChange(combinePhoneNumber(countryCode, raw));
  };

  const defaultInputStyle = compact
    ? `flex-1 min-w-0 h-8 px-2.5 bg-white rounded-lg border text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none transition-all ${
        hasError
          ? "border-red-400 focus:ring-1 focus:ring-red-400"
          : "border-slate-300 focus:ring-1 focus:ring-amber-500"
      }`
    : `flex-1 min-w-0 h-10 px-3 py-2 rounded-lg outline outline-1 outline-offset-[-1px] text-xs text-slate-900 font-normal focus:outline-none transition-all ${
        hasError
          ? "bg-red-50/50 outline-red-400 focus:ring-1 focus:ring-red-400"
          : "bg-stone-100 outline-color-border-subtle focus:ring-1 focus:ring-amber-500"
      }`;

  return (
    <div className="self-stretch w-full flex items-center gap-1.5">
      <CountryCodeSelect
        value={countryCode}
        onChange={handleDialChange}
        compact={compact}
        hasError={hasError}
      />
      <input
        type="tel"
        value={localNumber}
        onChange={handleLocalChange}
        onBlur={onBlur}
        placeholder={placeholder}
        className={inputClassName || defaultInputStyle}
      />
    </div>
  );
}
