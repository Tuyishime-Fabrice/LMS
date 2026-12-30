import { Check, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Panel, Person, StatusPill } from "@/components/shell/page";
import { Button } from "@/components/ui/button";

export type JoinRequestItem = {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  /** Cohort asked for, with its course when known. */
  cohort?: string;
  /** Payment track or date, shown after the cohort. */
  note?: string;
  message?: string | null;
  onApprove: () => void;
  onReject: () => void;
};

/** Requests to join a cohort, each with approve and reject. */
export function JoinRequestList({ title, description, requests, busy = false }: {
  title?: string; description?: string; requests: JoinRequestItem[]; busy?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <Panel flush title={title} description={description} action={title && <StatusPill tone="lime">{requests.length}</StatusPill>}>
      <ul className="divide-y">
        {requests.map((request) => (
          <li key={request.id} className="grid gap-x-8 gap-y-3 px-5 py-4 md:grid-cols-[minmax(0,16rem)_minmax(0,1fr)_auto] md:items-center">
            <Person size="md" name={request.name} detail={request.email} src={request.avatar} />
            <div className="min-w-0 text-sm leading-6">
              <p className="font-medium text-forest">
                {request.cohort}
                {request.note && <span className="ml-2 font-normal text-muted-foreground">{request.note}</span>}
              </p>
              {request.message && <p className="text-slate-green">{request.message}</p>}
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={request.onApprove} disabled={busy}><Check />{t("cohort.approve")}</Button>
              <Button size="sm" variant="outline" onClick={request.onReject} disabled={busy}><X />{t("cohort.reject")}</Button>
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
