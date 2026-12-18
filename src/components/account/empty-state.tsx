import Link from "next/link";

/* Friendly empty message for workspace pages: what goes here, and one way to start. */
export function EmptyState({ title, text, cta, href = "/properties" }: { title: string; text: string; cta?: string; href?: string }) {
  return (
    <div className="panel flex max-w-[640px] flex-col items-start gap-3 p-8 max-sm:p-6">
      <h2 className="font-serif text-[28px] leading-tight font-medium">{title}</h2>
      <p className="leading-relaxed text-body">{text}</p>
      {cta && (
        <Link href={href} className="mt-2 rounded-xl bg-ink px-6 py-3.5 text-sm font-bold text-ivory hover:bg-ink-soft">
          {cta}
        </Link>
      )}
    </div>
  );
}
