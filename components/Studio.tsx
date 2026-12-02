"use client";
import { useEffect, useRef, useState } from "react";
import { LoaderCircle, Moon, Sun, X } from "lucide-react";
import { validateImage, imageMediaType } from "../lib/images";
import {
  errorKey,
  failure,
  isErrorKey,
  translate,
  type ErrorKey,
  type Locale,
  type Theme,
  type Translate,
} from "../lib/i18n";
import type { OcrLanguage } from "../lib/local-ocr";
import SourcePanel, { type Picture } from "./SourcePanel";
import Editor from "./Editor";
import Dialog from "./Dialog";

type View = "clear" | "consent" | null;
type Problem = { file?: string; key: ErrorKey };

// The server reads these cookies to render the page in the chosen language and theme.
function remember(name: "locale" | "theme", value: string) {
  document.cookie = `${name}=${value}; path=/; max-age=31536000; samesite=lax`;
}

export default function Studio({
  cloudAvailable,
  initialLocale,
  initialTheme,
}: {
  cloudAvailable: boolean;
  initialLocale: Locale;
  initialTheme: Theme;
}) {
  const [pictures, setPictures] = useState<Picture[]>([]);
  const [active, setActive] = useState("");

  const [locale, setLocale] = useState(initialLocale);
  const [theme, setTheme] = useState(initialTheme);
  const [lang, setLang] = useState<OcrLanguage>("tur");
  const [cloud, setCloud] = useState(false);
  const [enhance, setEnhance] = useState(true);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState<number | null>(0);
  const [view, setView] = useState<View>(null);
  const [problems, setProblems] = useState<Problem[]>([]);
  const [converted, setConverted] = useState(0);
  const urls = useRef(new Set<string>());
  const selected = pictures.find((p) => p.id === active);
  const text = selected?.text ?? "";
  const locked = busy || loading;
  const t: Translate = (key, values) => translate(locale, key, values);
  useEffect(() => {
    const allocated = urls.current;
    return () => {
      for (const url of allocated) URL.revokeObjectURL(url);
    };
  }, []);
  function switchLocale() {
    const next = locale === "tr" ? "en" : "tr";
    document.documentElement.lang = next;
    remember("locale", next);
    setLocale(next);
  }
  function switchTheme() {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    remember("theme", next);
    setTheme(next);
  }
  function update(id: string, value: Partial<Picture>) {
    setPictures((previous) =>
      previous.map((p) => (p.id === id ? { ...p, ...value } : p)),
    );
  }
  async function add(files: File[]) {
    if (!files.length || locked) return;
    setLoading(true);
    setProblems([]);
    setConverted(0);
    const accepted: Picture[] = [];
    const failures: Problem[] = [];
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
          failures.push({ file: file.name, key: errorKey(e) });
        }
      }
      if (accepted.length) {
        setPictures((previous) => [...previous, ...accepted]);
        setActive(accepted[0].id);
      }
      setProblems(failures);
    } finally {
      setLoading(false);
    }
  }
  const waiting = pictures.filter((p) => p.state !== "done");
  const queue = waiting.length ? waiting : selected ? [selected] : [];
  async function run() {
    if (locked || !selected) return;
    setView(null);
    setProblems([]);
    setConverted(0);
    setBusy(true);

    const failures: Problem[] = [];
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
              throw failure("cloudUnreachable");
            });
            const body = await response.json().catch(() => {
              throw failure("cloudBadResponse");
            });
            if (!response.ok || typeof body.text !== "string")
              throw failure(isErrorKey(body.error) ? body.error : "cloudFailed");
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
          const key = errorKey(e);
          failures.push({ file: p.file.name, key });
          update(p.id, { state: "failed", error: key });
        }
      }
      if (failures.length) setProblems(failures);
      else setConverted(queue.length);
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
    setProblems([]);
    setConverted(0);
    setView(null);
  }
  return (
    <div className="page">
      <header className="page-head">
        <h1>Scanly</h1>
        <div className="row">
          <button
            className="btn square"
            onClick={switchTheme}
            aria-label={theme === "dark" ? t("lightTheme") : t("darkTheme")}
            title={theme === "dark" ? t("lightTheme") : t("darkTheme")}
          >
            {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
          </button>
          <button
            className="btn square"
            onClick={switchLocale}
            aria-label={t("switchLocale")}
            title={t("switchLocale")}
            lang={locale === "tr" ? "en" : "tr"}
          >
            {t("switchLocaleShort")}
          </button>
          <button
            className="btn"
            disabled={locked || !pictures.length}
            onClick={() => setView("clear")}
          >
            {t("clear")}
          </button>
        </div>
      </header>
      <main>
        {problems.length > 0 && (
          <div className="message error" role="alert">
            <span>
              {problems
                .map((p) => (p.file ? p.file + ": " : "") + t(p.key))
                .join("\n")}
            </span>
            <button
              aria-label={t("dismissError")}
              onClick={() => setProblems([])}
            >
              <X size={16} />
            </button>
          </div>
        )}
        {converted > 0 && (
          <div className="message" role="status">
            <span>
              {converted > 1
                ? t("convertedMany", { count: converted })
                : t("convertedOne")}
            </span>
            <button
              aria-label={t("dismissNotice")}
              onClick={() => setConverted(0)}
            >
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
              t={t}
            />
            <div className="row">
              <select
                aria-label={t("textLanguage")}
                disabled={locked}
                value={lang}
                onChange={(e) => setLang(e.target.value as OcrLanguage)}
              >
                <option value="tur">{t("turkish")}</option>
                <option value="eng">{t("english")}</option>
                <option value="tur+eng">{t("turkishEnglish")}</option>
              </select>
              {cloudAvailable && (
                <select
                  aria-label={t("engine")}
                  disabled={locked}
                  value={cloud ? "cloud" : "local"}
                  onChange={(e) => setCloud(e.target.value === "cloud")}
                >
                  <option value="local">{t("engineLocal")}</option>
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
                  {t("enhance")}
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
                    ? t("processing")
                    : t("processingPercent", { percent: progress })
                  : t("convert")}
              </button>
            </div>
            {busy && (
              <progress
                aria-label={t("progress")}
                value={progress ?? undefined}
                max={100}
              />
            )}
          </div>
          <Editor
            text={text}
            name={selected?.file.name ?? t("defaultFileName")}
            busy={locked || !selected}
            edit={(value) => {
              if (selected) update(selected.id, { text: value, edited: true });
            }}
            report={(key) => setProblems([{ key }])}
            t={t}
          />
        </div>
        {selected?.empty && !selected.edited && (
          <p className="muted note" role="status">
            {t("emptyResult")}
          </p>
        )}
        {text.includes("�") && <p className="muted note">{t("uncertain")}</p>}
        <p className="muted note">
          {cloud ? t("privacyCloud") : t("privacyLocal")}
        </p>
      </main>
      {view && (
        <Dialog
          title={
            view === "clear"
              ? t("clearTitle")
              : cloud
                ? t("cloudTitle")
                : t("rereadTitle")
          }
          closeLabel={t("close")}
          close={() => setView(null)}
        >
          {view === "clear" && (
            <>
              <p>{t("clearBody")}</p>
              <div className="dialog-actions">
                <button className="btn" onClick={() => setView(null)}>
                  {t("cancel")}
                </button>
                <button className="btn primary" onClick={clear}>
                  {t("clearConfirm")}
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
              {queue.some((p) => p.edited) && <p>{t("overwrite")}</p>}
              {cloud && <p>{t("cloudBody")}</p>}
              <div className="dialog-actions">
                <button className="btn" onClick={() => setView(null)}>
                  {t("cancel")}
                </button>
                <button className="btn primary" onClick={() => void run()}>
                  {cloud ? t("sendAndConvert") : t("reconvert")}
                </button>
              </div>
            </>
          )}
        </Dialog>
      )}
    </div>
  );
}
