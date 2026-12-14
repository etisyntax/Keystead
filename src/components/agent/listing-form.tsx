"use client";

import { useActionState, useState } from "react";
import type { ListingFormState } from "@/app/dashboard/actions";
import { areasByCity, cities, propertyTypes } from "@/lib/filters";

const fieldClass = "h-12 w-full rounded-xl border border-line bg-white px-4 text-[15px] text-ink-soft";
const labelClass = "flex flex-col gap-1.5 text-xs font-semibold text-body";

export type ListingDefaults = {
  title?: string;
  city?: string;
  area?: string;
  street?: string;
  status?: string;
  type?: string;
  bedrooms?: number;
  bathrooms?: number;
  size?: number;
  price?: number;
  description?: string;
  features?: string[];
};

type ListingFormProps = {
  action: (state: ListingFormState, formData: FormData) => Promise<ListingFormState>;
  defaults?: ListingDefaults;
  submitLabel: string;
  pendingLabel: string;
};

/*
  Listing details form, for new listings and edits.
  The area list follows the chosen city; bedrooms and bathrooms
  disappear for land. Pending state blocks a double submit.
*/
export function ListingForm({ action, defaults = {}, submitLabel, pendingLabel }: ListingFormProps) {
  const [state, formAction, pending] = useActionState<ListingFormState, FormData>(action, undefined);
  const [city, setCity] = useState(defaults.city ?? "");
  const [type, setType] = useState(defaults.type ?? "");
  const areas = city ? areasByCity[city as (typeof cities)[number]] ?? [] : [];

  return (
    <form action={formAction} className="flex flex-col gap-6">
      <label className={labelClass}>
        Title
        <input
          name="title"
          required
          minLength={5}
          maxLength={120}
          defaultValue={defaults.title}
          placeholder="Four bedroom terrace with rooftop lounge"
          className={fieldClass}
        />
      </label>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,200px),1fr))] gap-5">
        <label className={labelClass}>
          Listing type
          <select name="status" required defaultValue={defaults.status ?? ""} className={fieldClass}>
            <option value="" disabled>
              Choose
            </option>
            <option>For sale</option>
            <option>For rent</option>
            <option>Off plan</option>
          </select>
        </label>
        <label className={labelClass}>
          Property type
          <select name="type" required value={type} onChange={(event) => setType(event.target.value)} className={fieldClass}>
            <option value="" disabled>
              Choose
            </option>
            {propertyTypes.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label className={labelClass}>
          Price (₦)
          <input
            name="price"
            required
            inputMode="numeric"
            defaultValue={defaults.price ? defaults.price.toLocaleString("en-NG") : ""}
            placeholder="450,000,000"
            className={fieldClass}
          />
          <span className="font-normal text-muted">Yearly rent for rentals. Starting price for off plan.</span>
        </label>
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,200px),1fr))] gap-5">
        <label className={labelClass}>
          City
          <select name="city" required value={city} onChange={(event) => setCity(event.target.value)} className={fieldClass}>
            <option value="" disabled>
              Choose
            </option>
            {cities.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
        <label className={labelClass}>
          Area
          {/* key resets the area when the city changes */}
          <select
            key={city}
            name="area"
            required
            disabled={!city}
            defaultValue={city === defaults.city ? defaults.area : ""}
            className={`${fieldClass} disabled:bg-ivory`}
          >
            <option value="" disabled>
              {city ? "Choose" : "Pick a city first"}
            </option>
            {areas.map((area) => (
              <option key={area}>{area}</option>
            ))}
          </select>
        </label>
        <label className={labelClass}>
          Street or estate
          <input name="street" required minLength={2} maxLength={120} defaultValue={defaults.street} className={fieldClass} />
        </label>
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,160px),1fr))] gap-5">
        {type !== "land" && (
          <>
            <label className={labelClass}>
              Bedrooms
              <input name="bedrooms" type="number" required min={1} max={20} defaultValue={defaults.bedrooms || ""} className={fieldClass} />
            </label>
            <label className={labelClass}>
              Bathrooms
              <input name="bathrooms" type="number" required min={0} max={20} defaultValue={defaults.bathrooms ?? ""} className={fieldClass} />
            </label>
          </>
        )}
        <label className={labelClass}>
          {type === "land" ? "Plot size (m²)" : "Interior size (m²)"}
          <input name="size" type="number" required min={10} max={100000} defaultValue={defaults.size || ""} className={fieldClass} />
        </label>
      </div>

      <label className={labelClass}>
        Description
        <textarea
          name="description"
          rows={6}
          maxLength={3000}
          defaultValue={defaults.description}
          placeholder="The street, the rooms, the light, what's nearby. Buyers read this before they call."
          className="w-full resize-y rounded-xl border border-line bg-white px-4 py-3 text-[15px] leading-relaxed text-ink-soft"
        />
      </label>

      <label className={labelClass}>
        Features
        <textarea
          name="features"
          rows={2}
          defaultValue={defaults.features?.join(", ")}
          placeholder="Swimming pool, Two room BQ, Borehole, 24 hour power"
          className="w-full resize-y rounded-xl border border-line bg-white px-4 py-3 text-[15px] leading-relaxed text-ink-soft"
        />
        <span className="font-normal text-muted">Separate with commas. Up to 12.</span>
      </label>

      {state?.error && (
        <p role="alert" className="rounded-xl bg-[#f6e9e4] px-4 py-3 text-sm text-[#8a2e12]">
          {state.error}
        </p>
      )}
      {state?.saved && !pending && (
        <p role="status" className="text-sm text-bronze">
          Changes saved.
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        aria-disabled={pending}
        className="h-[52px] self-start rounded-xl bg-ink px-8 text-sm font-bold text-ivory hover:bg-ink-soft disabled:cursor-wait disabled:opacity-70"
      >
        {pending ? pendingLabel : submitLabel}
      </button>
    </form>
  );
}
