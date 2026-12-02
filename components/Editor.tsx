import { useEffect, useRef, useState } from "react";
import { downloadText, type ExportFormat } from "../lib/exports";

type Props = {
  text: string;
  name: string;
  busy: boolean;
  edit: (v: string) => void;
  report: (v: string) => void;
};
export default function Editor({ text, name, busy, edit, report }: Props) {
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
      report(
        "Panoya erişilemedi. Seçili metni cihazınızın kopyalama komutuyla kopyalayabilirsiniz.",
      );
    }
  }
  function save(format: ExportFormat) {
    try {
      downloadText(text, name, format);
    } catch {
      report("Dosya indirilemedi. Tekrar deneyin.");
    }
  }
  const words = text.trim() ? text.trim().split(/\s+/u).length : 0;
  return (
    <div className="column">
      <textarea
        className="output"
        aria-label="Çıkarılan metin"
        ref={area}
        spellCheck={false}
        placeholder="Çıkarılan metin burada görünecek."
        value={text}
        readOnly={busy}
        onChange={(e) => edit(e.target.value)}
      />
      <div className="row">
        <span className="muted grow stats">
          {words} kelime, {Array.from(text).length} karakter
        </span>
        <button className="btn" disabled={!text || busy} onClick={copy}>
          {copied ? "Kopyalandı" : "Kopyala"}
        </button>
        <button
          className="btn"
          disabled={!text || busy}
          onClick={() => save("txt")}
        >
          TXT indir
        </button>
        <button
          className="btn"
          disabled={!text || busy}
          onClick={() => save("docx")}
        >
          Word indir
        </button>
      </div>
    </div>
  );
}
