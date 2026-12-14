import { type Filters, type Mode, type PropertyType, propertyTypes, toSlug } from "./filters";

/*
  30 sample listings across Abuja.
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
};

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
  ["maitama-house", "The Maitama House", "Maitama", "Gana Street", "For sale", "detached-duplex", 5, 6, 620, 1_200_000_000, ["Swimming pool", "Two room BQ", "Garden", "Parking for four cars"]],
  ["asokoro-garden-terrace", "Garden terrace on Yakubu Gowon Crescent", "Asokoro", "Yakubu Gowon Crescent", "For sale", "terrace", 4, 5, 340, 420_000_000, ["Private garden", "One room BQ", "Fitted kitchen"]],
  ["wuse-2-penthouse", "Serviced penthouse with city views", "Wuse 2", "Aminu Kano Crescent", "For rent", "penthouse", 3, 4, 210, 18_000_000, ["Fully serviced", "Gym and pool", "24 hour power", "Lift access"]],
  ["guzape-hillside-villas", "Hillside villas, completing next year", "Guzape", "Guzape Hills", "Off plan", "detached-duplex", 5, 6, 480, 550_000_000, ["Payment plan available", "City views", "Gated community"]],
  ["maitama-usuma-duplex", "Detached duplex with pool and BQ", "Maitama", "Usuma Street", "For sale", "detached-duplex", 6, 7, 700, 1_650_000_000, ["Swimming pool", "Cinema room", "Two room BQ", "Smart home system"]],
  ["asokoro-lobito-home", "Five bedroom home near the diplomatic zone", "Asokoro", "Lobito Crescent", "For sale", "detached-duplex", 5, 6, 560, 950_000_000, ["Gatehouse", "Garden", "Study", "Parking for five cars"]],
  ["katampe-semi-detached", "New semi detached duplex with study", "Katampe Extension", "Diplomatic Drive", "For sale", "semi-detached-duplex", 4, 5, 320, 280_000_000, ["Study", "One room BQ", "Newly built"]],
  ["life-camp-corner-terrace", "Corner terrace near the expressway", "Life Camp", "Gwarinpa Expressway", "For sale", "terrace", 4, 4, 260, 195_000_000, ["Corner plot", "Fitted kitchen", "Estate security"]],
  ["jabi-lake-apartment", "Two bedroom apartment by Jabi Lake", "Jabi", "Jabi Lake Road", "For rent", "apartment", 2, 2, 120, 7_500_000, ["Lake views", "Shared pool", "24 hour security"]],
  ["gwarinpa-bungalow", "Three bedroom bungalow on a quiet close", "Gwarinpa", "6th Avenue", "For sale", "bungalow", 3, 3, 180, 95_000_000, ["Large compound", "Boys quarters", "Borehole"]],
  ["wuye-rooftop-terrace", "Four bedroom terrace with rooftop lounge", "Wuye", "Wuye District", "For sale", "terrace", 4, 5, 290, 230_000_000, ["Rooftop lounge", "Fitted kitchen", "Estate security"]],
  ["maitama-serviced-apartment", "Three bedroom serviced apartment", "Maitama", "Aguiyi Ironsi Street", "For rent", "apartment", 3, 3, 190, 22_000_000, ["Fully serviced", "24 hour power", "Gym"]],
  ["asokoro-penthouse", "Penthouse with private terrace", "Asokoro", "Ngozi Okonjo Iweala Way", "For sale", "penthouse", 4, 5, 360, 680_000_000, ["Private terrace", "Lift access", "Concierge"]],
  ["guzape-plot", "1,200 m² residential plot with C of O", "Guzape", "Guzape District", "For sale", "land", 0, 0, 1200, 250_000_000, ["Certificate of Occupancy", "Fenced", "Road access"]],
  ["katampe-offplan-terraces", "Off plan terraces, phase two", "Katampe Extension", "Katampe Hill", "Off plan", "terrace", 4, 4, 240, 165_000_000, ["Payment plan available", "Estate gym", "Children's play area"]],
  ["lokogoma-estate-duplex", "Four bedroom duplex in a gated estate", "Lokogoma", "Lokogoma District", "For sale", "detached-duplex", 4, 5, 300, 140_000_000, ["Gated estate", "One room BQ", "Borehole"]],
  ["wuse-2-studio-plus", "One bedroom apartment off Adetokunbo Ademola", "Wuse 2", "Adetokunbo Ademola Crescent", "For rent", "apartment", 1, 1, 75, 5_500_000, ["Furnished", "24 hour power", "Walk to restaurants"]],
  ["jabi-townhouse", "Townhouse with garden near Jabi Mall", "Jabi", "Obafemi Awolowo Way", "For rent", "terrace", 4, 4, 250, 12_000_000, ["Private garden", "Estate security", "Family lounge"]],
  ["life-camp-duplex", "Detached duplex with BQ", "Life Camp", "Life Camp Road", "For rent", "detached-duplex", 5, 5, 380, 15_000_000, ["Two room BQ", "Garden", "Parking for four cars"]],
  ["gwarinpa-estate-flat", "Three bedroom flat in an estate", "Gwarinpa", "3rd Avenue", "For rent", "apartment", 3, 3, 140, 3_800_000, ["Estate security", "Borehole", "Parking"]],
  ["maitama-boutique-residences", "Boutique residences, completing 2028", "Maitama", "Mississippi Street", "Off plan", "apartment", 3, 4, 220, 420_000_000, ["Payment plan available", "Rooftop pool", "Concierge"]],
  ["asokoro-cinema-home", "Six bedroom home with cinema room", "Asokoro", "Jimmy Carter Street", "For rent", "detached-duplex", 6, 7, 750, 45_000_000, ["Cinema room", "Swimming pool", "Three room BQ"]],
  ["guzape-semi-detached", "Semi detached duplex with city view", "Guzape", "Guzape Hills", "For sale", "semi-detached-duplex", 4, 5, 310, 330_000_000, ["City views", "Balconies", "One room BQ"]],
  ["katampe-family-terrace", "Four bedroom terrace with family lounge", "Katampe Extension", "Katampe Main", "For rent", "terrace", 4, 5, 270, 9_000_000, ["Family lounge", "Estate security", "Fitted kitchen"]],
  ["wuye-gym-apartment", "Two bedroom apartment with gym access", "Wuye", "Wuye District", "For rent", "apartment", 2, 2, 110, 4_500_000, ["Gym access", "24 hour power", "Parking"]],
  ["lokogoma-plot", "600 m² plot in a developing estate", "Lokogoma", "Lokogoma District", "For sale", "land", 0, 0, 600, 35_000_000, ["Estate allocation", "Survey plan", "Road access"]],
  ["jabi-lakeside-offplan", "Lakeside apartments, off plan", "Jabi", "Jabi Lake Road", "Off plan", "apartment", 2, 3, 135, 120_000_000, ["Payment plan available", "Lake views", "Shared pool"]],
  ["maitama-penthouse", "Penthouse with panoramic views", "Maitama", "IBB Way", "For rent", "penthouse", 4, 5, 320, 35_000_000, ["Panoramic views", "Private lift", "Fully serviced"]],
  ["gwarinpa-third-avenue-duplex", "Five bedroom duplex on 3rd Avenue", "Gwarinpa", "3rd Avenue", "For sale", "detached-duplex", 5, 6, 400, 210_000_000, ["Two room BQ", "Garden", "Borehole"]],
  ["life-camp-apartment", "Three bedroom apartment near Life Camp junction", "Life Camp", "Life Camp Junction", "For rent", "apartment", 3, 3, 150, 6_500_000, ["Estate security", "24 hour power", "Parking"]],
];

export const listings: Listing[] = rows.map(
  ([id, title, area, street, status, type, bedrooms, bathrooms, size, price, features], index) => ({
    id,
    title,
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

    if (filters.location) {
      const wanted = toSlug(filters.location);
      const matches = toSlug(listing.area).includes(wanted) || toSlug(listing.street).includes(wanted);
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

/* Homes like this one: same area first, then same mode, never itself. */
export function similarListings(listing: Listing, count = 3) {
  const others = listings.filter((item) => item.id !== listing.id);
  const sameArea = others.filter((item) => item.area === listing.area);
  const sameMode = others.filter((item) => item.area !== listing.area && item.mode === listing.mode);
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
