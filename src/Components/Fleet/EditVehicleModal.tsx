"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import { useFleet } from "@/context/FleetContext";
import { VehicleStatus } from "@/types/fleet";
import { X, AlertCircle, Trash2, Globe, Sparkles } from "lucide-react";
import { slugify, sanitizeSlugInput, isValidSlug } from "@/lib/slug";
import { API_CONFIG } from "@/config/api";
import NumericInput from "@/Components/Common/NumericInput";
import FleetSeoFields from "@/Components/Fleet/FleetSeoFields";
import PhoneNumberInput from "@/Components/Common/PhoneNumberInput";

async function fetchExistingImageSize(rawUrl: string): Promise<number | null> {
  try {
    const baseUrl = API_CONFIG.BASE_URL.replace(/\/$/, "");
    let fetchUrl = rawUrl;
    if (rawUrl.startsWith(baseUrl)) {
      const relativePath = rawUrl.slice(baseUrl.length);
      fetchUrl = `${API_CONFIG.PROXY_PREFIX}${relativePath.startsWith("/") ? "" : "/"}${relativePath}`;
    } else if (
      rawUrl.startsWith("/") &&
      !rawUrl.startsWith(API_CONFIG.PROXY_PREFIX) &&
      !rawUrl.startsWith("/assets/")
    ) {
      fetchUrl = `${API_CONFIG.PROXY_PREFIX}${rawUrl}`;
    }

    const headRes = await fetch(fetchUrl, { method: "HEAD", cache: "no-store" });
    if (headRes.ok) {
      const len = headRes.headers.get("content-length");
      if (len && !isNaN(Number(len)) && Number(len) > 0) {
        return Number(len);
      }
    }

    const getRes = await fetch(fetchUrl, { cache: "no-store" });
    if (!getRes.ok) return null;
    const blob = await getRes.blob();
    return blob.size > 0 ? blob.size : null;
  } catch {
    return null;
  }
}

export default function EditVehicleModal() {
  const {
    isEditVehicleModalOpen,
    editingVehicle,
    closeEditVehicleModal,
    updateVehicle,
    deleteVehicle,
    uploadVehicleImages,
    deleteVehicleImage,
  } = useFleet();

  const MAX_IMAGES = 5;
  const MAX_TOTAL_BYTES = 5 * 1024 * 1024; // 5 MB overall

  const [fleetNumber, setFleetNumber] = useState("");
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [isSlugManual, setIsSlugManual] = useState(false);
  const [metaTitle, setMetaTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");
  const [model, setModel] = useState("");
  const [description, setDescription] = useState("");
  const [imagePath, setImagePath] = useState("/assets/2edae.png");
  const [initialExistingImages, setInitialExistingImages] = useState<string[]>([]);
  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [existingImageSizes, setExistingImageSizes] = useState<Record<string, number>>({});
  const [isLoadingImageSizes, setIsLoadingImageSizes] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [imagePreviewUrls, setImagePreviewUrls] = useState<string[]>([]);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isDeletingImage, setIsDeletingImage] = useState(false);
  const [imageMessage, setImageMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const totalExistingBytes = useMemo(
    () => existingImages.reduce((sum, url) => sum + (existingImageSizes[url] ?? 0), 0),
    [existingImages, existingImageSizes]
  );
  const totalSelectedBytes = useMemo(
    () => selectedFiles.reduce((sum, f) => sum + f.size, 0),
    [selectedFiles]
  );
  const totalCombinedBytes = totalExistingBytes + totalSelectedBytes;
  const totalImagesCount = existingImages.length + selectedFiles.length;
  const hasExistingImagesChanged =
    existingImages.length !== initialExistingImages.length ||
    existingImages.some((url, idx) => url !== initialExistingImages[idx]);
  const shouldDeleteAllPhotos =
    existingImages.length === 0 &&
    selectedFiles.length === 0 &&
    initialExistingImages.length > 0;
  const shouldUploadPhotos =
    selectedFiles.length > 0 ||
    (hasExistingImagesChanged && existingImages.length > 0);
  const needsImageSync = shouldUploadPhotos || shouldDeleteAllPhotos;

  const [driverName, setDriverName] = useState("");
  const [driverPhone, setDriverPhone] = useState("");
  const [paxCapacity, setPaxCapacity] = useState(6);
  const [luggageCapacity, setLuggageCapacity] = useState(5);
  const [baseFare, setBaseFare] = useState(65);
  const [arrivalDriveway, setArrivalDriveway] = useState(75);
  const [hourlyRate, setHourlyRate] = useState(60);
  const [charter3h, setCharter3h] = useState(180);
  const [charter8h, setCharter8h] = useState(480);
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    if (editingVehicle) {
      setFleetNumber(editingVehicle.fleetNumber || "SMC-001");
      setName(editingVehicle.name);
      setSlug(editingVehicle.slug || slugify(editingVehicle.name));
      setIsSlugManual(Boolean(editingVehicle.slug));
      setMetaTitle(editingVehicle.metaTitle || "");
      setMetaDescription(editingVehicle.metaDescription || "");
      setModel(editingVehicle.model);
      setDescription(editingVehicle.description || "");
      setImagePath(editingVehicle.imagePath || "/assets/2edae.png");
      const initImgs =
        editingVehicle.images && editingVehicle.images.length > 0
          ? editingVehicle.images
          : editingVehicle.imageUrl
          ? [editingVehicle.imageUrl]
          : [];
      setInitialExistingImages(initImgs);
      setExistingImages(initImgs);
      setExistingImageSizes({});
      setSelectedFiles([]);
      setImagePreviewUrls([]);
      setImageMessage(null);
      setDriverName(editingVehicle.driverName || "");
      setDriverPhone(editingVehicle.driverPhone || "");
      setPaxCapacity(editingVehicle.paxCapacity);
      setLuggageCapacity(editingVehicle.luggageCapacity);
      setBaseFare(editingVehicle.baseRate);
      setArrivalDriveway(editingVehicle.arrivalDriveway ?? editingVehicle.meetAndGreet ?? (editingVehicle.baseRate + 10));
      const hr = editingVehicle.hourlyRate || editingVehicle.prices?.hourly?.amount || 60;
      setHourlyRate(hr);
      setCharter3h(hr * 3);
      const pkg8h =
        editingVehicle.prices?.hourly?.eightHourAmount ??
        (hr * 8);
      setCharter8h(pkg8h);
      setIsActive(editingVehicle.status === "active");
      setSubmitError(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }, [editingVehicle]);

  // Calculate storage size of existing server images for the 5 MB combined budget
  useEffect(() => {
    const urlsToMeasure = existingImages.filter(
      (url) => existingImageSizes[url] === undefined
    );
    if (urlsToMeasure.length === 0) return;

    let cancelled = false;
    setIsLoadingImageSizes(true);

    Promise.all(
      urlsToMeasure.map(async (url) => ({
        url,
        size: await fetchExistingImageSize(url),
      }))
    )
      .then((results) => {
        if (cancelled) return;
        setExistingImageSizes((prev) => {
          const next = { ...prev };
          results.forEach(({ url, size }) => {
            if (size !== null) {
              next[url] = size;
            }
          });
          return next;
        });
      })
      .finally(() => {
        if (!cancelled) setIsLoadingImageSizes(false);
      });

    return () => {
      cancelled = true;
    };
  }, [existingImages, existingImageSizes]);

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

  // Lock background scrolling and handle Escape key when modal is open
  useEffect(() => {
    if (!isEditVehicleModalOpen || !editingVehicle) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeEditVehicleModal();
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isEditVehicleModalOpen, editingVehicle, closeEditVehicleModal]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  if (!isEditVehicleModalOpen || !editingVehicle) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const incoming = Array.from(e.target.files || []);
    if (e.target) e.target.value = "";
    if (incoming.length === 0) return;

    const validTypes = ["image/jpeg", "image/png", "image/webp"];
    const invalidType = incoming.find((f) => !validTypes.includes(f.type));
    if (invalidType) {
      setImageMessage({
        type: "error",
        text: `"${invalidType.name}" is not supported. Only PNG, JPG, or WEBP images are allowed.`,
      });
      return;
    }

    if (totalImagesCount + incoming.length > MAX_IMAGES) {
      const remaining = MAX_IMAGES - totalImagesCount;
      setImageMessage({
        type: "error",
        text:
          remaining > 0
            ? `Maximum ${MAX_IMAGES} images allowed per vehicle. You can only add ${remaining} more.`
            : `Maximum ${MAX_IMAGES} images limit reached. Delete existing photos before adding new ones.`,
      });
      return;
    }

    const incomingBytes = incoming.reduce((sum, f) => sum + f.size, 0);
    if (totalCombinedBytes + incomingBytes > MAX_TOTAL_BYTES) {
      const currentMb = (totalCombinedBytes / (1024 * 1024)).toFixed(2);
      const addedMb = (incomingBytes / (1024 * 1024)).toFixed(2);
      setImageMessage({
        type: "error",
        text: `Total storage limit of 5 MB exceeded (${currentMb} MB existing + new + ${addedMb} MB selected). Remove an existing photo or pick smaller images.`,
      });
      return;
    }

    setSelectedFiles((prev) => [...prev, ...incoming]);
    setImagePreviewUrls((prev) => [...prev, ...incoming.map((f) => URL.createObjectURL(f))]);
    setImageMessage(null);
  };

  const handleRemoveExistingImage = (index: number) => {
    setExistingImages((prev) => prev.filter((_, i) => i !== index));
    setImageMessage(null);
  };

  const handleRemoveSelectedImage = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
    setImagePreviewUrls((prev) => prev.filter((_, i) => i !== index));
    setImageMessage(null);
  };

  const handleUploadImageNow = async () => {
    if (!editingVehicle || !needsImageSync) return;
    try {
      setIsUploadingImage(true);
      setImageMessage(null);

      if (shouldDeleteAllPhotos) {
        await deleteVehicleImage(editingVehicle.id);
        setImageMessage({
          type: "success",
          text: "All vehicle photos removed successfully!",
        });
        setInitialExistingImages([]);
        setExistingImages([]);
        setExistingImageSizes({});
        setSelectedFiles([]);
        setImagePreviewUrls([]);
        return;
      }

      const keptCount = existingImages.length;
      const newCount = selectedFiles.length;
      const res = await uploadVehicleImages(
        editingVehicle.id,
        selectedFiles,
        existingImages
      );
      setImageMessage({
        type: "success",
        text:
          newCount > 0
            ? `${keptCount + newCount} photo(s) synced successfully!`
            : `Updated photos (${keptCount} kept) successfully!`,
      });
      const updatedUrls = res.images && res.images.length > 0 ? res.images : existingImages;
      setExistingImages(updatedUrls);
      setInitialExistingImages(updatedUrls);
      setSelectedFiles([]);
      setImagePreviewUrls([]);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } catch (err: any) {
      setImageMessage({ type: "error", text: err?.message || "Failed to update photos" });
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleDeleteImageNow = async () => {
    if (!editingVehicle) return;
    if (!window.confirm("Are you sure you want to delete all uploaded photos for this vehicle?")) return;
    try {
      setIsDeletingImage(true);
      setImageMessage(null);
      await deleteVehicleImage(editingVehicle.id);
      setImageMessage({ type: "success", text: "Photos deleted successfully" });
      setInitialExistingImages([]);
      setExistingImages([]);
      setSelectedFiles([]);
      setImagePreviewUrls([]);
    } catch (err: any) {
      setImageMessage({ type: "error", text: err?.message || "Failed to delete photos" });
    } finally {
      setIsDeletingImage(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!name.trim()) {
      setSubmitError("Vehicle name is required.");
      return;
    }
    const trimmedSlug = slug.trim();
    if (!trimmedSlug) {
      setSubmitError("SEO URL Slug is required.");
      return;
    }
    if (!isValidSlug(trimmedSlug)) {
      setSubmitError("Slug must contain only lowercase letters, numbers, and hyphens (e.g. 6-seater-maxi-cab).");
      return;
    }
    if (!description.trim()) {
      setSubmitError("Vehicle description is required.");
      return;
    }
    if (wordCount > 300) {
      setSubmitError("Vehicle description cannot exceed 300 words.");
      return;
    }
    if (shouldUploadPhotos && totalCombinedBytes > MAX_TOTAL_BYTES) {
      setSubmitError(
        `Combined photos (${(totalCombinedBytes / (1024 * 1024)).toFixed(2)} MB) exceed the 5.00 MB limit. Remove a photo before saving.`
      );
      return;
    }
    if (paxCapacity < 1 || paxCapacity > 100) {
      setSubmitError("Passenger capacity must be between 1 and 100.");
      return;
    }
    if (luggageCapacity < 0 || luggageCapacity > 100) {
      setSubmitError("Luggage capacity must be between 0 and 100.");
      return;
    }
    if (baseFare <= 0) {
      setSubmitError("Base fare must be at least $1 SGD.");
      return;
    }
    if (!arrivalDriveway || arrivalDriveway <= 0) {
      setSubmitError("Arrival Driveway Pickup rate must be at least $1 SGD.");
      return;
    }

    try {
      setIsSubmitting(true);
      // Case 1-3: upload kept existing + new photos in one request; Case 4: delete all if all removed
      if (shouldDeleteAllPhotos) {
        await deleteVehicleImage(editingVehicle.id);
        setInitialExistingImages([]);
        setExistingImages([]);
        setExistingImageSizes({});
      } else if (shouldUploadPhotos) {
        const imgRes = await uploadVehicleImages(
          editingVehicle.id,
          selectedFiles,
          existingImages
        );
        const updatedUrls =
          imgRes.images && imgRes.images.length > 0 ? imgRes.images : existingImages;
        setExistingImages(updatedUrls);
        setInitialExistingImages(updatedUrls);
        setSelectedFiles([]);
        setImagePreviewUrls([]);
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
      }

      await updateVehicle(editingVehicle.id, {
        fleetNumber: fleetNumber.trim(),
        name: name.trim(),
        slug: trimmedSlug,
        metaTitle: metaTitle.trim(),
        metaDescription: metaDescription.trim(),
        model: model.trim() || name.trim() || "Vehicle",
        description: truncateToWordLimit(description.trim(), 300),
        plateNumber: fleetNumber.trim(),
        imagePath,
        driverName: driverName.trim(),
        driverPhone: driverPhone.trim(),
        paxCapacity: Number(paxCapacity),
        luggageCapacity: Number(luggageCapacity),
        baseRate: Number(baseFare),
        arrivalDriveway: Number(arrivalDriveway),
        meetAndGreet: Number(arrivalDriveway),
        charter8h: Number(charter8h),
        hourlyRate: Number(hourlyRate),
        status: (isActive ? "active" : "inactive") as VehicleStatus,
      });

      closeEditVehicleModal();
    } catch (err: any) {
      setSubmitError(err?.message || "Failed to update vehicle.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-color-overlay-hero flex justify-center items-center p-3 sm:p-4 animate-in fade-in duration-200"
      onClick={closeEditVehicleModal}
    >
      <div
        className="w-full max-w-[520px] max-h-[90vh] bg-color-background-white rounded-2xl shadow-2xl flex flex-col justify-start items-start overflow-hidden font-['Manrope']"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="self-stretch px-6 py-4 border-b border-color-border-subtle inline-flex justify-between items-center flex-shrink-0">
          <div className="inline-flex flex-col justify-start items-start">
            <div className="justify-start text-color-text-primary text-base font-bold font-['Manrope'] leading-6">
              Edit Vehicle
            </div>
          </div>
          <button
            type="button"
            onClick={closeEditVehicleModal}
            className="size-8 rounded-lg flex justify-center items-center text-gray-500 hover:text-gray-800 hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* Form Body */}
        <form
          onSubmit={handleSubmit}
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
                <div className="justify-start text-color-input-placeholder text-xs font-semibold font-['Manrope'] uppercase leading-4 tracking-wide">
                  Fleet Number Plate
                </div>
                <input
                  type="text"
                  required
                  value={fleetNumber}
                  onChange={(e) => setFleetNumber(e.target.value)}
                  className="self-stretch h-10 px-3 py-2.5 bg-stone-100 rounded-lg outline outline-1 outline-offset-[-1px] outline-color-border-subtle text-xs text-color-text-primary font-normal font-['Manrope'] focus:outline-none"
                />
              </div>

              <div className="self-stretch flex flex-col justify-start items-start gap-1">
                <div className="justify-start text-color-input-placeholder text-xs font-semibold font-['Manrope'] uppercase leading-4 tracking-wide">
                  Vehicle Name <span className="text-red-500">*</span>
                </div>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => {
                    const newName = e.target.value;
                    setName(newName);
                    if (!isSlugManual) {
                      setSlug(slugify(newName));
                    }
                    if (submitError) setSubmitError(null);
                  }}
                  className="self-stretch h-10 px-3 py-2.5 bg-stone-100 rounded-lg outline outline-1 outline-offset-[-1px] outline-color-border-subtle text-xs text-color-text-primary font-normal font-['Manrope'] focus:outline-none focus:ring-1 focus:ring-amber-500"
                />
              </div>

              {/* SEO URL Slug */}
              <div className="self-stretch flex flex-col justify-start items-start gap-1">
                <div className="self-stretch flex justify-between items-center">
                  <div className="justify-start text-color-input-placeholder text-xs font-semibold font-['Manrope'] uppercase leading-4 tracking-wide flex items-center gap-1.5">
                    <span>SEO URL Slug</span>
                    <span className="text-red-500">*</span>
                    <span className="text-[10px] lowercase text-slate-400 font-normal hidden sm:inline">(landing page url)</span>
                  </div>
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
                    required
                    value={slug}
                    onChange={(e) => {
                      setSlug(sanitizeSlugInput(e.target.value));
                      setIsSlugManual(true);
                      if (submitError) setSubmitError(null);
                    }}
                    placeholder="6-seater-maxi-cab"
                    className="self-stretch w-full h-10 pl-16 pr-3 py-2.5 bg-stone-100 rounded-lg outline outline-1 outline-offset-[-1px] outline-color-border-subtle text-xs font-mono text-color-text-primary font-normal focus:outline-none focus:ring-1 focus:ring-amber-500"
                  />
                </div>

                {/* Live SEO URL Preview Badge */}
                <div className="self-stretch mt-0.5 px-2.5 py-1.5 bg-amber-50/90 border border-amber-200/70 rounded-lg flex items-center gap-1.5 text-[11px] text-amber-950 font-mono overflow-hidden shadow-xs">
                  <Globe className="size-3.5 text-amber-600 flex-shrink-0" />
                  <span className="text-amber-800/80 select-none truncate">
                    singaporemaxicabs.com.sg/fleets/<strong className="text-amber-950 font-bold">{slug || "..."}</strong>
                  </span>
                </div>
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
                  <div className="justify-start text-color-input-placeholder text-xs font-semibold font-['Manrope'] uppercase leading-4 tracking-wide">
                    Vehicle Description <span className="text-red-500">*</span>
                  </div>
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
                  placeholder="Enter vehicle description... (max 300 words)"
                  rows={3}
                  className={`self-stretch p-3 rounded-lg outline outline-1 outline-offset-[-1px] text-xs text-color-text-primary font-normal font-['Manrope'] focus:outline-none resize-none leading-relaxed transition-all ${
                    wordCount > 300
                      ? "bg-red-50/50 outline-red-400 focus:ring-1 focus:ring-red-400"
                      : wordCount === 300
                      ? "bg-amber-50/20 outline-amber-400 focus:ring-1 focus:ring-amber-500"
                      : "bg-stone-100 outline-color-border-subtle focus:ring-1 focus:ring-amber-500"
                  }`}
                />
                {wordCount > 300 && (
                  <p className="text-red-600 text-[11px] font-medium flex items-center gap-1 mt-0.5 animate-in fade-in">
                    <AlertCircle className="size-3 flex-shrink-0" />
                    <span>Vehicle description cannot exceed 300 words (currently {wordCount} words).</span>
                  </p>
                )}
                {wordCount === 300 && (
                  <p className="text-amber-700 text-[11px] font-medium flex items-center gap-1 mt-0.5 animate-in fade-in">
                    <AlertCircle className="size-3 flex-shrink-0" />
                    <span>300 words limit reached. Additional words will not be accepted.</span>
                  </p>
                )}
              </div>

              {/* Vehicle Photo Management */}
              <div className="self-stretch flex flex-col justify-start items-start gap-2 pt-1">
                <div className="self-stretch flex justify-between items-center">
                  <div className="justify-start text-color-input-placeholder text-xs font-semibold font-['Manrope'] uppercase leading-4 tracking-wide">
                    Vehicle Photo <span className="text-red-500">*</span>
                  </div>
                  {existingImages.length > 0 && (
                    <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                      {existingImages.length} Photo{existingImages.length > 1 ? "s" : ""} Uploaded
                    </span>
                  )}
                </div>

                {/* Photo Counter & Combined Storage */}
                <div className="self-stretch flex items-center justify-between text-[11px] font-semibold text-slate-500">
                  <span>
                    {totalImagesCount} / {MAX_IMAGES} images
                  </span>
                  <span
                    className={
                      totalCombinedBytes >= MAX_TOTAL_BYTES ? "text-amber-600" : ""
                    }
                  >
                    {isLoadingImageSizes
                      ? "Calculating storage..."
                      : `Total: ${(totalCombinedBytes / (1024 * 1024)).toFixed(2)} / 5.00 MB`}
                  </span>
                </div>

                {/* Preview Box */}
                <div className="self-stretch min-h-36 bg-slate-900 rounded-xl overflow-hidden relative border border-slate-200 flex items-center justify-center p-2">
                  {existingImages.length > 0 || imagePreviewUrls.length > 0 ? (
                    <div className="w-full grid grid-cols-3 gap-2">
                      {existingImages.map((url, idx) => (
                        <div
                          key={`existing-${idx}`}
                          className="relative h-24 rounded-lg overflow-hidden border border-white/15 bg-slate-800"
                        >
                          <img
                            src={url}
                            alt={`Vehicle Photo ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute top-1 left-1 bg-emerald-500 text-slate-950 font-bold text-[9px] px-1.5 py-0.5 rounded shadow">
                            Saved
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveExistingImage(idx)}
                            title="Remove saved photo"
                            className="absolute top-1 right-1 size-5 rounded-full bg-slate-950/80 text-white hover:bg-red-600 flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <X className="size-3" />
                          </button>
                          {existingImageSizes[url] !== undefined && (
                            <div className="absolute bottom-1 left-1 right-1 bg-slate-950/75 text-white text-[9px] px-1.5 py-0.5 rounded truncate">
                              {(existingImageSizes[url] / (1024 * 1024)).toFixed(2)} MB
                            </div>
                          )}
                        </div>
                      ))}
                      {imagePreviewUrls.map((url, idx) => (
                        <div
                          key={`pending-${idx}`}
                          className="relative h-24 rounded-lg overflow-hidden border border-amber-400/60 bg-slate-800"
                        >
                          <img
                            src={url}
                            alt={`Pending Photo ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute top-1 left-1 bg-amber-500 text-slate-950 font-bold text-[9px] px-1.5 py-0.5 rounded shadow">
                            New
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveSelectedImage(idx)}
                            title="Remove selected photo"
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
                    <div className="flex flex-col items-center justify-center text-slate-400 p-4 text-center">
                      <svg className="size-8 text-amber-400/80 mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      <span className="text-xs font-medium text-slate-300">No photos uploaded</span>
                      <span className="text-[10px] text-slate-500">PNG, JPG, WEBP · up to 5 photos, 5 MB total</span>
                    </div>
                  )}
                </div>

                {/* File actions */}
                <div className="self-stretch flex items-center gap-2">
                  <input
                    type="file"
                    multiple
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    accept="image/png, image/jpeg, image/webp"
                    className="hidden"
                  />

                  <button
                    type="button"
                    disabled={totalImagesCount >= MAX_IMAGES || totalCombinedBytes >= MAX_TOTAL_BYTES}
                    onClick={() => fileInputRef.current?.click()}
                    className="flex-1 h-9 px-3 bg-stone-100 hover:bg-stone-200 disabled:opacity-50 disabled:cursor-not-allowed text-slate-700 text-xs font-semibold rounded-lg border border-stone-300 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <svg className="size-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                    </svg>
                    {totalImagesCount >= MAX_IMAGES
                      ? "Max 5 Images Reached"
                      : totalCombinedBytes >= MAX_TOTAL_BYTES
                      ? "5 MB Limit Reached"
                      : `Add Photos (${MAX_IMAGES - totalImagesCount} left)`}
                  </button>

                  {needsImageSync && (
                    <button
                      type="button"
                      disabled={isUploadingImage}
                      onClick={handleUploadImageNow}
                      className={`h-9 px-3 text-xs font-semibold rounded-lg transition-opacity flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 ${
                        shouldDeleteAllPhotos
                          ? "bg-red-600 hover:bg-red-700 text-white"
                          : "bg-color-background-brand hover:opacity-90 text-color-text-inverse"
                      }`}
                    >
                      {isUploadingImage
                        ? "Syncing..."
                        : shouldDeleteAllPhotos
                        ? "Confirm Remove All Photos"
                        : selectedFiles.length > 0
                        ? `Upload Now (${selectedFiles.length})`
                        : "Save Photo Changes"}
                    </button>
                  )}

                  {existingImages.length > 0 && selectedFiles.length === 0 && (
                    <button
                      type="button"
                      disabled={isDeletingImage}
                      onClick={handleDeleteImageNow}
                      className="h-9 px-3 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                      title="Delete uploaded photos"
                    >
                      <svg className="size-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                      {isDeletingImage ? "Deleting..." : "Delete Photos"}
                    </button>
                  )}
                </div>

                {imageMessage && (
                  <div
                    className={`self-stretch text-xs px-3 py-1.5 rounded-lg ${
                      imageMessage.type === "success"
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : "bg-red-50 text-red-700 border border-red-200"
                    }`}
                  >
                    {imageMessage.text}
                  </div>
                )}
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
                <div className="justify-start text-color-input-placeholder text-xs font-semibold font-['Manrope'] uppercase leading-4 tracking-wide">
                  Driver Full Name
                </div>
                <input
                  type="text"
                  value={driverName}
                  onChange={(e) => setDriverName(e.target.value)}
                  placeholder="e.g. Ahmad Rizal"
                  className="self-stretch h-10 px-3 py-2.5 bg-stone-100 rounded-lg outline outline-1 outline-offset-[-1px] outline-color-border-subtle text-xs text-color-text-primary font-normal font-['Manrope'] focus:outline-none focus:ring-1 focus:ring-amber-500"
                />
              </div>

              <div className="self-stretch flex flex-col justify-start items-start gap-1">
                <div className="justify-start text-color-input-placeholder text-xs font-semibold font-['Manrope'] uppercase leading-4 tracking-wide">
                  Driver Phone
                </div>
                <PhoneNumberInput
                  value={driverPhone}
                  onChange={setDriverPhone}
                  placeholder="9101 1234"
                />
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
                <div className="justify-start text-color-input-placeholder text-xs font-semibold font-['Manrope'] uppercase leading-4 tracking-wide">
                  Max Passengers
                </div>
                <NumericInput
                  min={1}
                  max={100}
                  value={paxCapacity}
                  onChange={setPaxCapacity}
                  className="self-stretch h-10 px-3 py-2.5 bg-stone-100 rounded-lg outline outline-1 outline-offset-[-1px] outline-color-border-subtle text-xs text-color-text-primary font-normal font-['Manrope'] focus:outline-none"
                />
              </div>

              <div className="flex flex-col justify-start items-start gap-1">
                <div className="justify-start text-color-input-placeholder text-xs font-semibold font-['Manrope'] uppercase leading-4 tracking-wide">
                  Max Luggage
                </div>
                <NumericInput
                  min={0}
                  max={100}
                  value={luggageCapacity}
                  onChange={setLuggageCapacity}
                  className="self-stretch h-10 px-3 py-2.5 bg-stone-100 rounded-lg outline outline-1 outline-offset-[-1px] outline-color-border-subtle text-xs text-color-text-primary font-normal font-['Manrope'] focus:outline-none"
                />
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
                <div className="justify-start text-color-input-placeholder text-xs font-semibold font-['Manrope'] uppercase leading-4 tracking-wide">
                  Base Fare ($) <span className="text-red-500">*</span>
                </div>
                <NumericInput
                  min={0}
                  value={baseFare}
                  onChange={setBaseFare}
                  className="self-stretch h-10 px-3 py-2.5 bg-stone-100 rounded-lg outline outline-1 outline-offset-[-1px] outline-color-border-subtle text-xs text-color-text-primary font-normal font-['Manrope'] focus:outline-none"
                />
              </div>

              <div className="flex flex-col justify-start items-start gap-1">
                <div className="justify-start text-color-input-placeholder text-xs font-semibold font-['Manrope'] uppercase leading-4 tracking-wide">
                  Arrival Driveway Pickup ($) <span className="text-red-500">*</span>
                </div>
                <NumericInput
                  min={0}
                  value={arrivalDriveway}
                  onChange={setArrivalDriveway}
                  className="self-stretch h-10 px-3 py-2.5 bg-stone-100 rounded-lg outline outline-1 outline-offset-[-1px] outline-color-border-subtle text-xs text-color-text-primary font-normal font-['Manrope'] focus:outline-none"
                />
              </div>

              <div className="flex flex-col justify-start items-start gap-1">
                <div className="justify-start text-color-input-placeholder text-xs font-semibold font-['Manrope'] uppercase leading-4 tracking-wide">
                  1-Hour Charter ($)
                </div>
                <NumericInput
                  min={1}
                  value={hourlyRate}
                  onChange={(val) => {
                    setHourlyRate(val);
                    setCharter3h(val * 3);
                    setCharter8h(val * 8);
                    if (submitError) setSubmitError(null);
                  }}
                  className="self-stretch h-10 px-3 py-2.5 bg-stone-100 rounded-lg outline outline-1 outline-offset-[-1px] outline-color-border-subtle text-xs text-color-text-primary font-normal font-['Manrope'] focus:outline-none"
                />
              </div>

              <div className="flex flex-col justify-start items-start gap-1">
                <div className="flex items-center justify-between w-full">
                  <div className="justify-start text-color-input-placeholder text-xs font-semibold font-['Manrope'] uppercase leading-4 tracking-wide">
                    3-Hour Charter ($)
                  </div>
                  <span className="text-[10px] text-stone-400 font-medium">Auto (1hr × 3)</span>
                </div>
                <div
                  title="Auto-calculated from 1-Hour Charter (× 3)"
                  className="self-stretch h-10 px-3 py-2.5 rounded-lg bg-stone-200/60 outline outline-1 outline-offset-[-1px] outline-stone-300 flex items-center cursor-not-allowed select-none opacity-80"
                >
                  <NumericInput
                    disabled
                    value={charter3h}
                    onChange={() => {}}
                    className="w-full text-xs text-stone-600 font-medium font-['Manrope'] bg-transparent outline-none cursor-not-allowed select-none"
                    title="Auto-calculated from 1-Hour Charter (× 3)"
                  />
                </div>
              </div>

              <div className="flex flex-col justify-start items-start gap-1">
                <div className="flex items-center justify-between w-full">
                  <div className="justify-start text-color-input-placeholder text-xs font-semibold font-['Manrope'] uppercase leading-4 tracking-wide">
                    8-Hour Charter ($)
                  </div>
                  <span className="text-[10px] text-stone-400 font-medium">Auto (1hr × 8)</span>
                </div>
                <div
                  title="Auto-calculated from 1-Hour Charter (× 8)"
                  className="self-stretch h-10 px-3 py-2.5 rounded-lg bg-stone-200/60 outline outline-1 outline-offset-[-1px] outline-stone-300 flex items-center cursor-not-allowed select-none opacity-80"
                >
                  <NumericInput
                    disabled
                    value={charter8h}
                    onChange={() => {}}
                    className="w-full text-xs text-stone-600 font-medium font-['Manrope'] bg-transparent outline-none cursor-not-allowed select-none"
                    title="Auto-calculated from 1-Hour Charter (× 8)"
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
          <div className="self-stretch pt-2 border-t border-color-border-subtle inline-flex justify-start items-center gap-3">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={async () => {
                if (
                  editingVehicle &&
                  window.confirm(
                    `Are you sure you want to permanently delete "${editingVehicle.name}"?`
                  )
                ) {
                  setIsSubmitting(true);
                  setSubmitError(null);
                  const res = await deleteVehicle(editingVehicle.id);
                  setIsSubmitting(false);
                  if (res.success) {
                    closeEditVehicleModal();
                  } else {
                    setSubmitError(res.error || "Failed to delete vehicle.");
                  }
                }
              }}
              title="Delete this vehicle"
              className="h-11 px-3.5 rounded-lg outline outline-1 outline-offset-[-1px] outline-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 flex items-center gap-1.5 text-xs font-semibold font-['Manrope'] transition-colors cursor-pointer"
            >
              <Trash2 className="size-4" />
              <span>Delete</span>
            </button>
            <button
              type="button"
              onClick={closeEditVehicleModal}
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
              {isSubmitting ? "Saving Changes..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
