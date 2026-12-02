import {
  ScanLine,
  ScanText,
  History,
  BookOpen,
  ShieldCheck,
  Menu,
  Sun,
  Moon,
  ChevronRight,
  X,
  PanelLeft,
  CircleHelp,
} from "lucide-react";
import type { ReactNode } from "react";

export type View = "history" | "help" | "privacy" | "clear" | "consent" | null;
type Props = {
  children: ReactNode;
  busy: boolean;
  light: boolean;
  toggleTheme: () => void;
  mobileMenu: boolean;
  setMobileMenu: (value: boolean) => void;
  open: (view: View) => void;
};
export default function Shell({
  children,
  busy,
  light,
  toggleTheme,
  mobileMenu,
  setMobileMenu,
  open,
}: Props) {
  function navigate(view: View) {
    setMobileMenu(false);
    open(view);
  }
  return (
    <div className="shell">
      {mobileMenu && (
        <button
          className="nav-backdrop"
          aria-label="Menüyü kapat"
          onClick={() => setMobileMenu(false)}
        />
      )}
      <aside
        className={mobileMenu ? "sidebar shown" : "sidebar"}
        inert={undefined}
      >
        <div className="brand-row">
          <div className="brand-mark">
            <ScanLine size={27} strokeWidth={2.5} />
          </div>
          <span className="brand">Optika</span>
          <span className="brand-tag">OCR</span>
          <button
            className="mobile-close icon-button"
            onClick={() => setMobileMenu(false)}
            aria-label="Menüyü kapat"
          >
            <X size={18} />
          </button>
        </div>
        <nav aria-label="Ana menü">
          <p className="nav-group">ÇALIŞMA ALANI</p>
          <button
            className="nav-item current"
            onClick={() => navigate(null)}
            aria-current="page"
          >
            <ScanText />
            OCR stüdyosu
            <span className="active-dot" />
          </button>
          <button className="nav-item" onClick={() => navigate("history")}>
            <History />
            Oturum geçmişi
          </button>
          <p className="nav-group second">KAYNAKLAR</p>
          <button className="nav-item" onClick={() => navigate("help")}>
            <BookOpen />
            Kullanım kılavuzu
          </button>
          <button className="nav-item" onClick={() => navigate("privacy")}>
            <ShieldCheck />
            Gizlilik
          </button>
        </nav>
        <div className="sidebar-foot">
          <span className="engine-dot" />
          <span>Optika OCR</span>
          <span className="version">v1.0</span>
        </div>
      </aside>
      <div className="main-column">
        <header className="topbar">
          <div className="crumb">
            <button
              className="mobile-menu icon-button"
              onClick={() => setMobileMenu(true)}
              aria-label="Menüyü aç"
            >
              <Menu size={20} />
            </button>
            <PanelLeft size={16} className="desktop-icon" />
            <span>Çalışma alanı</span>
            <ChevronRight size={13} />
            <strong>OCR stüdyosu</strong>
          </div>
          <div className="top-actions">
            <span className="system">
              <span className="engine-dot" />
              {busy ? "İşlem sürüyor" : "Sistem hazır"}
            </span>
            <span className="top-separator" />
            <button
              className="icon-button"
              onClick={toggleTheme}
              aria-label={light ? "Koyu temaya geç" : "Açık temaya geç"}
              title={light ? "Koyu tema" : "Açık tema"}
            >
              {light ? <Moon size={17} /> : <Sun size={18} />}
            </button>
          </div>
        </header>
        <main>{children}</main>
        <footer className="main-foot">
          <span>
            <ScanLine size={15} />
            Optika OCR
          </span>
          <button onClick={() => open("help")}>
            <CircleHelp size={14} />
            Yardım
          </button>
        </footer>
      </div>
    </div>
  );
}
