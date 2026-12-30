import { Plus, Trash2 } from "lucide-react";
import { FileUploadField } from "@/components/FileUploadField";
import { Field, Panel } from "@/components/shell/page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { CapstoneProjectForm } from "./types";

export function CapstoneEditor({ project, index, total, courseId, onChange, onRemove }: {
  project: CapstoneProjectForm;
  index: number;
  total: number;
  courseId?: string;
  onChange: (updates: Partial<CapstoneProjectForm>) => void;
  onRemove: () => void;
}) {
  const id = `capstone-${index}`;
  const setRequirement = (position: number, value: string) =>
    onChange({ requirements: project.requirements.map((item, i) => (i === position ? value : item)) });

  return (
    <Panel
      title={total > 1 ? `Project ${index + 1}` : "Project"}
      action={total > 1 && <Button type="button" size="sm" variant="destructiveOutline" onClick={onRemove}><Trash2 />Remove</Button>}
      bodyClassName="space-y-5"
    >
      <Field label="Project title" htmlFor={`${id}-title`} hint="A project without a title is not saved." required>
        <Input id={`${id}-title`} value={project.title} onChange={(event) => onChange({ title: event.target.value })} />
      </Field>
      <Field label="Summary" htmlFor={`${id}-description`}>
        <Textarea id={`${id}-description`} rows={3} value={project.description} onChange={(event) => onChange({ description: event.target.value })} placeholder="What will students build, and for whom?" />
      </Field>
      <Field label="Instructions" htmlFor={`${id}-instructions`}>
        <Textarea id={`${id}-instructions`} rows={6} value={project.instructions} onChange={(event) => onChange({ instructions: event.target.value })} placeholder="The steps from start to finish" />
      </Field>

      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-forest">What students hand in</legend>
        <div className="space-y-2">
          {project.requirements.map((requirement, position) => (
            <div key={position} className="flex gap-2">
              <Input
                value={requirement}
                aria-label={`Requirement ${position + 1}`}
                placeholder={position === 0 ? "e.g. A dashboard or notebook" : undefined}
                onChange={(event) => setRequirement(position, event.target.value)}
              />
              {project.requirements.length > 1 && (
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label={`Remove requirement ${position + 1}`}
                  onClick={() => onChange({ requirements: project.requirements.filter((_, i) => i !== position) })}
                >
                  <Trash2 />
                </Button>
              )}
            </div>
          ))}
        </div>
        <Button type="button" size="sm" variant="ghost" className="-ml-2 mt-2" onClick={() => onChange({ requirements: [...project.requirements, ""] })}><Plus />Add another</Button>
      </fieldset>

      <Field label="Due date (optional)" htmlFor={`${id}-due`} className="max-w-[14rem]">
        <Input id={`${id}-due`} type="date" value={project.due_date.slice(0, 10)} onChange={(event) => onChange({ due_date: event.target.value })} />
      </Field>
      <FileUploadField
        label="Project brief, PDF (optional)"
        value={project.file_url || ""}
        onChange={(url) => onChange({ file_url: url })}
        accept=".pdf"
        placeholder="https://example.com/brief.pdf"
        courseId={courseId}
        lessonId={`capstone-${project.id || `new-${index}`}`}
      />
    </Panel>
  );
}
