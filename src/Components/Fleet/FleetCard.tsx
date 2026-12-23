"use client";

import React, { useState, useMemo, useEffect } from "react";
import { Vehicle } from "@/types/fleet";
import { useFleet } from "@/context/FleetContext";
import { Pencil, Trash2, Globe, ChevronLeft, ChevronRight } from "lucide-react";
import { WhatsAppIcon } from "@/Shared/Icons";
import { slugify } from "@/lib/slug";

interface FleetCardProps {
  vehicle: Vehicle;
}

export default function FleetCard({ vehicle }: FleetCardProps) {
  const { openEditVehicleModal, toggleVehicleStatus, deleteVehicle } = useFleet();
  const [activeSlide, setActiveSlide] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);

  const images = useMemo(() => {
    if (vehicle.images && vehicle.images.length > 0) return vehicle.images;
    return vehicle.imageUrl ? [vehicle.imageUrl] : [];
  }, [vehicle.images, vehicle.imageUrl]);

  useEffect(() => {
    if (activeSlide >= images.length) {
      setActiveSlide(0);
    }
  }, [images.length, activeSlide]);

  const currentImage = images[activeSlide];

  const driverInitials = vehicle.driverName?.trim()
    ? vehicle.driverName
        .trim()
        .split(/\s+/)
        .map((n) => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "NA";

  const openWhatsApp = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!vehicle.driverPhone?.trim()) return;
    window.open(
      `https://wa.me/${vehicle.driverPhone.replace(/[^0-9]/g, "")}`,
      "_blank"
    );
  };

  const charter3h = (vehicle.hourlyRate || 60) * 3;
  const charter8h =
    vehicle.prices?.hourly?.eightHourAmount ?? ((vehicle.hourlyRate || 60) * 8);

  return (
    <div className="bg-color-background-white rounded-xl outline outline-1 outline-offset-[-1px] outline-color-border-subtle flex flex-col justify-start items-start overflow-hidden font-['Manrope']">
      {/* Top Banner Image Carousel */}
      <div className="self-stretch h-40 relative bg-slate-900 overflow-hidden flex items-center justify-center group">
        {currentImage ? (
          <img
            src={currentImage}
            alt={`${vehicle.name} photo ${activeSlide + 1}`}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            onError={(e) => {
              (e.currentTarget as HTMLElement).style.display = "none";
              const fallback = e.currentTarget.parentElement?.querySelector(".img-fallback");
              if (fallback) (fallback as HTMLElement).style.display = "flex";
            }}
          />
        ) : null}

        {/* Fallback silhouette if no image or error */}
        <div
          className={`img-fallback w-full h-full ${
            currentImage ? "hidden" : "flex"
          } flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-950 p-4 text-center`}
        >
          <div className="size-12 rounded-full bg-slate-800/80 flex items-center justify-center mb-1 text-slate-400">
            <svg
              className="size-6 text-amber-400/80"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M8 17h8M8 17a2 2 0 11-4 0 2 2 0 014 0zm8 0a2 2 0 104 0 2 2 0 00-4 0zM3 13h18M5 17h14a2 2 0 002-2V9a2 2 0 00-2-2h-3l-2-3H10L8 7H5a2 2 0 00-2 2v6a2 2 0 002 2z"
              />
            </svg>
          </div>
          <span className="text-[11px] text-slate-400 font-medium tracking-wide">
            No Photo Uploaded
          </span>
        </div>

        {/* Carousel Prev / Next & Indicators */}
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveSlide((prev) => (prev - 1 + images.length) % images.length);
              }}
              aria-label="Previous photo"
              className="absolute left-2 top-1/2 -translate-y-1/2 z-20 size-7 rounded-full bg-slate-950/70 hover:bg-slate-950/90 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer border border-white/15"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveSlide((prev) => (prev + 1) % images.length);
              }}
              aria-label="Next photo"
              className="absolute right-2 top-1/2 -translate-y-1/2 z-20 size-7 rounded-full bg-slate-950/70 hover:bg-slate-950/90 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer border border-white/15"
            >
              <ChevronRight className="size-4" />
            </button>

            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1 bg-slate-950/55 backdrop-blur-sm px-2 py-1 rounded-full">
              {images.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveSlide(idx);
                  }}
                  aria-label={`View photo ${idx + 1}`}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    idx === activeSlide
                      ? "w-3.5 bg-amber-400"
                      : "w-1.5 bg-white/50 hover:bg-white/80"
                  }`}
                />
              ))}
            </div>

            <div className="absolute bottom-2 right-2 z-20 px-1.5 py-0.5 rounded bg-slate-950/70 text-white text-[10px] font-semibold border border-white/10 pointer-events-none">
              {activeSlide + 1} / {images.length}
            </div>
          </>
        )}

        {/* Gradient vignette */}
        <div className="w-full h-full left-0 top-0 absolute bg-gradient-to-t from-slate-950/80 via-transparent to-slate-950/40 pointer-events-none" />

        <div className="w-full px-3 py-2.5 left-0 top-0 absolute inline-flex justify-between items-start z-10 pointer-events-none">
          <div className="px-2 py-0.5 bg-slate-900/80 backdrop-blur-sm rounded-md inline-flex flex-col justify-start items-start border border-white/10">
            <div className="justify-start text-color-text-inverse text-xs font-bold font-['Manrope'] leading-4 tracking-wide">
              {vehicle.fleetNumber || "SMC-001"}
            </div>
          </div>
          <div
            className={`px-2 py-0.5 rounded-full outline outline-1 outline-offset-[-1px] backdrop-blur-sm inline-flex flex-col justify-start items-start ${
              vehicle.status === "active"
                ? "bg-green-500/20 outline-green-400/30 text-green-300"
                : "bg-stone-500/20 outline-stone-400/30 text-stone-300"
            }`}
          >
            <div className="justify-start text-[10px] font-semibold font-['Manrope'] leading-4">
              {vehicle.status === "active" ? "Active" : "Inactive"}
            </div>
          </div>
        </div>
      </div>

      {/* Card Content Body */}
      <div className="self-stretch flex-1 p-4 flex flex-col justify-start items-start gap-3">
        {/* Title & Description */}
        <div className="self-stretch flex flex-col justify-start items-start">
          <div className="self-stretch flex flex-col justify-start items-start">
            <div className="justify-start text-color-text-primary text-base font-bold font-['Manrope'] leading-6 truncate">
              {vehicle.name}
            </div>
          </div>
          {vehicle.description && (
            <div className="self-stretch pt-1">
              <p className="text-[11px] text-slate-600 font-normal leading-relaxed line-clamp-2" title={vehicle.description}>
                {vehicle.description}
              </p>
            </div>
          )}
        </div>

        {/* SEO Landing Page URL */}
        <div className="self-stretch flex items-center justify-between gap-1.5 px-2.5 py-1.5 bg-amber-50/60 rounded-lg border border-amber-200/50 text-[11px] font-mono text-amber-900 shadow-xs">
          <div className="flex items-center gap-1.5 min-w-0">
            <Globe className="size-3 text-amber-600 flex-shrink-0" />
            <span className="text-amber-800/70 font-sans text-[10px] uppercase font-bold tracking-wider">SEO:</span>
            <span className="font-semibold text-amber-950 truncate">
              /fleets/{vehicle.slug || slugify(vehicle.name)}
            </span>
          </div>
        </div>

        {/* Assigned Driver Row */}
        <div className="self-stretch px-3 py-2 bg-color-background-selected rounded-lg inline-flex justify-between items-center gap-2">
          <div className="size-7 bg-color-background-brand rounded-full flex justify-center items-center flex-shrink-0">
            <div className="justify-start text-color-text-inverse text-[9px] font-bold font-['Manrope'] leading-3">
              {driverInitials}
            </div>
          </div>
          <div className="flex-1 min-w-0 inline-flex flex-col justify-start items-start">
            <div className="self-stretch h-4 flex flex-col justify-start items-start overflow-hidden">
              <div
                className={`justify-start text-xs font-semibold font-['Manrope'] leading-4 truncate ${
                  vehicle.driverName?.trim()
                    ? "text-color-text-primary"
                    : "text-stone-400 italic font-medium"
                }`}
              >
                {vehicle.driverName?.trim() || "No Driver Assigned"}
              </div>
            </div>
            <div className="self-stretch flex flex-col justify-start items-start">
              <div className="justify-start text-color-input-placeholder text-xs font-normal font-['Manrope'] leading-4 truncate">
                {vehicle.driverPhone?.trim() || "Assign in Edit Vehicle"}
              </div>
            </div>
          </div>
          {vehicle.driverPhone?.trim() && (
            <button
              type="button"
              onClick={openWhatsApp}
              className="size-7 bg-color-status-success rounded-md flex justify-center items-center flex-shrink-0 cursor-pointer hover:opacity-90 transition-opacity text-white"
              title="Chat on WhatsApp"
            >
              <WhatsAppIcon className="size-4 text-white" />
            </button>
          )}
        </div>

        {/* 6 Specs Rows */}
        <div className="self-stretch grid grid-cols-2 gap-1.5">
          <div className="px-2.5 py-1.5 bg-stone-100 rounded-lg inline-flex justify-between items-center">
            <div className="justify-start text-color-input-placeholder text-xs font-normal font-['Manrope'] leading-4">
              Capacity
            </div>
            <div className="justify-start text-orange-400 text-xs font-semibold font-['Manrope'] leading-4">
              {vehicle.paxCapacity} pax
            </div>
          </div>

          <div className="px-2.5 py-1.5 bg-stone-100 rounded-lg inline-flex justify-between items-center">
            <div className="justify-start text-color-input-placeholder text-xs font-normal font-['Manrope'] leading-4">
              Luggage
            </div>
            <div className="justify-start text-orange-400 text-xs font-semibold font-['Manrope'] leading-4">
              {vehicle.luggageCapacity} bags
            </div>
          </div>

          <div className="px-2.5 py-1.5 bg-stone-100 rounded-lg inline-flex justify-between items-center">
            <div className="justify-start text-color-input-placeholder text-xs font-normal font-['Manrope'] leading-4">
              Base Fare
            </div>
            <div className="justify-start text-orange-400 text-xs font-semibold font-['Manrope'] leading-4">
              ${vehicle.baseRate}
            </div>
          </div>

          <div className="px-2.5 py-1.5 bg-stone-100 rounded-lg inline-flex justify-between items-center">
            <div className="justify-start text-color-input-placeholder text-xs font-normal font-['Manrope'] leading-4">
              Arrival Driveway Pickup
            </div>
            <div className="justify-start text-orange-400 text-xs font-semibold font-['Manrope'] leading-4">
              ${vehicle.prices?.arrival?.amount || vehicle.arrivalDriveway || vehicle.meetAndGreet || vehicle.baseRate + 10}
            </div>
          </div>

          <div className="px-2.5 py-1.5 bg-stone-100 rounded-lg inline-flex justify-between items-center">
            <div className="justify-start text-color-input-placeholder text-xs font-normal font-['Manrope'] leading-4">
              3h Charter
            </div>
            <div className="justify-start text-orange-400 text-xs font-semibold font-['Manrope'] leading-4">
              ${charter3h}
            </div>
          </div>

          <div className="px-2.5 py-1.5 bg-stone-100 rounded-lg inline-flex justify-between items-center">
            <div className="justify-start text-color-input-placeholder text-xs font-normal font-['Manrope'] leading-4">
              8h Charter
            </div>
            <div className="justify-start text-orange-400 text-xs font-semibold font-['Manrope'] leading-4">
              ${charter8h}
            </div>
          </div>
        </div>

        {/* Bottom Actions */}
        <div className="self-stretch pt-1 inline-flex justify-start items-center gap-2">
          <button
            type="button"
            onClick={() => openEditVehicleModal(vehicle)}
            className="flex-1 py-2 bg-color-background-brand rounded-lg flex justify-center items-center gap-1.5 hover:opacity-90 transition-opacity cursor-pointer"
          >
            <Pencil className="size-3.5 text-color-text-inverse" />
            <div className="text-center justify-start text-color-text-inverse text-xs font-semibold font-['Manrope'] leading-4">
              Edit
            </div>
          </button>

          <button
            type="button"
            onClick={() => toggleVehicleStatus(vehicle.id)}
            className={`px-3.5 py-2 rounded-lg outline outline-1 outline-offset-[-1px] flex justify-center items-center gap-1.5 transition-colors cursor-pointer ${
              vehicle.status === "active"
                ? "outline-red-200 text-red-600 hover:bg-red-50"
                : "outline-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-bold"
            }`}
          >
            <div className="text-center justify-start text-xs font-semibold font-['Manrope'] leading-4">
              {vehicle.status === "active" ? "Deactivate" : "Activate"}
            </div>
          </button>

          <button
            type="button"
            disabled={isDeleting}
            onClick={async () => {
              if (
                window.confirm(
                  `Are you sure you want to permanently delete "${vehicle.name}"?`
                )
              ) {
                setIsDeleting(true);
                const res = await deleteVehicle(vehicle.id);
                setIsDeleting(false);
                if (!res.success) {
                  window.alert(res.error || "Failed to delete vehicle.");
                }
              }
            }}
            title="Delete Vehicle"
            className="p-2 rounded-lg outline outline-1 outline-offset-[-1px] outline-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 hover:outline-red-300 transition-colors cursor-pointer flex justify-center items-center disabled:opacity-50"
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
