import { ClipboardList, FileText, Link2, ListChecks, PlayCircle, type LucideIcon } from "lucide-react";
import type { LessonType } from "./api";

/** Icon and name of each kind of lesson, the same wherever lessons are listed. */
export const lessonTypes: Record<LessonType, { icon: LucideIcon; key: string; label: string }> = {
  video: { icon: PlayCircle, key: "room.type.video", label: "Video" },
  pdf: { icon: FileText, key: "room.type.pdf", label: "Reading" },
  document: { icon: FileText, key: "room.type.document", label: "Document" },
  url: { icon: Link2, key: "room.type.url", label: "Resource" },
  quiz: { icon: ListChecks, key: "room.type.quiz", label: "Quiz" },
  assignment: { icon: ClipboardList, key: "room.type.assignment", label: "Assignment" },
};
