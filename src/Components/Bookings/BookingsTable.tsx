"use client";

import React, { useState, useMemo, useRef, useEffect } from "react";
import { useBookings } from "@/context/BookingContext";
import { Booking, BookingStatus } from "@/types/booking";
import {
  Globe,
  PhoneCall,
  Mail,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Trash2,
  CheckCircle2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  X,
  Loader2,
  Check,
} from "lucide-react";
import { WhatsAppIcon } from "@/Shared/Icons";

type SortField = "ref" | "contact" | "route" | "date" | "source" | "status" | "fare";
type SortOrder = "asc" | "desc";

const BULK_STATUS_OPTIONS: { value: BookingStatus; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "in_progress", label: "In-progress" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

export default function BookingsTable() {
  const {
    bookings,
    filteredBookings,
    activeBookingId,
    openBookingDetails,
    isLoading,
    page,
    pageSize,
    totalBookings,
    totalPages,
    hasNextPage,
    setPage,
    selectedBookingIds,
    toggleBookingSelection,
    selectBookings,
    clearBookingSelection,
    isBulkProcessing,
    bulkChangeBookingStatus,
    bulkDeleteBookings,
  } = useBookings();

  const [sortField, setSortField] = useState<SortField>("date");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");
  const [bulkStatus, setBulkStatus] = useState<BookingStatus>("confirmed");
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [bulkNotice, setBulkNotice] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const selectAllCheckboxRef = useRef<HTMLInputElement>(null);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortOrder("asc");
    }
  };

  const sortedBookings = useMemo(() => {
    return [...filteredBookings].sort((a, b) => {
      let comparison = 0;
      switch (sortField) {
        case "ref": {
          const refA = (a.refNumber || "").toLowerCase();
          const refB = (b.refNumber || "").toLowerCase();
          comparison = refA.localeCompare(refB, undefined, { numeric: true });
          if (comparison === 0) {
            comparison = (a.customerName || "").localeCompare(b.customerName || "");
          }
          break;
        }
        case "contact": {
          const phoneA = (a.phone || "").toLowerCase();
          const phoneB = (b.phone || "").toLowerCase();
          comparison = phoneA.localeCompare(phoneB);
          if (comparison === 0) {
            comparison = (a.email || "").localeCompare(b.email || "");
          }
          break;
        }
        case "route": {
          const routeA = `${a.pickupLocation || ""} ${a.dropoffLocation || ""}`.toLowerCase();
          const routeB = `${b.pickupLocation || ""} ${b.dropoffLocation || ""}`.toLowerCase();
          comparison = routeA.localeCompare(routeB);
          break;
        }
        case "date": {
          const dateStrA = `${a.pickupDate || ""} ${a.pickupTime || ""}`.trim();
          const dateStrB = `${b.pickupDate || ""} ${b.pickupTime || ""}`.trim();
          comparison = dateStrA.localeCompare(dateStrB);
          break;
        }
        case "source": {
          comparison = (a.channel || "").localeCompare(b.channel || "");
          break;
        }
        case "status": {
          comparison = (a.status || "").localeCompare(b.status || "");
          break;
        }
        case "fare": {
          const fareA =
            typeof a.fare === "number"
              ? a.fare
              : parseFloat(String(a.fare).replace(/[^0-9.-]/g, "")) || 0;
          const fareB =
            typeof b.fare === "number"
              ? b.fare
              : parseFloat(String(b.fare).replace(/[^0-9.-]/g, "")) || 0;
          comparison = fareA - fareB;
          break;
        }
      }
      return sortOrder === "asc" ? comparison : -comparison;
    });
  }, [filteredBookings, sortField, sortOrder]);

  const visibleIds = useMemo(
    () => sortedBookings.map((b) => b.id),
    [sortedBookings]
  );

  const selectedVisibleCount = useMemo(
    () => visibleIds.filter((id) => selectedBookingIds.includes(id)).length,
    [visibleIds, selectedBookingIds]
  );

  const allVisibleSelected =
    visibleIds.length > 0 && selectedVisibleCount === visibleIds.length;
  const someVisibleSelected =
    selectedVisibleCount > 0 && selectedVisibleCount < visibleIds.length;

  useEffect(() => {
    if (selectAllCheckboxRef.current) {
      selectAllCheckboxRef.current.indeterminate = someVisibleSelected;
    }
  }, [someVisibleSelected]);

  const handleToggleSelectAll = () => {
    if (allVisibleSelected) {
      const remaining = selectedBookingIds.filter(
        (id) => !visibleIds.includes(id)
      );
      selectBookings(remaining);
    } else {
      const merged = Array.from(new Set([...selectedBookingIds, ...visibleIds]));
      selectBookings(merged);
    }
  };

  const handleApplyBulkStatus = async () => {
    if (selectedBookingIds.length === 0) return;
    setBulkNotice(null);
    const count = selectedBookingIds.length;
    const label =
      BULK_STATUS_OPTIONS.find((s) => s.value === bulkStatus)?.label || bulkStatus;
    const res = await bulkChangeBookingStatus(selectedBookingIds, bulkStatus);
    if (res.success) {
      setBulkNotice({
        type: "success",
        text: `Updated ${count} booking${count === 1 ? "" : "s"} to "${label}".`,
      });
      setTimeout(() => setBulkNotice(null), 4000);
    } else {
      setBulkNotice({
        type: "error",
        text: res.error || "Failed to update booking statuses.",
      });
    }
  };

  const handleConfirmBulkDelete = async () => {
    if (selectedBookingIds.length === 0) return;
    setBulkNotice(null);
    const count = selectedBookingIds.length;
    const res = await bulkDeleteBookings(selectedBookingIds);
    setConfirmDeleteOpen(false);
    if (res.success) {
      setBulkNotice({
        type: "success",
        text: `Deleted ${count} booking${count === 1 ? "" : "s"} permanently.`,
      });
      setTimeout(() => setBulkNotice(null), 4000);
    } else {
      setBulkNotice({
        type: "error",
        text: res.error || "Failed to delete selected bookings.",
      });
    }
  };

  const selectedRefsPreview = useMemo(() => {
    return bookings
      .filter((b) => selectedBookingIds.includes(b.id))
      .map((b) => b.refNumber)
      .slice(0, 5);
  }, [bookings, selectedBookingIds]);

  const paginationItems = useMemo(() => {
    const items: (number | "ellipsis-left" | "ellipsis-right")[] = [];
    const effectiveTotalPages = Math.max(1, totalPages);

    if (effectiveTotalPages <= 7) {
      for (let i = 1; i <= effectiveTotalPages; i++) items.push(i);
      return items;
    }

    items.push(1);
    const start = Math.max(2, page - 1);
    const end = Math.min(effectiveTotalPages - 1, page + 1);

    if (start > 2) items.push("ellipsis-left");
    for (let i = start; i <= end; i++) items.push(i);
    if (end < effectiveTotalPages - 1) items.push("ellipsis-right");
    items.push(effectiveTotalPages);

    return items;
  }, [page, totalPages]);

  const startItemIndex = (page - 1) * pageSize + 1;
  const endItemIndex = (page - 1) * pageSize + bookings.length;

  const renderSortHeader = (label: string, field: SortField, className: string = "") => {
    const isCurrent = sortField === field;
    return (
      <th
        key={field}
        onClick={() => handleSort(field)}
        className={`px-4 py-3 select-none cursor-pointer group transition-colors hover:bg-stone-200/60 ${className}`}
        title={`Sort by ${label} (${isCurrent ? (sortOrder === "asc" ? "Ascending" : "Descending") : "Click to sort"})`}
      >
        <div className="inline-flex items-center gap-1.5 font-semibold">
          <span>{label}</span>
          <span className="flex items-center">
            {isCurrent ? (
              sortOrder === "asc" ? (
                <ArrowUp className="size-3.5 text-orange-500 font-bold" />
              ) : (
                <ArrowDown className="size-3.5 text-orange-500 font-bold" />
              )
            ) : (
              <ArrowUpDown className="size-3 text-stone-400 group-hover:text-stone-600 transition-colors" />
            )}
          </span>
        </div>
      </th>
    );
  };

  const getSourceBadge = (channel: Booking["channel"]) => {
    switch (channel) {
      case "website":
        return {
          bg: "bg-blue-50 outline outline-1 outline-offset-[-1px] outline-blue-200 text-blue-700",
          text: "Website",
          icon: Globe,
        };
      case "whatsapp":
        return {
          bg: "bg-green-50 outline outline-1 outline-offset-[-1px] outline-green-200 text-green-700",
          text: "WhatsApp",
          icon: WhatsAppIcon,
        };
      case "email":
        return {
          bg: "bg-amber-50 outline outline-1 outline-offset-[-1px] outline-amber-200 text-amber-700",
          text: "Email",
          icon: Mail,
        };
      case "phone":
      default:
        return {
          bg: "bg-purple-50 outline outline-1 outline-offset-[-1px] outline-purple-200 text-purple-700",
          text: "Phone Call",
          icon: PhoneCall,
        };
    }
  };

  const getStatusBadge = (status: Booking["status"]) => {
    switch (status) {
      case "confirmed":
        return {
          bg: "bg-blue-50 outline outline-1 outline-offset-[-1px] outline-blue-200 text-blue-700",
          text: "Confirmed",
        };
      case "pending":
        return {
          bg: "bg-amber-50 outline outline-1 outline-offset-[-1px] outline-amber-200 text-amber-700",
          text: "Pending",
        };
      case "in_progress":
        return {
          bg: "bg-purple-50 outline outline-1 outline-offset-[-1px] outline-purple-200 text-purple-700",
          text: "In-progress",
        };
      case "completed":
        return {
          bg: "bg-green-50 outline outline-1 outline-offset-[-1px] outline-green-200 text-green-700",
          text: "Completed",
        };
      case "cancelled":
      default:
        return {
          bg: "bg-stone-100 outline outline-1 outline-offset-[-1px] outline-color-border-subtle text-color-input-placeholder",
          text: "Cancelled",
        };
    }
  };

  const renderPaginationBar = () => {
    if (isLoading || (bookings.length === 0 && page === 1)) return null;
    const canGoPrev = page > 1;
    const canGoNext = hasNextPage || page < totalPages;

    return (
      <div className="w-full px-4 py-3 bg-stone-50/80 border-t border-color-border-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="text-xs text-color-input-placeholder">
          {bookings.length > 0 ? (
            totalBookings !== null ? (
              <>
                Showing{" "}
                <span className="font-semibold text-color-text-primary">
                  {startItemIndex}–{Math.min(endItemIndex, totalBookings)}
                </span>{" "}
                of{" "}
                <span className="font-semibold text-color-text-primary">
                  {totalBookings}
                </span>{" "}
                bookings
              </>
            ) : (
              <>
                Page{" "}
                <span className="font-semibold text-color-text-primary">
                  {page}
                </span>{" "}
                · Showing{" "}
                <span className="font-semibold text-color-text-primary">
                  {bookings.length}
                </span>{" "}
                bookings ({pageSize} per page)
              </>
            )
          ) : (
            <span>No bookings on page {page}</span>
          )}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            disabled={!canGoPrev || isLoading}
            onClick={() => setPage(page - 1)}
            className="h-8 px-2.5 rounded-lg bg-white border border-color-border-subtle text-xs font-semibold text-color-text-primary hover:bg-stone-100 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 transition-colors cursor-pointer"
          >
            <ChevronLeft className="size-3.5" />
            <span>Prev</span>
          </button>

          {paginationItems.map((item) => {
            if (typeof item !== "number") {
              return (
                <span
                  key={item}
                  className="px-1.5 text-xs text-stone-400 select-none"
                >
                  …
                </span>
              );
            }
            const isActive = item === page;
            return (
              <button
                key={item}
                type="button"
                disabled={isLoading}
                onClick={() => setPage(item)}
                className={`min-w-8 h-8 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  isActive
                    ? "bg-color-background-brand text-white shadow-xs"
                    : "bg-white border border-color-border-subtle text-color-text-primary hover:bg-stone-100"
                }`}
              >
                {item}
              </button>
            );
          })}

          <button
            type="button"
            disabled={!canGoNext || isLoading}
            onClick={() => setPage(page + 1)}
            className="h-8 px-2.5 rounded-lg bg-white border border-color-border-subtle text-xs font-semibold text-color-text-primary hover:bg-stone-100 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 transition-colors cursor-pointer"
          >
            <span>Next</span>
            <ChevronRight className="size-3.5" />
          </button>
        </div>
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className="w-full bg-color-background-white rounded-xl outline outline-1 outline-offset-[-1px] outline-color-border-subtle flex flex-col justify-start items-start overflow-hidden font-['Manrope']">
        <div className="w-full overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[800px]">
            <thead>
              <tr className="bg-stone-100 border-b border-color-border-subtle text-color-input-placeholder text-xs font-semibold font-['Manrope'] uppercase tracking-wide">
                <th className="w-11 px-4 py-3">
                  <div className="size-4 rounded bg-stone-200" />
                </th>
                <th className="px-4 py-3">Ref / Customer</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Route</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Fare</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-xs">
              {[...Array(6)].map((_, i) => (
                <tr key={i} className="animate-pulse">
                  <td className="px-4 py-3">
                    <div className="size-4 rounded bg-stone-200" />
                  </td>
                  <td className="px-4 py-3">
                    <div className="h-4 w-28 bg-stone-200 rounded mb-1" />
                    <div className="h-3 w-20 bg-stone-100 rounded" />
                  </td>
                  <td className="px-4 py-3">
                    <div className="h-3.5 w-24 bg-stone-100 rounded mb-1" />
                    <div className="h-3 w-32 bg-stone-100 rounded" />
                  </td>
                  <td className="px-4 py-3 max-w-[200px]">
                    <div className="h-3.5 w-36 bg-stone-100 rounded mb-1" />
                    <div className="h-3 w-32 bg-stone-100 rounded" />
                  </td>
                  <td className="px-4 py-3">
                    <div className="h-3.5 w-20 bg-stone-100 rounded mb-1" />
                    <div className="h-3 w-12 bg-stone-100 rounded" />
                  </td>
                  <td className="px-4 py-3">
                    <div className="h-6 w-20 bg-stone-100 rounded-md" />
                  </td>
                  <td className="px-4 py-3">
                    <div className="h-6 w-16 bg-stone-100 rounded-md" />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="h-4 w-12 bg-stone-200 rounded ml-auto" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col gap-3 font-['Manrope']">
      {/* Inline Feedback Notice */}
      {bulkNotice && (
        <div
          className={`w-full px-4 py-2.5 rounded-xl border flex items-center justify-between gap-3 text-xs font-medium animate-in fade-in ${
            bulkNotice.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-red-50 border-red-200 text-red-700"
          }`}
        >
          <div className="flex items-center gap-2">
            {bulkNotice.type === "success" ? (
              <CheckCircle2 className="size-4 text-emerald-600 flex-shrink-0" />
            ) : (
              <AlertCircle className="size-4 text-red-600 flex-shrink-0" />
            )}
            <span>{bulkNotice.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setBulkNotice(null)}
            className="text-current/70 hover:text-current cursor-pointer"
            aria-label="Dismiss notification"
          >
            <X className="size-3.5" />
          </button>
        </div>
      )}

      {/* Contextual Bulk Action Bar */}
      {selectedBookingIds.length > 0 && (
        <div className="w-full px-4 py-3 bg-color-background-brand text-white rounded-xl shadow-md border border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-3 animate-in fade-in slide-in-from-top-1 duration-150">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="px-2.5 py-1 bg-amber-400 text-slate-950 rounded-lg text-xs font-bold tracking-wide">
              {selectedBookingIds.length} Selected
            </span>
            <span className="text-xs text-white/75">
              {selectedBookingIds.length === 1
                ? "1 booking ready for bulk update"
                : `${selectedBookingIds.length} bookings ready for bulk update`}
            </span>
            <button
              type="button"
              onClick={clearBookingSelection}
              disabled={isBulkProcessing}
              className="text-xs text-amber-300 hover:text-amber-200 underline underline-offset-2 font-medium cursor-pointer disabled:opacity-50"
            >
              Clear selection
            </button>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {/* Change Status Control */}
            <div className="flex items-center gap-2 bg-white/10 border border-white/15 rounded-lg p-1">
              <select
                value={bulkStatus}
                onChange={(e) => setBulkStatus(e.target.value as BookingStatus)}
                disabled={isBulkProcessing}
                aria-label="Select bulk status"
                className="h-8 pl-2.5 pr-6 bg-slate-900 text-white text-xs font-semibold rounded-md border border-white/10 focus:outline-none focus:ring-1 focus:ring-amber-400 cursor-pointer"
              >
                {BULK_STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleApplyBulkStatus}
                disabled={isBulkProcessing}
                className="h-8 px-3 bg-color-background-accent hover:brightness-105 text-slate-950 text-xs font-bold rounded-md flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
              >
                {isBulkProcessing ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Check className="size-3.5" />
                )}
                <span>Update Status</span>
              </button>
            </div>

            {/* Delete Selected Button */}
            <button
              type="button"
              onClick={() => setConfirmDeleteOpen(true)}
              disabled={isBulkProcessing}
              className="h-10 px-3.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 shadow-xs"
            >
              <Trash2 className="size-3.5" />
              <span>Delete ({selectedBookingIds.length})</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Table Card */}
      {filteredBookings.length === 0 ? (
        <div className="w-full bg-color-background-white rounded-xl outline outline-1 outline-offset-[-1px] outline-color-border-subtle overflow-hidden">
          <div className="p-12 text-center flex flex-col items-center justify-center">
            <div className="justify-start text-color-text-primary text-sm font-semibold font-['Manrope']">
              No bookings found
            </div>
            <div className="justify-start text-color-input-placeholder text-xs font-normal font-['Manrope'] mt-1">
              Try adjusting your search criteria or status filter.
            </div>
          </div>
          {renderPaginationBar()}
        </div>
      ) : (
        <div className="w-full bg-color-background-white rounded-xl outline outline-1 outline-offset-[-1px] outline-color-border-subtle flex flex-col justify-start items-start overflow-hidden">
          <div className="w-full overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[800px]">
              <thead>
                <tr className="bg-stone-100 border-b border-color-border-subtle text-color-input-placeholder text-xs font-semibold font-['Manrope'] uppercase tracking-wide">
                  <th
                    className="w-11 px-4 py-3"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <input
                      ref={selectAllCheckboxRef}
                      type="checkbox"
                      checked={allVisibleSelected}
                      onChange={handleToggleSelectAll}
                      aria-label="Select all bookings on this page"
                      className="size-4 rounded border-stone-300 text-slate-900 accent-slate-900 cursor-pointer align-middle"
                    />
                  </th>
                  {renderSortHeader("Ref / Customer", "ref")}
                  {renderSortHeader("Contact", "contact")}
                  {renderSortHeader("Route", "route")}
                  {renderSortHeader("Date", "date")}
                  {renderSortHeader("Source", "source")}
                  {renderSortHeader("Status", "status")}
                  {renderSortHeader("Fare", "fare")}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-xs">
                {sortedBookings.map((booking: Booking) => {
                  const isActiveRow = booking.id === activeBookingId;
                  const isChecked = selectedBookingIds.includes(booking.id);
                  const srcBadge = getSourceBadge(booking.channel);
                  const statBadge = getStatusBadge(booking.status);
                  const Icon = srcBadge.icon;

                  return (
                    <tr
                      key={booking.id}
                      onClick={() => openBookingDetails(booking.id)}
                      className={`cursor-pointer transition-colors ${
                        isChecked
                          ? "bg-amber-50/70 hover:bg-amber-50"
                          : isActiveRow
                          ? "bg-color-background-selected"
                          : "hover:bg-stone-50/80"
                      }`}
                    >
                      {/* Multi-select Checkbox */}
                      <td
                        className="px-4 py-3"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleBookingSelection(booking.id)}
                          aria-label={`Select booking ${booking.refNumber}`}
                          className="size-4 rounded border-stone-300 text-slate-900 accent-slate-900 cursor-pointer align-middle"
                        />
                      </td>

                      {/* Ref / Customer */}
                      <td className="px-4 py-3">
                        <div className="flex flex-col justify-start items-start">
                          <div className="justify-start text-orange-400 text-xs font-semibold font-['Manrope'] leading-4">
                            {booking.refNumber}
                          </div>
                          <div className="justify-start text-color-text-primary text-xs font-medium font-['Manrope'] leading-5 truncate">
                            {booking.customerName}
                          </div>
                        </div>
                      </td>

                      {/* Contact */}
                      <td className="px-4 py-3">
                        <div className="flex flex-col justify-start items-start">
                          <div className="justify-start text-color-text-primary text-xs font-normal font-['Manrope'] leading-4">
                            {booking.phone}
                          </div>
                          <div className="max-w-[160px] 2xl:max-w-xs flex flex-col justify-start items-start overflow-hidden">
                            <div className="justify-start text-color-input-placeholder text-xs font-normal font-['Manrope'] leading-4 truncate">
                              {booking.email}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Route */}
                      <td className="px-4 py-3">
                        <div className="max-w-[220px] 2xl:max-w-md flex flex-col justify-start items-start overflow-hidden">
                          <div className="justify-start text-color-text-primary text-xs font-normal font-['Manrope'] leading-4 truncate">
                            {booking.pickupLocation}
                          </div>
                          <div className="justify-start text-color-input-placeholder text-xs font-normal font-['Manrope'] leading-4 truncate">
                            → {booking.dropoffLocation}
                          </div>
                        </div>
                      </td>

                      {/* Date & Time */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex flex-col justify-start items-start">
                          <div className="justify-start text-color-text-primary text-xs font-normal font-['Manrope'] leading-4">
                            {booking.pickupDate}
                          </div>
                          {booking.pickupTime && (
                            <div className="justify-start text-color-input-placeholder text-xs font-normal font-['Manrope'] leading-4">
                              {booking.pickupTime}
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Source */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div
                          className={`px-2 py-0.5 rounded-full inline-flex justify-start items-center gap-1 ${srcBadge.bg}`}
                        >
                          {Icon && <Icon className="size-2.5 flex-shrink-0" />}
                          <div className="text-[10px] font-semibold font-['Manrope'] leading-4">
                            {srcBadge.text}
                          </div>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div
                          className={`px-2.5 py-0.5 rounded-full inline-flex justify-start items-center ${statBadge.bg}`}
                        >
                          <div className="text-[10px] font-semibold font-['Manrope'] leading-4">
                            {statBadge.text}
                          </div>
                        </div>
                      </td>

                      {/* Fare */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="justify-start text-color-text-primary text-xs font-semibold font-['Manrope'] leading-5">
                          ${booking.fare}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {renderPaginationBar()}
        </div>
      )}

      {/* Bulk Delete Confirmation Modal */}
      {confirmDeleteOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex justify-center items-center p-4 animate-in fade-in duration-150"
          onClick={() => !isBulkProcessing && setConfirmDeleteOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-color-border-subtle overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-red-50 border-b border-red-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="size-8 rounded-lg bg-red-100 text-red-600 flex items-center justify-center">
                  <Trash2 className="size-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-red-950">
                    Delete Selected Bookings
                  </h3>
                  <p className="text-[11px] text-red-700">
                    This action cannot be undone
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={isBulkProcessing}
                onClick={() => setConfirmDeleteOpen(false)}
                className="size-7 rounded-lg flex items-center justify-center text-red-700 hover:bg-red-100 cursor-pointer"
                aria-label="Close confirmation"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="p-5 flex flex-col gap-3 text-xs text-slate-700">
              <p className="leading-relaxed">
                Are you sure you want to permanently delete{" "}
                <strong className="text-slate-900">
                  {selectedBookingIds.length} selected booking
                  {selectedBookingIds.length === 1 ? "" : "s"}
                </strong>
                ? All associated fare snapshots and trip data will be removed.
              </p>

              {selectedRefsPreview.length > 0 && (
                <div className="p-3 bg-stone-50 border border-stone-200 rounded-xl flex flex-wrap gap-1.5">
                  {selectedRefsPreview.map((ref) => (
                    <span
                      key={ref}
                      className="px-2 py-0.5 bg-white border border-stone-200 rounded font-mono text-[11px] font-semibold text-slate-800"
                    >
                      {ref}
                    </span>
                  ))}
                  {selectedBookingIds.length > selectedRefsPreview.length && (
                    <span className="px-2 py-0.5 text-[11px] text-slate-500 font-medium">
                      +{selectedBookingIds.length - selectedRefsPreview.length} more
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="px-5 py-3.5 bg-stone-50 border-t border-color-border-subtle flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={isBulkProcessing}
                onClick={() => setConfirmDeleteOpen(false)}
                className="px-4 py-2 bg-white hover:bg-stone-100 border border-slate-300 text-slate-700 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isBulkProcessing}
                onClick={handleConfirmBulkDelete}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shadow-xs"
              >
                {isBulkProcessing ? (
                  <>
                    <Loader2 className="size-3.5 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="size-3.5" />
                    <span>Delete Permanently</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
