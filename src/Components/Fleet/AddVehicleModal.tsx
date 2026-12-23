"use client";

import React, { useState, useRef, useMemo, useEffect, useCallback } from "react";
import { useFleet } from "@/context/FleetContext";
import { VehicleStatus } from "@/types/fleet";
import { X, AlertCircle, Globe, Sparkles } from "lucide-react";
import { slugify, sanitizeSlugInput, isValidSlug } from "@/lib/slug";
import FleetSeoFields from "@/Components/Fleet/FleetSeoFields";

export default function AddVehicleModal() {
  const {
    isAddVehicleModalOpen,
    closeAddVehicleModal,
    addVehicle,
    uploadVehicleImages,
    totalVehiclesCount,
  } = useFleet();

  const [fleetNumber, setFleetNumber] = useState("");
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [isSlugManual, setIsSlugManual] = useState(false);
  const [metaTitle, setMetaTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");
  const [description, setDescription] = useState("");
  const MAX_IMAGES = 5;
  const MAX_TOTAL_BYTES = 5 * 1024 * 1024; // 5 MB overall

  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [imagePreviewUrls, setImagePreviewUrls] = useState<string[]>([]);
  const [imageError, setImageError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const totalImageBytes = useMemo(
    () => selectedFiles.reduce((sum, f) => sum + f.size, 0),
    [selectedFiles]
  );

  const [driverName, setDriverName] = useState("");
  const [driverPhone, setDriverPhone] = useState("");
  const [paxCapacity, setPaxCapacity] = useState<number | "">("");
  const [luggageCapacity, setLuggageCapacity] = useState<number | "">("");
  const [baseFare, setBaseFare] = useState<number | "">("");
  const [arrivalDriveway, setArrivalDriveway] = useState<number | "">("");
  const [hourlyRate, setHourlyRate] = useState<number | "">("");
  const [charter3h, setCharter3h] = useState<number | "">("");
  const [charter8h, setCharter8h] = useState<number | "">("");
  const [isActive, setIsActive] = useState(true);

  // Description word count helper
  const wordCount = useMemo(() => {
    const trimmed = description.trim();
    return trimmed ? trimmed.split(/\s+/).filter(Boolean).length : 0;
  }, [description]);

  const truncateToWordLimit = (text: string, maxWords: number): string => {
    const trimmed = text.trim();
    if (!trimmed) return text;
    const words = trimmed.split(/\s+/).filter(Boolean);
    if (words.length <= maxWords) return text;

    const regex = /\S+/g;
    let count = 0;
    let cutIndex = text.length;
    while (regex.exec(text) !== null) {
      count++;
      if (count === maxWords) {
        cutIndex = regex.lastIndex;
        break;
      }
    }
    return text.slice(0, cutIndex);
  };

  const handleDescriptionChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    const words = val.trim().split(/\s+/).filter(Boolean);
    if (words.length > 300) {
      setDescription(truncateToWordLimit(val, 300));
    } else {
      setDescription(val);
    }
    if (submitError) setSubmitError(null);
  };

  // Validation & Submit State
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const markTouched = (field: string) =>
    setTouched((prev) => ({ ...prev, [field]: true }));

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [createdVehicleId, setCreatedVehicleId] = useState<number | null>(null);

  const handleClose = useCallback(() => {
    setFleetNumber("");
    setName("");
    setSlug("");
    setIsSlugManual(false);
    setMetaTitle("");
    setMetaDescription("");
    setDescription("");
    setSelectedFiles([]);
    setImagePreviewUrls([]);
    setImageError(null);
    setDriverName("");
    setDriverPhone("");
    setPaxCapacity("");
    setLuggageCapacity("");
    setBaseFare("");
    setArrivalDriveway("");
    setHourlyRate("");
    setCharter3h("");
    setCharter8h("");
    setIsActive(true);
    setSubmitError(null);
    setCreatedVehicleId(null);
    setTouched({});
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    closeAddVehicleModal();
  }, [closeAddVehicleModal]);

  // Reset all fields when modal opens
  useEffect(() => {
    if (isAddVehicleModalOpen) {
      setFleetNumber("");
      setName("");
      setSlug("");
      setIsSlugManual(false);
      setMetaTitle("");
      setMetaDescription("");
      setDescription("");
      setSelectedFiles([]);
      setImagePreviewUrls([]);
      setImageError(null);
      setDriverName("");
      setDriverPhone("");
      setPaxCapacity("");
      setLuggageCapacity("");
      setBaseFare("");
      setArrivalDriveway("");
      setHourlyRate("");
      setCharter3h("");
      setCharter8h("");
      setIsActive(true);
      setSubmitError(null);
      setCreatedVehicleId(null);
      setTouched({});
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }, [isAddVehicleModalOpen]);

  // Lock background scrolling and handle Escape key when modal is open
  useEffect(() => {
    if (!isAddVehicleModalOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isAddVehicleModalOpen, handleClose]);

  // Field Validation Rules
  const validationErrors = useMemo(() => {
    const errs: Record<string, string> = {};

    // Fleet Number Plate
    const trimmedFleet = fleetNumber.trim();
    if (!trimmedFleet) {
      errs.fleetNumber = "Fleet number plate is required (e.g. SMC-007)";
    } else if (trimmedFleet.length < 3) {
      errs.fleetNumber = "Fleet number plate must be at least 3 characters";
    }

    // Vehicle Name
    const trimmedName = name.trim();
    if (!trimmedName) {
      errs.name = "Vehicle name is required (e.g. 6 Seater Maxi Cab)";
    } else if (trimmedName.length < 3) {
      errs.name = "Vehicle name must be at least 3 characters";
    }

    // SEO URL Slug
    const trimmedSlug = slug.trim();
    if (!trimmedSlug) {
      errs.slug = "SEO URL Slug is required (e.g. 6-seater-maxi-cab)";
    } else if (!isValidSlug(trimmedSlug)) {
      errs.slug = "Slug must contain only lowercase letters, numbers, and hyphens (e.g. 6-seater-maxi-cab)";
    }

    // Vehicle Description (mandatory)
    const trimmedDesc = description.trim();
    if (!trimmedDesc) {
      errs.description = "Vehicle description is required";
    } else if (wordCount > 300) {
      errs.description = "Vehicle description cannot exceed 300 words";
    }

    // Vehicle Photo (mandatory)
    if (selectedFiles.length === 0) {
      errs.photo = "At least one vehicle photo is required";
    }

    // Capacity checks
    if (paxCapacity === "" || Number(paxCapacity) < 1 || Number(paxCapacity) > 100) {
      errs.paxCapacity = "Passenger capacity must be between 1 and 100";
    }
    if (luggageCapacity === "" || Number(luggageCapacity) < 0 || Number(luggageCapacity) > 100) {
      errs.luggageCapacity = "Luggage capacity must be between 0 and 100";
    }

    // Pricing checks
    if (baseFare === "" || Number(baseFare) <= 0) {
      errs.baseFare = "Base fare must be at least $1 SGD";
    }
    if (arrivalDriveway === "" || Number(arrivalDriveway) <= 0) {
      errs.arrivalDriveway = "Arrival Driveway Pickup rate is required";
    } else if (baseFare !== "" && Number(arrivalDriveway) < Number(baseFare)) {
      errs.arrivalDriveway = "Arrival Driveway Pickup rate should typically be equal to or greater than base fare";
    }
    if (hourlyRate === "" || Number(hourlyRate) <= 0) {
      errs.hourlyRate = "1-Hour charter rate must be at least $1 SGD";
    }

    // Driver Phone check if entered
    if (driverPhone.trim()) {
      const dDigits = driverPhone.replace(/[^0-9]/g, "");
      if (dDigits.length > 0 && dDigits.length < 7) {
        errs.driverPhone = "Driver phone must have at least 7 digits";
      }
    }

    return errs;
  }, [
    fleetNumber,
    name,
    slug,
    description,
    selectedFiles,
    wordCount,
    paxCapacity,
    luggageCapacity,
    baseFare,
    arrivalDriveway,
    hourlyRate,
    driverPhone,
  ]);

  const hasErrors = Object.keys(validationErrors).length > 0;

  if (!isAddVehicleModalOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const incoming = Array.from(e.target.files || []);
    if (e.target) e.target.value = "";
    if (incoming.length === 0) return;

    const validTypes = ["image/jpeg", "image/png", "image/webp"];
    const invalidType = incoming.find((f) => !validTypes.includes(f.type));
    if (invalidType) {
      setImageError(`"${invalidType.name}" is not supported. Only PNG, JPG, or WEBP images are allowed.`);
      return;
    }

    if (selectedFiles.length + incoming.length > MAX_IMAGES) {
      const remaining = MAX_IMAGES - selectedFiles.length;
      setImageError(
        remaining > 0
          ? `Maximum ${MAX_IMAGES} images allowed. You can only add ${remaining} more image(s).`
          : `Maximum ${MAX_IMAGES} images limit reached. Remove an existing image before adding another.`
      );
      return;
    }

    const incomingBytes = incoming.reduce((sum, f) => sum + f.size, 0);
    if (totalImageBytes + incomingBytes > MAX_TOTAL_BYTES) {
      const currentMb = (totalImageBytes / (1024 * 1024)).toFixed(2);
      const addedMb = (incomingBytes / (1024 * 1024)).toFixed(2);
      setImageError(
        `Total storage limit of 5 MB exceeded (${currentMb} MB + ${addedMb} MB). Please select smaller images.`
      );
      return;
    }

    setImageError(null);
    const newPreviews = incoming.map((f) => URL.createObjectURL(f));
    setSelectedFiles((prev) => [...prev, ...incoming]);
    setImagePreviewUrls((prev) => [...prev, ...newPreviews]);
  };

  const handleRemoveImage = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
    setImagePreviewUrls((prev) => prev.filter((_, i) => i !== index));
    setImageError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    // Mark all fields touched
    const allTouched: Record<string, boolean> = {
      fleetNumber: true,
      name: true,
      slug: true,
      description: true,
      photo: true,
      paxCapacity: true,
      luggageCapacity: true,
      baseFare: true,
      arrivalDriveway: true,
      meetAndGreet: true,
      charter3h: true,
      charter8h: true,
      driverPhone: true,
    };
    setTouched(allTouched);

    if (hasErrors) {
      const firstErrorMessage = Object.values(validationErrors)[0];
      setSubmitError(
        firstErrorMessage || "Please correct the highlighted form errors before proceeding."
      );
      return;
    }

    try {
      setIsSubmitting(true);

      // If the vehicle was already created on a previous attempt and only photo upload failed, retry only the upload
      if (createdVehicleId && selectedFiles.length > 0) {
        await uploadVehicleImages(createdVehicleId, selectedFiles);
        handleClose();
        return;
      }

      await addVehicle({
        fleetNumber: fleetNumber.trim() || `SMC-00${totalVehiclesCount + 1}`,
        name: name.trim(),
        slug: slug.trim() || slugify(name.trim()),
        metaTitle: metaTitle.trim(),
        metaDescription: metaDescription.trim(),
        model: name.trim() || "Vehicle",
        description: truncateToWordLimit(description.trim(), 300),
        category: "6_seater",
        plateNumber: fleetNumber.trim() || "SHA 1234 X",
        paxCapacity: Number(paxCapacity),
        luggageCapacity: Number(luggageCapacity),
        baseRate: Number(baseFare),
        arrivalDriveway: Number(arrivalDriveway),
        meetAndGreet: Number(arrivalDriveway),
        charter8h: Number(charter8h),
        hourlyRate: Number(hourlyRate),
        driverName: driverName.trim() || "Unassigned",
        driverPhone: driverPhone.trim() || "+65 9000 0000",
        status: (isActive ? "active" : "inactive") as VehicleStatus,
        features: ["Luggage Space", "Air Conditioning", "Executive Seating"],
        imageFiles: selectedFiles,
      } as any);

      handleClose();
    } catch (err: any) {
      if (err?.createdVehicleId) {
        setCreatedVehicleId(err.createdVehicleId);
      }
      setSubmitError(err?.message || "Failed to create vehicle in fleet.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-color-overlay-hero flex justify-center items-center p-3 sm:p-4 animate-in fade-in duration-200"
      onClick={handleClose}
    >
      <div
        className="w-full max-w-[520px] max-h-[90vh] bg-color-background-white rounded-2xl shadow-2xl flex flex-col justify-start items-start overflow-hidden font-['Manrope']"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="self-stretch px-6 py-4 border-b border-color-border-subtle inline-flex justify-between items-center flex-shrink-0">
          <div className="inline-flex flex-col justify-start items-start">
            <div className="justify-start text-color-text-primary text-base font-bold font-['Manrope'] leading-6">
              Add New Vehicle
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="size-8 rounded-lg flex justify-center items-center text-gray-500 hover:text-gray-800 hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* Form Body */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="self-stretch flex-1 px-6 py-5 flex flex-col justify-start items-start gap-5 overflow-y-auto"
        >
          {/* Top Error Banner */}
          {submitError && (
            <div className="self-stretch p-3.5 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2.5 text-xs text-red-700 animate-in fade-in">
              <AlertCircle className="size-4 text-red-600 flex-shrink-0 mt-0.5" />
              <div className="flex-1 leading-relaxed">{submitError}</div>
            </div>
          )}

          {/* Vehicle Identity */}
          <div className="self-stretch flex flex-col justify-start items-start">
            <div className="self-stretch flex flex-col justify-start items-start">
              <div className="justify-start text-color-input-placeholder text-xs font-bold font-['Manrope'] uppercase leading-4 tracking-wider">
                Vehicle Identity
              </div>
            </div>
            <div className="self-stretch pt-3 flex flex-col justify-start items-start gap-3">
              <div className="self-stretch flex flex-col justify-start items-start gap-1">
                <label className="text-color-input-placeholder text-xs font-semibold uppercase tracking-wide">
                  Fleet Number Plate <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={fleetNumber}
                  onChange={(e) => {
                    setFleetNumber(e.target.value);
                    if (submitError) setSubmitError(null);
                  }}
                  onBlur={() => markTouched("fleetNumber")}
                  placeholder="e.g. SMC-007"
                  className={`self-stretch h-10 px-3 py-2.5 rounded-lg outline outline-1 outline-offset-[-1px] text-xs text-color-text-primary font-normal focus:outline-none transition-all ${
                    touched.fleetNumber && validationErrors.fleetNumber
                      ? "bg-red-50/50 outline-red-400 focus:ring-1 focus:ring-red-400"
                      : "bg-stone-100 outline-color-border-subtle focus:ring-1 focus:ring-amber-500"
                  }`}
                />
                {touched.fleetNumber && validationErrors.fleetNumber && (
                  <p className="text-red-600 text-[11px] font-medium flex items-center gap-1 mt-0.5 animate-in fade-in">
                    <AlertCircle className="size-3 flex-shrink-0" />
                    <span>{validationErrors.fleetNumber}</span>
                  </p>
                )}
              </div>

              <div className="self-stretch flex flex-col justify-start items-start gap-1">
                <label className="text-color-input-placeholder text-xs font-semibold uppercase tracking-wide">
                  Vehicle Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => {
                    const newName = e.target.value;
                    setName(newName);
                    if (!isSlugManual) {
                      setSlug(slugify(newName));
                    }
                    if (submitError) setSubmitError(null);
                  }}
                  onBlur={() => markTouched("name")}
                  placeholder="e.g. 6 Seater Maxi Cab"
                  className={`self-stretch h-10 px-3 py-2.5 rounded-lg outline outline-1 outline-offset-[-1px] text-xs text-color-text-primary font-normal focus:outline-none transition-all ${
                    touched.name && validationErrors.name
                      ? "bg-red-50/50 outline-red-400 focus:ring-1 focus:ring-red-400"
                      : "bg-stone-100 outline-color-border-subtle focus:ring-1 focus:ring-amber-500"
                  }`}
                />
                {touched.name && validationErrors.name && (
                  <p className="text-red-600 text-[11px] font-medium flex items-center gap-1 mt-0.5 animate-in fade-in">
                    <AlertCircle className="size-3 flex-shrink-0" />
                    <span>{validationErrors.name}</span>
                  </p>
                )}
              </div>

              {/* SEO URL Slug */}
              <div className="self-stretch flex flex-col justify-start items-start gap-1">
                <div className="self-stretch flex justify-between items-center">
                  <label className="text-color-input-placeholder text-xs font-semibold uppercase tracking-wide flex items-center gap-1.5">
                    <span>SEO URL Slug</span>
                    <span className="text-red-500">*</span>
                    <span className="text-[10px] lowercase text-slate-400 font-normal hidden sm:inline">(landing page url)</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      if (name.trim()) {
                        setSlug(slugify(name));
                        setIsSlugManual(false);
                        if (submitError) setSubmitError(null);
                      }
                    }}
                    title="Auto-generate slug from vehicle name"
                    className="text-[11px] text-amber-700 hover:text-amber-900 font-semibold flex items-center gap-1 transition-colors cursor-pointer px-1.5 py-0.5 rounded hover:bg-amber-50"
                  >
                    <Sparkles className="size-3 text-amber-600" />
                    <span>Auto-generate</span>
                  </button>
                </div>

                <div className="self-stretch relative flex items-center">
                  <div className="absolute left-3 flex items-center pointer-events-none text-slate-400">
                    <span className="text-xs font-mono text-slate-500 select-none font-medium">/fleets/</span>
                  </div>
                  <input
                    type="text"
                    value={slug}
                    onChange={(e) => {
                      setSlug(sanitizeSlugInput(e.target.value));
                      setIsSlugManual(true);
                      if (submitError) setSubmitError(null);
                    }}
                    onBlur={() => markTouched("slug")}
                    placeholder="6-seater-maxi-cab"
                    className={`self-stretch w-full h-10 pl-16 pr-3 py-2.5 rounded-lg outline outline-1 outline-offset-[-1px] text-xs font-mono text-color-text-primary focus:outline-none transition-all ${
                      touched.slug && validationErrors.slug
                        ? "bg-red-50/50 outline-red-400 focus:ring-1 focus:ring-red-400"
                        : "bg-stone-100 outline-color-border-subtle focus:ring-1 focus:ring-amber-500"
                    }`}
                  />
                </div>

                {/* Live SEO URL Preview Badge */}
                <div className="self-stretch mt-0.5 px-2.5 py-1.5 bg-amber-50/90 border border-amber-200/70 rounded-lg flex items-center gap-1.5 text-[11px] text-amber-950 font-mono overflow-hidden shadow-xs">
                  <Globe className="size-3.5 text-amber-600 flex-shrink-0" />
                  <span className="text-amber-800/80 select-none truncate">
                    singaporemaxicabs.com.sg/fleets/<strong className="text-amber-950 font-bold">{slug || "..."}</strong>
                  </span>
                </div>

                {touched.slug && validationErrors.slug && (
                  <p className="text-red-600 text-[11px] font-medium flex items-center gap-1 mt-0.5 animate-in fade-in">
                    <AlertCircle className="size-3 flex-shrink-0" />
                    <span>{validationErrors.slug}</span>
                  </p>
                )}
              </div>

              {/* SEO Meta Title & Meta Description */}
              <FleetSeoFields
                vehicleName={name}
                vehicleDescription={description}
                slug={slug}
                metaTitle={metaTitle}
                metaDescription={metaDescription}
                onMetaTitleChange={(val) => {
                  setMetaTitle(val);
                  if (submitError) setSubmitError(null);
                }}
                onMetaDescriptionChange={(val) => {
                  setMetaDescription(val);
                  if (submitError) setSubmitError(null);
                }}
              />

              {/* Description (max 300 words) */}
              <div className="self-stretch flex flex-col justify-start items-start gap-1">
                <div className="self-stretch flex justify-between items-center">
                  <label className="text-color-input-placeholder text-xs font-semibold uppercase tracking-wide">
                    Vehicle Description <span className="text-red-500">*</span>
                  </label>
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded transition-colors ${
                      wordCount > 300
                        ? "text-red-600 bg-red-50 border border-red-200"
                        : wordCount === 300
                        ? "text-amber-800 bg-amber-50 border border-amber-300"
                        : wordCount >= 270
                        ? "text-amber-600 font-medium"
                        : "text-slate-400 font-medium"
                    }`}
                  >
                    {wordCount} / 300 words {wordCount === 300 && "(Max reached)"}
                  </span>
                </div>
                <textarea
                  value={description}
                  onChange={handleDescriptionChange}
                  onBlur={() => markTouched("description")}
                  placeholder="Enter vehicle description... (max 300 words)"
                  rows={3}
                  className={`self-stretch p-3 rounded-lg outline outline-1 outline-offset-[-1px] text-xs text-color-text-primary font-normal focus:outline-none resize-none leading-relaxed transition-all ${
                    wordCount > 300 || (touched.description && validationErrors.description)
                      ? "bg-red-50/50 outline-red-400 focus:ring-1 focus:ring-red-400"
                      : wordCount === 300
                      ? "bg-amber-50/20 outline-amber-400 focus:ring-1 focus:ring-amber-500"
                      : "bg-stone-100 outline-color-border-subtle focus:ring-1 focus:ring-amber-500"
                  }`}
                />
                {touched.description && validationErrors.description && (
                  <p className="text-red-600 text-[11px] font-medium flex items-center gap-1 mt-0.5 animate-in fade-in">
                    <AlertCircle className="size-3 flex-shrink-0" />
                    <span>{validationErrors.description}</span>
                  </p>
                )}
                {wordCount === 300 && !validationErrors.description && (
                  <p className="text-amber-700 text-[11px] font-medium flex items-center gap-1 mt-0.5 animate-in fade-in">
                    <AlertCircle className="size-3 flex-shrink-0" />
                    <span>300 words limit reached. Additional words will not be accepted.</span>
                  </p>
                )}
              </div>

              {/* Vehicle Photo Selection */}
              <div className="self-stretch flex flex-col justify-start items-start gap-2 pt-1">
                <div className="self-stretch flex items-center justify-between">
                  <label className="text-color-input-placeholder text-xs font-semibold uppercase tracking-wide">
                    Vehicle Photos <span className="text-red-500">*</span>
                  </label>
                  <span
                    className={`text-[11px] font-semibold ${
                      selectedFiles.length >= MAX_IMAGES || totalImageBytes >= MAX_TOTAL_BYTES
                        ? "text-amber-600"
                        : "text-slate-500"
                    }`}
                  >
                    {selectedFiles.length} / {MAX_IMAGES} images · {(totalImageBytes / (1024 * 1024)).toFixed(2)} / 5.00 MB
                  </span>
                </div>

                <div
                  className={`self-stretch min-h-32 bg-slate-900 rounded-xl overflow-hidden relative border flex items-center justify-center p-2 transition-all ${
                    touched.photo && validationErrors.photo
                      ? "border-red-400 ring-1 ring-red-400"
                      : "border-slate-200"
                  }`}
                >
                  {imagePreviewUrls.length > 0 ? (
                    <div className="w-full grid grid-cols-3 gap-2">
                      {imagePreviewUrls.map((url, idx) => (
                        <div
                          key={`${url}-${idx}`}
                          className="relative h-24 rounded-lg overflow-hidden border border-white/15 bg-slate-800 group"
                        >
                          <img
                            src={url}
                            alt={`Vehicle Preview ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                          {idx === 0 && (
                            <span className="absolute top-1 left-1 bg-amber-500 text-slate-950 font-bold text-[9px] px-1.5 py-0.5 rounded shadow">
                              Cover
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => handleRemoveImage(idx)}
                            title="Remove photo"
                            className="absolute top-1 right-1 size-5 rounded-full bg-slate-950/80 text-white hover:bg-red-600 flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <X className="size-3" />
                          </button>
                          <div className="absolute bottom-1 left-1 right-1 bg-slate-950/75 text-white text-[9px] px-1.5 py-0.5 rounded truncate">
                            {(selectedFiles[idx]?.size / (1024 * 1024)).toFixed(2)} MB
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center text-slate-400 p-3 text-center">
                      <svg className="size-7 text-amber-400/80 mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      <span className="text-xs font-medium text-slate-300">Choose up to 5 vehicle photos</span>
                      <span className="text-[10px] text-slate-500">PNG, JPG, WEBP · 5 MB total limit across all photos</span>
                    </div>
                  )}
                </div>

                {imageError && (
                  <p className="text-rose-600 text-[11px] font-medium flex items-center gap-1">
                    <AlertCircle className="size-3 flex-shrink-0" />
                    <span>{imageError}</span>
                  </p>
                )}

                {touched.photo && validationErrors.photo && (
                  <p className="text-red-600 text-[11px] font-medium flex items-center gap-1 mt-0.5 animate-in fade-in">
                    <AlertCircle className="size-3 flex-shrink-0" />
                    <span>{validationErrors.photo}</span>
                  </p>
                )}

                <div className="self-stretch flex items-center gap-2">
                  <input
                    type="file"
                    multiple
                    ref={fileInputRef}
                    onChange={(e) => {
                      handleFileChange(e);
                      markTouched("photo");
                    }}
                    accept="image/png, image/jpeg, image/webp"
                    className="hidden"
                  />

                  <button
                    type="button"
                    disabled={selectedFiles.length >= MAX_IMAGES || totalImageBytes >= MAX_TOTAL_BYTES}
                    onClick={() => {
                      markTouched("photo");
                      fileInputRef.current?.click();
                    }}
                    className="flex-1 h-9 px-3 bg-stone-100 hover:bg-stone-200 disabled:opacity-50 disabled:cursor-not-allowed text-slate-700 text-xs font-semibold rounded-lg border border-stone-300 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <svg className="size-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                    </svg>
                    {selectedFiles.length >= MAX_IMAGES
                      ? "Max 5 Images Reached"
                      : totalImageBytes >= MAX_TOTAL_BYTES
                      ? "5 MB Limit Reached"
                      : selectedFiles.length > 0
                      ? `Add More Photos (${MAX_IMAGES - selectedFiles.length} left)`
                      : "Select Photo Files"}
                  </button>

                  {selectedFiles.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedFiles([]);
                        setImagePreviewUrls([]);
                        setImageError(null);
                      }}
                      className="h-9 px-3 bg-stone-100 hover:bg-stone-200 text-slate-600 text-xs font-semibold rounded-lg border border-stone-300 transition-colors flex items-center justify-center cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Assigned Driver Section with Top and Bottom Line Separators */}
          <div className="self-stretch pt-4 pb-4 border-y border-color-border-subtle flex flex-col justify-start items-start">
            <div className="self-stretch flex flex-col justify-start items-start">
              <div className="justify-start text-color-input-placeholder text-xs font-bold font-['Manrope'] uppercase leading-4 tracking-wider">
                Assigned Driver <span className="text-stone-400 text-[10px] normal-case">(Optional)</span>
              </div>
            </div>
            <div className="self-stretch pt-3 flex flex-col justify-start items-start gap-3">
              <div className="self-stretch flex flex-col justify-start items-start gap-1">
                <label className="text-color-input-placeholder text-xs font-semibold uppercase tracking-wide">
                  Driver Full Name
                </label>
                <input
                  type="text"
                  value={driverName}
                  onChange={(e) => setDriverName(e.target.value)}
                  placeholder="e.g. Ahmad Rizal"
                  className="self-stretch h-10 px-3 py-2.5 bg-stone-100 rounded-lg outline outline-1 outline-offset-[-1px] outline-color-border-subtle text-xs text-color-text-primary font-normal focus:outline-none focus:ring-1 focus:ring-amber-500"
                />
              </div>

              <div className="self-stretch flex flex-col justify-start items-start gap-1">
                <label className="text-color-input-placeholder text-xs font-semibold uppercase tracking-wide">
                  Driver Phone
                </label>
                <input
                  type="text"
                  value={driverPhone}
                  onChange={(e) => {
                    setDriverPhone(e.target.value);
                    if (submitError) setSubmitError(null);
                  }}
                  onBlur={() => markTouched("driverPhone")}
                  placeholder="+65 9101 1234"
                  className={`self-stretch h-10 px-3 py-2.5 rounded-lg outline outline-1 outline-offset-[-1px] text-xs text-color-text-primary font-normal focus:outline-none transition-all ${
                    touched.driverPhone && validationErrors.driverPhone
                      ? "bg-red-50/50 outline-red-400 focus:ring-1 focus:ring-red-400"
                      : "bg-stone-100 outline-color-border-subtle focus:ring-1 focus:ring-amber-500"
                  }`}
                />
                {touched.driverPhone && validationErrors.driverPhone && (
                  <p className="text-red-600 text-[11px] font-medium flex items-center gap-1 mt-0.5 animate-in fade-in">
                    <AlertCircle className="size-3 flex-shrink-0" />
                    <span>{validationErrors.driverPhone}</span>
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Capacity */}
          <div className="self-stretch flex flex-col justify-start items-start">
            <div className="self-stretch flex flex-col justify-start items-start">
              <div className="justify-start text-color-input-placeholder text-xs font-bold font-['Manrope'] uppercase leading-4 tracking-wider">
                Capacity
              </div>
            </div>
            <div className="self-stretch pt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex flex-col justify-start items-start gap-1">
                <label className="text-color-input-placeholder text-xs font-semibold uppercase tracking-wide">
                  Max Passengers <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={paxCapacity}
                  onChange={(e) => {
                    const val = e.target.value;
                    setPaxCapacity(val === "" ? "" : Number(val));
                    if (submitError) setSubmitError(null);
                  }}
                  onBlur={() => markTouched("paxCapacity")}
                  placeholder="e.g. 6"
                  className={`self-stretch h-10 px-3 py-2.5 rounded-lg outline outline-1 outline-offset-[-1px] text-xs text-color-text-primary font-normal focus:outline-none transition-all ${
                    touched.paxCapacity && validationErrors.paxCapacity
                      ? "bg-red-50/50 outline-red-400 focus:ring-1 focus:ring-red-400"
                      : "bg-stone-100 outline-color-border-subtle focus:ring-1 focus:ring-amber-500"
                  }`}
                />
                {touched.paxCapacity && validationErrors.paxCapacity && (
                  <p className="text-red-600 text-[11px] font-medium flex items-center gap-1 mt-0.5 animate-in fade-in">
                    <AlertCircle className="size-3 flex-shrink-0" />
                    <span>{validationErrors.paxCapacity}</span>
                  </p>
                )}
              </div>

              <div className="flex flex-col justify-start items-start gap-1">
                <label className="text-color-input-placeholder text-xs font-semibold uppercase tracking-wide">
                  Max Luggage <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={luggageCapacity}
                  onChange={(e) => {
                    const val = e.target.value;
                    setLuggageCapacity(val === "" ? "" : Number(val));
                    if (submitError) setSubmitError(null);
                  }}
                  onBlur={() => markTouched("luggageCapacity")}
                  placeholder="e.g. 4"
                  className={`self-stretch h-10 px-3 py-2.5 rounded-lg outline outline-1 outline-offset-[-1px] text-xs text-color-text-primary font-normal focus:outline-none transition-all ${
                    touched.luggageCapacity && validationErrors.luggageCapacity
                      ? "bg-red-50/50 outline-red-400 focus:ring-1 focus:ring-red-400"
                      : "bg-stone-100 outline-color-border-subtle focus:ring-1 focus:ring-amber-500"
                  }`}
                />
                {touched.luggageCapacity && validationErrors.luggageCapacity && (
                  <p className="text-red-600 text-[11px] font-medium flex items-center gap-1 mt-0.5 animate-in fade-in">
                    <AlertCircle className="size-3 flex-shrink-0" />
                    <span>{validationErrors.luggageCapacity}</span>
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Pricing (SGD) */}
          <div className="self-stretch flex flex-col justify-start items-start">
            <div className="self-stretch flex flex-col justify-start items-start">
              <div className="justify-start text-color-input-placeholder text-xs font-bold font-['Manrope'] uppercase leading-4 tracking-wider">
                Pricing (SGD)
              </div>
            </div>
            <div className="self-stretch pt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex flex-col justify-start items-start gap-1">
                <label className="text-color-input-placeholder text-xs font-semibold uppercase tracking-wide">
                  Base Fare ($) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  min={1}
                  value={baseFare}
                  onChange={(e) => {
                    const val = e.target.value;
                    setBaseFare(val === "" ? "" : Number(val));
                    if (submitError) setSubmitError(null);
                  }}
                  onBlur={() => markTouched("baseFare")}
                  placeholder="e.g. 65"
                  className={`self-stretch h-10 px-3 py-2.5 rounded-lg outline outline-1 outline-offset-[-1px] text-xs text-color-text-primary font-normal focus:outline-none transition-all ${
                    touched.baseFare && validationErrors.baseFare
                      ? "bg-red-50/50 outline-red-400 focus:ring-1 focus:ring-red-400"
                      : "bg-stone-100 outline-color-border-subtle focus:ring-1 focus:ring-amber-500"
                  }`}
                />
                {touched.baseFare && validationErrors.baseFare && (
                  <p className="text-red-600 text-[11px] font-medium flex items-center gap-1 mt-0.5 animate-in fade-in">
                    <AlertCircle className="size-3 flex-shrink-0" />
                    <span>{validationErrors.baseFare}</span>
                  </p>
                )}
              </div>

              <div className="flex flex-col justify-start items-start gap-1">
                <label className="text-color-input-placeholder text-xs font-semibold uppercase tracking-wide">
                  Arrival Driveway Pickup ($) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  min={1}
                  value={arrivalDriveway}
                  onChange={(e) => {
                    const val = e.target.value;
                    setArrivalDriveway(val === "" ? "" : Number(val));
                    if (submitError) setSubmitError(null);
                  }}
                  onBlur={() => markTouched("arrivalDriveway")}
                  placeholder="e.g. 75"
                  className={`self-stretch h-10 px-3 py-2.5 rounded-lg outline outline-1 outline-offset-[-1px] text-xs text-color-text-primary font-normal focus:outline-none transition-all ${
                    touched.arrivalDriveway && validationErrors.arrivalDriveway
                      ? "bg-red-50/50 outline-red-400 focus:ring-1 focus:ring-red-400"
                      : "bg-stone-100 outline-color-border-subtle focus:ring-1 focus:ring-amber-500"
                  }`}
                />
                {touched.arrivalDriveway && validationErrors.arrivalDriveway && (
                  <p className="text-red-600 text-[11px] font-medium flex items-center gap-1 mt-0.5 animate-in fade-in">
                    <AlertCircle className="size-3 flex-shrink-0" />
                    <span>{validationErrors.arrivalDriveway}</span>
                  </p>
                )}
              </div>

              <div className="flex flex-col justify-start items-start gap-1">
                <label className="text-color-input-placeholder text-xs font-semibold uppercase tracking-wide">
                  1-Hour Charter ($) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  min={1}
                  value={hourlyRate}
                  onChange={(e) => {
                    const val = e.target.value;
                    const num = val === "" ? "" : Number(val);
                    setHourlyRate(num);
                    setCharter3h(num === "" ? "" : num * 3);
                    setCharter8h(num === "" ? "" : num * 8);
                    if (submitError) setSubmitError(null);
                  }}
                  onBlur={() => markTouched("hourlyRate")}
                  placeholder="e.g. 60"
                  className={`self-stretch h-10 px-3 py-2.5 rounded-lg outline outline-1 outline-offset-[-1px] text-xs text-color-text-primary font-normal focus:outline-none transition-all ${
                    touched.hourlyRate && validationErrors.hourlyRate
                      ? "bg-red-50/50 outline-red-400 focus:ring-1 focus:ring-red-400"
                      : "bg-stone-100 outline-color-border-subtle focus:ring-1 focus:ring-amber-500"
                  }`}
                />
                {touched.hourlyRate && validationErrors.hourlyRate && (
                  <p className="text-red-600 text-[11px] font-medium flex items-center gap-1 mt-0.5 animate-in fade-in">
                    <AlertCircle className="size-3 flex-shrink-0" />
                    <span>{validationErrors.hourlyRate}</span>
                  </p>
                )}
              </div>

              <div className="flex flex-col justify-start items-start gap-1">
                <div className="flex items-center justify-between w-full">
                  <label className="text-color-input-placeholder text-xs font-semibold uppercase tracking-wide">
                    3-Hour Charter ($)
                  </label>
                  <span className="text-[10px] text-stone-400 font-medium">Auto (1hr × 3)</span>
                </div>
                <div
                  title="Auto-calculated from 1-Hour Charter (× 3)"
                  className="self-stretch h-10 px-3 py-2.5 rounded-lg bg-stone-200/60 outline outline-1 outline-offset-[-1px] outline-stone-300 flex items-center cursor-not-allowed select-none opacity-80"
                >
                  <input
                    disabled
                    type="text"
                    value={charter3h !== "" ? `$${charter3h}` : ""}
                    placeholder="Auto (1hr × 3)"
                    className="w-full text-xs text-stone-600 font-medium bg-transparent outline-none cursor-not-allowed select-none placeholder:text-stone-400"
                  />
                </div>
              </div>

              <div className="flex flex-col justify-start items-start gap-1">
                <div className="flex items-center justify-between w-full">
                  <label className="text-color-input-placeholder text-xs font-semibold uppercase tracking-wide">
                    8-Hour Charter ($)
                  </label>
                  <span className="text-[10px] text-stone-400 font-medium">Auto (1hr × 8)</span>
                </div>
                <div
                  title="Auto-calculated from 1-Hour Charter (× 8)"
                  className="self-stretch h-10 px-3 py-2.5 rounded-lg bg-stone-200/60 outline outline-1 outline-offset-[-1px] outline-stone-300 flex items-center cursor-not-allowed select-none opacity-80"
                >
                  <input
                    disabled
                    type="text"
                    value={charter8h !== "" ? `$${charter8h}` : ""}
                    placeholder="Auto (1hr × 8)"
                    className="w-full text-xs text-stone-600 font-medium bg-transparent outline-none cursor-not-allowed select-none placeholder:text-stone-400"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Active Switch Toggle */}
          <div
            onClick={() => setIsActive(!isActive)}
            className="self-stretch inline-flex justify-start items-center gap-3 cursor-pointer select-none"
          >
            <div
              className={`w-10 h-6 rounded-full inline-flex flex-col justify-center items-start transition-colors ${
                isActive ? "bg-color-background-accent" : "bg-stone-300"
              }`}
            >
              <div
                className={`size-4 bg-color-background-white rounded-full shadow transition-transform ${
                  isActive ? "translate-x-5" : "translate-x-1"
                }`}
              />
            </div>
            <div className="justify-start text-color-text-primary text-xs font-normal font-['Manrope'] leading-5">
              Vehicle is active
            </div>
          </div>

          {/* Footer */}
          <div className="self-stretch pt-2 border-t border-color-border-subtle inline-flex justify-start items-start gap-3">
            <button
              type="button"
              onClick={handleClose}
              disabled={isSubmitting}
              className="flex-1 h-11 py-2.5 rounded-lg outline outline-1 outline-offset-[-1px] outline-color-border-subtle flex justify-center items-center text-color-input-placeholder text-sm font-semibold font-['Manrope'] hover:bg-slate-50 cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 h-11 py-2.5 bg-color-background-accent rounded-lg flex justify-center items-center text-color-text-primary text-sm font-semibold font-['Manrope'] hover:brightness-105 cursor-pointer disabled:opacity-50 transition-all shadow-xs"
            >
              {isSubmitting ? "Adding Vehicle..." : "Add Vehicle"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
