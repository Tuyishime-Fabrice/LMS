import type { ChangeEvent } from "react";
import { ImagePlus, X } from "lucide-react";
import { buttonVariants, Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Portrait with upload and remove, used in the forms for the public website. */
export function PhotoField({ id, src, uploading, onUpload, onRemove }: {
  id: string; src: string; uploading: boolean; onUpload: (event: ChangeEvent<HTMLInputElement>) => void; onRemove: () => void;
}) {
  return (
    <div className="flex items-center gap-4">
      {src ? (
        <img src={src} alt="" className="h-16 w-16 rounded-lg object-cover" />
      ) : (
        <span className="flex h-16 w-16 items-center justify-center rounded-lg border border-dashed border-eucalyptus/60 text-eucalyptus"><ImagePlus className="h-5 w-5" aria-hidden /></span>
      )}
      <input id={id} type="file" accept="image/*" onChange={onUpload} disabled={uploading} className="peer sr-only" />
      <label htmlFor={id} className={cn(buttonVariants({ variant: "outline", size: "sm" }), "cursor-pointer peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2")}>
        {uploading ? "Uploading..." : src ? "Replace photo" : "Upload photo"}
      </label>
      {src && <Button type="button" size="sm" variant="ghost" onClick={onRemove}><X />Remove</Button>}
    </div>
  );
}
