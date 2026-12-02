"use client";
import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  ChevronRight,
  Cloud,
  FileImage,
  History,
  LockKeyhole,
  ScanText,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { validateImage, imageMediaType } from "../lib/images";
import type { OcrLanguage } from "../lib/local-ocr";
import Shell, { type View } from "./Shell";
import SourcePanel, { type Picture } from "./SourcePanel";
import Editor from "./Editor";
import Settings from "./Settings";
import Dialog from "./Dialog";

const titles = {
  history: "Oturum geçmişi",
  help: "Kullanım kılavuzu",
  privacy: "Gizlilik",
  clear: "Oturum temizlensin mi?",
  consent: "Bulut OCR onayı",
};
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
  const [light, setLight] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const urls = useRef(new Set<string>());
  const selected = pictures.find((p) => p.id === active);
  const text = selected?.text ?? "";
  const locked = busy || loading;
  useEffect(() => {
    try {
      const isLight = localStorage.getItem("optika-theme") === "light";
      document.documentElement.dataset.theme = isLight ? "light" : "dark";
      if (isLight) requestAnimationFrame(() => setLight(true));
    } catch {}
    const allocated = urls.current;
    return () => {
      for (const url of allocated) URL.revokeObjectURL(url);
    };
  }, []);
  function theme() {
    document.documentElement.dataset.theme = light ? "dark" : "light";
    try {
      localStorage.setItem("optika-theme", light ? "dark" : "light");
    } catch {}
    setLight(!light);
  }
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
              " · " +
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
          failures.push(p.file.name + " · " + message);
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
  const history = pictures.filter((p) => p.state !== "waiting");
  return (
    <Shell
      busy={busy}
      light={light}
      toggleTheme={theme}
      mobileMenu={mobileMenu}
      setMobileMenu={setMobileMenu}
      open={setView}
    >
      <div className="intro">
        <div>
          <div className="workspace-label">
            <span />
            DÖNÜŞTÜRÜCÜ
          </div>
          <h1>OCR stüdyosu</h1>
          <p>Görsellerinizi düzenlenebilir metne dönüştürün.</p>
        </div>
        <button
          className="clear-button"
          disabled={locked || !pictures.length}
          onClick={() => setView("clear")}
        >
          <Trash2 size={15} />
          Temizle
        </button>
      </div>
      {error && (
        <div className="feedback error" role="alert">
          <AlertCircle size={17} />
          <span>{error}</span>
          <button aria-label="Uyarıyı kapat" onClick={() => setError("")}>
            <X size={15} />
          </button>
        </div>
      )}
      {notice && (
        <div className="feedback" role="status">
          <Check size={16} />
          {notice}
          <button aria-label="Bildirimi kapat" onClick={() => setNotice("")}>
            <X size={15} />
          </button>
        </div>
      )}
      <div className="workspace-grid">
        <SourcePanel
          pictures={pictures}
          selected={selected}
          select={setActive}
          add={add}
          convert={() =>
            cloud || queue.some((p) => p.edited)
              ? setView("consent")
              : void run()
          }
          busy={locked}
          progress={progress}
        />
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
        <div className="result-note" role="status">
          Görselde okunabilir metin bulunamadı. Dili veya görsel iyileştirme
          ayarını değiştirerek tekrar deneyebilirsiniz.
        </div>
      )}
      {text.includes("�") && (
        <div className="result-note">
          � işareti, güvenle okunamayan bir karakteri belirtir. Kaynak görselle
          karşılaştırarak düzeltebilirsiniz.
        </div>
      )}
      <Settings
        lang={lang}
        setLang={setLang}
        cloud={cloud}
        setCloud={setCloud}
        available={cloudAvailable}
        enhance={enhance}
        setEnhance={setEnhance}
        busy={locked}
      />
      <div className="privacy-note">
        {cloud ? <Cloud size={16} /> : <LockKeyhole size={15} />}
        <span>
          {cloud
            ? "Bulut modu seçili. Görselleriniz yalnızca onayınızla Google Cloud Vision'a gönderilir."
            : "Yerel işleme etkin. Görselleriniz cihazınızda kalır."}
        </span>
      </div>
      {view && (
        <Dialog
          title={
            view === "consent" && !cloud
              ? "Metin yeniden okunsun mu?"
              : titles[view]
          }
          close={() => setView(null)}
        >
          {view === "clear" && (
            <>
              <p>
                Bu oturumdaki görseller ve düzenlediğiniz metinler silinecek.
                Saklamak istediğiniz metinleri önce indirin.
              </p>
              <div className="dialog-actions">
                <button className="small-btn" onClick={() => setView(null)}>
                  Vazgeç
                </button>
                <button className="danger-btn" onClick={clear}>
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
                  İşlenecek görseller, metin tanıma için Google Cloud
                  Vision&apos;a gönderilecek. Dosya başına sınır 7 MB. Bu izin
                  yalnızca bu dönüştürme işlemi için geçerlidir.
                </p>
              )}
              <div className="dialog-actions">
                <button className="small-btn" onClick={() => setView(null)}>
                  Vazgeç
                </button>
                <button className="primary-small" onClick={() => void run()}>
                  {cloud ? "Gönder ve dönüştür" : "Yeniden dönüştür"}
                </button>
              </div>
            </>
          )}
          {view === "history" &&
            (history.length ? (
              <div className="history-list">
                {history.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => {
                      setActive(p.id);
                      setView(null);
                    }}
                  >
                    <FileImage size={18} />
                    <span>
                      {p.file.name}
                      <small>
                        {p.state === "done" ? "Tamamlandı" : "İşlem başarısız"}
                      </small>
                    </span>
                    <ChevronRight size={15} />
                  </button>
                ))}
              </div>
            ) : (
              <div className="dialog-empty">
                <History />
                <p>Henüz dönüştürme yapılmadı.</p>
                <small>
                  Bu oturumda işlediğiniz görseller burada listelenir.
                </small>
              </div>
            ))}
          {view === "help" && (
            <div className="help-copy">
              <h3>
                <FileImage />
                Görselleri ekleyin
              </h3>
              <p>
                Fotoğrafları sürükleyin, dosya seçin veya mobil cihazınızda
                kamerayı kullanın. JPG, JPEG, PNG ve WEBP dosyaları desteklenir.
              </p>
              <h3>
                <ScanText />
                Metni tanıyın
              </h3>
              <p>
                Görselin dilini seçip Metne dönüştür düğmesine basın. Bekleyen
                dosyalar sırayla işlenir. Tümü tamamlandığında aynı düğme seçili
                görseli yeniden okur ve metnini değiştirir.
              </p>
              <h3>
                <Check />
                Kontrol edin ve indirin
              </h3>
              <p>
                Metni görselle karşılaştırın. El yazısı ve bulanıklık doğruluğu
                düşürebilir. � işaretli karakterleri düzeltebilir, sonucu
                kopyalayabilir veya TXT ve Word olarak indirebilirsiniz.
              </p>
            </div>
          )}
          {view === "privacy" && (
            <div className="help-copy">
              <h3>
                <ShieldCheck />
                Cihazda tanıma
              </h3>
              <p>
                Tesseract, görselleri tarayıcınızda işler. Görseller ve
                düzenlenen metinler yalnızca açık oturumun belleğinde tutulur.
                Sayfayı yenilediğinizde veya oturumu temizlediğinizde silinir.
              </p>
              <h3>
                <Cloud />
                İsteğe bağlı bulut tanıma
              </h3>
              <p>
                Bulut motoru yapılandırılmışsa, onayladığınız görseller uygulama
                sunucusu üzerinden Google Cloud Vision&apos;a iletilir. Uygulama
                sunucusu bunları diske kaydetmez.
              </p>
            </div>
          )}
        </Dialog>
      )}
    </Shell>
  );
}
