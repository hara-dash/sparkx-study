import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { BOT_URL } from "@/lib/stats";
import { Button } from "@/components/ui/button";

export const quotes = [
  { q: "The secret of getting ahead is getting started.", a: "Mark Twain" },
  { q: "Success is the sum of small efforts, repeated day in and day out.", a: "Robert Collier" },
  { q: "It always seems impossible until it's done.", a: "Nelson Mandela" },
  { q: "Don't watch the clock; do what it does. Keep going.", a: "Sam Levenson" },
  { q: "The expert in anything was once a beginner.", a: "Helen Hayes" },
];

export function Motivation({ support = false }: { support?: boolean }) {
  const [index, setIndex] = useState(0);
  const [touchX, setTouchX] = useState<number | null>(null);
  const go = (d: number) => setIndex((i) => (i + d + quotes.length) % quotes.length);
  useEffect(() => {
    const timer = setInterval(() => go(1), 8000);
    return () => clearInterval(timer);
  }, [index]);
  const quote = quotes[index] ?? quotes[0] ?? { q: "Keep going.", a: "Study Spark" };
  return (
    <>
      <section
        aria-label="Daily motivation"
        onTouchStart={(e) => setTouchX(e.touches[0]?.clientX ?? null)}
        onTouchEnd={(e) => {
          const x = e.changedTouches[0]?.clientX;
          if (touchX !== null && x !== undefined && Math.abs(x - touchX) > 40)
            go(x < touchX ? 1 : -1);
          setTouchX(null);
        }}
        className="relative select-none overflow-hidden rounded-[2rem] bg-accent p-5 text-accent-foreground shadow-sm"
      >
        <div className="pointer-events-none absolute -right-8 -top-8 size-28 rounded-full bg-brand/25" />
        <div className="pointer-events-none absolute -bottom-10 -left-6 size-24 rounded-full bg-mint/40" />
        <p className="relative text-[11px] font-extrabold uppercase tracking-wider opacity-65">
          A little momentum · swipe
        </p>
        <div
          key={index}
          className="relative mt-3 animate-in fade-in slide-in-from-right-4 rounded-[1.5rem] rounded-bl-md bg-card px-4 py-3 text-card-foreground shadow-sm duration-300"
        >
          <blockquote className="font-display text-lg leading-snug">“{quote.q}”</blockquote>
          <p className="mt-2 text-xs font-bold opacity-70">— {quote.a}</p>
        </div>
        <div className="relative mt-3 flex items-center justify-between">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Previous quote"
            onClick={() => go(-1)}
            className="rounded-full"
          >
            ‹
          </Button>
          <div className="flex gap-1">
            {quotes.map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Quote ${i + 1}`}
                aria-pressed={i === index}
                onClick={() => setIndex(i)}
                className={`h-2 rounded-full transition-all ${i === index ? "w-6 bg-foreground" : "w-2 bg-foreground/30"}`}
              />
            ))}
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Next quote"
            onClick={() => go(1)}
            className="rounded-full"
          >
            ›
          </Button>
        </div>
      </section>
      {support && (
        <section className="rounded-[2rem] bg-card p-5">
          <h2 className="font-display text-lg">Support Study Spark</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            This space is free for students. Say hello or support it through JEE_Cracker.
          </p>
          <Button asChild className="mt-3 rounded-full font-bold">
          <Link to="/support">
            Support Study Spark 💖
          </Link>
        </Button>
        </section>
      )}
    </>
  );
}
