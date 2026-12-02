"use client";

import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, useRef } from "react";
import { usePathname } from "next/navigation";
import { Vehicle, VehicleStatus } from "@/types/fleet";
import {
  getVehicles,
  getVehicleById,
  createVehicle as apiCreateVehicle,
  updateVehicle as apiUpdateVehicle,
  deleteVehicle as apiDeleteVehicle,
  setVehicleServiceRate,
  uploadVehicleImage as apiUploadVehicleImage,
  deleteVehicleImage as apiDeleteVehicleImage,
} from "@/lib/api/services";
import { invalidateApiCache } from "@/lib/api/client";
import { ApiVehicle } from "@/types/api";
import { API_CONFIG } from "@/config/api";
import { slugify } from "@/lib/slug";

interface FleetContextType {
  vehicles: Vehicle[];
  isLoading: boolean;
  error: string | null;
  refreshVehicles: () => Promise<void>;
  isAddVehicleModalOpen: boolean;
  openAddVehicleModal: () => void;
  closeAddVehicleModal: () => void;
  isEditVehicleModalOpen: boolean;
  editingVehicle: Vehicle | null;
  openEditVehicleModal: (vehicle: Vehicle) => void;
  closeEditVehicleModal: () => void;
  addVehicle: (data: Partial<Vehicle>) => Promise<void>;
  updateVehicle: (id: string, updates: Partial<Vehicle>) => Promise<void>;
  uploadVehicleImage: (id: string | number, file: File | Blob) => Promise<{ success: boolean; imageUrl?: string }>;
  uploadVehicleImages: (id: string | number, files: (File | Blob)[]) => Promise<{ success: boolean; images: string[] }>;
  deleteVehicleImage: (id: string | number) => Promise<{ success: boolean }>;
  toggleVehicleStatus: (id: string) => Promise<void>;
  deleteVehicle: (id: string) => Promise<{ success: boolean; error?: string }>;
  activeVehiclesCount: number;
  totalVehiclesCount: number;
}

const FleetContext = createContext<FleetContextType | undefined>(undefined);

// Helper to categorize API vehicles
function inferCategory(name: string, pax: number | null): Vehicle["category"] {
  const lower = name.toLowerCase();
  if (lower.includes("wheelchair")) return "wheelchair";
  if (lower.includes("vip") || lower.includes("executive")) return "luxury_sedan";
  if (lower.includes("13") || lower.includes("minibus") || (pax && pax >= 13)) return "13_seater";
  if (lower.includes("9") || (pax && pax >= 9)) return "9_seater";
  if (lower.includes("7") || (pax && pax >= 7)) return "7_seater";
  return "6_seater";
}

// Map mock driver details for display
const driverProfiles: Record<number, { name: string; phone: string; plate: string }> = {
  3: { name: "Ahmad Rizal", phone: "+65 9101 1234", plate: "SMC 1101 A" },
  4: { name: "Tan Wei Ming", phone: "+65 9202 2345", plate: "SMC 1202 B" },
  5: { name: "Mohd Rashid", phone: "+65 9303 3456", plate: "SMC 1303 C" },
  6: { name: "Kelvin Lee", phone: "+65 9404 4567", plate: "SMC 1404 D" },
  7: { name: "James Loh", phone: "+65 9505 5678", plate: "SMC 1505 E" },
  8: { name: "Suresh Nair", phone: "+65 9606 6789", plate: "SMC 1606 F" },
  9: { name: "David Lim", phone: "+65 9707 7890", plate: "SMC 1707 G" },
  10: { name: "Raymond Chen", phone: "+65 9808 8901", plate: "SMC 1808 H" },
};

function mapApiToVehicle(v: ApiVehicle, index: number): Vehicle {
  const driver = driverProfiles[v.id] || {
    name: `Driver ${index + 1}`,
    phone: `+65 9${String(100 + index).padStart(3, "0")} ${String(1000 + index).slice(0, 4)}`,
    plate: `SGA ${1000 + index} A`,
  };

  const baseRate =
    v.prices?.departure_transfer?.amount ??
    v.prices?.arrival?.amount ??
    65;

  const arrivalDriveway =
    v.prices?.arrival?.amount ??
    (baseRate + 10);

  const hourlyRate =
    v.prices?.hourly?.amount ??
    60;

  let savedSlugs: Record<string, string> = {};
  let savedFleetNumbers: Record<string, string> = {};
  let savedImages: Record<string, string[]> = {};
  try {
    if (typeof window !== "undefined") {
      const storedSlugs = localStorage.getItem("smc_fleet_slugs");
      if (storedSlugs) savedSlugs = JSON.parse(storedSlugs);
      const storedFleetNums = localStorage.getItem("smc_fleet_numbers");
      if (storedFleetNums) savedFleetNumbers = JSON.parse(storedFleetNums);
      const storedImgs = localStorage.getItem("smc_fleet_images");
      if (storedImgs) savedImages = JSON.parse(storedImgs);
    }
  } catch {}

  const normalizeImgUrl = (url: string) =>
    url.startsWith("http")
      ? url
      : `${API_CONFIG.BASE_URL}${url.startsWith("/") ? "" : "/"}${url}`;

  const rawApiImages: string[] = [];
  if (Array.isArray(v.images)) rawApiImages.push(...v.images);
  if (Array.isArray(v.imageUrls)) rawApiImages.push(...v.imageUrls);
  if (v.imageUrl) rawApiImages.push(v.imageUrl);

  const normalizedApiImages = rawApiImages
    .filter((u): u is string => typeof u === "string" && u.trim().length > 0)
    .map(normalizeImgUrl);

  const cachedImgs = (savedImages[String(v.id)] || []).map(normalizeImgUrl);
  const resolvedImages = Array.from(
    new Set([...normalizedApiImages, ...cachedImgs])
  ).slice(0, 5);

  const slug =
    v.slug ||
    savedSlugs[String(v.id)] ||
    savedSlugs[`api_${v.id}`] ||
    slugify(v.name);

  const fleetNumber =
    v.fleetNumber ||
    savedFleetNumbers[String(v.id)] ||
    savedFleetNumbers[`api_${v.id}`] ||
    `SMC-${String(index + 1).padStart(3, "0")}`;

  return {
    id: String(v.id),
    apiId: v.id,
    fleetNumber,
    name: v.name,
    slug,
    model: v.description || v.vehicleType || "Maxi Cab",
    description: v.description || "",
    category: inferCategory(v.name, v.passengerCapacity),
    plateNumber: fleetNumber || driver.plate,
    paxCapacity: v.passengerCapacity || 6,
    luggageCapacity: v.luggageCapacity || 4,
    baseRate,
    arrivalDriveway,
    meetAndGreet: arrivalDriveway,
    hourlyRate,
    status: v.status === "active" || v.isActive !== false ? "active" : "inactive",
    driverName: driver.name,
    driverPhone: driver.phone,
    features: ["Air Conditioning", "Executive Seating", "Luggage Space"],
    imageUrl: resolvedImages[0],
    images: resolvedImages,
    imagePath: "/assets/2edae.png",
    lastServiceDate: "2026-10-01",
    prices: v.prices,
  };
}

export function FleetProvider({ children }: { children: React.ReactNode }) {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [isAddVehicleModalOpen, setIsAddVehicleModalOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const pathname = usePathname();
  const isFetchingRef = useRef(false);

  const refreshVehicles = useCallback(async () => {
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;

    try {
      setIsLoading(true);
      setError(null);
      const res = await getVehicles();

      const rawList: any[] =
        (res && Array.isArray(res.data) && res.data) ||
        (res && Array.isArray(res.vehicles) && res.vehicles) ||
        (Array.isArray(res) && res) ||
        [];

      if (rawList && rawList.length > 0) {
        const activeMapped = rawList.map((item, idx) => mapApiToVehicle(item, idx));

        // Inactive vehicles disappear from public /api/v1/vehicles lists
        // Retrieve any tracked inactive vehicle IDs to fetch via /api/v1/vehicles/:id
        let inactiveIds: number[] = [];
        try {
          if (typeof window !== "undefined") {
            const stored = localStorage.getItem("smc_inactive_vehicle_ids");
            if (stored) inactiveIds = JSON.parse(stored);
          }
        } catch {}

        const inactiveVehicles: Vehicle[] = [];
        for (const inactId of inactiveIds) {
          if (!activeMapped.some((v) => v.apiId === inactId)) {
            try {
              const single = await getVehicleById(inactId);
              if (single?.vehicle) {
                const mappedInactive = mapApiToVehicle(
                  single.vehicle,
                  activeMapped.length + inactiveVehicles.length
                );
                mappedInactive.status = "inactive";
                inactiveVehicles.push(mappedInactive);
              }
            } catch (err) {
              console.warn(`Could not fetch inactive vehicle ${inactId}:`, err);
            }
          }
        }

        setVehicles([...activeMapped, ...inactiveVehicles]);
      }
    } catch (err: any) {
      console.warn("Could not fetch vehicles from live API:", err?.message);
      setError(err?.message || "Failed to load live vehicles");
      // Keep existing state or empty so fake mock fleet is never injected
      setVehicles((prev) => prev);
    } finally {
      setIsLoading(false);
      isFetchingRef.current = false;
    }
  }, []);

  useEffect(() => {
    refreshVehicles();
  }, [pathname, refreshVehicles]);

  useEffect(() => {
    const handleAuthChange = () => {
      refreshVehicles();
    };
    window.addEventListener("smc_auth_change", handleAuthChange);
    return () => window.removeEventListener("smc_auth_change", handleAuthChange);
  }, [refreshVehicles]);

  const openAddVehicleModal = () => setIsAddVehicleModalOpen(true);
  const closeAddVehicleModal = () => setIsAddVehicleModalOpen(false);

  const openEditVehicleModal = (vehicle: Vehicle) => setEditingVehicle(vehicle);
  const closeEditVehicleModal = () => setEditingVehicle(null);

  const addVehicle = async (data: Partial<Vehicle>) => {
    try {
      const baseFare = data.baseRate || 65;
      const hourly = data.hourlyRate || 60;
      const arrivalRate = data.arrivalDriveway || data.meetAndGreet || baseFare + 10;
      const targetSlug = data.slug?.trim() || slugify(data.name || "vehicle");
      const targetFleetNumber = data.fleetNumber?.trim() || `SMC-00${vehicles.length + 1}`;

      // Try creating via API
      try {
        const created = await apiCreateVehicle({
          name: data.name || "New Vehicle",
          slug: targetSlug,
          fleetNumber: targetFleetNumber,
          description: data.description !== undefined ? data.description : (data.model || "Executive MPV"),
          passengerCapacity: data.paxCapacity || 6,
          luggageCapacity: data.luggageCapacity || 4,
          currency: "SGD",
          vehicleTypeId: null,
          imageUrl: data.imageUrl || null,
          status: data.status === "active" ? "active" : "inactive",
          prices: {
            arrival: { amount: arrivalRate },
            departure_transfer: { amount: baseFare },
            hourly: { amount: hourly, minimumHours: 3 },
          },
        });

        if (created?.vehicle) {
          try {
            if (typeof window !== "undefined") {
              const storedSlugs = localStorage.getItem("smc_fleet_slugs");
              const slugMap = storedSlugs ? JSON.parse(storedSlugs) : {};
              slugMap[String(created.vehicle.id)] = targetSlug;
              localStorage.setItem("smc_fleet_slugs", JSON.stringify(slugMap));

              const storedFleetNums = localStorage.getItem("smc_fleet_numbers");
              const fleetNumMap = storedFleetNums ? JSON.parse(storedFleetNums) : {};
              fleetNumMap[String(created.vehicle.id)] = targetFleetNumber;
              localStorage.setItem("smc_fleet_numbers", JSON.stringify(fleetNumMap));
            }
          } catch {}

          const filesToUpload: (File | Blob)[] = Array.isArray((data as any).imageFiles)
            ? (data as any).imageFiles
            : (data as any).imageFile
            ? [(data as any).imageFile]
            : [];

          if (filesToUpload.length > 0) {
            const uploadedUrls: string[] = [];
            for (const file of filesToUpload.slice(0, 5)) {
              try {
                const imgRes = await apiUploadVehicleImage(created.vehicle.id, file);
                const u = imgRes?.imageUrl || imgRes?.image_url;
                if (u) uploadedUrls.push(u);
                if (Array.isArray(imgRes?.vehicle?.images)) {
                  uploadedUrls.push(...imgRes.vehicle.images);
                }
              } catch (imgErr) {
                console.warn("Failed to upload image for created vehicle:", imgErr);
              }
            }
            if (uploadedUrls.length > 0 && typeof window !== "undefined") {
              try {
                const storedImgs = localStorage.getItem("smc_fleet_images");
                const imgMap = storedImgs ? JSON.parse(storedImgs) : {};
                imgMap[String(created.vehicle.id)] = Array.from(new Set(uploadedUrls)).slice(0, 5);
                localStorage.setItem("smc_fleet_images", JSON.stringify(imgMap));
              } catch {}
            }
          }
          await refreshVehicles();
          closeAddVehicleModal();
          return;
        }
      } catch (apiErr) {
        console.warn("API create vehicle failed, adding to local state:", apiErr);
      }

      // Fallback local addition
      const newVehicle: Vehicle = {
        id: `v-${Date.now()}`,
        fleetNumber: data.fleetNumber || `SMC-00${vehicles.length + 1}`,
        name: data.name || "New Vehicle",
        slug: targetSlug,
        model: data.model || "Toyota Alphard",
        description: data.description || "",
        category: data.category || "6_seater",
        plateNumber: data.plateNumber || "SGA 1111 A",
        paxCapacity: data.paxCapacity || 6,
        luggageCapacity: data.luggageCapacity || 4,
        baseRate: baseFare,
        hourlyRate: hourly,
        status: data.status || "active",
        driverName: data.driverName || "Assigned Driver",
        driverPhone: data.driverPhone || "+65 9111 2222",
        features: data.features || ["Air Conditioning", "Leather Seats"],
        lastServiceDate: new Date().toISOString().split("T")[0],
      };
      setVehicles((prev) => [...prev, newVehicle]);
    } finally {
      closeAddVehicleModal();
    }
  };

  const updateVehicle = async (id: string, updates: Partial<Vehicle>) => {
    const target = vehicles.find((v) => v.id === id);
    const numId = target?.apiId || (!isNaN(Number(id)) ? Number(id) : null);

    if (updates.slug || updates.fleetNumber) {
      try {
        if (typeof window !== "undefined") {
          if (updates.slug) {
            const stored = localStorage.getItem("smc_fleet_slugs");
            const map = stored ? JSON.parse(stored) : {};
            if (numId) map[String(numId)] = updates.slug;
            map[id] = updates.slug;
            localStorage.setItem("smc_fleet_slugs", JSON.stringify(map));
          }
          if (updates.fleetNumber) {
            const storedNums = localStorage.getItem("smc_fleet_numbers");
            const numMap = storedNums ? JSON.parse(storedNums) : {};
            if (numId) numMap[String(numId)] = updates.fleetNumber;
            numMap[id] = updates.fleetNumber;
            localStorage.setItem("smc_fleet_numbers", JSON.stringify(numMap));
          }
        }
      } catch {}
    }

    if (numId) {
      try {
        // 1. Update vehicle metadata
        await apiUpdateVehicle(numId, {
          name: updates.name,
          slug: updates.slug,
          fleetNumber: updates.fleetNumber,
          description: updates.description !== undefined ? updates.description : updates.model,
          passengerCapacity: updates.paxCapacity,
          luggageCapacity: updates.luggageCapacity,
          status: updates.status ? (updates.status === "active" ? "active" : "inactive") : undefined,
        });

        // 2. If rate changed, update service rates
        if (updates.baseRate !== undefined || (updates as any).arrivalDriveway !== undefined || (updates as any).meetAndGreet !== undefined) {
          if (updates.baseRate !== undefined) {
            await setVehicleServiceRate(numId, "departure_transfer", {
              amount: updates.baseRate,
              currency: "SGD",
            });
          }
          const arrivalRate = (updates as any).arrivalDriveway !== undefined
            ? (updates as any).arrivalDriveway
            : (updates as any).meetAndGreet !== undefined
            ? (updates as any).meetAndGreet
            : (updates.baseRate !== undefined ? updates.baseRate + 10 : undefined);

          if (arrivalRate !== undefined) {
            await setVehicleServiceRate(numId, "arrival", {
              amount: arrivalRate,
              currency: "SGD",
            });
          }
        }
        if (updates.hourlyRate !== undefined || (updates as any).charter8h !== undefined) {
          const pkg8h = (updates as any).charter8h !== undefined
            ? (updates as any).charter8h
            : (updates.hourlyRate ? updates.hourlyRate * 8 : undefined);
          await setVehicleServiceRate(numId, "hourly", {
            amount: updates.hourlyRate || Math.round((pkg8h || 480) / 8),
            eightHourAmount: pkg8h,
            currency: "SGD",
            minimumHours: 3,
          });
        }

        invalidateApiCache("vehicles");
        setVehicles((prev) =>
          prev.map((v) => (v.id === id ? { ...v, ...updates } : v))
        );
        closeEditVehicleModal();
        return;
      } catch (err) {
        console.warn("API update vehicle failed, updating local state:", err);
      }
    }

    setVehicles((prev) =>
      prev.map((v) => (v.id === id ? { ...v, ...updates } : v))
    );
    closeEditVehicleModal();
  };

  const toggleVehicleStatus = async (id: string) => {
    const target = vehicles.find((v) => v.id === id);
    if (!target) return;

    const nextStatus: VehicleStatus =
      target.status === "active" ? "inactive" : "active";

    const numId = target.apiId || (!isNaN(Number(id)) ? Number(id) : null);
    if (numId) {
      try {
        await apiUpdateVehicle(numId, {
          status: nextStatus === "active" ? "active" : "inactive",
        });

        // Track inactive IDs in localStorage so they can still be viewed & activated in Admin
        try {
          if (typeof window !== "undefined") {
            const stored = localStorage.getItem("smc_inactive_vehicle_ids");
            let ids: number[] = stored ? JSON.parse(stored) : [];
            if (nextStatus === "inactive") {
              if (!ids.includes(numId)) ids.push(numId);
            } else {
              ids = ids.filter((i) => i !== numId);
            }
            localStorage.setItem("smc_inactive_vehicle_ids", JSON.stringify(ids));
          }
        } catch {}

        invalidateApiCache("vehicles");
        setVehicles((prev) =>
          prev.map((v) => (v.id === id ? { ...v, status: nextStatus } : v))
        );
        return;
      } catch (err) {
        console.warn("API toggle vehicle status failed, toggling locally:", err);
      }
    }

    setVehicles((prev) =>
      prev.map((v) => (v.id === id ? { ...v, status: nextStatus } : v))
    );
  };

  const uploadVehicleImage = async (id: string | number, file: File | Blob) => {
    const target = vehicles.find((v) => v.id === String(id));
    const numId = target?.apiId || (!isNaN(Number(id)) ? Number(id) : null);
    if (!numId) throw new Error("Invalid vehicle ID for image upload");

    const res = await apiUploadVehicleImage(numId, file);
    const url = res.imageUrl || res.image_url;
    if (url && typeof window !== "undefined") {
      try {
        const storedImgs = localStorage.getItem("smc_fleet_images");
        const imgMap = storedImgs ? JSON.parse(storedImgs) : {};
        const existing: string[] = imgMap[String(numId)] || [];
        imgMap[String(numId)] = Array.from(new Set([...existing, url])).slice(0, 5);
        localStorage.setItem("smc_fleet_images", JSON.stringify(imgMap));
      } catch {}
    }
    await refreshVehicles();
    return { success: true, imageUrl: url };
  };

  const uploadVehicleImages = async (id: string | number, files: (File | Blob)[]) => {
    const target = vehicles.find((v) => v.id === String(id));
    const numId = target?.apiId || (!isNaN(Number(id)) ? Number(id) : null);
    if (!numId) throw new Error("Invalid vehicle ID for image upload");

    const uploadedUrls: string[] = [];
    for (const file of files.slice(0, 5)) {
      const res = await apiUploadVehicleImage(numId, file);
      const url = res.imageUrl || res.image_url;
      if (url) uploadedUrls.push(url);
      if (Array.isArray(res?.vehicle?.images)) {
        uploadedUrls.push(...res.vehicle.images);
      }
    }

    if (uploadedUrls.length > 0 && typeof window !== "undefined") {
      try {
        const storedImgs = localStorage.getItem("smc_fleet_images");
        const imgMap = storedImgs ? JSON.parse(storedImgs) : {};
        const existing: string[] = imgMap[String(numId)] || [];
        imgMap[String(numId)] = Array.from(new Set([...existing, ...uploadedUrls])).slice(0, 5);
        localStorage.setItem("smc_fleet_images", JSON.stringify(imgMap));
      } catch {}
    }

    await refreshVehicles();
    return { success: true, images: Array.from(new Set(uploadedUrls)) };
  };

  const deleteVehicleImage = async (id: string | number) => {
    const target = vehicles.find((v) => v.id === String(id));
    const numId = target?.apiId || (!isNaN(Number(id)) ? Number(id) : null);
    if (!numId) throw new Error("Invalid vehicle ID for image deletion");

    await apiDeleteVehicleImage(numId);
    if (typeof window !== "undefined") {
      try {
        const storedImgs = localStorage.getItem("smc_fleet_images");
        if (storedImgs) {
          const imgMap = JSON.parse(storedImgs);
          delete imgMap[String(numId)];
          localStorage.setItem("smc_fleet_images", JSON.stringify(imgMap));
        }
      } catch {}
    }
    await refreshVehicles();
    return { success: true };
  };

  const deleteVehicle = async (id: string): Promise<{ success: boolean; error?: string }> => {
    const target = vehicles.find((v) => v.id === id || String(v.apiId) === id);
    const numId = target?.apiId || (!isNaN(Number(id)) ? Number(id) : null);

    if (numId) {
      try {
        await apiDeleteVehicle(numId);
      } catch (err: any) {
        const msg =
          err?.details?.error?.message ||
          err?.message ||
          "Failed to delete vehicle from backend.";
        console.error("API delete vehicle failed:", err);
        return { success: false, error: msg };
      }
    }

    if (typeof window !== "undefined") {
      try {
        const cleanId = String(numId || id);
        for (const key of ["smc_fleet_slugs", "smc_fleet_numbers", "smc_fleet_images"]) {
          const raw = localStorage.getItem(key);
          if (raw) {
            const obj = JSON.parse(raw);
            delete obj[cleanId];
            delete obj[id];
            localStorage.setItem(key, JSON.stringify(obj));
          }
        }
        const rawInactive = localStorage.getItem("smc_inactive_vehicle_ids");
        if (rawInactive && numId) {
          const arr: number[] = JSON.parse(rawInactive);
          localStorage.setItem(
            "smc_inactive_vehicle_ids",
            JSON.stringify(arr.filter((i) => i !== numId))
          );
        }
      } catch {}
    }

    invalidateApiCache("vehicles");
    setVehicles((prev) => prev.filter((v) => v.id !== id && String(v.apiId) !== id));
    return { success: true };
  };

  const activeVehiclesCount = useMemo(() => {
    return vehicles.filter((v) => v.status === "active").length;
  }, [vehicles]);

  return (
    <FleetContext.Provider
      value={{
        vehicles,
        isLoading,
        error,
        refreshVehicles,
        isAddVehicleModalOpen,
        openAddVehicleModal,
        closeAddVehicleModal,
        isEditVehicleModalOpen: Boolean(editingVehicle),
        editingVehicle,
        openEditVehicleModal,
        closeEditVehicleModal,
        addVehicle,
        updateVehicle,
        uploadVehicleImage,
        uploadVehicleImages,
        deleteVehicleImage,
        toggleVehicleStatus,
        deleteVehicle,
        activeVehiclesCount,
        totalVehiclesCount: vehicles.length,
      }}
    >
      {children}
    </FleetContext.Provider>
  );
}

export function useFleet() {
  const context = useContext(FleetContext);
  if (!context) {
    throw new Error("useFleet must be used within a FleetProvider");
  }
  return context;
}
