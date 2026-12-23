import { slugify } from "@/lib/slug";

export interface FleetSeoDefaults {
  metaTitle: string;
  metaDescription: string;
}

/**
 * Initial curated SEO meta_title & meta_description defaults keyed by vehicle slug.
 * Can be customized anytime per vehicle in the Admin Fleet modal.
 */
export const INITIAL_FLEET_SEO: Record<string, FleetSeoDefaults> = {
  "mercedes-e-class": {
    metaTitle: "Mercedes E Class Chauffeur Singapore | Singapore Maxicabs",
    metaDescription:
      "Book a Mercedes E Class limousine in Singapore for airport transfers, corporate travel & city rides. Up to 3 pax & 3 luggage with fixed rates.",
  },
  "mercedes-s-class": {
    metaTitle: "Mercedes S Class VIP Limousine | Singapore Maxicabs",
    metaDescription:
      "Reserve our flagship Mercedes S Class in Singapore for VIP Changi Airport transfers, executive roadshows & special events with private chauffeur.",
  },
  "toyota-alphard-vellfire": {
    metaTitle: "Toyota Alphard & Vellfire 6-Seater | Singapore Maxicabs",
    metaDescription:
      "Travel comfortably in a Toyota Alphard or Vellfire executive MPV in Singapore. Ideal for family airport transfers, business trips & hourly charter.",
  },
  "mercedes-vitoviano": {
    metaTitle: "Mercedes Vito & Viano 7-Seater Cab | Singapore Maxicabs",
    metaDescription:
      "Spacious 7-seater Mercedes Vito/Viano maxi cab in Singapore for Changi Airport transfers, family outings & luggage-heavy group rides at fixed rates.",
  },
  "mercedes-v-class": {
    metaTitle: "Mercedes V-Class 7-Seater MPV | Singapore Maxicabs",
    metaDescription:
      "Hire a luxury 7-seater Mercedes V-Class in Singapore for executive airport arrivals, corporate delegations & private family charters. 24/7 dispatch.",
  },
  "toyota-hiace-13-seater-minibus": {
    metaTitle: "13-Seater Toyota Hiace Minibus | Singapore Maxicabs",
    metaDescription:
      "Book a 13-seater Toyota Hiace minibus in Singapore for group airport transfers, corporate outings & event shuttles with generous luggage capacity.",
  },
  "vip-executive-minibus": {
    metaTitle: "13-Seater VIP Executive Minibus | Singapore Maxicabs",
    metaDescription:
      "Charter a 13-seater VIP Executive Minibus in Singapore for corporate groups, conferences & private group transfers. Transparent fixed pricing.",
  },
  "7-seater-maxi-cab-wheelchair": {
    metaTitle: "7-Seater Wheelchair Maxi Cab | Singapore Maxicabs",
    metaDescription:
      "Safe wheelchair-accessible 7-seater maxi cab in Singapore with hydraulic ramp & Q-Straint locks for Changi Airport transfers, hospital & city trips.",
  },
  "23-seater-coaches": {
    metaTitle: "23-Seater Mini Coach Charter | Singapore Maxicabs",
    metaDescription:
      "Rent a 23-seater mini coach with driver in Singapore for corporate events, school trips, hotel airport transfers & group city tours.",
  },
  "40-seater-coaches": {
    metaTitle: "40-Seater Coach Charter Singapore | Singapore Maxicabs",
    metaDescription:
      "Large-group 40-seater coach rental in Singapore for conferences, weddings, airport arrivals & corporate events with spacious luggage storage.",
  },
  "9-seater-maxi-cab-wheelchair": {
    metaTitle: "9-Seater Wheelchair Maxi Cab | Singapore Maxicabs",
    metaDescription:
      "Accessible 9-seater wheelchair maxi cab in Singapore accommodating families & companions comfortably for Changi Airport & island-wide transfers.",
  },
  "9-seater-minibus": {
    metaTitle: "9-Seater Maxi Cab & Minibus | Singapore Maxicabs",
    metaDescription:
      "Book a 9-seater maxi cab minibus in Singapore for large families and small tour groups. Reliable 24/7 Changi Airport pickup & point-to-point rides.",
  },
  "mercedes-sprinter-w907-15-seater": {
    metaTitle: "Mercedes Sprinter 15-Seater VIP | Singapore Maxicabs",
    metaDescription:
      "Charter a high-roof Mercedes Sprinter W907 15-seater in Singapore for concerts, artists, VIP delegations & event logistics with ample cabin space.",
  },
  "6-seater-maxi-cab": {
    metaTitle: "6-Seater Maxi Cab Singapore | Singapore Maxicabs",
    metaDescription:
      "Book a 6-seater executive maxi cab in Singapore for Changi Airport transfers, family rides & hourly charters with transparent fixed pricing.",
  },
  "7-seater-maxi-cab": {
    metaTitle: "7-Seater Maxi Cab Booking | Singapore Maxicabs",
    metaDescription:
      "Reserve a 7-seater maxi cab in Singapore for comfortable group airport arrivals, departures & city transfers with ample luggage space.",
  },
  "9-seater-maxi-cab": {
    metaTitle: "9-Seater Maxi Cab Minibus | Singapore Maxicabs",
    metaDescription:
      "Hire a spacious 9-seater maxi cab in Singapore for family airport pickups, hotel transfers & private group outings at fixed rates.",
  },
  "13-seater-maxi-cab": {
    metaTitle: "13-Seater Maxi Cab Minibus | Singapore Maxicabs",
    metaDescription:
      "Charter a 13-seater maxi cab minibus in Singapore for group travel, airport transfers, corporate events & sightseeing tours.",
  },
  "6-seater-luxury-maxi-cab": {
    metaTitle: "6-Seater Luxury Alphard Maxi Cab | Singapore Maxicabs",
    metaDescription:
      "Travel VIP in our 6-seater Luxury Toyota Alphard maxi cab with suited chauffeur for executive airport transfers & private Singapore charters.",
  },
  "wheelchair-maxi-cab": {
    metaTitle: "Wheelchair Accessible Maxi Cab | Singapore Maxicabs",
    metaDescription:
      "Book a wheelchair-friendly maxi cab in Singapore equipped with hydraulic lift ramp and 4-point safety locks for safe, comfortable travel.",
  },
};

/**
 * Resolves initial SEO meta title & description for any fleet vehicle.
 */
export function getDefaultFleetSeo(
  name: string,
  slug?: string | null,
  pax?: number | null
): FleetSeoDefaults {
  const candidates = [slug?.toLowerCase().trim(), slugify(name)].filter(
    Boolean
  ) as string[];

  for (const key of candidates) {
    if (INITIAL_FLEET_SEO[key]) {
      return INITIAL_FLEET_SEO[key];
    }
  }

  const cleanName = name?.trim() || "Maxi Cab";
  const paxText = pax && pax > 0 ? ` for up to ${pax} passengers` : "";
  return {
    metaTitle: `${cleanName} Singapore | Singapore Maxicabs`.slice(0, 60),
    metaDescription: `Book our ${cleanName} in Singapore${paxText}. Ideal for Changi Airport transfers, city rides & hourly charter at fixed rates.`.slice(
      0,
      160
    ),
  };
}
