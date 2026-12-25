/**
 * TypeScript definitions for Singapore Maxicabs API
 * Matching all 24 endpoint contracts from frontend-api-handoff.html
 */

// ==========================================
// 1. Vehicle & Price Types (Public Catalog)
// ==========================================

export interface VehiclePriceItem {
  catalogId: number;
  serviceId: number;
  amount: number;
  amountMinor?: number;
  currency: string;
  validFrom?: string | null;
  validTo?: string | null;
  status: "active" | "inactive" | string;
  isFrom?: boolean;
  unit: "trip" | "hour";
  serviceName: string;
  minimumHours?: number | null;
  eightHourAmount?: number | null;
}

export interface VehiclePrices {
  arrival?: VehiclePriceItem;
  departure_transfer?: VehiclePriceItem;
  hourly?: VehiclePriceItem;
  [serviceCode: string]: VehiclePriceItem | undefined;
}

export interface ApiVehicle {
  id: number;
  name: string;
  slug?: string | null;
  meta_title?: string | null;
  meta_description?: string | null;
  fleetNumber?: string | null;
  driverName?: string | null;
  driverPhone?: string | null;
  description?: string | null;
  passengerCapacity: number | null;
  luggageCapacity: number | null;
  currency: string;
  vehicleTypeId?: number | null;
  vehicleType?: string | null;
  imageUrl?: string | null;
  images?: string[] | null;
  imageUrls?: string[] | null;
  status: "active" | "inactive";
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
  prices: VehiclePrices;
  recommendation?: boolean;
}

export interface VehiclesResponse {
  success: boolean;
  requirements?: {
    persons: number;
    luggage: number;
  } | null;
  data: ApiVehicle[];
  vehicles?: ApiVehicle[];
}

export interface SingleVehicleResponse {
  success?: boolean;
  vehicle?: ApiVehicle;
  data?: ApiVehicle;
}

// ==========================================
// 2. Services & Vehicle Types
// ==========================================

export interface ApiService {
  id: number;
  code: string;
  name: string;
  unit: "trip" | "hour";
  status: "active" | "inactive";
  sortOrder: number;
}

export interface ServicesResponse {
  services: ApiService[];
}

export interface ApiVehicleType {
  id: number;
  name: string;
  description?: string | null;
}

export interface VehicleTypesResponse {
  vehicleTypes: ApiVehicleType[];
}

export interface CatalogPriceResponse {
  catalog: {
    catalogId: number;
    vehicleId: number;
    vehicleName: string;
    currency: string;
    service: string;
    price: VehiclePriceItem;
  };
}

// ==========================================
// 3. Add-ons (Extras)
// ==========================================

export interface ApiAddOn {
  id: number;
  code: string;
  name: string;
  description?: string;
  pricing_type: "FIXED" | "PER_STOP";
  price: number;
  currency: string;
  status: "ACTIVE" | "INACTIVE";
  created_at?: string;
  updated_at?: string;
}

export interface AddOnsResponse {
  success: boolean;
  data: ApiAddOn[];
}

export interface SingleAddOnResponse {
  success: boolean;
  add_on: ApiAddOn;
}

// ==========================================
// 4. Quotation & Checkout Flow
// ==========================================

export interface AddOnSelection {
  add_on_id: number;
  quantity: number;
}

export interface QuoteRequest {
  vehicle_id: number;
  service_id: number;
  pickup: {
    address: string;
  };
  drop: {
    address: string;
  };
  add_ons: AddOnSelection[];
  hours?: number;
}

export interface QuoteCalculatedAddon {
  id: number;
  code: string;
  name: string;
  pricing_type: string;
  quantity: number;
  unit_price: number;
  amount: number;
}

export interface QuoteResponse {
  success: boolean;
  quote_status: "AVAILABLE" | "CONTACT_SUPPORT";
  quote?: {
    vehicle: {
      id: number;
      name: string;
      price: number;
    };
    service: {
      id: number;
      name: string;
      unit: string;
    };
    catalog_id: number;
    add_ons: QuoteCalculatedAddon[];
    distance?: {
      distance_km: number;
      base_charge: number;
      distance_surcharge: number;
      total_distance_charge: number;
    };
    total_fare: number;
    currency: string;
  };
  route?: {
    pickup: string;
    drop: string;
    distance_km?: number;
  };
  distance?: {
    value: number;
    unit: string;
  };
  message?: string;
  whatsapp?: {
    enabled: boolean;
  };
}

export interface CustomerInfo {
  name: string;
  email: string;
  phone: string;
}

export interface CheckoutRequest {
  customer: CustomerInfo;
  vehicle_id: number;
  service_id: number;
  pickup: {
    address: string;
  };
  drop: {
    address: string;
  };
  add_ons: AddOnSelection[];
  payment_method: "STRIPE";
  hours?: number;
}

export interface CheckoutResponse {
  success: boolean;
  booking_id?: string;
  payment_status?: "PENDING" | "PAID" | "FAILED";
  amount?: number;
  currency?: string;
  stripe_checkout_url?: string;
  quote_status?: "CONTACT_SUPPORT";
  message?: string;
}

// ==========================================
// 4b. Admin Manual Booking Flow (from handoff)
// ==========================================

export interface AdminManualBookingPayload {
  customer: CustomerInfo;
  vehicle_id: number;
  service_id: number;
  booking_date?: string;
  pickup_time?: string;
  pickup: {
    address: string;
  };
  drop: {
    address: string;
  };
  add_ons: AddOnSelection[];
  passengers?: number;
  luggage?: number;
  driver_name?: string;
  driver_phone?: string;
  hours?: number;
}

export interface AdminManualBookingResult {
  id: string;
  booking_number: string;
  payment_method: string;
  booking_status: string;
  status: string;
  total_amount_minor?: string;
  currency: string;
  driver_name?: string | null;
  driver_phone?: string | null;
  stripe_checkout_url?: string | null;
  [key: string]: any;
}

export interface AdminManualBookingResponse {
  booking: AdminManualBookingResult;
}

export interface ApiBackendBooking {
  id: string;
  booking_number: string;
  idempotency_key?: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  vehicle_id: number;
  service_id: number;
  catalog_id?: number;
  pickup_address: string;
  drop_address: string;
  distance_meters?: number;
  hours?: number | null;
  vehicle_amount_minor?: string;
  distance_amount_minor?: string;
  add_on_amount_minor?: string;
  total_amount_minor?: string;
  currency?: string;
  quote_snapshot?: any;
  payment_method?: string;
  status?: string;
  booking_status?: string;
  fleet_number?: string;
  vehicle?: {
    id?: number;
    name?: string;
    fleet_number?: string;
    [key: string]: any;
  };
  passengers?: number | null;
  passenger_count?: number | null;
  persons?: number | null;
  pax?: number | null;
  luggage?: number | null;
  luggage_bags?: number | null;
  luggage_count?: number | null;
  driver_name?: string | null;
  driver_phone?: string | null;
  created_at: string;
  updated_at: string;
  paid_at?: string | null;
  booking_date?: string | null;
  bookingDate?: string | null;
  pickup_date?: string | null;
  pickupDate?: string | null;
  scheduled_date?: string | null;
  pickup_time?: string | null;
  pickupTime?: string | null;
  pickup_at?: string | null;
  scheduled_at?: string | null;
}

export interface BookingsSummary {
  totalbooking?: number;
  totalBookings?: number;
  total?: number;
  pending?: number;
  confirmed?: number;
  in_progress?: number;
  completed?: number;
  cancelled?: number;
}

export interface BookingsPaginationMeta {
  total?: number;
  totalCount?: number;
  page?: number;
  limit?: number;
  offset?: number;
  totalPages?: number;
  total_pages?: number;
  hasNextPage?: boolean;
  hasPrevPage?: boolean;
  summary?: BookingsSummary;
}

export interface BookingsListResponse {
  bookings?: ApiBackendBooking[];
  summary?: BookingsSummary;
  data?:
    | ApiBackendBooking[]
    | {
        bookings?: ApiBackendBooking[];
        items?: ApiBackendBooking[];
        total?: number;
        totalCount?: number;
        page?: number;
        limit?: number;
        offset?: number;
        totalPages?: number;
        pagination?: BookingsPaginationMeta;
        meta?: BookingsPaginationMeta;
        summary?: BookingsSummary;
      };
  total?: number;
  totalCount?: number;
  page?: number;
  limit?: number;
  offset?: number;
  totalPages?: number;
  total_pages?: number;
  pagination?: BookingsPaginationMeta;
  meta?: BookingsPaginationMeta;
}

export interface AdminUpdateBookingPayload {
  booking_status?: string;
  driver_name?: string;
  driver_phone?: string;
}

export type BulkBookingActionType = "status_change" | "delete";

export interface AdminBulkBookingPayload {
  bookingIds: string[];
  type: BulkBookingActionType;
  booking_status?: string;
}

export interface AdminBulkBookingResponse {
  success?: boolean;
  message?: string;
  updatedCount?: number;
  deletedCount?: number;
  [key: string]: any;
}

// ==========================================
// 5. Admin Management Payloads
// ==========================================

export interface AdminLoginPayload {
  username?: string;
  password?: string;
  email?: string;
}

export interface AdminLoginResponse {
  success?: boolean;
  token?: string;
  access_token?: string;
  accessToken?: string;
  refresh_token?: string;
  refreshToken?: string;
  user?: {
    id?: number;
    username?: string;
    email?: string;
    role?: string;
  };
  [key: string]: any;
}

export interface AdminRefreshPayload {
  refresh_token: string;
}

export interface AdminRefreshResponse {
  success?: boolean;
  token?: string;
  access_token?: string;
  accessToken?: string;
  refresh_token?: string;
  refreshToken?: string;
  expires_in?: number;
  user?: {
    id?: number;
    username?: string;
    email?: string;
    role?: string;
  };
  [key: string]: any;
}

export interface VehicleImageResponse {
  success?: boolean;
  message?: string;
  imageUrl?: string;
  image_url?: string;
  imageUrls?: string[];
  images?: string[];
  url?: string;
  vehicle?: ApiVehicle;
  data?: {
    imageUrl?: string;
    image_url?: string;
    imageUrls?: string[];
    images?: string[];
    url?: string;
    [key: string]: any;
  };
  [key: string]: any;
}

export interface AdminCreateVehiclePayload {
  name: string;
  slug?: string;
  meta_title?: string | null;
  meta_description?: string | null;
  fleetNumber?: string;
  driverName?: string | null;
  driverPhone?: string | null;
  description?: string;
  passengerCapacity?: number | null;
  luggageCapacity?: number | null;
  currency: string;
  vehicleTypeId?: number | null;
  imageUrl?: string | null;
  status?: "active" | "inactive";
  prices: {
    [serviceCode: string]: {
      amount: number;
      isFrom?: boolean;
      minimumHours?: number | null;
    };
  };
}

export interface AdminUpdateVehiclePayload {
  name?: string;
  slug?: string;
  meta_title?: string | null;
  meta_description?: string | null;
  fleetNumber?: string;
  driverName?: string | null;
  driverPhone?: string | null;
  description?: string;
  passengerCapacity?: number | null;
  luggageCapacity?: number | null;
  status?: "active" | "inactive";
  isActive?: boolean;
  vehicleTypeId?: number | null;
  imageUrl?: string | null;
}

export interface AdminSetPricePayload {
  amount: number;
  eightHourAmount?: number | null;
  currency?: string;
  isFrom?: boolean;
  minimumHours?: number | null;
  validFrom?: string | null;
  validTo?: string | null;
  status?: "active" | "inactive";
}

export interface AdminCreateVehicleTypePayload {
  name: string;
  description?: string;
}

export interface AdminUpdateVehicleTypePayload {
  name?: string;
  description?: string;
}

export interface AdminCreateServicePayload {
  code: string;
  name: string;
  unit: "trip" | "hour";
  sortOrder?: number;
  status?: "active" | "inactive";
}

export interface AdminUpdateServicePayload {
  name?: string;
  sortOrder?: number;
  status?: "active" | "inactive";
}

export interface AdminCreateAddOnPayload {
  code: string;
  name: string;
  description?: string;
  pricing_type: "FIXED" | "PER_STOP";
  price: number;
  currency?: string;
  status?: "ACTIVE" | "INACTIVE";
}

export interface AdminUpdateAddOnPayload {
  name?: string;
  description?: string;
  pricing_type?: "FIXED" | "PER_STOP";
  price?: number;
  currency?: string;
  status?: "ACTIVE" | "INACTIVE";
}

// ==========================================
// 6. Admin Distance Pricing Rules
// ==========================================

export interface ApiDistanceRule {
  id: number;
  min_distance_km: number;
  max_distance_km: number | null;
  min_inclusive: boolean;
  max_inclusive: boolean;
  surcharge: number;
  currency: string;
  is_contact_support: boolean;
  status: "ACTIVE" | "INACTIVE";
  created_at?: string;
  updated_at?: string;
}

export interface DistanceRulesResponse {
  success: boolean;
  data: ApiDistanceRule[];
}

export interface SingleDistanceRuleResponse {
  success: boolean;
  distance_rule: ApiDistanceRule;
}

export interface AdminCreateDistanceRulePayload {
  min_distance_km: number;
  max_distance_km: number | null;
  min_inclusive?: boolean;
  max_inclusive?: boolean;
  surcharge: number;
  currency?: string;
  is_contact_support?: boolean;
  status?: "ACTIVE" | "INACTIVE";
}

export interface AdminUpdateDistanceRulePayload {
  min_distance_km?: number;
  max_distance_km?: number | null;
  min_inclusive?: boolean;
  max_inclusive?: boolean;
  surcharge?: number;
  currency?: string;
  is_contact_support?: boolean;
  status?: "ACTIVE" | "INACTIVE";
}

// ==========================================
// 7. Operations & Error Contract
// ==========================================

export interface HealthResponse {
  status: "ok" | string;
}

export interface ReadyResponse {
  status: "ok" | string;
  database?: "connected" | string;
}

export interface ApiErrorDetail {
  code: string;
  message: string;
  details?: unknown;
  requestId?: string;
  status?: number;
}
