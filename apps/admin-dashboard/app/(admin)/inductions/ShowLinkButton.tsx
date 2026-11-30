"use client";

import { useState } from "react";
import { Modal } from "@/components/Modal";
import { linkOrigin } from "@/lib/dashboardUrl";
import { PrimaryButton, TextInput } from "@/components/ui";
import { getInductionLinkAction } from "./actions";

/** Shows a copyable link for an active invitation (a fresh one; links aren't stored). */
export function ShowLinkButton({ tokenId }: { tokenId: string }) {
  const [link, setLink] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  async function open() {
    setBusy(true);
    setError(null);
    const res = await getInductionLinkAction(tokenId);
    setBusy(false);
    if (res.rawToken) setLink(`${linkOrigin()}/induction/${res.rawToken}`);
    else setError(res.error ?? "Couldn't make the link.");
  }

  async function copy() {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // The link is selectable in the box.
    }
  }

  const close = () => {
    setLink(null);
    setError(null);
  };

  return (
    <>
      <button
        type="button"
        onClick={open}
        disabled={busy}
        className="flex h-8 w-8 items-center justify-center rounded-lg bg-bg text-text-dark disabled:opacity-50"
        aria-label="Show link"
        title="Show link"
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M10 13a5 5 0 0 0 7.07 0l3-3a5 5 0 0 0-7.07-7.07l-1.5 1.5" />
          <path d="M14 11a5 5 0 0 0-7.07 0l-3 3a5 5 0 0 0 7.07 7.07l1.5-1.5" />
        </svg>
      </button>

      {(link || error) && (
        <Modal title="Induction Link" onClose={close}>
          <div className="flex flex-col gap-3.5">
            {error ? (
              <div className="text-sm text-error-text">{error}</div>
            ) : (
              <>
                <div className="flex gap-2">
                  <TextInput readOnly value={link!} onFocus={(e) => e.target.select()} className="flex-1" />
                  <button type="button" onClick={copy} className="shrink-0 rounded-lg bg-primary px-3.5 py-2 text-[12.5px] font-bold text-white">
                    {copied ? "Copied ✓" : "Copy"}
                  </button>
                </div>
                <p className="text-xs text-text-muted">Same expiry and saved progress. Any link copied before this one stops working.</p>
                {link!.includes("localhost") && (
                  <div className="rounded-lg bg-orange/10 px-3.5 py-2.5 text-xs font-semibold text-orange">
                    This link only opens on this computer. Set NEXT_PUBLIC_DASHBOARD_URL to the dashboard&apos;s public address so it opens on phones.
                  </div>
                )}
              </>
            )}
            <div className="flex justify-end">
              <PrimaryButton onClick={close}>Done</PrimaryButton>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
