import Link from "next/link";

/* Friendly empty message used on the account tabs. */
export function EmptyState({ title, text, cta }: { title: string; text: string; cta: string }) {
  return (
    <div className="flex max-w-[560px] flex-col items-start gap-5 py-10">
      <h2 className="font-serif text-[40px] leading-none font-medium">{title}</h2>
      <p className="leading-relaxed text-body">{text}</p>
      <Link href="/properties" className="rounded-full bg-ink px-7 py-4 text-sm font-semibold text-ivory hover:bg-ink-soft">
        {cta}
      </Link>
    </div>
  );
}
