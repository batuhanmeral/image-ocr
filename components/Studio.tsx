"use client";
import { useEffect, useRef, useState } from "react";
import { LoaderCircle, X } from "lucide-react";
import { validateImage, imageMediaType } from "../lib/images";
import type { OcrLanguage } from "../lib/local-ocr";
import SourcePanel, { type Picture } from "./SourcePanel";
import Editor from "./Editor";
import Dialog from "./Dialog";

type View = "clear" | "consent" | null;

export default function Studio({
  cloudAvailable,
}: {
  cloudAvailable: boolean;
}) {
  const [pictures, setPictures] = useState<Picture[]>([]);
  const [active, setActive] = useState("");

  const [lang, setLang] = useState<OcrLanguage>("tur");
  const [cloud, setCloud] = useState(false);
  const [enhance, setEnhance] = useState(true);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState<number | null>(0);
  const [view, setView] = useState<View>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const urls = useRef(new Set<string>());
  const selected = pictures.find((p) => p.id === active);
  const text = selected?.text ?? "";
  const locked = busy || loading;
  useEffect(() => {
    const allocated = urls.current;
    return () => {
      for (const url of allocated) URL.revokeObjectURL(url);
    };
  }, []);
  function update(id: string, value: Partial<Picture>) {
    setPictures((previous) =>
      previous.map((p) => (p.id === id ? { ...p, ...value } : p)),
    );
  }
  async function add(files: File[]) {
    if (!files.length || locked) return;
    setLoading(true);
    setError("");
    setNotice("");
    const accepted: Picture[] = [];
    const failures: string[] = [];
    try {
      for (const file of files) {
        try {
          await validateImage(file);
          const url = URL.createObjectURL(file);
          urls.current.add(url);
          accepted.push({
            id: crypto.randomUUID?.() ?? url,
            file,
            url,
            text: "",
            state: "waiting",
          });
        } catch (e) {
          failures.push(
            file.name +
              ": " +
              (e instanceof Error ? e.message : "Dosya açılamadı."),
          );
        }
      }
      if (accepted.length) {
        setPictures((previous) => [...previous, ...accepted]);
        setActive(accepted[0].id);
      }
      if (failures.length) setError(failures.join("\n"));
    } finally {
      setLoading(false);
    }
  }
  const waiting = pictures.filter((p) => p.state !== "done");
  const queue = waiting.length ? waiting : selected ? [selected] : [];
  async function run() {
    if (locked || !selected) return;
    setView(null);
    setError("");
    setNotice("");
    setBusy(true);

    const failures: string[] = [];
    try {
      for (const [index, p] of queue.entries()) {
        try {
          let result: string;
          if (cloud) {
            setProgress(null);
            const mime =
              p.file.type ||
              imageMediaType(
                new Uint8Array(await p.file.slice(0, 12).arrayBuffer()),
              )!;
            const response = await fetch(
              "/api/vision?lang=" + encodeURIComponent(lang),
              {
                method: "POST",
                body: p.file,
                headers: { "Content-Type": mime, "X-OCR-Consent": "1" },
              },
            ).catch(() => {
              throw new Error("Bulut hizmetine ulaşılamadı.");
            });
            const body = await response.json().catch(() => {
              throw new Error("Bulut hizmetinden geçerli yanıt alınamadı.");
            });
            if (!response.ok || typeof body.text !== "string")
              throw new Error(body.error || "Bulut OCR işlemi başarısız.");
            result = body.text;
          } else {
            const { recognizeLocal } = await import("../lib/local-ocr");
            result = await recognizeLocal(
              p.file,
              lang,
              (fraction) =>
                setProgress(
                  Math.round((100 * (index + fraction)) / queue.length),
                ),
              enhance,
            );
          }
          update(p.id, {
            text: result,
            state: "done",
            empty: !result.trim(),
            edited: false,
            error: undefined,
          });
        } catch (e) {
          const message = e instanceof Error ? e.message : "Görsel işlenemedi.";
          failures.push(p.file.name + ": " + message);
          update(p.id, { state: "failed", error: message });
        }
      }
      if (failures.length) setError(failures.join("\n"));
      else
        setNotice(
          queue.length > 1
            ? `${queue.length} görsel dönüştürüldü.`
            : "Metin tanıma tamamlandı.",
        );
    } finally {
      setBusy(false);
      setProgress(0);
    }
  }
  function clear() {
    for (const url of urls.current) URL.revokeObjectURL(url);
    urls.current.clear();
    setPictures([]);
    setActive("");
    setError("");
    setNotice("");
    setView(null);
  }
  return (
    <main className="page">
      <div className="page-head">
        <h1>Görselden metin</h1>
        <button
          className="btn"
          disabled={locked || !pictures.length}
          onClick={() => setView("clear")}
        >
          Temizle
        </button>
      </div>
      {error && (
        <div className="message error" role="alert">
          <span>{error}</span>
          <button aria-label="Uyarıyı kapat" onClick={() => setError("")}>
            <X size={16} />
          </button>
        </div>
      )}
      {notice && (
        <div className="message" role="status">
          <span>{notice}</span>
          <button aria-label="Bildirimi kapat" onClick={() => setNotice("")}>
            <X size={16} />
          </button>
        </div>
      )}
      <div className="workspace">
        <div className="column">
          <SourcePanel
            pictures={pictures}
            selected={selected}
            select={setActive}
            add={add}
            busy={locked}
          />
          <div className="row">
            <select
              aria-label="Metin dili"
              disabled={locked}
              value={lang}
              onChange={(e) => setLang(e.target.value as OcrLanguage)}
            >
              <option value="tur">Türkçe</option>
              <option value="eng">İngilizce</option>
              <option value="tur+eng">Türkçe + İngilizce</option>
            </select>
            {cloudAvailable && (
              <select
                aria-label="Tanıma motoru"
                disabled={locked}
                value={cloud ? "cloud" : "local"}
                onChange={(e) => setCloud(e.target.value === "cloud")}
              >
                <option value="local">Yerel</option>
                <option value="cloud">Google Cloud Vision</option>
              </select>
            )}
            {!cloud && (
              <label className="check">
                <input
                  type="checkbox"
                  checked={enhance}
                  disabled={locked}
                  onChange={(e) => setEnhance(e.target.checked)}
                />
                Görseli iyileştir
              </label>
            )}
            <span className="grow" />
            <button
              className="btn primary"
              disabled={locked || pictures.length === 0}
              onClick={() =>
                cloud || queue.some((p) => p.edited)
                  ? setView("consent")
                  : void run()
              }
            >
              {busy && <LoaderCircle size={16} className="spin" />}
              {busy
                ? progress === null
                  ? "İşleniyor"
                  : `İşleniyor %${progress}`
                : "Metne dönüştür"}
            </button>
          </div>
          {busy && (
            <progress
              aria-label="Dönüştürme ilerlemesi"
              value={progress ?? undefined}
              max={100}
            />
          )}
        </div>
        <Editor
          text={text}
          name={selected?.file.name ?? "metin"}
          busy={locked || !selected}
          edit={(value) => {
            if (selected) update(selected.id, { text: value, edited: true });
          }}
          report={setError}
        />
      </div>
      {selected?.empty && !selected.edited && (
        <p className="muted note" role="status">
          Görselde okunabilir metin bulunamadı. Dili veya görsel iyileştirme
          ayarını değiştirerek tekrar deneyebilirsiniz.
        </p>
      )}
      {text.includes("�") && (
        <p className="muted note">
          � işareti, güvenle okunamayan bir karakteri belirtir. Kaynak görselle
          karşılaştırarak düzeltebilirsiniz.
        </p>
      )}
      <p className="muted note">
        {cloud
          ? "Görseller yalnızca onayınızla Google Cloud Vision'a gönderilir."
          : "Görseller cihazınızda işlenir ve sayfa yenilenince silinir."}
      </p>
      {view && (
        <Dialog
          title={
            view === "clear"
              ? "Her şey temizlensin mi?"
              : cloud
                ? "Buluta gönderilsin mi?"
                : "Metin yeniden okunsun mu?"
          }
          close={() => setView(null)}
        >
          {view === "clear" && (
            <>
              <p>
                Görseller ve düzenlediğiniz metinler silinecek. Saklamak
                istediğiniz metinleri önce indirin.
              </p>
              <div className="dialog-actions">
                <button className="btn" onClick={() => setView(null)}>
                  Vazgeç
                </button>
                <button className="btn primary" onClick={clear}>
                  Oturumu temizle
                </button>
              </div>
            </>
          )}
          {view === "consent" && (
            <>
              <ul className="mb-3 overflow-auto max-h-32">
                {queue.map((p) => (
                  <li key={p.id}>{p.file.name}</li>
                ))}
              </ul>
              {queue.some((p) => p.edited) && (
                <p>Düzenlediğiniz metnin üzerine yazılacak.</p>
              )}
              {cloud && (
                <p>
                  Bu görseller metin tanıma için Google Cloud Vision&apos;a
                  gönderilecek. Dosya başına sınır 7 MB. Bu izin yalnızca bu
                  dönüştürme için geçerlidir.
                </p>
              )}
              <div className="dialog-actions">
                <button className="btn" onClick={() => setView(null)}>
                  Vazgeç
                </button>
                <button className="btn primary" onClick={() => void run()}>
                  {cloud ? "Gönder ve dönüştür" : "Yeniden dönüştür"}
                </button>
              </div>
            </>
          )}
        </Dialog>
      )}
    </main>
  );
}
