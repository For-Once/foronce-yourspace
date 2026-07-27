import { useEffect, useState } from "react";
import { X, HeartHandshake } from "lucide-react";
import { useLocalStorage } from "@/lib/use-local-storage";
import { affirm } from "@/lib/affirm";
import { cn } from "@/lib/utils";

interface CheckInState {
  lastAt: number;
  last?: string;
}

const KEY = "foronce.checkin";
const GAP = 1000 * 60 * 60 * 5; // don't ask again for 5 hours

const OPTIONS: { emoji: string; label: string; reply: string; sub: string }[] = [
  {
    emoji: "🌤️",
    label: "having a good day",
    reply: "look at you glowing ✨",
    sub: "hold onto this one. maybe write it down in the Good Stuff jar.",
  },
  {
    emoji: "🫧",
    label: "i'm okay",
    reply: "okay is a perfectly fine place to be 🫧",
    sub: "no need to be more than that today.",
  },
  {
    emoji: "🌧️",
    label: "not great",
    reply: "thank you for telling me 🌧️",
    sub: "your space is open whenever you want to put it down.",
  },
];

export function CheckIn() {
  const [state, setState, hydrated] = useLocalStorage<CheckInState | null>(KEY, null);
  const [open, setOpen] = useState(false);
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (!hydrated) return;
    const due = !state || Date.now() - state.lastAt > GAP;
    if (!due) return;
    const t = setTimeout(() => setShow(true), 12000); // quietly, after a while
    return () => clearTimeout(t);
  }, [hydrated, state]);

  const answer = (o: (typeof OPTIONS)[number]) => {
    setState({ lastAt: Date.now(), last: o.label });
    setOpen(false);
    setShow(false);
    affirm(o.reply, o.sub);
  };

  const snooze = () => {
    setState({ lastAt: Date.now(), last: state?.last });
    setOpen(false);
    setShow(false);
  };

  if (!hydrated || !show) return null;

  return (
    <div className="pointer-events-none fixed bottom-24 right-3 z-40 flex justify-end lg:bottom-8 lg:right-6">
      {open ? (
        <div className="pointer-events-auto relative w-64 animate-scale-in rounded-2xl border border-turquoise/30 bg-card/90 p-4 shadow-lg backdrop-blur-xl">
          <button
            onClick={snooze}
            aria-label="not now"
            className="absolute right-2 top-2 rounded-full p-1 text-muted-foreground transition-colors hover:text-cream"
          >
            <X className="h-3.5 w-3.5" />
          </button>
          <p className="font-hand text-2xl text-cream">how are you, really?</p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            only if you feel like answering.
          </p>
          <div className="mt-3 space-y-1.5">
            {OPTIONS.map((o) => (
              <button
                key={o.label}
                onClick={() => answer(o)}
                className="flex w-full items-center gap-2 rounded-xl border border-border bg-background/40 px-3 py-2 text-left text-sm text-cream transition-all hover:-translate-y-0.5 hover:border-turquoise/40"
              >
                <span>{o.emoji}</span>
                <span className="truncate">{o.label}</span>
              </button>
            ))}
          </div>
          <button
            onClick={snooze}
            className="mt-2 w-full text-[11px] text-muted-foreground transition-colors hover:text-cream"
          >
            not right now
          </button>
        </div>
      ) : (
        <button
          onClick={() => setOpen(true)}
          className={cn(
            "pointer-events-auto flex items-center gap-2 rounded-full border border-turquoise/30 bg-card/80 py-2 pl-3 pr-4 text-xs text-muted-foreground shadow-md backdrop-blur-xl",
            "animate-fade-in transition-all hover:-translate-y-0.5 hover:text-cream",
          )}
        >
          <HeartHandshake className="h-4 w-4 text-turquoise" />
          <span className="font-hand text-lg text-cream">how are you?</span>
        </button>
      )}
    </div>
  );
}
