import { useEffect, useState } from "react";
import { Timer } from "lucide-react";
import { formatCountdown } from "@/lib/earlyBirdPricing";
import { cn } from "@/lib/utils";

interface EarlyBirdCountdownProps {
  endsAt: string;
  seatsLeft?: number | null;
  className?: string;
}

export function EarlyBirdCountdown({ endsAt, seatsLeft, className }: EarlyBirdCountdownProps) {
  const [remaining, setRemaining] = useState(() => new Date(endsAt).getTime() - Date.now());

  useEffect(() => {
    const timer = setInterval(() => {
      setRemaining(new Date(endsAt).getTime() - Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, [endsAt]);

  return (
    <div className={cn("flex items-start gap-2.5 rounded-lg bg-leaf px-3.5 py-3 text-sm leading-5 text-forest", className)}>
      <Timer className="mt-px h-[1.125rem] w-[1.125rem] shrink-0" aria-hidden />
      <p>
        <span className="tabular font-semibold">Early bird ends in {formatCountdown(remaining)}</span>
        {seatsLeft != null && seatsLeft <= 20 && <span className="block text-slate-green">{seatsLeft} seats left at this price</span>}
      </p>
    </div>
  );
}
