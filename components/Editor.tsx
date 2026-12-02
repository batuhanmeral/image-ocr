import { useEffect, useRef, useState } from "react";
import { downloadText, type ExportFormat } from "../lib/exports";
import type { ErrorKey, Translate } from "../lib/i18n";

type Props = {
  text: string;
  name: string;
  busy: boolean;
  edit: (v: string) => void;
  report: (key: ErrorKey) => void;
  t: Translate;
};
export default function Editor({ text, name, busy, edit, report, t }: Props) {
  const [copied, setCopied] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);
  const timeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timeout.current), []);
  async function copy() {
    try {
      if (navigator.clipboard?.writeText)
        await navigator.clipboard.writeText(text);
      else {
        area.current?.focus();
        area.current?.select();
        if (!document.execCommand("copy")) throw new Error();
      }
      setCopied(true);
      clearTimeout(timeout.current);
      timeout.current = setTimeout(() => setCopied(false), 1800);
    } catch {
      area.current?.focus();
      area.current?.select();
      report("copyFailed");
    }
  }
  function save(format: ExportFormat) {
    try {
      downloadText(text, name, format);
    } catch {
      report("downloadFailed");
    }
  }
  const words = text.trim() ? text.trim().split(/\s+/u).length : 0;
  return (
    <div className="column">
      <textarea
        className="output"
        aria-label={t("output")}
        ref={area}
        spellCheck={false}
        placeholder={t("outputPlaceholder")}
        value={text}
        readOnly={busy}
        onChange={(e) => edit(e.target.value)}
      />
      <div className="row">
        <span className="muted grow stats">
          {t("stats", { words, chars: Array.from(text).length })}
        </span>
        <button className="btn" disabled={!text || busy} onClick={copy}>
          {copied ? t("copied") : t("copy")}
        </button>
        <button
          className="btn"
          disabled={!text || busy}
          onClick={() => save("txt")}
        >
          {t("downloadTxt")}
        </button>
        <button
          className="btn"
          disabled={!text || busy}
          onClick={() => save("docx")}
        >
          {t("downloadWord")}
        </button>
      </div>
    </div>
  );
}
