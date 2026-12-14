/*
  Placeholder for a property photo.
  When real photos arrive (from Supabase Storage), swap this for next/image
  with the same className so the layout stays identical.
*/
type PhotoSlotProps = {
  label: string;
  className?: string;
  tone?: "light" | "dark";
};

export function PhotoSlot({ label, className = "", tone = "light" }: PhotoSlotProps) {
  const toneClass = tone === "dark" ? "bg-[#33434a] text-[#b9c3c6]" : "bg-sand text-muted";

  return (
    <div
      role="img"
      aria-label={label}
      className={`flex items-center justify-center text-[13px] ${toneClass} ${className}`}
    >
      <span aria-hidden="true">{label}</span>
    </div>
  );
}
