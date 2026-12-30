import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/shell/page";

/** Short list of words: type one, press Enter, remove it with the cross. */
export function TagField({ id, label, placeholder, items, draft, onDraftChange, onAdd, onRemove }: {
  id: string; label: string; placeholder?: string; items: string[]; draft: string;
  onDraftChange: (value: string) => void; onAdd: () => void; onRemove: (index: number) => void;
}) {
  return (
    <Field label={label} htmlFor={id}>
      <div className="flex gap-2">
        <Input
          id={id}
          value={draft}
          placeholder={placeholder}
          onChange={(event) => onDraftChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;
            event.preventDefault();
            onAdd();
          }}
        />
        <Button type="button" variant="outline" size="icon" className="shrink-0" onClick={onAdd} aria-label={`Add to ${label.toLowerCase()}`}><Plus /></Button>
      </div>
      {items.length > 0 && (
        <ul className="mt-2.5 flex flex-wrap gap-2">
          {items.map((item, index) => (
            <li key={`${item}-${index}`} className="flex items-center gap-1 rounded-md bg-leaf py-1 pl-2.5 pr-1 text-sm text-forest">
              {item}
              <button type="button" onClick={() => onRemove(index)} aria-label={`Remove ${item}`} className="rounded p-1 text-muted-foreground transition-colors hover:text-destructive"><X className="h-3.5 w-3.5" /></button>
            </li>
          ))}
        </ul>
      )}
    </Field>
  );
}
