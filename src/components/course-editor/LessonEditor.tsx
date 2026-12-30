import { type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { ChevronDown, Trash2 } from "lucide-react";
import { FileUploadField } from "@/components/FileUploadField";
import { Field } from "@/components/shell/page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { lessonTypes } from "@/features/learning/lessonTypes";
import { cn } from "@/lib/utils";
import type { Lesson } from "./types";

const typeChoices: [Lesson["content_type"], string][] = [
  ["video", "Video"], ["pdf", "PDF"], ["document", "Document"], ["url", "Link to a website"], ["quiz", "Quiz"], ["assignment", "Assignment"],
];

/** One lesson: a single line until it is opened for editing. */
export function LessonEditor({ lesson, number, id, courseId, uploadKey, open, onToggle, onChange, onRemove, children }: {
  lesson: Lesson;
  number: number;
  id: string;
  courseId?: string;
  uploadKey: string;
  open: boolean;
  onToggle: () => void;
  onChange: (field: string, value: unknown) => void;
  onRemove: () => void;
  /** The quiz questions, for a quiz lesson. */
  children?: ReactNode;
}) {
  const { t } = useTranslation();
  const type = lessonTypes[lesson.content_type] || lessonTypes.document;
  const hasFile = ["pdf", "document", "assignment"].includes(lesson.content_type);
  const meta = [t(type.key, type.label), lesson.duration ? `${lesson.duration} min` : null].filter(Boolean).join(", ");

  return (
    <li className={cn("transition-colors", open && "bg-background/50")}>
      <div className="flex items-center gap-1 pr-2">
        <button type="button" onClick={onToggle} aria-expanded={open} className="flex min-w-0 flex-1 items-center gap-4 px-5 py-3 text-left transition-colors hover:bg-leaf/50">
          <type.icon className="h-[1.125rem] w-[1.125rem] shrink-0 text-eucalyptus" aria-hidden />
          <span className="min-w-0 flex-1">
            <span className={cn("block truncate text-sm font-medium leading-6", lesson.title ? "text-forest" : "text-muted-foreground")}>{lesson.title || `Untitled lesson ${number}`}</span>
            <span className="tabular block text-meta">{meta}</span>
          </span>
          <ChevronDown className={cn("h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200", open && "rotate-180")} aria-hidden />
        </button>
        <Button type="button" variant="ghost" size="icon" aria-label={`Remove ${lesson.title || `lesson ${number}`}`} onClick={onRemove}><Trash2 /></Button>
      </div>

      {open && (
        <div className="space-y-5 px-5 pb-6 pt-2">
          <Field label="Lesson title" htmlFor={`${id}-title`} required>
            <Input id={`${id}-title`} value={lesson.title} onChange={(event) => onChange("title", event.target.value)} />
          </Field>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Type" htmlFor={`${id}-type`}>
              <Select value={lesson.content_type} onValueChange={(value) => onChange("content_type", value)}>
                <SelectTrigger id={`${id}-type`}><SelectValue /></SelectTrigger>
                <SelectContent>{typeChoices.map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
            {lesson.content_type === "video" && (
              <Field label="Length in minutes" htmlFor={`${id}-duration`}>
                <Input id={`${id}-duration`} type="number" min="0" value={lesson.duration || ""} onChange={(event) => onChange("duration", parseInt(event.target.value) || 0)} />
              </Field>
            )}
          </div>

          {(lesson.content_type === "video" || lesson.content_type === "url") && (
            <Field label={lesson.content_type === "video" ? "Video link" : "Website address"} htmlFor={`${id}-url`}>
              <Input
                id={`${id}-url`}
                type="url"
                value={lesson.content_url}
                onChange={(event) => onChange("content_url", event.target.value)}
                placeholder={lesson.content_type === "video" ? "https://youtube.com/watch?v=..." : "https://"}
              />
            </Field>
          )}

          {hasFile && (
            <FileUploadField
              label={lesson.content_type === "assignment" ? "Assignment brief (PDF)" : "File (PDF)"}
              value={lesson.file_url || lesson.content_url}
              onChange={(url, isUpload) => {
                onChange(isUpload ? "file_url" : "content_url", url);
                onChange(isUpload ? "content_url" : "file_url", "");
              }}
              accept=".pdf"
              placeholder="https://example.com/file.pdf"
              courseId={courseId}
              lessonId={uploadKey}
            />
          )}

          {lesson.content_type === "video" && (
            <FileUploadField
              label="Lesson notes, PDF (optional)"
              value={lesson.file_url || ""}
              onChange={(url) => onChange("file_url", url)}
              accept=".pdf"
              placeholder="https://example.com/notes.pdf"
              courseId={courseId}
              lessonId={uploadKey}
            />
          )}

          <Field label="Description (optional)" htmlFor={`${id}-description`}>
            <Textarea id={`${id}-description`} rows={3} value={lesson.description || ""} onChange={(event) => onChange("description", event.target.value)} />
          </Field>

          {children}
        </div>
      )}
    </li>
  );
}
