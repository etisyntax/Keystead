import Image from "next/image";
import { SiteHeader } from "@/components/site-header";
import { HeroSearch } from "./hero-search";

/*
  Framed hero: a rounded photo panel inset from the page edges,
  with the glass header, headline and glass search card on top.
  Server Component; only the header and search card ship JavaScript.
*/
export function Hero() {
  return (
    <section className="bg-ivory p-4">
      <div className="relative flex min-h-[860px] flex-col overflow-hidden rounded-[28px] bg-[#2e3b3f] text-white">
        <Image
          src="https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=2400&q=80"
          alt="A modern white home with a swimming pool"
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        {/* Darkens the top and bottom so white text stays readable on any photo. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(10,14,13,0.35)_0%,rgba(10,14,13,0)_30%,rgba(10,14,13,0)_55%,rgba(10,14,13,0.6)_100%)]"
        />

        <SiteHeader current="Home" />

        <div className="relative flex flex-1 flex-wrap items-end justify-between gap-8 px-7 pt-11 pb-7">
          <div className="flex max-w-[760px] flex-[1_1_420px] flex-col gap-5 pb-3">
            <h1 className="font-serif text-[clamp(52px,6.6vw,104px)] leading-[0.95] font-medium">
              A finer way to find <em className="text-champagne-light">home.</em>
            </h1>
            <p className="max-w-[460px] text-[17px] leading-relaxed text-white/90">
              Houses and apartments for sale and rent across Nigeria, each one listed by an agent we have checked.
            </p>
          </div>

          <HeroSearch />
        </div>
      </div>
    </section>
  );
}
