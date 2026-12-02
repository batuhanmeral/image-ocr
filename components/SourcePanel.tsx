import { useRef, useState } from "react";
import type { Translate } from "../lib/i18n";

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
  busy: boolean;
  t: Translate;
};
export default function SourcePanel({
  pictures,
  selected,
  select,
  add,
  busy,
  t,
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
  return (
    <>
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
        className={"source" + (over ? " over" : "")}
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
          <>
            {/* Blob URLs are local, ephemeral user uploads. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={selected.url} alt={selected.file.name} />
            <button
              className="btn add"
              onClick={() => picker.current?.click()}
              disabled={busy}
            >
              {t("addImage")}
            </button>
          </>
        ) : (
          <>
            <p>{t("dropHint")}</p>
            <div className="row">
              <button
                className="btn"
                onClick={() => picker.current?.click()}
                disabled={busy}
              >
                {t("chooseImage")}
              </button>
              <button
                className="btn"
                onClick={() => camera.current?.click()}
                disabled={busy}
              >
                {t("camera")}
              </button>
            </div>
            <p className="muted">{t("formats")}</p>
          </>
        )}
      </div>
      {selected && pictures.length > 1 && (
        <select
          className="file-select"
          aria-label={t("previewedImage")}
          value={selected.id}
          onChange={(e) => select(e.target.value)}
        >
          {pictures.map((p, i) => (
            <option key={p.id} value={p.id}>
              {i + 1}. {p.file.name}
              {p.state === "done"
                ? ` (${t("stateDone")})`
                : p.state === "failed"
                  ? ` (${t("stateFailed")})`
                  : ""}
            </option>
          ))}
        </select>
      )}
    </>
  );
}
