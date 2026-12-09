"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Handler = { open: () => void; destroy: () => void };
type PlaidGlobal = { create: (o: { token: string; onSuccess: (t: string, m: { institution?: { name?: string } | null }) => void; onExit: (err: unknown) => void }) => Handler };
declare global { interface Window { Plaid?: PlaidGlobal } }

const SCRIPT = "https://cdn.plaid.com/link/v2/stable/link-initialize.js";

function loadScript() {
  return new Promise<void>((resolve, reject) => {
    if (window.Plaid) return resolve();
    const s = document.createElement("script");
    s.src = SCRIPT;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Couldn't load Plaid Link"));
    document.head.appendChild(s);
  });
}

export function PlaidLinkButton({ label = "Connect a bank with Plaid" }: { label?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start() {
    setBusy(true); setError(null);
    try {
      const r = await fetch("/api/plaid/link-token", { method: "POST" });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Couldn't start Plaid");
      await loadScript();
      const handler = window.Plaid!.create({
        token: j.link_token,
        onSuccess: async (public_token, meta) => {
          const x = await fetch("/api/plaid/exchange", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ public_token, institution: meta.institution?.name ?? "Bank" }),
          });
          const xj = await x.json();
          if (!x.ok) setError(xj.error ?? "Linking failed");
          handler.destroy(); setBusy(false); router.refresh();
        },
        onExit: () => { handler.destroy(); setBusy(false); },
      });
      handler.open();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  }

  return (
    <div>
      <button type="button" onClick={start} disabled={busy} className="btn-gold disabled:opacity-60">{busy ? "Opening…" : label}</button>
      {error && <p className="text-xs text-rose-600 mt-2 max-w-sm">{error}</p>}
    </div>
  );
}
