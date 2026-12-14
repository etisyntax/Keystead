import { Hero } from "@/components/home/hero";
import {
  AgentsAndFooter,
  FeaturedResidence,
  Neighbourhoods,
  NewListings,
  Statement,
} from "@/components/home/sections";

export default function HomePage() {
  return (
    <main>
      <Hero />
      <Statement />
      <FeaturedResidence />
      <NewListings />
      <Neighbourhoods />
      <AgentsAndFooter />
    </main>
  );
}
