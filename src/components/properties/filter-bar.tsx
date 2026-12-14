"use client";

import Form from "next/form";
import Link from "next/link";
import { useState } from "react";
import { PendingSubmit } from "@/components/pending-submit";
import { type Filters, areasByCity, bedroomOptions, cities, priceBands, propertyTypes, sortOptions, toSlug } from "@/lib/filters";

const selectClass =
  "h-12 w-full rounded-xl border border-line bg-white px-3.5 text-[15px] font-medium tracking-normal normal-case text-ink-soft disabled:cursor-not-allowed disabled:bg-ivory disabled:text-muted";
const labelClass = "flex flex-col gap-1.5 text-[11px] font-semibold tracking-[0.12em] text-muted uppercase";

/*
  Filters for the listings page. Submitting reloads /properties with the
  choices in the URL, and the server does the filtering, the same way
  the Supabase query will later.
*/
export function FilterBar({ filters }: { filters: Filters }) {
  const [mode, setMode] = useState<string>(filters.mode ?? "");
  const [city, setCity] = useState<string>(filters.city ?? "");
  const cityName = cities.find((name) => toSlug(name) === city);
  const bands = mode === "buy" || mode === "rent" ? priceBands[mode] : null;

  return (
    <Form
      action="/properties"
      className="relative z-10 grid grid-cols-[repeat(auto-fit,minmax(min(100%,140px),1fr))] items-end gap-4 rounded-3xl bg-white p-5 shadow-[0_24px_60px_rgba(14,19,17,0.12)]"
    >
      {filters.offPlan && <input type="hidden" name="status" value="off-plan" />}

      <fieldset className="col-span-full flex flex-wrap items-center justify-between gap-3">
        <legend className="sr-only">Buy or rent</legend>
        <div className="flex rounded-full bg-ivory p-1">
          {[
            ["", "All"],
            ["buy", "Buy"],
            ["rent", "Rent"],
          ].map(([value, label]) => (
            <label
              key={label}
              className={`cursor-pointer rounded-full px-5 py-2.5 text-sm font-semibold transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-champagne ${
                mode === value ? "bg-ink text-ivory" : "text-body"
              }`}
            >
              <input
                type="radio"
                name="mode"
                value={value}
                checked={mode === value}
                onChange={() => setMode(value)}
                className="sr-only"
              />
              {label}
            </label>
          ))}
        </div>
        <Link href="/properties" className="border-b border-ink-soft pb-0.5 text-sm font-semibold">
          Clear filters
        </Link>
      </fieldset>

      <label className={labelClass}>
        City
        <select name="city" value={city} onChange={(event) => setCity(event.target.value)} className={selectClass}>
          <option value="">All cities</option>
          {cities.map((name) => (
            <option key={name} value={toSlug(name)}>
              {name}
            </option>
          ))}
        </select>
      </label>

      <label className={labelClass}>
        Area
        {/* key resets the area when the city changes, so a Lagos area never sticks to Abuja */}
        <select
          key={city}
          name="location"
          defaultValue={city === (filters.city ?? "") ? (filters.location ?? "") : ""}
          className={selectClass}
        >
          <option value="">All areas</option>
          {cityName
            ? areasByCity[cityName].map((area) => (
                <option key={area} value={toSlug(area)}>
                  {area}
                </option>
              ))
            : cities.map((name) => (
                <optgroup key={name} label={name}>
                  {areasByCity[name].map((area) => (
                    <option key={area} value={toSlug(area)}>
                      {area}
                    </option>
                  ))}
                </optgroup>
              ))}
        </select>
      </label>

      <label className={labelClass}>
        Type
        <select name="type" defaultValue={filters.type ?? ""} className={selectClass}>
          <option value="">Any type</option>
          {propertyTypes.map((type) => (
            <option key={type.value} value={type.value}>
              {type.label}
            </option>
          ))}
        </select>
      </label>

      <label className={labelClass}>
        Bedrooms
        <select name="beds" defaultValue={filters.beds ? String(filters.beds) : ""} className={selectClass}>
          <option value="">Any</option>
          {bedroomOptions.map((beds) => (
            <option key={beds} value={beds}>
              {beds}+
            </option>
          ))}
        </select>
      </label>

      <label className={labelClass}>
        {bands?.label ?? "Price"}
        {/* Price bands only make sense once buy or rent is chosen. */}
        <select
          key={mode}
          name="price"
          defaultValue={mode === filters.mode ? (filters.price ?? "") : ""}
          disabled={!bands}
          className={selectClass}
        >
          <option value="">{bands ? "Any price" : "Buy or rent first"}</option>
          {bands?.options.map((band) => (
            <option key={band.value} value={band.value}>
              {band.label}
            </option>
          ))}
        </select>
      </label>

      <label className={labelClass}>
        Sort
        <select name="sort" defaultValue={filters.sort} className={selectClass}>
          {sortOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      <PendingSubmit
        label="Show homes"
        pendingLabel="Loading…"
        className="h-12 rounded-xl bg-ink text-sm text-ivory hover:bg-ink-soft"
      />
    </Form>
  );
}
