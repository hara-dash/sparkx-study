import { ArrowDown, ArrowUp, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { moveFocusSection, normalizeFocusLayout, sectionNames, useFocusLayout } from "@/lib/focus-layout";

export function FocusLayoutSettings({ userId }: { userId: string }) {
  const { layout, save, isLoading } = useFocusLayout(userId);
  return <section className="space-y-3 border-t border-border pt-4">
    <div className="flex items-center justify-between gap-2">
      <h3 className="font-display text-lg">Your Focus page</h3>
      <Button variant="ghost" size="sm" disabled={save.isPending || isLoading} onClick={() => save.mutate(normalizeFocusLayout(null))}><RotateCcw /> Reset</Button>
    </div>
    {layout.order.map((section, index) => <div key={section} className="flex items-center gap-2 border-b border-border py-2">
      <label className="flex min-w-0 flex-1 items-center gap-3 text-sm font-bold">
        <input type="checkbox" className="size-4 accent-primary" checked={!layout.hidden.includes(section)} disabled={save.isPending || isLoading}
          onChange={(e) => save.mutate({ ...layout, hidden: e.target.checked ? layout.hidden.filter((s) => s !== section) : [...layout.hidden, section] })} />
        {sectionNames[section]}
      </label>
      <Button size="icon" variant="ghost" title={`Move ${sectionNames[section]} up`} aria-label={`Move ${sectionNames[section]} up`} disabled={index === 0 || save.isPending || isLoading} onClick={() => save.mutate(moveFocusSection(layout, section, -1))}><ArrowUp /></Button>
      <Button size="icon" variant="ghost" title={`Move ${sectionNames[section]} down`} aria-label={`Move ${sectionNames[section]} down`} disabled={index === layout.order.length - 1 || save.isPending || isLoading} onClick={() => save.mutate(moveFocusSection(layout, section, 1))}><ArrowDown /></Button>
    </div>)}
  </section>;
}