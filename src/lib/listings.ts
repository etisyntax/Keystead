import { type City, type Filters, type Mode, type PropertyType, propertyTypes, toSlug } from "./filters";

/*
  40 sample listings across five Nigerian cities.
  The shape of Listing is the draft for the Supabase "listings" table, and
  queryListings() mirrors the query we will run there, so swapping this file
  for real data later should not touch any page.
  Prices are realistic samples for a demo, not live market data.
*/

export type ListingStatus = "For sale" | "For rent" | "Off plan";

export type Agent = { id: string; name: string; agency: string };

export type Listing = {
  id: string;
  title: string;
  city: City;
  area: string;
  street: string;
  mode: Mode;
  status: ListingStatus;
  type: PropertyType;
  bedrooms: number;
  bathrooms: number;
  size: number; // m², interior for homes, plot size for land
  price: number; // naira; yearly rent when mode is "rent"
  features: string[];
  agentId: string;
  /** Sold or let homes drop out of search but their pages stay up. */
  availability: Availability;
  description: string;
  /** Storage paths of the photos, cover first. Empty for sample homes. */
  images: string[];
};

export type Availability = "available" | "sold" | "let";

export const agents: Agent[] = [
  { id: "amara-okafor", name: "Amara Okafor", agency: "Northgate Realty" },
  { id: "tunde-bello", name: "Tunde Bello", agency: "Cedar and Stone Homes" },
  { id: "halima-yusuf", name: "Halima Yusuf", agency: "Crestline Properties" },
  { id: "chidi-eze", name: "Chidi Eze", agency: "Meridian Estates" },
  { id: "ifeoma-nwosu", name: "Ifeoma Nwosu", agency: "Arbor Homes" },
];

type Row = [
  id: string,
  title: string,
  city: City,
  area: string,
  street: string,
  status: ListingStatus,
  type: PropertyType,
  bedrooms: number,
  bathrooms: number,
  size: number,
  price: number,
  features: string[],
];

const rows: Row[] = [
  // Abuja
  ["maitama-house", "The Maitama House", "Abuja", "Maitama", "Gana Street", "For sale", "detached-duplex", 5, 6, 620, 1_200_000_000, ["Swimming pool", "Two room BQ", "Garden", "Parking for four cars"]],
  ["asokoro-garden-terrace", "Garden terrace on Yakubu Gowon Crescent", "Abuja", "Asokoro", "Yakubu Gowon Crescent", "For sale", "terrace", 4, 5, 340, 420_000_000, ["Private garden", "One room BQ", "Fitted kitchen"]],
  ["wuse-2-penthouse", "Serviced penthouse with city views", "Abuja", "Wuse 2", "Aminu Kano Crescent", "For rent", "penthouse", 3, 4, 210, 18_000_000, ["Fully serviced", "Gym and pool", "24 hour power", "Lift access"]],
  ["guzape-hillside-villas", "Hillside villas, completing next year", "Abuja", "Guzape", "Guzape Hills", "Off plan", "detached-duplex", 5, 6, 480, 550_000_000, ["Payment plan available", "City views", "Gated community"]],
  ["maitama-usuma-duplex", "Detached duplex with pool and BQ", "Abuja", "Maitama", "Usuma Street", "For sale", "detached-duplex", 6, 7, 700, 1_650_000_000, ["Swimming pool", "Cinema room", "Two room BQ", "Smart home system"]],
  ["asokoro-lobito-home", "Five bedroom home near the diplomatic zone", "Abuja", "Asokoro", "Lobito Crescent", "For sale", "detached-duplex", 5, 6, 560, 950_000_000, ["Gatehouse", "Garden", "Study", "Parking for five cars"]],
  ["katampe-semi-detached", "New semi detached duplex with study", "Abuja", "Katampe Extension", "Diplomatic Drive", "For sale", "semi-detached-duplex", 4, 5, 320, 280_000_000, ["Study", "One room BQ", "Newly built"]],
  ["jabi-lake-apartment", "Two bedroom apartment by Jabi Lake", "Abuja", "Jabi", "Jabi Lake Road", "For rent", "apartment", 2, 2, 120, 7_500_000, ["Lake views", "Shared pool", "24 hour security"]],
  ["gwarinpa-bungalow", "Three bedroom bungalow on a quiet close", "Abuja", "Gwarinpa", "6th Avenue", "For sale", "bungalow", 3, 3, 180, 95_000_000, ["Large compound", "Boys quarters", "Borehole"]],
  ["maitama-serviced-apartment", "Three bedroom serviced apartment", "Abuja", "Maitama", "Aguiyi Ironsi Street", "For rent", "apartment", 3, 3, 190, 22_000_000, ["Fully serviced", "24 hour power", "Gym"]],
  ["guzape-plot", "1,200 m² residential plot with C of O", "Abuja", "Guzape", "Guzape District", "For sale", "land", 0, 0, 1200, 250_000_000, ["Certificate of Occupancy", "Fenced", "Road access"]],
  ["katampe-offplan-terraces", "Off plan terraces, phase two", "Abuja", "Katampe Extension", "Katampe Hill", "Off plan", "terrace", 4, 4, 240, 165_000_000, ["Payment plan available", "Estate gym", "Children's play area"]],
  ["life-camp-duplex", "Detached duplex with BQ", "Abuja", "Life Camp", "Life Camp Road", "For rent", "detached-duplex", 5, 5, 380, 15_000_000, ["Two room BQ", "Garden", "Parking for four cars"]],
  ["asokoro-cinema-home", "Six bedroom home with cinema room", "Abuja", "Asokoro", "Jimmy Carter Street", "For rent", "detached-duplex", 6, 7, 750, 45_000_000, ["Cinema room", "Swimming pool", "Three room BQ"]],
  ["wuye-gym-apartment", "Two bedroom apartment with gym access", "Abuja", "Wuye", "Wuye District", "For rent", "apartment", 2, 2, 110, 4_500_000, ["Gym access", "24 hour power", "Parking"]],
  ["lokogoma-estate-duplex", "Four bedroom duplex in a gated estate", "Abuja", "Lokogoma", "Lokogoma District", "For sale", "detached-duplex", 4, 5, 300, 140_000_000, ["Gated estate", "One room BQ", "Borehole"]],

  // Lagos
  ["banana-island-waterfront", "Waterfront mansion on Banana Island", "Lagos", "Banana Island", "Ocean Parade", "For sale", "detached-duplex", 6, 7, 1100, 3_500_000_000, ["Private jetty", "Swimming pool", "Lift", "Staff quarters"]],
  ["ikoyi-bourdillon-apartment", "Three bedroom apartment off Bourdillon Road", "Lagos", "Ikoyi", "Bourdillon Road", "For sale", "apartment", 3, 4, 240, 650_000_000, ["Pool and gym", "24 hour power", "Underground parking"]],
  ["ikoyi-parkview-rent", "Four bedroom terrace in Parkview Estate", "Lagos", "Ikoyi", "Parkview Estate", "For rent", "terrace", 4, 5, 320, 40_000_000, ["Estate security", "BQ", "Fitted kitchen"]],
  ["victoria-island-penthouse", "Penthouse with lagoon views", "Lagos", "Victoria Island", "Adeola Odeku Street", "For rent", "penthouse", 4, 5, 380, 55_000_000, ["Lagoon views", "Private terrace", "Concierge", "Fully serviced"]],
  ["eko-atlantic-residences", "Ocean view residences, completing 2028", "Lagos", "Eko Atlantic", "Eko Boulevard", "Off plan", "apartment", 3, 4, 260, 900_000_000, ["Payment plan available", "Ocean views", "Smart home system"]],
  ["lekki-phase-1-duplex", "Detached duplex in Lekki Phase 1", "Lagos", "Lekki", "Admiralty Way", "For sale", "detached-duplex", 5, 6, 450, 450_000_000, ["Swimming pool", "BQ", "Estate security"]],
  ["lekki-chevron-terrace", "Four bedroom terrace near Chevron", "Lagos", "Lekki", "Chevron Drive", "For rent", "terrace", 4, 5, 260, 12_000_000, ["Gated estate", "BQ", "24 hour power"]],
  ["lekki-plot", "650 m² plot in a gated Lekki estate", "Lagos", "Lekki", "Lekki Peninsula", "For sale", "land", 0, 0, 650, 150_000_000, ["Governor's Consent", "Gated estate", "Dry land"]],
  ["ikeja-gra-home", "Five bedroom home in Ikeja GRA", "Lagos", "Ikeja GRA", "Isaac John Street", "For sale", "detached-duplex", 5, 6, 520, 600_000_000, ["Large garden", "Two room BQ", "Gatehouse"]],
  ["magodo-terrace", "Four bedroom terrace in Magodo Phase 2", "Lagos", "Magodo", "Shangisha", "For sale", "terrace", 4, 4, 280, 180_000_000, ["Estate security", "Fitted kitchen", "Parking"]],
  ["ajah-semi-detached", "Semi detached duplex off Lekki Ajah expressway", "Lagos", "Ajah", "Abraham Adesanya", "For sale", "semi-detached-duplex", 4, 5, 300, 120_000_000, ["Newly built", "BQ", "Gated estate"]],
  ["yaba-apartment", "Two bedroom apartment near the tech hub", "Lagos", "Yaba", "Herbert Macaulay Way", "For rent", "apartment", 2, 2, 95, 3_500_000, ["Walk to offices", "Prepaid meter", "Parking"]],

  // Port Harcourt
  ["old-gra-ph-duplex", "Detached duplex in Old GRA", "Port Harcourt", "Old GRA", "Forces Avenue", "For sale", "detached-duplex", 5, 6, 480, 250_000_000, ["Large compound", "BQ", "Borehole"]],
  ["new-gra-ph-rent", "Four bedroom duplex in New GRA", "Port Harcourt", "New GRA", "Tombia Street", "For rent", "detached-duplex", 4, 5, 350, 8_000_000, ["BQ", "Gated street", "Parking for three cars"]],
  ["peter-odili-terrace", "Four bedroom terrace on Peter Odili Road", "Port Harcourt", "Trans Amadi", "Peter Odili Road", "For sale", "terrace", 4, 4, 260, 120_000_000, ["Estate security", "Fitted kitchen", "Borehole"]],
  ["trans-amadi-apartment", "Three bedroom flat in Trans Amadi", "Port Harcourt", "Trans Amadi", "Trans Amadi Layout", "For rent", "apartment", 3, 3, 140, 3_000_000, ["Prepaid meter", "Parking", "Estate security"]],
  ["rumuibekwe-estate-duplex", "Semi detached duplex in Rumuibekwe estate", "Port Harcourt", "Rumuibekwe", "Shell Location Road", "For sale", "semi-detached-duplex", 4, 4, 250, 95_000_000, ["Gated estate", "BQ", "Borehole"]],
  ["eliozu-offplan", "Off plan terraces in Eliozu", "Port Harcourt", "Eliozu", "Eliozu Road", "Off plan", "terrace", 3, 4, 200, 65_000_000, ["Payment plan available", "Gated estate", "Children's play area"]],

  // Ibadan
  ["bodija-detached", "Detached house in Bodija", "Ibadan", "Bodija", "Awolowo Avenue", "For sale", "detached-duplex", 5, 5, 420, 110_000_000, ["Large compound", "BQ", "Borehole"]],
  ["jericho-bungalow", "Three bedroom bungalow in Jericho GRA", "Ibadan", "Jericho", "Jericho GRA", "For rent", "bungalow", 3, 3, 200, 2_500_000, ["Quiet street", "Garden", "Parking"]],
  ["akobo-plot", "900 m² plot in Akobo", "Ibadan", "Akobo", "Akobo Road", "For sale", "land", 0, 0, 900, 18_000_000, ["Survey plan", "Fenced", "Road access"]],

  // Enugu
  ["independence-layout-duplex", "Detached duplex in Independence Layout", "Enugu", "Independence Layout", "Nike Lake Road", "For sale", "detached-duplex", 5, 6, 450, 180_000_000, ["Swimming pool", "BQ", "Gatehouse"]],
  ["gra-enugu-apartment", "Two bedroom apartment in GRA Enugu", "Enugu", "GRA", "Ogui Road", "For rent", "apartment", 2, 2, 110, 2_200_000, ["Prepaid meter", "Parking", "Estate security"]],
  ["trans-ekulu-terrace", "Four bedroom terrace in Trans Ekulu", "Enugu", "Trans Ekulu", "Trans Ekulu Estate", "For sale", "terrace", 4, 4, 240, 75_000_000, ["Gated estate", "Fitted kitchen", "Borehole"]],
];

export const listings: Listing[] = rows.map(
  ([id, title, city, area, street, status, type, bedrooms, bathrooms, size, price, features], index) => ({
    id,
    title,
    city,
    area,
    street,
    mode: status === "For rent" ? "rent" : "buy",
    status,
    type,
    bedrooms,
    bathrooms,
    size,
    price,
    features,
    agentId: agents[index % agents.length].id,
    availability: "available",
    description: "",
    images: [],
  }),
);

export const PAGE_SIZE = 12;

/* The same filtering and sorting the Supabase query will do. */
export function queryListings(filters: Filters) {
  let results = listings.filter((listing) => {
    if (filters.mode && listing.mode !== filters.mode) return false;
    if (filters.offPlan && listing.status !== "Off plan") return false;
    if (filters.type && listing.type !== filters.type) return false;
    if (filters.beds && listing.bedrooms < filters.beds) return false;

    if (filters.city && toSlug(listing.city) !== filters.city) return false;

    // location is an area slug from the filter bar, or free text from the homepage search
    if (filters.location) {
      const wanted = toSlug(filters.location);
      const matches = [listing.area, listing.street, listing.city].some((place) => toSlug(place).includes(wanted));
      if (!matches) return false;
    }

    if (filters.price) {
      const [min, max] = filters.price.split("-").map((part) => (part ? Number(part) : undefined));
      if (min !== undefined && listing.price < min) return false;
      if (max !== undefined && listing.price > max) return false;
    }

    return true;
  });

  if (filters.sort === "price-asc") results = [...results].sort((a, b) => a.price - b.price);
  if (filters.sort === "price-desc") results = [...results].sort((a, b) => b.price - a.price);

  const total = results.length;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(filters.page, pageCount);

  return {
    items: results.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    total,
    page,
    pageCount,
  };
}

export const getListing = (id: string) => listings.find((listing) => listing.id === id);

export const getAgent = (id: string) => agents.find((agent) => agent.id === id)!;

/* Homes like this one: same area first, then same city and mode, never itself. */
export function similarListings(listing: Listing, count = 3) {
  const others = listings.filter((item) => item.id !== listing.id);
  const sameArea = others.filter((item) => item.area === listing.area);
  const sameMode = others.filter(
    (item) => item.area !== listing.area && item.city === listing.city && item.mode === listing.mode,
  );
  return [...sameArea, ...sameMode].slice(0, count);
}

export const typeLabel = (type: PropertyType) => propertyTypes.find((option) => option.value === type)!.label;

/* ₦1.65bn, ₦420m, ₦18m / year, From ₦165m */
export function formatPrice(listing: Pick<Listing, "price" | "mode" | "status">) {
  const { price } = listing;
  const short =
    price >= 1_000_000_000
      ? `₦${trim(price / 1_000_000_000)}bn`
      : price >= 1_000_000
        ? `₦${trim(price / 1_000_000)}m`
        : `₦${price.toLocaleString("en-NG")}`;

  if (listing.mode === "rent") return `${short} / year`;
  if (listing.status === "Off plan") return `From ${short}`;
  return short;
}

const trim = (value: number) => Number(value.toFixed(2)).toString();

/* One-line facts: "5 bed · 6 bath · 620 m²", or the plot size for land. */
export function listingFacts(listing: Listing) {
  if (listing.type === "land") return `${listing.size.toLocaleString("en-NG")} m² plot`;
  return `${listing.bedrooms} bed · ${listing.bathrooms} bath · ${listing.size} m²`;
}

/* The badge on a listing: "Sold" or "Let" once it is gone, otherwise its market status. */
export const statusBadge = (listing: Pick<Listing, "status" | "availability">) =>
  listing.availability === "sold" ? "Sold" : listing.availability === "let" ? "Let" : listing.status;
