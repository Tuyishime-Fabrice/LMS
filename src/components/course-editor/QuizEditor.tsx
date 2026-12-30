import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/shell/page";
import type { QuizQuestion } from "./types";

export function QuizEditor({ id, questions, mandatory, onMandatoryChange, onAdd, onUpdate, onRemove }: {
  id: string;
  questions: QuizQuestion[];
  mandatory: boolean;
  onMandatoryChange: (mandatory: boolean) => void;
  onAdd: () => void;
  onUpdate: (questionIndex: number, field: string, value: unknown) => void;
  onRemove: (questionIndex: number) => void;
}) {
  return (
    <div className="space-y-4 border-t pt-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h4 className="text-card-title">Questions</h4>
        <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-green">
          <Checkbox checked={mandatory} onCheckedChange={(checked) => onMandatoryChange(checked === true)} />
          Students must pass this quiz
        </label>
      </div>

      {questions.map((question, index) => (
        <fieldset key={question.id} className="space-y-4 rounded-lg border bg-background/50 p-4">
          <legend className="sr-only">Question {index + 1}</legend>
          <div className="flex items-end gap-2">
            <Field label={`Question ${index + 1}`} htmlFor={`${id}-${question.id}-text`} className="flex-1">
              <Input id={`${id}-${question.id}-text`} value={question.question_text} onChange={(event) => onUpdate(index, "question_text", event.target.value)} />
            </Field>
            <Button type="button" variant="ghost" size="icon" aria-label={`Remove question ${index + 1}`} onClick={() => onRemove(index)}><Trash2 /></Button>
          </div>

          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-forest">Answers <span className="font-normal text-muted-foreground">Select the correct one</span></legend>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {question.options.map((option) => (
                <div key={option.id} className="flex items-center gap-2.5">
                  <input
                    type="radio"
                    name={`${id}-${question.id}-correct`}
                    aria-label={`Answer ${option.id.toUpperCase()} is correct`}
                    className="h-4 w-4 shrink-0 accent-[hsl(var(--forest))]"
                    checked={question.correct_answer === option.id}
                    onChange={() => onUpdate(index, "correct_answer", option.id)}
                  />
                  <Input
                    value={option.text}
                    aria-label={`Answer ${option.id.toUpperCase()}`}
                    placeholder={`Answer ${option.id.toUpperCase()}`}
                    onChange={(event) => onUpdate(index, "option", { id: option.id, text: event.target.value })}
                  />
                </div>
              ))}
            </div>
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_6rem]">
            <Field label="Explanation (optional)" htmlFor={`${id}-${question.id}-explanation`}>
              <Input id={`${id}-${question.id}-explanation`} value={question.explanation} onChange={(event) => onUpdate(index, "explanation", event.target.value)} />
            </Field>
            <Field label="Points" htmlFor={`${id}-${question.id}-points`}>
              <Input id={`${id}-${question.id}-points`} type="number" min="1" value={question.points} onChange={(event) => onUpdate(index, "points", parseInt(event.target.value) || 1)} />
            </Field>
          </div>
        </fieldset>
      ))}

      {questions.length === 0 && <p className="text-sm text-muted-foreground">This quiz has no questions yet.</p>}
      <Button type="button" size="sm" variant="outline" onClick={onAdd}><Plus />Add a question</Button>
    </div>
  );
}
