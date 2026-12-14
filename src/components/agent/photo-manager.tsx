"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { type ChangeEvent, useRef, useState } from "react";
import { photoUrl } from "@/lib/listing-row";
import { getBrowserSupabase } from "@/lib/supabase/browser";

export type PhotoRow = { id: string; path: string; position: number };

const MAX_PHOTOS = 15;
const MAX_SIDE = 1920;

/*
  Shrinks a phone photo before upload: longest side 1920px, WebP
  (JPEG if the browser can't make WebP). A 6 MB camera shot becomes
  about 300 KB, which saves data and loads fast for buyers.
*/
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const toBlob = (type: string) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.82));
  const webp = await toBlob("image/webp");
  if (webp && webp.type === "image/webp") return webp;
  const jpeg = await toBlob("image/jpeg");
  if (!jpeg) throw new Error("Could not process this image");
  return jpeg;
}

/*
  Upload, reorder and delete a listing's photos. The first photo is the cover.
  One operation at a time (a ref lock), so double taps never upload twice.
*/
export function PhotoManager({ listingId, initial }: { listingId: string; initial: PhotoRow[] }) {
  const router = useRouter();
  const [photos, setPhotos] = useState<PhotoRow[]>([...initial].sort((a, b) => a.position - b.position));
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const lock = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function run(label: string, task: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(label);
    setError(null);
    try {
      await task();
      router.refresh(); // updates the strength meter on the page
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Something went wrong. Please try again.");
    } finally {
      lock.current = false;
      setBusy(null);
    }
  }

  function onPick(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []).slice(0, MAX_PHOTOS - photos.length);
    event.target.value = "";
    if (files.length === 0) return;

    run(`Uploading ${files.length} ${files.length === 1 ? "photo" : "photos"}…`, async () => {
      const supabase = getBrowserSupabase();
      let position = photos.reduce((max, photo) => Math.max(max, photo.position), -1);
      const added: PhotoRow[] = [];

      for (const file of files) {
        if (!file.type.startsWith("image/")) continue;
        const blob = await shrink(file);
        const extension = blob.type === "image/webp" ? "webp" : "jpg";
        const path = `${listingId}/${crypto.randomUUID()}.${extension}`;

        const upload = await supabase.storage.from("listing-photos").upload(path, blob, { contentType: blob.type });
        if (upload.error) throw new Error("A photo could not be uploaded. Check your connection and try again.");

        position += 1;
        const { data, error: rowError } = await supabase
          .from("listing_images")
          .insert({ listing_id: listingId, path, position, alt: "" })
          .select("id, path, position")
          .single();
        if (rowError || !data) throw new Error("A photo uploaded but could not be saved. Please try again.");
        added.push(data as PhotoRow);
        setPhotos((current) => [...current, data as PhotoRow]);
      }
      if (added.length === 0) throw new Error("Those files aren't photos. Choose JPG, PNG or WebP images.");
    });
  }

  function makeCover(target: PhotoRow) {
    run("Setting cover…", async () => {
      const ordered = [target, ...photos.filter((photo) => photo.id !== target.id)];
      const supabase = getBrowserSupabase();
      const results = await Promise.all(
        ordered.map((photo, index) => supabase.from("listing_images").update({ position: index }).eq("id", photo.id)),
      );
      if (results.some((result) => result.error)) throw new Error("The cover could not be changed. Please try again.");
      setPhotos(ordered.map((photo, index) => ({ ...photo, position: index })));
    });
  }

  function remove(target: PhotoRow) {
    run("Removing…", async () => {
      const supabase = getBrowserSupabase();
      const { error: rowError } = await supabase.from("listing_images").delete().eq("id", target.id);
      if (rowError) throw new Error("The photo could not be removed. Please try again.");
      await supabase.storage.from("listing-photos").remove([target.path]);
      setPhotos((current) => current.filter((photo) => photo.id !== target.id));
    });
  }

  return (
    <div className="flex flex-col gap-5">
      {photos.length > 0 ? (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3">
          {photos.map((photo, index) => (
            <li key={photo.id} className="flex flex-col gap-2">
              <div className="relative aspect-[4/3] overflow-hidden bg-sand">
                <Image src={photoUrl(photo.path)} alt={`Photo ${index + 1}`} fill sizes="200px" className="object-cover" />
                {index === 0 && (
                  <span className="absolute top-2 left-2 rounded-full bg-ink px-2.5 py-1 text-[11px] font-semibold text-ivory">
                    Cover
                  </span>
                )}
              </div>
              <div className="flex justify-between gap-2 text-xs font-semibold">
                {index > 0 ? (
                  <button type="button" disabled={!!busy} onClick={() => makeCover(photo)} className="py-2 text-body hover:text-ink disabled:opacity-50">
                    Make cover
                  </button>
                ) : (
                  <span />
                )}
                <button
                  type="button"
                  disabled={!!busy}
                  onClick={() => remove(photo)}
                  aria-label={`Remove photo ${index + 1}`}
                  className="py-2 text-[#8a2e12] hover:underline disabled:opacity-50"
                >
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-body">No photos yet. Start with the front of the property, in daylight.</p>
      )}

      {error && (
        <p role="alert" className="rounded-xl bg-[#f6e9e4] px-4 py-3 text-sm text-[#8a2e12]">
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-4">
        <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={onPick} className="sr-only" id="photo-input" />
        <button
          type="button"
          disabled={!!busy || photos.length >= MAX_PHOTOS}
          onClick={() => inputRef.current?.click()}
          className="h-12 rounded-xl border border-ink-soft px-6 text-sm font-semibold hover:bg-ink hover:text-ivory disabled:cursor-wait disabled:opacity-60"
        >
          {busy ?? (photos.length >= MAX_PHOTOS ? "Photo limit reached" : "Add photos")}
        </button>
        <span className="text-sm text-muted">
          {photos.length} of {MAX_PHOTOS}. Photos are resized automatically.
        </span>
      </div>
    </div>
  );
}
