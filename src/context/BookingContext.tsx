"use client";

import React, {
  createContext,
  useContext,
  useState,
  useMemo,
  useEffect,
  useCallback,
  useRef,
} from "react";
import { usePathname } from "next/navigation";
import Cookies from "js-cookie";
import { useAuth } from "@/context/AuthContext";
import { Booking, BookingStatus, BookingChannel } from "@/types/booking";
import {
  getAdminBookings,
  createAdminManualBooking,
  updateAdminBooking,
  deleteBookingApi,
  bulkBookingsAction,
} from "@/lib/api/services";
import { AdminManualBookingPayload, ApiBackendBooking } from "@/types/api";

const BOOKINGS_PAGE_SIZE = 50;

interface BookingStatusCounts {
  all: number;
  pending: number;
  confirmed: number;
  in_progress: number;
  completed: number;
  cancelled: number;
}

interface BookingContextType {
  bookings: Booking[];
  isLoading: boolean;
  page: number;
  pageSize: number;
  totalBookings: number | null;
  totalPages: number;
  hasNextPage: boolean;
  setPage: (page: number) => void;
  refreshBookings: (targetPage?: number) => Promise<void>;
  activeBookingId: string | null;
  activeBooking: Booking | null;
  isNewBookingModalOpen: boolean;
  openNewBookingModal: () => void;
  closeNewBookingModal: () => void;
  openBookingDetails: (id: string) => void;
  closeBookingDetails: () => void;
  addBooking: (data: Partial<Booking>) => Booking;
  createManualBooking: (
    payload: AdminManualBookingPayload,
    extraMeta?: {
      vehicleName?: string;
      fleetNumber?: string;
      pickupDate?: string;
      pickupTime?: string;
      serviceName?: string;
    }
  ) => Promise<{ success: boolean; booking?: any; error?: string }>;
  updateBookingStatus: (id: string, status: BookingStatus) => Promise<void>;
  updateBooking: (id: string, updates: Partial<Booking>) => void;
  assignDriver: (
    id: string,
    driver: { name: string; phone: string; vehiclePlate: string }
  ) => Promise<void>;
  deleteBooking: (id: string) => Promise<boolean>;
  selectedBookingIds: string[];
  toggleBookingSelection: (id: string) => void;
  selectBookings: (ids: string[]) => void;
  clearBookingSelection: () => void;
  isBulkProcessing: boolean;
  bulkChangeBookingStatus: (
    ids: string[],
    status: BookingStatus
  ) => Promise<{ success: boolean; error?: string }>;
  bulkDeleteBookings: (
    ids: string[]
  ) => Promise<{ success: boolean; error?: string }>;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  statusFilter: string;
  setStatusFilter: (status: string) => void;
  channelFilter: string;
  setChannelFilter: (channel: string) => void;
  filteredBookings: Booking[];
  counts: {
    all: number;
    pending: number;
    confirmed: number;
    in_progress: number;
    completed: number;
    cancelled: number;
  };
}

const BookingContext = createContext<BookingContextType | undefined>(undefined);

function mapBackendBookingToFrontend(
  b: ApiBackendBooking,
  index: number
): Booking {
  const vehicleName =
    b.quote_snapshot?.vehicle?.name ||
    (b.vehicle_id ? `Vehicle #${b.vehicle_id}` : "7-Seater Maxi Cab");

  let category: Booking["vehicleType"] = "7_seater";
  const lowerName = vehicleName.toLowerCase();
  if (lowerName.includes("wheelchair")) category = "wheelchair";
  else if (
    lowerName.includes("13") ||
    lowerName.includes("coach") ||
    lowerName.includes("minibus")
  )
    category = "13_seater";
  else if (lowerName.includes("9")) category = "9_seater";
  else if (
    lowerName.includes("6") ||
    lowerName.includes("alphard") ||
    lowerName.includes("vellfire")
  )
    category = "6_seater";
  else if (lowerName.includes("sedan") || lowerName.includes("class"))
    category = "luxury_sedan";

  let status: BookingStatus = "pending";
  const rawStatus = (b.booking_status || b.status || "").toUpperCase();
  if (rawStatus === "CONFIRMED" || rawStatus === "PAID") status = "confirmed";
  else if (rawStatus === "IN_PROGRESS") status = "in_progress";
  else if (rawStatus === "COMPLETED") status = "completed";
  else if (rawStatus === "CANCELLED") status = "cancelled";
  else if (rawStatus === "NEW" || rawStatus === "PENDING_PAYMENT")
    status = "pending";

  let serviceType: Booking["serviceType"] = "airport_transfer";
  const sName = (b.quote_snapshot?.service?.name || "").toLowerCase();
  if (sName.includes("departure")) serviceType = "airport_departure";
  else if (sName.includes("hourly") || (b.hours && b.hours > 0))
    serviceType = "hourly_charter";
  else if (sName.includes("city")) serviceType = "city_transfer";

  // Prefer booking_date / pickup_date / scheduled date over created_at
  const rawDateCandidate =
    b.booking_date ||
    b.bookingDate ||
    b.pickup_date ||
    b.pickupDate ||
    b.scheduled_date ||
    b.pickup_at ||
    b.scheduled_at ||
    b.quote_snapshot?.booking_date ||
    b.quote_snapshot?.pickup_date;

  const rawTimeCandidate =
    b.pickup_time ||
    b.pickupTime ||
    b.quote_snapshot?.pickup_time;

  let pDate = "";
  let pTime = rawTimeCandidate ? String(rawTimeCandidate).substring(0, 5) : "";

  if (rawDateCandidate) {
    const str = String(rawDateCandidate).trim();
    if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
      pDate = str.substring(0, 10);
      if (!pTime && str.includes("T")) {
        const parsed = new Date(str);
        if (!isNaN(parsed.getTime())) {
          pTime = parsed.toTimeString().substring(0, 5);
        }
      }
    } else {
      const parsed = new Date(str);
      if (!isNaN(parsed.getTime())) {
        pDate = parsed.toISOString().split("T")[0];
        if (!pTime) pTime = parsed.toTimeString().substring(0, 5);
      }
    }
  }

  if (!pDate) {
    if (b.created_at) {
      const d = new Date(b.created_at);
      if (!isNaN(d.getTime())) {
        pDate = d.toISOString().split("T")[0];
        if (!pTime) pTime = d.toTimeString().substring(0, 5);
      }
    } else {
      pDate = new Date().toISOString().split("T")[0];
    }
  }

  if (!pTime) {
    pTime = "12:00";
  }

  const fare = b.total_amount_minor
    ? Number(b.total_amount_minor) / 100
    : (b.quote_snapshot?.total_amount || 65);

  const driverAssigned = b.driver_name
    ? {
        name: b.driver_name,
        phone: b.driver_phone || "+65 9101 1234",
        vehiclePlate: `SMC ${1001 + (index % 50)}`,
      }
    : undefined;

  let channel: BookingChannel = "website";
  if (b.payment_method === "STRIPE") channel = "website";
  else if (b.idempotency_key?.includes("manual") || b.idempotency_key?.includes("admin"))
    channel = "phone";
  else channel = "whatsapp";

  const rawPassengers =
    b.passengers ??
    b.passenger_count ??
    b.persons ??
    b.pax ??
    b.quote_snapshot?.passengers ??
    b.quote_snapshot?.persons ??
    b.quote_snapshot?.requirements?.persons;

  const rawLuggage =
    b.luggage ??
    b.luggage_bags ??
    b.luggage_count ??
    b.quote_snapshot?.luggage ??
    b.quote_snapshot?.luggage_bags ??
    b.quote_snapshot?.requirements?.luggage;

  const passengersCount =
    rawPassengers !== undefined && rawPassengers !== null && !isNaN(Number(rawPassengers))
      ? Number(rawPassengers)
      : 1;
  const luggageCount =
    rawLuggage !== undefined && rawLuggage !== null && !isNaN(Number(rawLuggage))
      ? Number(rawLuggage)
      : 0;

  return {
    id: b.id,
    refNumber: b.booking_number || `BK${String(Date.now()).slice(-6)}`,
    customerName: b.customer_name || "Customer",
    phone: b.customer_phone || "",
    email: b.customer_email || "",
    serviceType,
    vehicleType: category,
    vehicleName,
    fleetNumber:
      b.fleet_number ||
      b.vehicle?.fleet_number ||
      b.quote_snapshot?.vehicle?.fleet_number ||
      undefined,
    pickupLocation: b.pickup_address || "Singapore",
    dropoffLocation: b.drop_address || "Singapore",
    pickupDate: pDate,
    pickupTime: pTime,
    passengers: passengersCount,
    luggageBags: luggageCount,
    luggage: luggageCount,
    meetAndGreet: !!b.quote_snapshot?.add_ons?.some(
      (a: any) =>
        (a.code || "").toUpperCase().includes("MEET") ||
        (a.name || "").toLowerCase().includes("meet") ||
        (a.name || "").toLowerCase().includes("driveway")
    ),
    addons: (b.quote_snapshot?.add_ons || []).map((a: any) => {
      const isMeet =
        (a.code || "").toUpperCase().includes("MEET") ||
        (a.name || "").toLowerCase().includes("driveway") ||
        (a.name || "").toLowerCase().includes("meet");
      return isMeet ? "Meet & Greet (Paging Board)" : a.name || a.code;
    }),
    status,
    fare,
    channel,
    createdAt: b.created_at
      ? b.created_at.replace("T", " ").substring(0, 16)
      : new Date().toISOString().replace("T", " ").substring(0, 16),
    driverAssigned,
    assignedDriver: driverAssigned,
  };
}

export function BookingProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  const pathname = usePathname();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [page, setPageState] = useState<number>(1);
  const [totalBookings, setTotalBookings] = useState<number | null>(null);
  const [summaryCounts, setSummaryCounts] = useState<BookingStatusCounts | null>(
    null
  );
  const [totalPages, setTotalPages] = useState<number>(1);
  const [hasNextPage, setHasNextPage] = useState<boolean>(false);
  const [activeBookingId, setActiveBookingId] = useState<string | null>(null);
  const [isNewBookingModalOpen, setIsNewBookingModalOpen] = useState(false);
  const [selectedBookingIds, setSelectedBookingIds] = useState<string[]>([]);
  const [isBulkProcessing, setIsBulkProcessing] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [channelFilter, setChannelFilter] = useState("all");
  const isFetchingRef = useRef(false);
  const pageRef = useRef(1);

  const refreshBookings = useCallback(
    async (targetPage?: number) => {
      // Avoid running on login page when unauthenticated
      if (typeof window !== "undefined") {
        const token = Cookies.get("accessToken");
        if (!token && pathname === "/login") {
          setIsLoading(false);
          return;
        }
      }

      const activePage = targetPage ?? pageRef.current;

      if (isFetchingRef.current && targetPage === undefined) return;
      isFetchingRef.current = true;

      try {
        setIsLoading(true);
        const offset = Math.max(0, (activePage - 1) * BOOKINGS_PAGE_SIZE);
        const res = await getAdminBookings({
          limit: BOOKINGS_PAGE_SIZE,
          offset,
        });

        // Handle all possible response shapes: res.bookings, res.data, res.data.bookings, res.data.items, or array directly
        const dataObj =
          res && res.data && !Array.isArray(res.data) ? res.data : undefined;
        const rawList: any[] =
          (res && Array.isArray(res.bookings) && res.bookings) ||
          (res && Array.isArray(res.data) && res.data) ||
          (dataObj && Array.isArray(dataObj.bookings) && dataObj.bookings) ||
          (dataObj && Array.isArray(dataObj.items) && dataObj.items) ||
          (Array.isArray(res) && res) ||
          [];

        if (rawList) {
          const mapped = rawList.map((b, idx) =>
            mapBackendBookingToFrontend(b, idx)
          );
          setBookings(mapped);
          setSelectedBookingIds([]);

          // Extract pagination & summary metadata cleanly
          const meta =
            res?.pagination ||
            res?.meta ||
            dataObj?.pagination ||
            dataObj?.meta;

          const rawSummary =
            res?.summary || dataObj?.summary || meta?.summary;

          const summaryTotal =
            rawSummary?.totalbooking ??
            rawSummary?.totalBookings ??
            rawSummary?.total;

          if (rawSummary) {
            setSummaryCounts({
              all: Number(summaryTotal ?? 0),
              pending: Number(rawSummary.pending ?? 0),
              confirmed: Number(rawSummary.confirmed ?? 0),
              in_progress: Number(rawSummary.in_progress ?? 0),
              completed: Number(rawSummary.completed ?? 0),
              cancelled: Number(rawSummary.cancelled ?? 0),
            });
          }

          const resolvedTotal =
            summaryTotal ??
            meta?.total ??
            meta?.totalCount ??
            res?.total ??
            res?.totalCount ??
            dataObj?.total ??
            dataObj?.totalCount ??
            null;

          const resolvedLimit =
            meta?.limit ?? res?.limit ?? dataObj?.limit ?? BOOKINGS_PAGE_SIZE;

          const resolvedTotalPages =
            meta?.totalPages ??
            meta?.total_pages ??
            res?.totalPages ??
            res?.total_pages ??
            dataObj?.totalPages ??
            (resolvedTotal !== null
              ? Math.max(1, Math.ceil(Number(resolvedTotal) / resolvedLimit))
              : undefined);

          const nextExists =
            meta?.hasNextPage !== undefined
              ? Boolean(meta.hasNextPage)
              : resolvedTotalPages !== undefined
              ? activePage < resolvedTotalPages
              : rawList.length >= resolvedLimit;

          setTotalBookings(
            resolvedTotal !== null ? Number(resolvedTotal) : null
          );
          setHasNextPage(nextExists);
          setTotalPages(
            resolvedTotalPages !== undefined
              ? Math.max(1, Number(resolvedTotalPages))
              : nextExists
              ? activePage + 1
              : Math.max(1, activePage)
          );
        }
      } catch (err: any) {
        console.warn("Could not load bookings from live API:", err?.message);
        // Keep existing state or remain empty so fake mock bookings are never injected
        setBookings((prev) => prev);
      } finally {
        setIsLoading(false);
        isFetchingRef.current = false;
      }
    },
    [pathname]
  );

  const setPage = useCallback(
    (nextPage: number) => {
      const safePage = Math.max(1, nextPage);
      pageRef.current = safePage;
      setPageState(safePage);
      setSelectedBookingIds([]);
      refreshBookings(safePage);
    },
    [refreshBookings]
  );

  // Initial load and route change trigger
  useEffect(() => {
    if (pathname === "/login") return;

    const token = typeof window !== "undefined" ? Cookies.get("accessToken") : null;
    if (token || isAuthenticated) {
      refreshBookings();
    }
  }, [isAuthenticated, pathname, refreshBookings]);

  // Listen to login/logout events across the app
  useEffect(() => {
    const handleAuthChange = () => {
      const token = typeof window !== "undefined" ? Cookies.get("accessToken") : null;
      if (token) {
        refreshBookings();
      } else {
        setBookings([]);
      }
    };

    window.addEventListener("smc_auth_change", handleAuthChange);
    return () => window.removeEventListener("smc_auth_change", handleAuthChange);
  }, [refreshBookings]);

  const openNewBookingModal = () => setIsNewBookingModalOpen(true);
  const closeNewBookingModal = () => setIsNewBookingModalOpen(false);

  const openBookingDetails = (id: string) => setActiveBookingId(id);
  const closeBookingDetails = () => setActiveBookingId(null);

  const activeBooking = useMemo(() => {
    return bookings.find((b) => b.id === activeBookingId) || null;
  }, [bookings, activeBookingId]);

  const addBooking = (data: Partial<Booking>): Booking => {
    const refNumber = `BK${String(Date.now()).slice(-6)}`;
    const newBooking: Booking = {
      id: String(Date.now()),
      refNumber,
      customerName: data.customerName || "Customer",
      phone: data.phone || "+65 9000 0000",
      email: data.email || "customer@example.com",
      serviceType: data.serviceType || "airport_transfer",
      vehicleType: data.vehicleType || "7_seater",
      vehicleName: data.vehicleName || "7-Seater Mercedes V-Class",
      pickupLocation: data.pickupLocation || "Changi Airport T3",
      dropoffLocation: data.dropoffLocation || "Marina Bay Sands",
      pickupDate: data.pickupDate || new Date().toISOString().split("T")[0],
      pickupTime: data.pickupTime || "12:00",
      flightNumber: data.flightNumber,
      passengers: data.passengers || 2,
      luggageBags: data.luggageBags || 2,
      meetAndGreet: !!data.meetAndGreet,
      addons: data.addons || [],
      specialRequest: data.specialRequest,
      status: data.status || "pending",
      fare: data.fare || 65,
      channel: data.channel || "whatsapp",
      createdAt: new Date().toISOString().replace("T", " ").substring(0, 16),
      driverAssigned: data.driverAssigned,
      assignedDriver: data.driverAssigned,
    };

    setBookings((prev) => [newBooking, ...prev]);
    return newBooking;
  };

  const updateBookingStatus = async (id: string, status: BookingStatus) => {
    const target = bookings.find((b) => b.id === id);
    const prevStatus = target?.status;

    // 1. Optimistic update in state
    setBookings((prev) =>
      prev.map((b) => (b.id === id ? { ...b, status } : b))
    );
    if (prevStatus && prevStatus !== status) {
      setSummaryCounts((prev) =>
        prev
          ? {
              ...prev,
              [prevStatus]: Math.max(0, prev[prevStatus] - 1),
              [status]: prev[status] + 1,
            }
          : null
      );
    }

    // 2. Persist to backend database
    const identifier = target?.refNumber || id;
    try {
      const backendStatusMap: Record<BookingStatus, string> = {
        pending: "NEW",
        confirmed: "CONFIRMED",
        in_progress: "IN_PROGRESS",
        completed: "COMPLETED",
        cancelled: "CANCELLED",
      };
      await updateAdminBooking(identifier, {
        booking_status: backendStatusMap[status] || status.toUpperCase(),
      });
    } catch (err) {
      console.warn(`Failed to update booking status for ${identifier} on API:`, err);
    }
  };

  const updateBooking = (id: string, updates: Partial<Booking>) => {
    setBookings((prev) =>
      prev.map((b) => (b.id === id ? { ...b, ...updates } : b))
    );
  };

  const assignDriver = async (
    id: string,
    driver: { name: string; phone: string; vehiclePlate: string }
  ) => {
    const target = bookings.find((b) => b.id === id);

    // 1. Optimistic update in state
    setBookings((prev) =>
      prev.map((b) =>
        b.id === id
          ? {
              ...b,
              driverAssigned: driver,
              assignedDriver: driver,
              status: b.status === "pending" ? "confirmed" : b.status,
            }
          : b
      )
    );
    if (target?.status === "pending") {
      setSummaryCounts((prev) =>
        prev
          ? {
              ...prev,
              pending: Math.max(0, prev.pending - 1),
              confirmed: prev.confirmed + 1,
            }
          : null
      );
    }

    // 2. Persist to backend database
    const identifier = target?.refNumber || id;
    try {
      await updateAdminBooking(identifier, {
        booking_status: target?.status === "pending" ? "CONFIRMED" : undefined,
        driver_name: driver.name,
        driver_phone: driver.phone,
      });
    } catch (err) {
      console.warn(`Failed to assign driver for ${identifier} on API:`, err);
    }
  };

  const createManualBooking = async (
    payload: AdminManualBookingPayload,
    extraMeta?: {
      vehicleName?: string;
      fleetNumber?: string;
      pickupDate?: string;
      pickupTime?: string;
      serviceName?: string;
    }
  ): Promise<{ success: boolean; booking?: any; error?: string }> => {
    const idempotencyKey = `admin-manual-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
    try {
      const res = await createAdminManualBooking(payload, idempotencyKey);
      if (res?.booking) {
        const b = res.booking;
        const newBooking = mapBackendBookingToFrontend(
          b as any,
          bookings.length
        );
        if (extraMeta?.vehicleName) newBooking.vehicleName = extraMeta.vehicleName;
        if (extraMeta?.fleetNumber) newBooking.fleetNumber = extraMeta.fleetNumber;
        if (extraMeta?.pickupDate) newBooking.pickupDate = extraMeta.pickupDate;
        if (extraMeta?.pickupTime) newBooking.pickupTime = extraMeta.pickupTime;
        if (payload.passengers !== undefined) newBooking.passengers = payload.passengers;
        if (payload.luggage !== undefined) {
          newBooking.luggageBags = payload.luggage;
          newBooking.luggage = payload.luggage;
        }

        setBookings((prev) => [newBooking, ...prev]);
        setSummaryCounts((prev) =>
          prev
            ? {
                ...prev,
                all: prev.all + 1,
                [newBooking.status]: prev[newBooking.status] + 1,
              }
            : null
        );
        if (totalBookings !== null) {
          setTotalBookings((prev) => (prev !== null ? prev + 1 : null));
        }
        return { success: true, booking: b };
      }
      return {
        success: false,
        error: "No booking data returned from backend.",
      };
    } catch (err: any) {
      console.error("Manual booking error:", err);
      return {
        success: false,
        error: err?.message || "Failed to create manual booking on backend.",
      };
    }
  };

  const deleteBooking = async (id: string): Promise<boolean> => {
    const target = bookings.find((b) => b.id === id);
    const identifier = target?.refNumber || id;

    try {
      await deleteBookingApi(identifier);
    } catch (err: any) {
      console.warn("API delete booking returned warning, removing locally:", err);
    }

    setBookings((prev) => prev.filter((b) => b.id !== id));
    setSelectedBookingIds((prev) => prev.filter((sid) => sid !== id));
    if (target) {
      setSummaryCounts((prev) =>
        prev
          ? {
              ...prev,
              all: Math.max(0, prev.all - 1),
              [target.status]: Math.max(0, prev[target.status] - 1),
            }
          : null
      );
    }
    if (totalBookings !== null) {
      setTotalBookings((prev) => (prev !== null ? Math.max(0, prev - 1) : null));
    }
    if (activeBookingId === id) {
      setActiveBookingId(null);
    }
    return true;
  };

  const toggleBookingSelection = useCallback((id: string) => {
    setSelectedBookingIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const selectBookings = useCallback((ids: string[]) => {
    setSelectedBookingIds(ids);
  }, []);

  const clearBookingSelection = useCallback(() => {
    setSelectedBookingIds([]);
  }, []);

  const bulkChangeBookingStatus = async (
    ids: string[],
    status: BookingStatus
  ): Promise<{ success: boolean; error?: string }> => {
    if (ids.length === 0) return { success: true };

    const backendStatusMap: Record<BookingStatus, string> = {
      pending: "NEW",
      confirmed: "CONFIRMED",
      in_progress: "IN_PROGRESS",
      completed: "COMPLETED",
      cancelled: "CANCELLED",
    };
    const backendStatus = backendStatusMap[status] || status.toUpperCase();

    try {
      setIsBulkProcessing(true);
      try {
        await bulkBookingsAction({
          bookingIds: ids,
          type: "status_change",
          booking_status: backendStatus,
        });
      } catch (err: any) {
        // Fallback to parallel single-booking PATCH calls if the bulk endpoint is not deployed yet (404/405)
        if (err?.status === 404 || err?.status === 405) {
          await Promise.all(
            ids.map((id) => {
              const target = bookings.find((b) => b.id === id);
              const identifier = target?.refNumber || id;
              return updateAdminBooking(identifier, {
                booking_status: backendStatus,
              });
            })
          );
        } else {
          throw err;
        }
      }

      const updatedTargets = bookings.filter(
        (b) => ids.includes(b.id) && b.status !== status
      );
      setBookings((prev) =>
        prev.map((b) => (ids.includes(b.id) ? { ...b, status } : b))
      );
      if (updatedTargets.length > 0) {
        setSummaryCounts((prev) => {
          if (!prev) return null;
          const next = { ...prev };
          updatedTargets.forEach((b) => {
            next[b.status] = Math.max(0, next[b.status] - 1);
            next[status] = next[status] + 1;
          });
          return next;
        });
      }
      setSelectedBookingIds([]);
      return { success: true };
    } catch (err: any) {
      return {
        success: false,
        error: err?.message || "Failed to update selected bookings.",
      };
    } finally {
      setIsBulkProcessing(false);
    }
  };

  const bulkDeleteBookings = async (
    ids: string[]
  ): Promise<{ success: boolean; error?: string }> => {
    if (ids.length === 0) return { success: true };

    try {
      setIsBulkProcessing(true);
      try {
        await bulkBookingsAction({
          bookingIds: ids,
          type: "delete",
        });
      } catch (err: any) {
        // Fallback to parallel single-booking DELETE calls if the bulk endpoint is not deployed yet (404/405)
        if (err?.status === 404 || err?.status === 405) {
          await Promise.all(
            ids.map((id) => {
              const target = bookings.find((b) => b.id === id);
              const identifier = target?.refNumber || id;
              return deleteBookingApi(identifier);
            })
          );
        } else {
          throw err;
        }
      }

      const deletedTargets = bookings.filter((b) => ids.includes(b.id));
      setBookings((prev) => prev.filter((b) => !ids.includes(b.id)));
      setSelectedBookingIds([]);
      if (activeBookingId && ids.includes(activeBookingId)) {
        setActiveBookingId(null);
      }
      if (deletedTargets.length > 0) {
        setSummaryCounts((prev) => {
          if (!prev) return null;
          const next = { ...prev, all: Math.max(0, prev.all - ids.length) };
          deletedTargets.forEach((b) => {
            next[b.status] = Math.max(0, next[b.status] - 1);
          });
          return next;
        });
      }
      if (totalBookings !== null) {
        setTotalBookings((prev) =>
          prev !== null ? Math.max(0, prev - ids.length) : null
        );
      }
      return { success: true };
    } catch (err: any) {
      return {
        success: false,
        error: err?.message || "Failed to delete selected bookings.",
      };
    } finally {
      setIsBulkProcessing(false);
    }
  };

  const counts = useMemo(() => {
    if (summaryCounts) {
      return summaryCounts;
    }
    return {
      all: totalBookings ?? bookings.length,
      pending: bookings.filter((b) => b.status === "pending").length,
      confirmed: bookings.filter((b) => b.status === "confirmed").length,
      in_progress: bookings.filter((b) => b.status === "in_progress").length,
      completed: bookings.filter((b) => b.status === "completed").length,
      cancelled: bookings.filter((b) => b.status === "cancelled").length,
    };
  }, [summaryCounts, totalBookings, bookings]);

  const filteredBookings = useMemo(() => {
    return bookings.filter((item) => {
      // Status filter
      if (statusFilter !== "all" && item.status !== statusFilter) {
        return false;
      }
      // Channel filter
      if (channelFilter !== "all" && item.channel !== channelFilter) {
        return false;
      }
      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = item.customerName.toLowerCase().includes(q);
        const matchesRef = item.refNumber.toLowerCase().includes(q);
        const matchesPhone = item.phone.toLowerCase().includes(q);
        const matchesEmail = item.email.toLowerCase().includes(q);
        const matchesLocation =
          item.pickupLocation.toLowerCase().includes(q) ||
          item.dropoffLocation.toLowerCase().includes(q);
        const matchesVehicle = item.vehicleName.toLowerCase().includes(q);

        if (
          !matchesName &&
          !matchesRef &&
          !matchesPhone &&
          !matchesEmail &&
          !matchesLocation &&
          !matchesVehicle
        ) {
          return false;
        }
      }
      return true;
    });
  }, [bookings, statusFilter, channelFilter, searchQuery]);

  return (
    <BookingContext.Provider
      value={{
        bookings,
        isLoading,
        page,
        pageSize: BOOKINGS_PAGE_SIZE,
        totalBookings,
        totalPages,
        hasNextPage,
        setPage,
        refreshBookings,
        activeBookingId,
        activeBooking,
        isNewBookingModalOpen,
        openNewBookingModal,
        closeNewBookingModal,
        openBookingDetails,
        closeBookingDetails,
        addBooking,
        createManualBooking,
        updateBookingStatus,
        updateBooking,
        assignDriver,
        deleteBooking,
        selectedBookingIds,
        toggleBookingSelection,
        selectBookings,
        clearBookingSelection,
        isBulkProcessing,
        bulkChangeBookingStatus,
        bulkDeleteBookings,
        searchQuery,
        setSearchQuery,
        statusFilter,
        setStatusFilter,
        channelFilter,
        setChannelFilter,
        filteredBookings,
        counts,
      }}
    >
      {children}
    </BookingContext.Provider>
  );
}

export function useBookings() {
  const context = useContext(BookingContext);
  if (!context) {
    throw new Error("useBookings must be used within a BookingProvider");
  }
  return context;
}
