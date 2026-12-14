/*
  Filter options and URL parsing, shared by the server (listings query)
  and the client (homepage search, filter bar).
  Keep this file free of listing data so it stays tiny in the browser bundle.
*/

export type Mode = "buy" | "rent";

export const cities = ["Abuja", "Lagos", "Port Harcourt", "Ibadan", "Enugu"] as const;

export type City = (typeof cities)[number];

// Areas per city, in the order they appear in the filter.
export const areasByCity: Record<City, string[]> = {
  Abuja: ["Maitama", "Asokoro", "Guzape", "Wuse 2", "Wuye", "Jabi", "Katampe Extension", "Life Camp", "Gwarinpa", "Lokogoma"],
  Lagos: ["Banana Island", "Ikoyi", "Victoria Island", "Eko Atlantic", "Lekki", "Ajah", "Ikeja GRA", "Magodo", "Yaba"],
  "Port Harcourt": ["Old GRA", "New GRA", "Trans Amadi", "Rumuibekwe", "Eliozu"],
  Ibadan: ["Bodija", "Jericho", "Akobo"],
  Enugu: ["Independence Layout", "GRA", "Trans Ekulu"],
};

export const propertyTypes = [
  { value: "detached-duplex", label: "Detached duplex" },
  { value: "semi-detached-duplex", label: "Semi detached duplex" },
  { value: "terrace", label: "Terrace" },
  { value: "penthouse", label: "Penthouse" },
  { value: "apartment", label: "Apartment" },
  { value: "bungalow", label: "Bungalow" },
  { value: "land", label: "Land" },
] as const;

export type PropertyType = (typeof propertyTypes)[number]["value"];

// Buyers think in totals, renters in yearly rent, so each mode has its own bands.
export const priceBands: Record<Mode, { label: string; options: { value: string; label: string }[] }> = {
  buy: {
    label: "Budget",
    options: [
      { value: "0-250000000", label: "Under ₦250m" },
      { value: "250000000-750000000", label: "₦250m to ₦750m" },
      { value: "750000000-", label: "Above ₦750m" },
    ],
  },
  rent: {
    label: "Rent per year",
    options: [
      { value: "0-10000000", label: "Under ₦10m" },
      { value: "10000000-30000000", label: "₦10m to ₦30m" },
      { value: "30000000-", label: "Above ₦30m" },
    ],
  },
};

export const bedroomOptions = ["2", "3", "4", "5"] as const;

export const sortOptions = [
  { value: "newest", label: "Newest first" },
  { value: "price-asc", label: "Price, low to high" },
  { value: "price-desc", label: "Price, high to low" },
] as const;

export type Filters = {
  mode?: Mode;
  city?: string;
  location?: string;
  type?: string;
  beds?: number;
  price?: string;
  offPlan: boolean;
  sort: string;
  page: number;
};

type RawParams = Record<string, string | string[] | undefined>;

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)?.trim() || undefined;

/* Turns ?mode=rent&beds=3 into a typed object, ignoring anything invalid. */
export function parseFilters(params: RawParams): Filters {
  const mode = first(params.mode);
  const beds = Number(first(params.beds));
  const page = Number(first(params.page));
  const sort = first(params.sort);

  return {
    mode: mode === "buy" || mode === "rent" ? mode : undefined,
    city: first(params.city)?.toLowerCase(),
    location: first(params.location)?.toLowerCase(),
    type: first(params.type),
    beds: Number.isInteger(beds) && beds > 0 ? beds : undefined,
    price: first(params.price),
    offPlan: first(params.status) === "off-plan",
    sort: sortOptions.some((option) => option.value === sort) ? sort! : "newest",
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

export const toSlug = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

/*
  The same search always becomes the same text, whatever order the
  filters were picked in. Saved searches use it to spot duplicates.
*/
export function canonicalQuery(filters: Filters) {
  const query = new URLSearchParams();
  if (filters.mode) query.set("mode", filters.mode);
  if (filters.offPlan) query.set("status", "off-plan");
  if (filters.city) query.set("city", filters.city);
  if (filters.location) query.set("location", toSlug(filters.location));
  if (filters.type) query.set("type", filters.type);
  if (filters.beds) query.set("beds", String(filters.beds));
  if (filters.price) query.set("price", filters.price);
  return query.toString();
}

/* A readable name for a search: "Homes to rent · Lekki, Lagos · 3+ beds · ₦10m to ₦30m". */
export function describeFilters(filters: Filters) {
  const parts: string[] = [];
  const typeLabel = propertyTypes.find((type) => type.value === filters.type)?.label;

  if (filters.offPlan) parts.push("New developments");
  else if (filters.mode === "rent") parts.push(typeLabel ? `${typeLabel}s to rent` : "Homes to rent");
  else if (filters.mode === "buy") parts.push(typeLabel ? `${typeLabel}s for sale` : "Homes for sale");
  else parts.push(typeLabel ? `${typeLabel}s` : "All homes");

  const city = cities.find((name) => toSlug(name) === filters.city);
  const area = filters.location
    ? Object.values(areasByCity).flat().find((name) => toSlug(name) === toSlug(filters.location!)) ??
      filters.location.replace(/-/g, " ")
    : undefined;
  const place = [area, city].filter(Boolean).join(", ");
  if (place) parts.push(place);

  if (filters.beds) parts.push(`${filters.beds}+ beds`);

  if (filters.price) {
    const band = [...priceBands.buy.options, ...priceBands.rent.options].find((option) => option.value === filters.price);
    if (band) parts.push(band.label);
  }

  return parts.join(" · ");
}
