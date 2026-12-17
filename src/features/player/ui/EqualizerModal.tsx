import React, { memo, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CloseLine, Refresh1Line } from "@mingcute/react";
import {
  useEqualizerStore,
  EQUALIZER_BANDS,
  EQUALIZER_PRESETS,
  type EqualizerPresetKey,
  type EqualizerBandConfig,
} from "../store/equalizerStore";
import ToggleSwitch from "@/shared/ui/ToggleSwitch";
import { useEffectiveLayoutId } from "@/features/settings/store/customizationStore";

interface EqualizerBandSliderProps {
  band: EqualizerBandConfig;
  index: number;
  gain: number;
  enabled: boolean;
  themeId: string;
  onChange: (gain: number) => void;
}

const EqualizerBandSlider = memo(function EqualizerBandSlider({
  band,
  gain,
  enabled,
  themeId,
  onChange,
}: EqualizerBandSliderProps) {
  const trackRef = useRef<HTMLDivElement>(null);

  const calculateGainFromPointer = useCallback((clientY: number) => {
    if (!trackRef.current) return 0;
    const rect = trackRef.current.getBoundingClientRect();
    // 0 at bottom, 1 at top:
    const ratio = Math.max(0, Math.min(1, (rect.bottom - clientY) / rect.height));
    // -12 dB (bottom) to +12 dB (top):
    const rawGain = -12 + ratio * 24;
    // Snap to 0 if within +/- 0.4 dB for easy zeroing
    if (Math.abs(rawGain) < 0.4) return 0;
    return Math.round(rawGain * 2) / 2;
  }, []);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0) return;
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      const newGain = calculateGainFromPointer(e.clientY);
      onChange(newGain);
    },
    [calculateGainFromPointer, onChange],
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        const newGain = calculateGainFromPointer(e.clientY);
        onChange(newGain);
      }
    },
    [calculateGainFromPointer, onChange],
  );

  const handleDoubleClick = useCallback(() => {
    onChange(0);
  }, [onChange]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.key === "ArrowUp" || e.key === "ArrowRight") {
        e.preventDefault();
        onChange(Math.min(12, gain + 0.5));
      } else if (e.key === "ArrowDown" || e.key === "ArrowLeft") {
        e.preventDefault();
        onChange(Math.max(-12, gain - 0.5));
      } else if (e.key === "PageUp") {
        e.preventDefault();
        onChange(Math.min(12, gain + 3));
      } else if (e.key === "PageDown") {
        e.preventDefault();
        onChange(Math.max(-12, gain - 3));
      } else if (e.key === "Home") {
        e.preventDefault();
        onChange(12);
      } else if (e.key === "End") {
        e.preventDefault();
        onChange(-12);
      } else if (e.key === "Delete" || e.key === "Backspace" || e.key === "0") {
        e.preventDefault();
        onChange(0);
      }
    },
    [gain, onChange],
  );

  // Position from top: 0% (+12 dB) to 100% (-12 dB)
  const thumbPercent = Math.max(0, Math.min(100, ((12 - gain) / 24) * 100));

  // Fill height from center (50% mark)
  const isPositive = gain > 0;
  const isNegative = gain < 0;
  const fillHeightPercent = (Math.abs(gain) / 12) * 50;

  return (
    <div
      className={`group flex flex-col items-center gap-2 flex-1 min-w-0 select-none outline-none transition-opacity ${
        enabled ? "opacity-100" : "opacity-45"
      }`}
      tabIndex={0}
      role="slider"
      aria-label={`${band.label} (${band.freq} Hz)`}
      aria-valuenow={gain}
      aria-valuemin={-12}
      aria-valuemax={12}
      onKeyDown={handleKeyDown}
      title={`${band.label}: ${gain > 0 ? `+${gain.toFixed(1)}` : gain.toFixed(1)} dB (Doble clic para 0 dB)`}
    >
      {/* Gain dB Indicator */}
      <span
        className="text-[11px] font-mono font-semibold tabular-nums tracking-tight transition-colors"
        style={{
          color: !enabled
            ? "rgba(255,255,255,0.3)"
            : themeId === "initial-d" && isPositive
              ? "#4ade80"
              : isPositive
                ? "var(--accent-primary, #d4a373)"
                : isNegative
                  ? "#ff6b81"
                  : "rgba(255,255,255,0.45)",
        }}
      >
        {gain > 0 ? `+${gain.toFixed(1)}` : gain.toFixed(1)} dB
      </span>

      {/* Interactive Vertical Slider Channel */}
      <div
        ref={trackRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onDoubleClick={handleDoubleClick}
        className="relative w-10 h-36 flex items-center justify-center cursor-ns-resize touch-none py-2"
      >
        {/* Track Background */}
        <div className="relative w-2 h-full rounded-full bg-white/[0.08] overflow-visible">
          {/* Center 0 dB guide line tick */}
          <div className="absolute top-1/2 -left-1 -right-1 h-[2px] bg-white/25 rounded-full pointer-events-none -translate-y-1/2" />

          {/* Dynamic Fill Bar (originating from 0 dB center) */}
          {enabled && isPositive && (
            <div
              className="absolute left-0 right-0 rounded-t-full bg-[var(--accent-primary,#d4a373)] shadow-[0_0_8px_rgba(212,163,115,0.5)] transition-[height] duration-75"
              style={{
                bottom: "50%",
                height: `${fillHeightPercent}%`,
              }}
            />
          )}

          {enabled && isNegative && (
            <div
              className="absolute left-0 right-0 rounded-b-full bg-[#ff6b81] shadow-[0_0_8px_rgba(255,107,129,0.5)] transition-[height] duration-75"
              style={{
                top: "50%",
                height: `${fillHeightPercent}%`,
              }}
            />
          )}

          {/* Draggable Glowing Thumb (Knob / Fader adapted per theme) */}
          <div
            className={`absolute left-1/2 -translate-x-1/2 -translate-y-1/2 transition-transform group-hover:scale-110 active:scale-95 shadow-md pointer-events-none ${
              themeId === "initial-d"
                ? "w-5 h-2.5 rounded-xs border border-white"
                : themeId === "nocturne-vinyl"
                  ? "w-5 h-5 rounded-full border-2 border-[#fed7aa]"
                  : "w-4 h-4 rounded-full border-2 border-white"
            }`}
            style={{
              top: `${thumbPercent}%`,
              backgroundColor: enabled
                ? isPositive
                  ? "var(--accent-primary, #d4a373)"
                  : isNegative
                  ? "#ff6b81"
                  : "#ffffff"
                : "#666666",
              boxShadow: enabled
                ? isPositive
                  ? "0 0 12px rgba(212,163,115,0.7)"
                  : isNegative
                  ? "0 0 12px rgba(255,107,129,0.7)"
                  : "0 0 8px rgba(255,255,255,0.4)"
                : "none",
            }}
          />
        </div>
      </div>

      {/* Band Frequency Label */}
      <span className="text-[11px] font-semibold text-white/70 group-hover:text-white transition-colors">
        {band.label}
      </span>
    </div>
  );
});

interface EqualizerModalProps {
  open: boolean;
  onClose: () => void;
}

export const EqualizerModal = memo(function EqualizerModal({
  open,
  onClose,
}: EqualizerModalProps) {
  const enabled = useEqualizerStore((s) => s.enabled);
  const toggleEnabled = useEqualizerStore((s) => s.toggleEnabled);
  const preset = useEqualizerStore((s) => s.preset);
  const setPreset = useEqualizerStore((s) => s.setPreset);
  const gains = useEqualizerStore((s) => s.gains);
  const setBandGain = useEqualizerStore((s) => s.setBandGain);
  const reset = useEqualizerStore((s) => s.reset);
  const customPresets = useEqualizerStore((s) => s.customPresets);
  const activeCustomPresetId = useEqualizerStore((s) => s.activeCustomPresetId);
  const saveCurrentAsPreset = useEqualizerStore((s) => s.saveCurrentAsPreset);
  const deleteCustomPreset = useEqualizerStore((s) => s.deleteCustomPreset);
  const applyCustomPreset = useEqualizerStore((s) => s.applyCustomPreset);

  const [isSaving, setIsSaving] = React.useState(false);
  const [newPresetName, setNewPresetName] = React.useState("");
  const themeId = useEffectiveLayoutId();
  const eqThemeTag =
    themeId === "nocturne-vinyl"
      ? "TUBE 12AX7"
      : themeId === "cosmos"
        ? "DSP ORBIT"
        : themeId === "nebula"
          ? "AURORA DSP"
          : themeId === "initial-d"
            ? "AE86 ECU"
            : themeId === "neo-tokyo"
              ? "サウンド EQ"
              : "HI-FI EQ";

  const handleSavePreset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPresetName.trim()) return;
    saveCurrentAsPreset(newPresetName.trim());
    setNewPresetName("");
    setIsSaving(false);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 12 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="spoplayer-eq-modal relative w-full max-w-lg rounded-3xl bg-[#131315]/95 backdrop-blur-2xl border border-white/10 dark:border-[var(--accent-primary,#d4a373)]/20 shadow-[0_24px_70px_rgba(0,0,0,0.85)] p-6 overflow-hidden flex flex-col gap-5"
        >
          {/* Ambient Corner Glow */}
          <div className="pointer-events-none absolute -top-16 -right-16 w-44 h-44 rounded-full bg-[var(--accent-primary,#d4a373)]/10 blur-3xl" />

          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <h2 className="text-lg font-bold text-white tracking-tight">
                Ecualizador de audio
              </h2>
              <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase tracking-wider bg-white/[0.06] text-[var(--accent-primary,#d4a373)] border border-[var(--accent-primary,#d4a373)]/30">
                {eqThemeTag}
              </span>
              <div className="flex items-center gap-2">
                <ToggleSwitch
                  checked={enabled}
                  onChange={toggleEnabled}
                />
                <span
                  onClick={toggleEnabled}
                  className="text-xs font-semibold cursor-pointer select-none"
                  style={{
                    color: enabled
                      ? "var(--accent-primary, #d4a373)"
                      : "rgba(255,255,255,0.4)",
                  }}
                >
                  {enabled ? "Activo" : "Desactivado"}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-white/70 hover:text-white transition-all flex items-center justify-center cursor-pointer border-0"
              title="Cerrar"
            >
              <CloseLine size={18} />
            </button>
          </div>

          {/* Presets Bar */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-text-tertiary">
                Preajustes
              </span>
              <span className="text-[10px] text-white/40">
                Al seleccionar un preajuste se activa el ecualizador
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(EQUALIZER_PRESETS) as EqualizerPresetKey[]).map((key) => {
                const isSelected = preset === key && !activeCustomPresetId;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setPreset(key)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all border cursor-pointer ${
                      isSelected
                        ? "bg-[var(--accent-primary,#d4a373)]/15 border-[var(--accent-primary,#d4a373)]/40 text-[var(--accent-primary,#d4a373)] shadow-sm font-semibold"
                        : "bg-white/[0.03] hover:bg-white/[0.08] border-white/[0.06] text-white/70 hover:text-white"
                    }`}
                  >
                    {EQUALIZER_PRESETS[key].label}
                  </button>
                );
              })}

              {/* Custom User Presets */}
              {customPresets.map((cp) => {
                const isSelected = activeCustomPresetId === cp.id;
                return (
                  <div
                    key={cp.id}
                    className={`group inline-flex items-center rounded-lg text-xs font-medium border transition-all ${
                      isSelected
                        ? "bg-[var(--accent-primary,#d4a373)]/15 border-[var(--accent-primary,#d4a373)]/40 text-[var(--accent-primary,#d4a373)] shadow-sm font-semibold"
                        : "bg-white/[0.03] hover:bg-white/[0.08] border-white/[0.06] text-white/70 hover:text-white"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => applyCustomPreset(cp.id)}
                      className="px-2.5 py-1 bg-transparent border-0 text-inherit cursor-pointer text-xs"
                      title={`Aplicar perfil "${cp.name}"`}
                    >
                      {cp.name}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteCustomPreset(cp.id);
                      }}
                      className="pr-1.5 pl-0.5 py-1 text-white/40 hover:text-red-400 cursor-pointer border-0 bg-transparent"
                      title="Eliminar perfil"
                    >
                      ×
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Inline Save Custom Preset Form */}
            {isSaving && (
              <form onSubmit={handleSavePreset} className="flex items-center gap-2 mt-1">
                <input
                  type="text"
                  autoFocus
                  placeholder="Nombre del perfil (ej. Mis audífonos)..."
                  value={newPresetName}
                  onChange={(e) => setNewPresetName(e.target.value)}
                  className="flex-1 px-3 py-1.5 rounded-xl bg-black/40 border border-white/15 text-xs text-white placeholder-white/40 outline-none focus:border-[var(--accent-primary,#d4a373)]"
                />
                <button
                  type="submit"
                  disabled={!newPresetName.trim()}
                  className="px-3 py-1.5 rounded-xl bg-[var(--accent-primary,#d4a373)] text-black text-xs font-bold disabled:opacity-40 cursor-pointer border-0"
                >
                  Guardar
                </button>
                <button
                  type="button"
                  onClick={() => setIsSaving(false)}
                  className="px-2.5 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-white/70 text-xs cursor-pointer border-0"
                >
                  Cancelar
                </button>
              </form>
            )}
          </div>

          {/* 5-Band Interactive Slider Board */}
          <div className="relative py-4 px-3 rounded-2xl bg-white/[0.02] border border-white/[0.06]">
            {/* Center 0 dB guide line across all bands */}
            <div className="absolute top-[52%] inset-x-6 h-[1px] bg-white/[0.08] pointer-events-none -translate-y-1/2" />

            <div className="flex justify-between items-end gap-1">
              {EQUALIZER_BANDS.map((band, idx) => (
                <EqualizerBandSlider
                  key={band.freq}
                  band={band}
                  index={idx}
                  gain={gains[idx] ?? 0}
                  enabled={enabled}
                  themeId={themeId}
                  onChange={(val) => setBandGain(idx, val)}
                />
              ))}
            </div>

            <div className="text-center pt-2">
              <span className="text-[10px] text-white/35">
                Arrastra hacia arriba para realzar (+) o hacia abajo para atenuar (-). Doble clic para 0 dB.
              </span>
            </div>
          </div>

          {/* Footer Reset & Actions */}
          <div className="flex items-center justify-between pt-1 border-t border-white/[0.06]">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={reset}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-white/70 hover:text-white text-xs font-medium border border-white/[0.08] cursor-pointer transition-all active:scale-95"
              >
                <Refresh1Line size={14} />
                <span>Restablecer plano</span>
              </button>

              <button
                type="button"
                onClick={() => setIsSaving((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-white/70 hover:text-white text-xs font-medium border border-white/[0.08] cursor-pointer transition-all active:scale-95"
                title="Guardar las ganancias actuales como un nuevo perfil personalizado"
              >
                <span>+ Guardar perfil</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-xl bg-[var(--accent-primary,#d4a373)] text-black text-xs font-bold shadow-[0_0_16px_rgba(212,163,115,0.3)] hover:brightness-110 active:scale-95 cursor-pointer border-0 transition-all"
            >
              Aceptar
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
});
