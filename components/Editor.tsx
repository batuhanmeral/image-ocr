import { useEffect, useRef, useState } from "react";
import {
  AlignLeft,
  Check,
  ChevronDown,
  Copy,
  Download,
  FileText,
  FileType,
  PencilLine,
} from "lucide-react";
import { downloadText, type ExportFormat } from "../lib/exports";

type Props = {
  text: string;
  name: string;
  busy: boolean;
  edit: (v: string) => void;
  report: (v: string) => void;
};
export default function Editor({ text, name, busy, edit, report }: Props) {
  const [menu, setMenu] = useState(false);
  const [copied, setCopied] = useState(false);
  const picker = useRef<HTMLDivElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const timeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timeout.current), []);
  useEffect(() => {
    if (!menu) return;
    const outside = (e: PointerEvent) => {
      if (!picker.current?.contains(e.target as Node)) setMenu(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenu(false);
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [menu]);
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
    setMenu(false);
  }
  return (
    <section className="panel work-panel">
      <div className="panel-head">
        <span className="section-icon violet">
          <AlignLeft />
        </span>
        <h2>Metin çıktısı</h2>
        <span className="editable">
          <PencilLine size={12} />
          Düzenlenebilir
        </span>
      </div>
      <div className="editor-frame">
        <textarea
          aria-label="Çıkarılan metin"
          ref={area}
          spellCheck={false}
          placeholder="Çıkarılan metin burada görünecek…"
          value={text}
          readOnly={busy}
          onChange={(e) => edit(e.target.value)}
        />
      </div>
      <div className="editor-stats">
        <span>{text.trim() ? text.trim().split(/\s+/u).length : 0} kelime</span>
        <i />
        <span>{Array.from(text).length} karakter</span>
      </div>
      <div className="output-controls">
        <button
          className="secondary-btn"
          disabled={!text || busy}
          onClick={copy}
        >
          {copied ? <Check size={16} /> : <Copy size={16} />}
          {copied ? "Kopyalandı" : "Kopyala"}
        </button>
        <div className="download-wrap" ref={picker}>
          <button
            className="secondary-btn"
            disabled={!text || busy}
            onClick={() => setMenu(!menu)}
            aria-expanded={menu}
          >
            <Download size={16} />
            İndir
            <ChevronDown size={14} />
          </button>
          {menu && (
            <div className="download-menu">
              <button onClick={() => save("txt")}>
                <FileText size={16} />
                Düz metin (.txt)
              </button>
              <button onClick={() => save("docx")}>
                <FileType size={16} />
                Word belgesi (.docx)
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
