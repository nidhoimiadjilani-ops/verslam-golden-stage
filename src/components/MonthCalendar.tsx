import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface CalendarItem {
  id: string;
  date: string;
  label: string;
  tone?: "event" | "chanteur" | "atelier";
}

const DAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
const toneCls: Record<string, string> = {
  event: "bg-accent/20 text-accent",
  chanteur: "bg-primary/20 text-primary",
  atelier: "bg-secondary text-secondary-foreground",
};

export function MonthCalendar({
  items,
  onSelect,
}: {
  items: CalendarItem[];
  onSelect?: (id: string) => void;
}) {
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  const cells = useMemo(() => {
    const first = new Date(cursor);
    const offset = (first.getDay() + 6) % 7;
    const start = new Date(first);
    start.setDate(1 - offset);
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
  }, [cursor]);

  const byDay = useMemo(() => {
    const m = new Map<string, CalendarItem[]>();
    for (const it of items) {
      const k = new Date(it.date).toDateString();
      m.set(k, [...(m.get(k) ?? []), it]);
    }
    return m;
  }, [items]);

  const today = new Date().toDateString();
  const title = cursor.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });

  return (
    <div className="rounded-2xl border border-border bg-card p-3 sm:p-4">
      <div className="mb-3 flex items-center justify-between">
        <Button size="icon" variant="ghost" aria-label="Mois précédent" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <div className="font-semibold capitalize">{title}</div>
        <Button size="icon" variant="ghost" aria-label="Mois suivant" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[10px] uppercase text-muted-foreground">
        {DAYS.map((d) => <div key={d}>{d}</div>)}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {cells.map((d) => {
          const list = byDay.get(d.toDateString()) ?? [];
          const muted = d.getMonth() !== cursor.getMonth();
          return (
            <div
              key={d.toISOString()}
              className={`min-h-16 rounded-lg border p-1 text-left sm:min-h-20 ${muted ? "border-transparent opacity-40" : "border-border"} ${d.toDateString() === today ? "ring-1 ring-accent" : ""}`}
            >
              <div className="text-[11px] font-medium">{d.getDate()}</div>
              <div className="mt-0.5 space-y-0.5">
                {list.slice(0, 3).map((it) => (
                  <button
                    key={it.id}
                    onClick={() => onSelect?.(it.id)}
                    className={`block w-full truncate rounded px-1 text-left text-[10px] ${toneCls[it.tone ?? "event"]}`}
                    title={it.label}
                  >
                    {it.label}
                  </button>
                ))}
                {list.length > 3 && <div className="text-[10px] text-muted-foreground">+{list.length - 3}</div>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
