// Minimal, safe markdown renderer for AI replies (no raw HTML).
import React from "react";

function inline(text: string, key: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`|_[^_]+_|\[[^\]]+\]\([^)]+\))/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    const t = m[0];
    const k = `${key}-${i++}`;
    if (t.startsWith("**")) parts.push(<strong key={k}>{t.slice(2, -2)}</strong>);
    else if (t.startsWith("`")) parts.push(<code key={k}>{t.slice(1, -1)}</code>);
    else if (t.startsWith("_")) parts.push(<em key={k} className="text-muted">{t.slice(1, -1)}</em>);
    else {
      const mm = t.match(/\[([^\]]+)\]\(([^)]+)\)/)!;
      const safe = /^(https?:|\/)/.test(mm[2]) ? mm[2] : "#";
      parts.push(<a key={k} href={safe} className="text-brand underline" target={safe.startsWith("http") ? "_blank" : undefined} rel="noreferrer">{mm[1]}</a>);
    }
    last = m.index + t.length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

export function Markdown({ text }: { text: string }) {
  const lines = (text || "").split("\n");
  const out: React.ReactNode[] = [];
  let i = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (/^\s*\|.*\|\s*$/.test(l)) {
      const rows: string[][] = [];
      while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) {
        if (!/^\s*\|[\s:-|]+\|\s*$/.test(lines[i])) rows.push(lines[i].trim().slice(1, -1).split("|").map((c) => c.trim()));
        i++;
      }
      out.push(
        <div key={`t${i}`} className="overflow-x-auto">
          <table>
            <tbody>
              {rows.map((r, ri) => (
                <tr key={ri}>{r.map((c, ci) => (ri === 0 ? <th key={ci}>{inline(c, `h${i}${ci}`)}</th> : <td key={ci}>{inline(c, `c${i}${ri}${ci}`)}</td>))}</tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }
    if (/^\s*[-*•]\s+/.test(l)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*•]\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*[-*•]\s+/, ""));
      out.push(<ul key={`u${i}`}>{items.map((it, k) => <li key={k}>{inline(it, `u${i}${k}`)}</li>)}</ul>);
      continue;
    }
    if (/^\s*\d+[.)]\s+/.test(l)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*\d+[.)]\s+/, ""));
      out.push(<ol key={`o${i}`}>{items.map((it, k) => <li key={k}>{inline(it, `o${i}${k}`)}</li>)}</ol>);
      continue;
    }
    const h = l.match(/^(#{1,4})\s+(.*)/);
    if (h) {
      const Tag = (h[1].length <= 2 ? "h2" : "h3") as "h2" | "h3";
      out.push(<Tag key={`h${i}`}>{inline(h[2], `hh${i}`)}</Tag>);
    } else if (l.trim() === "---") out.push(<hr key={`r${i}`} className="my-2 border-line" />);
    else if (l.trim()) out.push(<p key={`p${i}`}>{inline(l, `p${i}`)}</p>);
    i++;
  }
  return <div className="prose-chat text-sm leading-7">{out}</div>;
}
