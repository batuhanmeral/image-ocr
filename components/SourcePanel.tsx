import { useRef, useState } from "react";
import {
  Camera,
  Check,
  ChevronDown,
  FileImage,
  Image as ImageIcon,
  LoaderCircle,
  Plus,
  ScanLine,
  Upload,
} from "lucide-react";

export type Picture = {
  id: string;
  file: File;
  url: string;
  text: string;
  state: "waiting" | "done" | "failed";
  error?: string;
  edited?: boolean;
  empty?: boolean;
};
type Props = {
  pictures: Picture[];
  selected: Picture | undefined;
  select: (id: string) => void;
  add: (files: File[]) => void;
  convert: () => void;
  busy: boolean;
  progress: number | null;
};
function ScannerArt() {
  return (
    <div className="scanner-art" aria-hidden="true">
      <div className="scanner-glow" />
      <div className="back-photo" />
      <div className="front-photo">
        <div className="photo-sun" />
        <div className="mountain far" />
        <div className="mountain near" />
      </div>
      <div className="scan-corners">
        <i />
        <i />
        <i />
        <i />
      </div>
      <div className="scan-beam" />
    </div>
  );
}
export default function SourcePanel({
  pictures,
  selected,
  select,
  add,
  convert,
  busy,
  progress,
}: Props) {
  const picker = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const depth = useRef(0);
  const [over, setOver] = useState(false);
  const choose = (element: HTMLInputElement) => {
    const files = Array.from(element.files || []);
    element.value = "";
    add(files);
  };
  const cameraButton = (
    <button
      className="camera-button"
      disabled={busy}
      onClick={() => camera.current?.click()}
    >
      <Camera size={15} />
      Kamera
    </button>
  );
  return (
    <section className="panel work-panel">
      <div className="panel-head">
        <span className="section-icon mint">
          <FileImage />
        </span>
        <h2>Kaynak görsel</h2>
        <span className="count-tag">{pictures.length} dosya</span>
      </div>
      <input
        hidden
        ref={picker}
        type="file"
        data-testid="files"
        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
        multiple
        onChange={(e) => choose(e.currentTarget)}
      />
      <input
        hidden
        ref={camera}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={(e) => choose(e.currentTarget)}
      />
      <div
        className={"source-area" + (over ? " over" : "")}
        onDragEnter={(e) => {
          e.preventDefault();
          depth.current++;
          setOver(true);
        }}
        onDragOver={(e) => e.preventDefault()}
        onDragLeave={(e) => {
          e.preventDefault();
          if (--depth.current <= 0) setOver(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          depth.current = 0;
          setOver(false);
          if (!busy) add(Array.from(e.dataTransfer.files));
        }}
      >
        {selected ? (
          <div className="preview-box">
            {/* Blob URLs are local, ephemeral user uploads. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={selected.url}
              alt={selected.file.name}
              className="preview-image"
            />
            <div className="preview-tools">
              <button
                className="small-btn"
                onClick={() => picker.current?.click()}
                disabled={busy}
              >
                <Plus size={15} />
                Görsel ekle
              </button>
              {cameraButton}
            </div>
          </div>
        ) : (
          <div className="drop-content">
            <ScannerArt />
            <h3>Görselleri buraya bırakın</h3>
            <p>veya cihazınızdan bir dosya seçin</p>
            <div className="upload-controls">
              <button
                className="upload-btn"
                onClick={() => picker.current?.click()}
                disabled={busy}
              >
                <Upload size={15} />
                Görsel seç
              </button>
              {cameraButton}
            </div>
          </div>
        )}
      </div>
      {selected ? (
        <div className="file-picker">
          <ImageIcon size={14} />
          <select
            aria-label="Ön izlenen görsel"
            value={selected.id}
            onChange={(e) => select(e.target.value)}
          >
            {pictures.map((p, i) => (
              <option key={p.id} value={p.id}>
                {i + 1}. {p.file.name}
                {p.state === "done"
                  ? " (Tamamlandı)"
                  : p.state === "failed"
                    ? " (Hata)"
                    : ""}
              </option>
            ))}
          </select>
          <ChevronDown size={13} />
          {selected.state === "done" && <Check size={14} />}
        </div>
      ) : (
        <div className="formats">
          <div>
            {["JPG", "PNG", "WEBP"].map((f) => (
              <span key={f}>{f}</span>
            ))}
          </div>
          <small>En fazla 10 MB / dosya</small>
        </div>
      )}
      <button
        className="convert"
        disabled={busy || pictures.length === 0}
        onClick={convert}
      >
        {busy ? (
          <LoaderCircle size={18} className="spin" />
        ) : (
          <ScanLine size={18} />
        )}
        {busy
          ? progress === null
            ? "İşleniyor…"
            : `İşleniyor · %${progress}`
          : "Metne dönüştür"}
      </button>
      {busy && (
        <progress
          aria-label="Dönüştürme ilerlemesi"
          value={progress ?? undefined}
          max={100}
        />
      )}
    </section>
  );
}
