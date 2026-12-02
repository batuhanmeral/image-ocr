import {
  ChevronDown,
  Cpu,
  Languages,
  SlidersHorizontal,
  WandSparkles,
} from "lucide-react";
import type { OcrLanguage } from "../lib/local-ocr";

type Props = {
  lang: OcrLanguage;
  setLang: (v: OcrLanguage) => void;
  cloud: boolean;
  setCloud: (v: boolean) => void;
  available: boolean;
  enhance: boolean;
  setEnhance: (v: boolean) => void;
  busy: boolean;
};
export default function Settings({
  lang,
  setLang,
  cloud,
  setCloud,
  available,
  enhance,
  setEnhance,
  busy,
}: Props) {
  return (
    <section className="panel settings">
      <div className="settings-head">
        <SlidersHorizontal size={18} />
        <h2>Tanıma ayarları</h2>
      </div>
      <div className="settings-grid">
        <div>
          <label htmlFor="language">Metin dili</label>
          <div className="select-wrap">
            <Languages />
            <select
              id="language"
              disabled={busy}
              value={lang}
              onChange={(e) => setLang(e.target.value as OcrLanguage)}
            >
              <option value="tur">Türkçe</option>
              <option value="eng">İngilizce</option>
              <option value="tur+eng">Türkçe + İngilizce</option>
            </select>
            <ChevronDown />
          </div>
        </div>
        <div>
          <label htmlFor="engine">Tanıma motoru</label>
          <div className="select-wrap">
            <Cpu />
            <select
              id="engine"
              disabled={busy}
              value={cloud ? "cloud" : "local"}
              onChange={(e) => setCloud(e.target.value === "cloud")}
            >
              <option value="local">Tesseract (Yerel)</option>
              <option value="cloud" disabled={!available}>
                Google Cloud Vision{available ? "" : " (Yapılandırılmamış)"}
              </option>
            </select>
            <ChevronDown />
          </div>
        </div>
        <div className="enhancement">
          <label htmlFor="enhance">Görsel iyileştirme</label>
          <div className="switch-row">
            <WandSparkles size={16} />
            <span>{cloud ? "Bulut motoru" : enhance ? "Etkin" : "Kapalı"}</span>
            <button
              id="enhance"
              aria-label="Görsel iyileştirme"
              role="switch"
              aria-checked={!cloud && enhance}
              disabled={cloud || busy}
              onClick={() => setEnhance(!enhance)}
              className={"switch " + (!cloud && enhance ? "on" : "")}
            >
              <i />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
