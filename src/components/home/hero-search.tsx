"use client";

import Form from "next/form";
import { useState } from "react";
import { useFormStatus } from "react-dom";

type Mode = "buy" | "rent";

const bedroomOptions = ["Any", "2", "3", "4", "5"] as const;

// Price bands change with the mode: buyers think in totals, renters in yearly rent.
const priceBands: Record<Mode, { label: string; options: { value: string; label: string }[] }> = {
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

const fieldClass =
  "h-[50px] rounded-[14px] border border-white/30 bg-white/10 px-4 text-[15px] font-medium text-white placeholder:text-white/60";
const labelClass = "flex flex-col gap-2 text-xs font-semibold text-white/80";

/*
  The search card in the hero.
  next/form with a string action is a GET form: the fields become search
  params on /properties, so search results are shareable links.
*/
export function HeroSearch() {
  const [mode, setMode] = useState<Mode>("buy");
  const [beds, setBeds] = useState<(typeof bedroomOptions)[number]>("Any");
  const prices = priceBands[mode];

  return (
    <Form
      action="/properties"
      className="flex flex-[0_1_400px] flex-col gap-4 rounded-3xl border border-white/25 bg-ink/40 p-6 text-white shadow-[0_24px_60px_rgba(0,0,0,0.25)] backdrop-blur-[22px]"
    >
      <input type="hidden" name="mode" value={mode} />
      {beds !== "Any" && <input type="hidden" name="beds" value={beds} />}

      <div className="flex items-center justify-between gap-3">
        <h2 className="font-serif text-[28px] leading-none font-medium">Find your next home</h2>
        <div role="tablist" aria-label="Listing type" className="flex rounded-full bg-white/10 p-1">
          {(["buy", "rent"] as const).map((option) => (
            <button
              key={option}
              type="button"
              role="tab"
              aria-selected={mode === option}
              onClick={() => setMode(option)}
              className={`min-h-9 rounded-full px-4 text-[13px] font-semibold capitalize transition-colors ${
                mode === option ? "bg-ivory text-ink" : "text-white"
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      <label className={labelClass}>
        Location
        <input name="location" type="text" placeholder="Maitama, Asokoro, Guzape" className={fieldClass} />
      </label>

      <label className={labelClass}>
        Property type
        <select name="type" defaultValue="" className={fieldClass}>
          <option value="" className="text-ink">Any type</option>
          <option value="detached-duplex" className="text-ink">Detached duplex</option>
          <option value="penthouse" className="text-ink">Penthouse</option>
          <option value="terrace" className="text-ink">Terrace</option>
          <option value="land" className="text-ink">Land</option>
        </select>
      </label>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-xs font-semibold text-white/80">Bedrooms</legend>
        <div className="flex flex-wrap gap-1.5">
          {bedroomOptions.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={beds === option}
              onClick={() => setBeds(option)}
              className={`h-11 min-w-[52px] rounded-full border px-3.5 text-[13px] font-semibold transition-colors ${
                beds === option ? "border-white bg-white text-ink" : "border-white/30 bg-white/10 text-white"
              }`}
            >
              {option === "Any" ? "Any" : `${option}+`}
            </button>
          ))}
        </div>
      </fieldset>

      <label className={labelClass}>
        {prices.label}
        {/* key resets the choice when switching between buy and rent bands */}
        <select key={mode} name="price" defaultValue="" className={fieldClass}>
          <option value="" className="text-ink">Any price</option>
          {prices.options.map((band) => (
            <option key={band.value} value={band.value} className="text-ink">
              {band.label}
            </option>
          ))}
        </select>
      </label>

      <SearchButton />
    </Form>
  );
}

/*
  Disabled while the search is navigating, so a double tap
  can never fire the search twice.
*/
function SearchButton() {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      aria-disabled={pending}
      className="flex h-[54px] items-center justify-center gap-2.5 rounded-[14px] bg-champagne text-[15px] font-bold text-ink transition-colors hover:bg-champagne-light disabled:cursor-wait disabled:opacity-70"
    >
      {pending ? "Searching…" : "Search homes"}
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M5 12h14M13 6l6 6-6 6" />
      </svg>
    </button>
  );
}
