export type Locale = "tr" | "en";
export type Theme = "dark" | "light";

const errors = {
  tr: {
    genericError: "Görsel işlenemedi.",
    imageEmpty: "Dosya boş.",
    imageTooLarge: "Görsel en fazla 10 MB olabilir.",
    imageType: "Geçerli bir JPG, JPEG, PNG veya WEBP görseli seçin.",
    imageUnreadable: "Görsel okunamadı. Dosya bozuk olabilir.",
    imageTooManyPixels: "Görsel en fazla 40 megapiksel olabilir.",
    imageMissing: "Bir görsel seçin.",
    canvasUnsupported: "Tarayıcınız görsel işlemeyi desteklemiyor.",
    engineFailed: "Metin tanıma motoru yüklenemedi.",
    recognitionFailed:
      "Metin tanıma tamamlanamadı. Başka bir görselle tekrar deneyin.",
    cloudNotConfigured: "Bulut OCR bu sunucuda yapılandırılmamış.",
    cloudConsent: "Görseli göndermek için uygulamadaki bulut OCR onayı gerekir.",
    cloudLanguage: "Desteklenen bir OCR dili seçin.",
    cloudType: "Bulut OCR için JPG, PNG veya WEBP görseli seçin.",
    cloudTooLarge: "Bulut OCR için görsel boyutu en fazla 7 MB olabilir.",
    cloudRateLimited:
      "Bulut OCR istek sınırına ulaşıldı. Biraz sonra tekrar deneyin.",
    cloudMismatch: "Dosya içeriği seçilen görsel biçimiyle eşleşmiyor.",
    cloudUnreachable: "Bulut hizmetine ulaşılamadı.",
    cloudBadResponse: "Bulut hizmetinden geçerli yanıt alınamadı.",
    cloudFailed:
      "Bulut OCR işlemi tamamlanamadı. Tekrar deneyin veya cihazda dönüştürün.",
    copyFailed:
      "Panoya erişilemedi. Seçili metni cihazınızın kopyalama komutuyla kopyalayabilirsiniz.",
    downloadFailed: "Dosya indirilemedi. Tekrar deneyin.",
  },
  en: {
    genericError: "The image could not be processed.",
    imageEmpty: "The file is empty.",
    imageTooLarge: "Images can be at most 10 MB.",
    imageType: "Choose a valid JPG, JPEG, PNG or WEBP image.",
    imageUnreadable: "The image could not be read. The file may be damaged.",
    imageTooManyPixels: "Images can be at most 40 megapixels.",
    imageMissing: "Choose an image.",
    canvasUnsupported: "Your browser does not support image processing.",
    engineFailed: "The text recognition engine could not be loaded.",
    recognitionFailed:
      "Text recognition could not finish. Try again with another image.",
    cloudNotConfigured: "Cloud OCR is not configured on this server.",
    cloudConsent: "Sending the image requires cloud OCR consent in the app.",
    cloudLanguage: "Choose a supported OCR language.",
    cloudType: "Choose a JPG, PNG or WEBP image for cloud OCR.",
    cloudTooLarge: "Images for cloud OCR can be at most 7 MB.",
    cloudRateLimited: "The cloud OCR request limit was reached. Try again soon.",
    cloudMismatch: "The file content does not match the selected image format.",
    cloudUnreachable: "The cloud service could not be reached.",
    cloudBadResponse: "The cloud service did not send a valid response.",
    cloudFailed:
      "Cloud OCR could not finish. Try again or convert on this device.",
    copyFailed:
      "The clipboard is not available. Copy the selected text with your device's copy command.",
    downloadFailed: "The file could not be downloaded. Try again.",
  },
} as const;

const interfaceText = {
  tr: {
    description:
      "Görsellerdeki yazıları cihazınızda tanıyın, düzenleyin ve indirin.",
    clear: "Temizle",
    switchLocale: "Switch to English",
    switchLocaleShort: "EN",
    lightTheme: "Açık temaya geç",
    darkTheme: "Koyu temaya geç",
    dropHint: "Görselleri buraya sürükleyin",
    chooseImage: "Görsel seç",
    camera: "Kamera",
    formats: "JPG, PNG veya WEBP, en fazla 10 MB",
    addImage: "Görsel ekle",
    previewedImage: "Ön izlenen görsel",
    stateDone: "tamamlandı",
    stateFailed: "hata",
    textLanguage: "Metin dili",
    turkish: "Türkçe",
    english: "İngilizce",
    turkishEnglish: "Türkçe + İngilizce",
    engine: "Tanıma motoru",
    engineLocal: "Yerel",
    enhance: "Görseli iyileştir",
    convert: "Metne dönüştür",
    processing: "İşleniyor",
    processingPercent: "İşleniyor %{percent}",
    progress: "Dönüştürme ilerlemesi",
    output: "Çıkarılan metin",
    outputPlaceholder: "Çıkarılan metin burada görünecek.",
    stats: "{words} kelime, {chars} karakter",
    copy: "Kopyala",
    copied: "Kopyalandı",
    downloadTxt: "TXT indir",
    downloadWord: "Word indir",
    defaultFileName: "metin",
    convertedOne: "Metin tanıma tamamlandı.",
    convertedMany: "{count} görsel dönüştürüldü.",
    emptyResult:
      "Görselde okunabilir metin bulunamadı. Dili veya görsel iyileştirme ayarını değiştirerek tekrar deneyebilirsiniz.",
    uncertain:
      "� işareti, güvenle okunamayan bir karakteri belirtir. Kaynak görselle karşılaştırarak düzeltebilirsiniz.",
    privacyLocal: "Görseller cihazınızda işlenir ve sayfa yenilenince silinir.",
    privacyCloud:
      "Görseller yalnızca onayınızla Google Cloud Vision'a gönderilir.",
    clearTitle: "Her şey temizlensin mi?",
    clearBody:
      "Görseller ve düzenlediğiniz metinler silinecek. Saklamak istediğiniz metinleri önce indirin.",
    clearConfirm: "Oturumu temizle",
    cancel: "Vazgeç",
    cloudTitle: "Buluta gönderilsin mi?",
    rereadTitle: "Metin yeniden okunsun mu?",
    overwrite: "Düzenlediğiniz metnin üzerine yazılacak.",
    cloudBody:
      "Bu görseller metin tanıma için Google Cloud Vision'a gönderilecek. Dosya başına sınır 7 MB. Bu izin yalnızca bu dönüştürme için geçerlidir.",
    sendAndConvert: "Gönder ve dönüştür",
    reconvert: "Yeniden dönüştür",
    close: "Kapat",
    dismissError: "Uyarıyı kapat",
    dismissNotice: "Bildirimi kapat",
  },
  en: {
    description: "Recognize, edit and download text from images on your device.",
    clear: "Clear",
    switchLocale: "Türkçe'ye geç",
    switchLocaleShort: "TR",
    lightTheme: "Switch to light theme",
    darkTheme: "Switch to dark theme",
    dropHint: "Drag images here",
    chooseImage: "Choose image",
    camera: "Camera",
    formats: "JPG, PNG or WEBP, up to 10 MB",
    addImage: "Add image",
    previewedImage: "Previewed image",
    stateDone: "done",
    stateFailed: "failed",
    textLanguage: "Text language",
    turkish: "Turkish",
    english: "English",
    turkishEnglish: "Turkish + English",
    engine: "Recognition engine",
    engineLocal: "On device",
    enhance: "Enhance image",
    convert: "Convert to text",
    processing: "Processing",
    processingPercent: "Processing {percent}%",
    progress: "Conversion progress",
    output: "Extracted text",
    outputPlaceholder: "The extracted text will appear here.",
    stats: "{words} words, {chars} characters",
    copy: "Copy",
    copied: "Copied",
    downloadTxt: "Download TXT",
    downloadWord: "Download Word",
    defaultFileName: "text",
    convertedOne: "Text recognition finished.",
    convertedMany: "{count} images converted.",
    emptyResult:
      "No readable text was found in the image. Try again with another language or image enhancement setting.",
    uncertain:
      "The � sign marks a character that could not be read reliably. Compare with the source image to correct it.",
    privacyLocal:
      "Images are processed on your device and removed when the page reloads.",
    privacyCloud: "Images are sent to Google Cloud Vision only with your consent.",
    clearTitle: "Clear everything?",
    clearBody:
      "Images and the text you edited will be removed. Download any text you want to keep first.",
    clearConfirm: "Clear session",
    cancel: "Cancel",
    cloudTitle: "Send to the cloud?",
    rereadTitle: "Read the text again?",
    overwrite: "The text you edited will be replaced.",
    cloudBody:
      "These images will be sent to Google Cloud Vision for text recognition. The limit is 7 MB per file. This consent applies only to this conversion.",
    sendAndConvert: "Send and convert",
    reconvert: "Convert again",
    close: "Close",
    dismissError: "Dismiss warning",
    dismissNotice: "Dismiss notice",
  },
} as const;

export const messages = {
  tr: { ...interfaceText.tr, ...errors.tr },
  en: { ...interfaceText.en, ...errors.en },
} as const;

export type MessageKey = keyof typeof messages.tr;
export type ErrorKey = keyof typeof errors.tr;

export function parseLocale(value: string | undefined): Locale {
  return value === "en" ? "en" : "tr";
}

export function parseTheme(value: string | undefined): Theme {
  return value === "light" ? "light" : "dark";
}

export function translate(
  locale: Locale,
  key: MessageKey,
  values: Record<string, string | number> = {},
): string {
  return messages[locale][key].replace(/\{(\w+)\}/g, (match, name: string) =>
    name in values ? String(values[name]) : match,
  );
}

export function isErrorKey(value: unknown): value is ErrorKey {
  return typeof value === "string" && Object.hasOwn(errors.tr, value);
}

// Errors carry a message key so they can cross the network and be shown in the current locale.
export function failure(key: ErrorKey): Error {
  return new Error(key);
}

export function errorKey(error: unknown): ErrorKey {
  const key = error instanceof Error ? error.message : error;
  return isErrorKey(key) ? key : "genericError";
}

export function localizeError(locale: Locale, error: unknown): string {
  return translate(locale, errorKey(error));
}

export type Translate = (
  key: MessageKey,
  values?: Record<string, string | number>,
) => string;
