import { useState } from "react";
import { CourseCover } from "@/components/brand/CourseCover";
import { cn } from "@/lib/utils";

/**
 * Course image. When a course has no photograph (or it fails to load) it gets
 * a drawn DATA+ cover for its subject, so every course has a finished tile.
 */
export function CourseThumb({
  src, title, category, className, eager = false,
}: { src: string | null | undefined; title: string; category?: string | null; className?: string; eager?: boolean }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className={cn("relative overflow-hidden rounded-lg bg-leaf", className)}>
      {src && !failed ? (
        <img src={src} alt="" loading={eager ? "eager" : "lazy"} decoding="async" onError={() => setFailed(true)} className="h-full w-full object-cover" />
      ) : (
        <CourseCover title={title} category={category} />
      )}
    </div>
  );
}
