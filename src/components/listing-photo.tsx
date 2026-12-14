import Image from "next/image";
import { PhotoSlot } from "@/components/photo-slot";
import { photoUrl } from "@/lib/listing-row";

type ListingPhotoProps = {
  path?: string;
  alt: string;
  /** Placeholder text when there is no photo yet. */
  label: string;
  className?: string;
  /** Tells the browser roughly how wide the image shows, so it downloads the right size. */
  sizes: string;
  priority?: boolean;
};

/*
  A listing photo from Supabase Storage, optimised by next/image
  (resized per screen, served as WebP/AVIF, lazy loaded).
  No photo yet: the placeholder slot keeps the layout identical.
*/
export function ListingPhoto({ path, alt, label, className = "", sizes, priority = false }: ListingPhotoProps) {
  if (!path) return <PhotoSlot label={label} className={className} />;

  return (
    <div className={`relative overflow-hidden bg-sand ${className}`}>
      <Image src={photoUrl(path)} alt={alt} fill sizes={sizes} priority={priority} className="object-cover" />
    </div>
  );
}
