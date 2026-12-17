import { useTranslation } from "@/languages";
import { useWindowState } from "../hooks/useWindowState";
import { useWindowAnimationStore } from "@/shared/ui";

export interface WindowControlsProps {
  className?: string;
  variant?: "default" | "glass" | "island";
  style?: React.CSSProperties;
  isFullscreen?: boolean;
}

// Clears stale hover state after minimize/close animation
function suppressStaleHover() {
  const root = document.documentElement;
  root.setAttribute("data-hover-reset", "");
  (document.activeElement as HTMLElement | null)?.blur?.();
  let wentAway = false;
  const clear = () => root.removeAttribute("data-hover-reset");
  const onAway = () => { wentAway = true; };
  const onBack = () => {
    if (!wentAway) return;
    window.removeEventListener("blur", onAway);
    window.removeEventListener("focus", onBack);
    document.removeEventListener("visibilitychange", onVisibility);
    window.addEventListener("pointermove", clear, { once: true });
  };
  const onVisibility = () => (document.hidden ? onAway() : onBack());
  window.addEventListener("blur", onAway);
  window.addEventListener("focus", onBack);
  document.addEventListener("visibilitychange", onVisibility);
}

/** Minimize icon — horizontal line */
function MinimizeIcon() {
  return (
    <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden>
      <line x1="1.5" y1="5" x2="8.5" y2="5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

/** Maximize icon — square outline */
function MaximizeIcon() {
  return (
    <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden>
      <rect x="1.5" y="1.5" width="7" height="7" rx="1.2" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

/** Restore icon — two overlapping squares */
function RestoreIcon() {
  return (
    <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden>
      <path d="M3 7.5H1.5V2.5H6.5V4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="3" y="4" width="5.5" height="5.5" rx="1" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

/** Close icon — × */
function CloseIcon() {
  return (
    <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden>
      <line x1="1.8" y1="1.8" x2="8.2" y2="8.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <line x1="8.2" y1="1.8" x2="1.8" y2="8.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export default function WindowControls({
  className = "",
  variant = "default",
  style,
  isFullscreen = false,
}: WindowControlsProps) {
  const { t } = useTranslation();
  const { isFullScreen: isWindowFullScreen, isMaximized: isWindowMaximized } = useWindowState();

  const isHyprland = window.spoplayerElectron?.isHyprland ?? false;

  const handleMinimize = () => {
    if (isWindowFullScreen || isHyprland) return;
    suppressStaleHover();
    useWindowAnimationStore.getState().triggerMinimize();
  };

  const handleMaximize = () => {
    window.spoplayerElectron?.toggleMaximize();
  };

  const handleClose = () => {
    useWindowAnimationStore.getState().triggerClose();
  };

  const isMinimizeDisabled = isWindowFullScreen || isHyprland;

  return (
    <div
      style={style}
      className={`absolute top-0 right-0 z-[80] flex items-center justify-end pointer-events-none select-none ${className}`.trim()}
    >
        {/* Traffic-light cluster */}
        <div
          data-no-window-drag
          data-no-tooltip="true"
          data-window-controls
          className="wc-group pointer-events-auto flex items-center gap-[7px] h-[52px] px-[14px]"
        >
          {/* Close */}
          <button
            type="button"
            onClick={handleClose}
            data-no-tooltip="true"
            aria-label="Close"
            className="wc-btn wc-close"
          >
            <span className="wc-btn-icon"><CloseIcon /></span>
            <span className="wc-tooltip">Cerrar</span>
          </button>

          {/* Minimize */}
          <button
            type="button"
            onClick={isMinimizeDisabled ? undefined : handleMinimize}
            disabled={isMinimizeDisabled}
            aria-disabled={isMinimizeDisabled}
            data-no-tooltip="true"
            aria-label="Minimize"
            className="wc-btn wc-minimize"
          >
            <span className="wc-btn-icon"><MinimizeIcon /></span>
            <span className="wc-tooltip">Minimizar</span>
          </button>

          {/* Maximize / Restore */}
          <button
            type="button"
            onClick={handleMaximize}
            data-no-tooltip="true"
            aria-label={
              isWindowFullScreen
                ? t("common.exitFullscreen")
                : isWindowMaximized
                  ? t("common.restore")
                  : t("common.maximize")
            }
            className="wc-btn wc-maximize"
          >
            <span className="wc-btn-icon">
              {isWindowMaximized ? <RestoreIcon /> : <MaximizeIcon />}
            </span>
            <span className="wc-tooltip">
              {isWindowMaximized ? "Restaurar" : "Maximizar"}
            </span>
          </button>
        </div>
      </div>
  );
}
