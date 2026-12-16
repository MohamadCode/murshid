"use client";
// A render error inside one chat bubble (or any card) must never kill the whole page.
// The label tells us exactly which layer failed, and the error is also reported to the
// server so it can be read back from /api/client-error?key=SETUP_KEY.
import React from "react";

let reported = 0;
export function reportClientError(where: string, err: unknown, extra?: string) {
  if (reported++ > 10) return;
  try {
    const e = err as Error;
    const body = JSON.stringify({
      where,
      message: e?.message || String(err),
      stack: (e?.stack || "").split("\n").slice(0, 12).join("\n"),
      extra: extra?.slice(0, 2000),
      url: typeof location !== "undefined" ? location.pathname : "",
      ua: typeof navigator !== "undefined" ? navigator.userAgent.slice(0, 200) : "",
    });
    fetch("/api/client-error", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => {});
  } catch {
    /* reporting must never throw */
  }
}

export class Boundary extends React.Component<
  { children: React.ReactNode; fallback?: React.ReactNode; label?: string },
  { err: Error | null }
> {
  state: { err: Error | null } = { err: null };
  static getDerivedStateFromError(err: Error) {
    return { err };
  }
  componentDidCatch(err: Error, info: { componentStack?: string }) {
    // eslint-disable-next-line no-console
    console.error(`[murshid:${this.props.label || "render"}]`, err);
    reportClientError(this.props.label || "render", err, info?.componentStack);
  }
  render() {
    if (this.state.err) {
      if (this.props.fallback) return this.props.fallback;
      return (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-2 text-xs text-amber-800" dir="ltr">
          <b> {this.props.label || "render"}</b>: {this.state.err.message}
        </div>
      );
    }
    return this.props.children;
  }
}
