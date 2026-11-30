"use client";

import { forwardRef } from "react";
import type { Checklist } from "@macro/shared/types";

// Attached-image grid — 3 columns on mobile, 4 on tablet, 6 on desktop when
// shown live in the browser. Deliberately fewer/larger tiles than a typical
// thumbnail strip so each photo stays legible in the document.
const RESPONSIVE_IMAGE_GRID = "grid grid-cols-3 gap-2.5 md:grid-cols-4 lg:grid-cols-6";

/** As on the app: "Mon 30 Nov 2026". */
function dayLabel(date: string): string {
  const d = new Date(`${date.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return date;
  return d.toLocaleDateString("en-AU", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short", year: "numeric" }).replace(",", "");
}

/** The grey boxes with a small capital heading, as on the app (SPECIFIC TASK, ADMIN NOTE, NOTES). */
function NoteBox({ title, highlight, children }: { title: string; highlight?: boolean; children: React.ReactNode }) {
  return (
    <div className={`rounded-2xl px-4 py-3.5 ${highlight ? "border-2 border-primary bg-primary/5" : "bg-bg"}`}>
      <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-text-muted">{title}</div>
      {children}
    </div>
  );
}

/**
 * A formatted "document" rendering of a submitted checklist — a report
 * layout with labeled fields and clearly separated sections, distinct from
 * the interactive admin modal (checkbox squares, app chrome). This is what
 * gets captured for the Download button and what the public share webpage
 * displays directly, so what you download/share/view always looks like a
 * finished document rather than a screenshot of the app UI.
 */
export const ChecklistDocument = forwardRef<
  HTMLDivElement,
  { checklist: Checklist; companyName: string; employeeName: string; imageGridClassName?: string }
>(function ChecklistDocument({ checklist, companyName, employeeName, imageGridClassName }, ref) {
  // The live, on-screen copy adapts columns to the viewer's own device
  // (mobile/tablet/desktop). The hidden fixed-width copy used to capture
  // the Download image passes a fixed column count instead — its container
  // width never changes, so tying it to the *capturing* device's viewport
  // would make the same download look different depending on whether it
  // was triggered from a phone or a desktop.
  const imageGrid = imageGridClassName ?? RESPONSIVE_IMAGE_GRID;
  const submitted = checklist.status === "submitted";
  const totalDone = checklist.areas.reduce((n, a) => n + a.subtasks.filter((t) => t.done).length, 0);
  const totalTasks = checklist.areas.reduce((n, a) => n + a.subtasks.length, 0);

  return (
    <div ref={ref} className="bg-white text-text-dark">
      <div className="h-2 bg-primary" />
      <div className="flex flex-col gap-4 p-7">
        {/* Company, site and date, one per line, as at the top of the app's checklist. */}
        <div className="flex flex-col items-center gap-0.5 text-center">
          <div className="text-2xl font-extrabold tracking-tight text-primary">{companyName || "Checklist"}</div>
          {checklist.site && <div className="text-[17px] font-bold">{checklist.site}</div>}
          <div className="text-sm text-text-muted">{dayLabel(checklist.assigned_date)}</div>
          <div className="mt-1.5 rounded-full bg-primary/10 px-3 py-1 text-[13.5px] font-extrabold text-primary">
            {submitted ? "Submitted by" : "Assigned to"} {employeeName}
            {submitted && checklist.submitted_at && <span className="font-normal text-text-muted"> · {dayLabel(checklist.submitted_at)}</span>}
          </div>
        </div>

        <div className="flex flex-col gap-2.5 rounded-[20px] bg-primary px-4 py-3.5">
          <div className="text-[15px] font-extrabold text-white">
            {totalDone} of {totalTasks} completed
          </div>
          <div className="flex gap-1">
            {Array.from({ length: totalTasks }).map((_, i) => (
              <div key={i} className={`h-2 flex-1 rounded ${i < totalDone ? "bg-amber-400" : "bg-white/20"}`} />
            ))}
          </div>
        </div>

        {checklist.special_note && (
          <NoteBox title="Specific Task" highlight>
            <div className="text-sm">{checklist.special_note}</div>
          </NoteBox>
        )}
        {checklist.admin_note && (
          <NoteBox title="Admin Note">
            <div className="text-sm leading-relaxed">{checklist.admin_note}</div>
          </NoteBox>
        )}

        {checklist.areas.map((area, i) => (
          <div key={i} className="flex flex-col gap-1.5">
            <div className="text-base font-extrabold">{area.main_area}</div>
            {area.note && <div className="text-[13px] text-text-muted">{area.note}</div>}
            {area.subtasks.map((task) => (
              <div
                key={task.id}
                className={`flex items-center gap-2.5 rounded-xl px-3 py-2 ${task.done ? "border-[1.5px] border-border" : "bg-bg"}`}
              >
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                    task.done ? "bg-primary text-white" : "border-2 border-border bg-white"
                  }`}
                >
                  {task.done ? "✓" : ""}
                </span>
                <div className="min-w-0 flex-1">
                  <div className={`text-[13px] font-bold ${task.done ? "text-text-muted" : ""}`}>{task.text}</div>
                  {task.comment && <div className="text-xs text-text-muted">{task.comment}</div>}
                </div>
              </div>
            ))}
            {area.images.length > 0 && (
              <div className={`mt-1 ${imageGrid}`}>
                {area.images.map((url) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={url} src={url} alt={area.main_area} crossOrigin="anonymous" className="aspect-square w-full rounded-lg border border-border object-cover" />
                ))}
              </div>
            )}
          </div>
        ))}

        <NoteBox title="Notes">
          <div className={`text-sm leading-relaxed ${checklist.notes ? "" : "text-text-muted"}`}>{checklist.notes || "No notes submitted."}</div>
        </NoteBox>

        {checklist.images.length > 0 && (
          <div className={imageGrid}>
            {checklist.images.map((url) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={url} src={url} alt="Submitted" crossOrigin="anonymous" className="aspect-square w-full rounded-lg border border-border object-cover" />
            ))}
          </div>
        )}
      </div>
    </div>
  );
});
