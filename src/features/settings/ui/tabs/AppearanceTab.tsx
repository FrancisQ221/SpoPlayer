import { useState, useEffect } from "react";
import { useTheme } from "next-themes";
import { useTranslation, LOCALE_OPTIONS } from "@/languages";
import { Select, useToast, Button, ToggleSwitch } from "@/shared/ui";
import { SettingBlock, SettingRow, SettingSection, SegmentedControl } from "../controls";
import {
  useCustomizationStore,
  resolveLyricsFontCss,
  type LyricsFontPreset,
  type LyricsSizePreset,
  type LyricsAlignPreset,
  type UiDensityPreset,
  type AppLayoutPreset,
  type DarkTonePreset,
} from "../../store/customizationStore";
import { CheckLine, Refresh2Line } from "@mingcute/react";

const font = { fontFamily: "var(--font-inter), sans-serif" } as const;

// tiny dashboard mock so dark surface tone choice reads visually
function ThemeMock({ mode, tone = "standard" }: { mode: "light" | "dark"; tone?: DarkTonePreset }) {
  const dark = mode === "dark";
  const canvasCls = !dark
    ? "bg-[#ececee]"
    : tone === "oled"
      ? "bg-[#000000]"
      : tone === "slate"
        ? "bg-[#151a21]"
        : "bg-[#101012]";
  const sidebarCls = !dark
    ? "bg-white"
    : tone === "oled"
      ? "bg-[#09090b]"
      : tone === "slate"
        ? "bg-[#1f2630]"
        : "bg-[#1c1c1e]";
  return (
    <div className={`flex h-full w-full ${canvasCls}`}>
      <div className={`flex w-[36%] flex-col gap-[4px] p-[8px] ${sidebarCls}`}>
        <div className="flex gap-[3px] px-[1px] pb-[3px]">
          <span className="h-[4px] w-[4px] rounded-full bg-[#ff5f57]" />
          <span className="h-[4px] w-[4px] rounded-full bg-[#febc2e]" />
          <span className="h-[4px] w-[4px] rounded-full bg-[#28c840]" />
        </div>
        {[22, 16, 20].map((w, i) => (
          <span
            key={i}
            className={`h-[5px] rounded-full ${dark ? "bg-white/15" : "bg-black/10"}`}
            style={{ width: w }}
          />
        ))}
        <span className={`mt-auto h-[12px] rounded-[3px] ${dark ? "bg-white/20" : "bg-black/15"}`} />
      </div>
      <div className="flex flex-1 flex-col gap-[4px] p-[8px]">
        <span className={`h-[6px] w-[46px] rounded-full ${dark ? "bg-white/25" : "bg-black/20"}`} />
        <div className="grid grid-cols-2 gap-[4px]">
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className={`h-[14px] rounded-[3px] ${dark ? "bg-white/10" : "bg-black/[0.07]"}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

const DARK_TONE_OPTIONS: {
  value: DarkTonePreset;
  label: string;
  subtitle: string;
}[] = [
  {
    value: "standard",
    label: "Oscuro Estándar",
    subtitle: "Grafito equilibrado por defecto",
  },
  {
    value: "oled",
    label: "Negro OLED Puro",
    subtitle: "Contraste máximo #000000",
  },
  {
    value: "slate",
    label: "Pizarra Suave",
    subtitle: "Gris azulado cómodo para lectura",
  },
];

function ThemeCard({
  mode,
  tone = "standard",
  label,
  subtitle,
  active,
  disabled = false,
  disabledReason,
  onSelect,
}: {
  mode: "light" | "dark" | "system";
  tone?: DarkTonePreset;
  label: string;
  subtitle?: string;
  active: boolean;
  disabled?: boolean;
  disabledReason?: string;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={disabled ? undefined : onSelect}
      aria-pressed={active}
      aria-disabled={disabled}
      title={disabled ? disabledReason : undefined}
      className={`group flex flex-col gap-[6px] border-0 bg-transparent p-0 text-left ${
        disabled ? "cursor-not-allowed opacity-40 select-none" : "cursor-pointer"
      }`}
    >
      <span
        className={`relative block h-[76px] w-full overflow-hidden rounded-lg border transition-colors ${
          disabled
            ? "border-border-primary"
            : active
              ? "border-text-primary ring-1 ring-text-primary"
              : "border-border-primary group-hover:border-text-tertiary"
        }`}
      >
        {mode === "system" ? (
          <span className="flex h-full w-full">
            <span className="h-full w-1/2 overflow-hidden">
              <ThemeMock mode="light" />
            </span>
            <span className="h-full w-1/2 overflow-hidden">
              <ThemeMock mode="dark" />
            </span>
          </span>
        ) : (
          <ThemeMock mode={mode} tone={tone} />
        )}
        {active ? (
          <span className="absolute right-[6px] top-[6px] flex h-[18px] w-[18px] items-center justify-center rounded-full bg-text-primary">
            <svg width="10" height="10" viewBox="0 0 12 12" fill="none" aria-hidden="true">
              <path
                d="M2 6.5L4.5 9L10 3"
                stroke="var(--color-bg-primary)"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
        ) : null}
      </span>
      <span
        className={`text-[12.5px] leading-none ${
          disabled
            ? "text-text-tertiary"
            : active
              ? "text-text-primary"
              : "text-text-secondary"
        }`}
        style={{ ...font, fontWeight: active ? 500 : 400 }}
      >
        {label}
      </span>
      {subtitle ? (
        <span className="text-[11px] leading-tight text-text-tertiary">
          {subtitle}
        </span>
      ) : null}
    </button>
  );
}

const LYRICS_FONT_OPTIONS: {
  value: LyricsFontPreset;
  label: string;
  subtitle: string;
  sample: string;
}[] = [
  {
    value: "auto",
    label: "Automática",
    subtitle: "Se adapta al diseño activo",
    sample: "♪ Letra sincronizada adaptativa",
  },
  {
    value: "sans",
    label: "Moderna Sans",
    subtitle: "Manrope / Inter · Muy legible",
    sample: "♪ Claridad total en cada verso",
  },
  {
    value: "serif",
    label: "Editorial Serif",
    subtitle: "EB Garamond · Clásica y elegante",
    sample: "♪ Versos con estilo de álbum LP",
  },
  {
    value: "mono",
    label: "Técnica Mono",
    subtitle: "Space Mono · Precisión digital",
    sample: "♪ [01:24] SYNC_TRACK_ACTIVE",
  },
  {
    value: "display",
    label: "Suave Display",
    subtitle: "Plus Jakarta · Limpia y abierta",
    sample: "♪ Fluidez visual para lectura larga",
  },
];

const LAYOUT_PRESET_OPTIONS: {
  value: AppLayoutPreset;
  label: string;
  subtitle: string;
  wireframe: "auto" | "clean" | "split" | "center" | "bento" | "sport" | "terminal";
}[] = [
  {
    value: "auto",
    label: "Automático (según tema)",
    subtitle: "Usa el diseño del tema seleccionado o Verde Esmeralda por defecto",
    wireframe: "auto",
  },
  {
    value: "default",
    label: "Clásico Esmeralda",
    subtitle: "Orden limpio, botones claros y mínimo consumo de recursos",
    wireframe: "clean",
  },
  {
    value: "nocturne-vinyl",
    label: "Nocturne Estudio",
    subtitle: "2 columnas editoriales, disco vinilo y medidores analógicos",
    wireframe: "split",
  },
  {
    value: "cosmos",
    label: "Cosmos Espacial",
    subtitle: "Distribución centrada orbital con módulos flotantes",
    wireframe: "center",
  },
  {
    value: "nebula",
    label: "Nebula Bento",
    subtitle: "Cuadrícula modular asimétrica con bloques compactos",
    wireframe: "bento",
  },
  {
    value: "initial-d",
    label: "Initial D Racing",
    subtitle: "Panel angular deportivo con barras segmentadas",
    wireframe: "sport",
  },
  {
    value: "neo-tokyo",
    label: "Neo-Tokyo Cyber",
    subtitle: "Panel tipo terminal nocturna con bloques técnicos",
    wireframe: "terminal",
  },
];

function LayoutWireframePreview({
  variant,
  active,
}: {
  variant: "auto" | "clean" | "split" | "center" | "bento" | "sport" | "terminal";
  active: boolean;
}) {
  const accent = active ? "bg-[var(--accent-primary,#00f59b)]" : "bg-white/40";
  const block = active ? "bg-white/15 border-[var(--accent-primary,#00f59b)]/35" : "bg-white/[0.06] border-white/10";

  if (variant === "split") {
    return (
      <div className="grid grid-cols-[1.35fr_1fr] gap-1.5 h-10 w-full p-1.5 rounded-lg bg-black/35 border border-white/10">
        <div className="flex flex-col gap-1">
          <div className={`h-3.5 rounded border ${block}`} />
          <div className="grid grid-cols-2 gap-1 flex-1">
            <div className={`rounded ${accent} opacity-75`} />
            <div className={`rounded border ${block}`} />
          </div>
        </div>
        <div className={`rounded border ${block}`} />
      </div>
    );
  }
  if (variant === "center") {
    return (
      <div className="flex flex-col items-center justify-center gap-1 h-10 w-full p-1.5 rounded-lg bg-black/35 border border-white/10">
        <div className={`w-4 h-4 rounded-full border ${block} flex items-center justify-center`}>
          <div className={`w-1.5 h-1.5 rounded-full ${accent}`} />
        </div>
        <div className="flex gap-1 w-3/4">
          <div className={`h-1.5 flex-1 rounded-full ${accent} opacity-70`} />
          <div className="h-1.5 flex-1 rounded-full bg-white/15" />
        </div>
      </div>
    );
  }
  if (variant === "bento") {
    return (
      <div className="grid grid-cols-3 grid-rows-2 gap-1 h-10 w-full p-1.5 rounded-lg bg-black/35 border border-white/10">
        <div className={`col-span-2 rounded border ${block}`} />
        <div className={`row-span-2 rounded ${accent} opacity-70`} />
        <div className={`rounded border ${block}`} />
        <div className={`rounded border ${block}`} />
      </div>
    );
  }
  if (variant === "sport") {
    return (
      <div className="flex flex-col justify-between h-10 w-full p-1.5 rounded-lg bg-black/35 border border-white/10">
        <div className="flex items-center gap-1">
          <div className={`w-1.5 h-3 -skew-x-12 ${accent}`} />
          <div className={`h-2.5 flex-1 -skew-x-6 rounded-xs border ${block}`} />
        </div>
        <div className="grid grid-cols-6 gap-0.5">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className={`h-1.5 rounded-xs ${i < 4 ? accent : "bg-white/15"}`} />
          ))}
        </div>
      </div>
    );
  }
  if (variant === "terminal") {
    return (
      <div className="flex flex-col justify-between h-10 w-full p-1.5 rounded-lg bg-black/35 border border-white/10 font-mono">
        <div className="flex items-center gap-1">
          <span className={`w-1.5 h-1.5 rounded-full ${accent}`} />
          <div className="h-1.5 w-10 rounded bg-white/25" />
        </div>
        <div className={`h-3.5 rounded-sm border-l-2 border-[var(--accent-primary,#00f59b)] bg-white/[0.06]`} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1 h-10 w-full p-1.5 rounded-lg bg-black/35 border border-white/10">
      <div className="flex items-center gap-1.5 flex-1">
        <div className={`w-5 h-full rounded border ${block}`} />
        <div className="flex-1 flex flex-col gap-1">
          <div className="h-2 w-2/3 rounded bg-white/25" />
          <div className={`h-1.5 w-1/2 rounded ${accent} opacity-80`} />
        </div>
      </div>
    </div>
  );
}

export function AppearanceTab({ searchQuery }: { searchQuery?: string }) {
  const { t, locale, setLocale } = useTranslation();
  const { toast } = useToast();
  const [mounted, setMounted] = useState(false);
  const { theme, setTheme } = useTheme();

  const lyricsFont = useCustomizationStore((s) => s.lyricsFont);
  const lyricsSize = useCustomizationStore((s) => s.lyricsSize);
  const lyricsAlign = useCustomizationStore((s) => s.lyricsAlign);
  const lyricsBlurInactive = useCustomizationStore((s) => s.lyricsBlurInactive);
  const lowPowerVisuals = useCustomizationStore((s) => s.lowPowerVisuals);
  const uiDensity = useCustomizationStore((s) => s.uiDensity);
  const darkTone = useCustomizationStore((s) => s.darkTone);
  const homeShowShowcase = useCustomizationStore((s) => s.homeShowShowcase);
  const homeShowCoverFlow = useCustomizationStore((s) => s.homeShowCoverFlow);
  const homeShowGlobalSections = useCustomizationStore((s) => s.homeShowGlobalSections);
  const layoutPreset = useCustomizationStore((s) => s.layoutPreset);

  const setLyricsFont = useCustomizationStore((s) => s.setLyricsFont);
  const setLyricsSize = useCustomizationStore((s) => s.setLyricsSize);
  const setLyricsAlign = useCustomizationStore((s) => s.setLyricsAlign);
  const setLyricsBlurInactive = useCustomizationStore((s) => s.setLyricsBlurInactive);
  const setLowPowerVisuals = useCustomizationStore((s) => s.setLowPowerVisuals);
  const setUiDensity = useCustomizationStore((s) => s.setUiDensity);
  const setDarkTone = useCustomizationStore((s) => s.setDarkTone);
  const setHomeShowShowcase = useCustomizationStore((s) => s.setHomeShowShowcase);
  const setHomeShowCoverFlow = useCustomizationStore((s) => s.setHomeShowCoverFlow);
  const setHomeShowGlobalSections = useCustomizationStore((s) => s.setHomeShowGlobalSections);
  const setLayoutPreset = useCustomizationStore((s) => s.setLayoutPreset);

  useEffect(() => {
    setMounted(true);
    if (theme !== "dark") {
      setTheme("dark");
    }
  }, [theme, setTheme]);

  return (
    <div className="flex flex-col gap-[16px]">
      <SettingSection>
        <SettingRow
          title={t("settings.language.label")}
          description={t("settings.language.description")}
          titleKey="settings.language.label"
          descKey="settings.language.description"
          searchQuery={searchQuery}
          control={
            mounted ? (
              <Select
                options={LOCALE_OPTIONS}
                value={locale}
                onChange={setLocale}
                align="bottom-right"
                className="min-w-[130px]"
                aria-label={t("settings.language.label")}
              />
            ) : (
              <span />
            )
          }
        />

        <SettingBlock
          title={t("settings.theme.title")}
          description="Elige el tono de superficie oscura que mejor se adapte a tu pantalla o nivel de luz."
          titleKey="settings.theme.title"
          searchQuery={searchQuery}
        >
          {mounted ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-[12px] max-w-[540px]">
              {DARK_TONE_OPTIONS.map((toneOpt) => (
                <ThemeCard
                  key={toneOpt.value}
                  mode="dark"
                  tone={toneOpt.value}
                  label={toneOpt.label}
                  subtitle={toneOpt.subtitle}
                  active={darkTone === toneOpt.value}
                  onSelect={() => {
                    setTheme("dark");
                    setDarkTone(toneOpt.value);
                    toast(`Tono oscuro cambiado a ${toneOpt.label}`, "success");
                  }}
                />
              ))}
            </div>
          ) : null}
        </SettingBlock>
      </SettingSection>

      {/* ── Tipografía y Estilo de Letras + Distribución de Secciones ── */}
      <SettingSection label="Letras y Distribución de Interfaz">
        {/* Vista previa interactiva en vivo */}
        <div
          className={`rounded-xl border border-white/10 p-3.5 transition-colors duration-200 ${
            darkTone === "oled"
              ? "bg-[#000000]"
              : darkTone === "slate"
                ? "bg-[#151a21]"
                : "bg-[#0e1012]"
          }`}
        >
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/[0.08]">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-white/55">
              Vista previa en vivo
            </span>
            <div className="flex items-center gap-1.5 text-[10.5px] font-mono text-[var(--accent-primary,#00f59b)]">
              <span>{DARK_TONE_OPTIONS.find((o) => o.value === darkTone)?.label ?? "Estándar"}</span>
              <span>·</span>
              <span>{uiDensity === "compact" ? "Compacta" : "Cómoda"}</span>
              <span>·</span>
              <span>{lowPowerVisuals ? "Bajo consumo" : "Completa"}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-3 items-center">
            {/* Track row + mini player density preview */}
            <div className={`rounded-lg border border-white/[0.08] bg-white/[0.03] ${uiDensity === "compact" ? "p-2 space-y-1.5" : "p-3 space-y-2"}`}>
              <div className="flex items-center gap-2.5">
                <div className={`${uiDensity === "compact" ? "w-8 h-8" : "w-10 h-10"} rounded-md bg-[var(--accent-primary,#00f59b)]/20 border border-[var(--accent-primary,#00f59b)]/40 flex items-center justify-center shrink-0`}>
                  <div className="flex items-end gap-[2px] h-3">
                    <span className="spoplayer-eq-bar" />
                    <span className="spoplayer-eq-bar" />
                    <span className="spoplayer-eq-bar" />
                  </div>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[12.5px] font-semibold text-[var(--accent-primary,#00f59b)] truncate">
                    Midnight Signal (Master)
                  </div>
                  <div className="text-[11px] text-white/55 truncate">SpoPlayer Reference · FLAC 24-bit</div>
                </div>
              </div>
              <div className="h-1 w-full rounded-full bg-white/10 overflow-hidden">
                <div className="h-full w-[58%] rounded-full bg-[var(--accent-primary,#00f59b)]" />
              </div>
            </div>

            {/* Live lyrics typography preview */}
            <div
              className={`rounded-lg border border-white/[0.08] bg-white/[0.03] p-3 flex flex-col justify-center ${
                lyricsAlign === "center" ? "text-center" : "text-left"
              }`}
              style={{
                fontFamily: resolveLyricsFontCss(lyricsFont, layoutPreset === "auto" ? "default" : layoutPreset),
              }}
            >
              <div
                className={`font-bold text-[#f4f7f5] leading-snug ${
                  lyricsSize === "compact"
                    ? "text-[13px]"
                    : lyricsSize === "large"
                      ? "text-[17px]"
                      : "text-[15px]"
                }`}
              >
                Luces en la consola, pulso en alta fidelidad
              </div>
              <div
                className={`mt-1 text-white/45 leading-snug ${
                  lyricsBlurInactive && !lowPowerVisuals ? "blur-[1px]" : ""
                } ${lyricsSize === "compact" ? "text-[11px]" : lyricsSize === "large" ? "text-[13.5px]" : "text-[12px]"}`}
              >
                Siguiente verso sincronizado al ritmo...
              </div>
            </div>
          </div>
        </div>

        <SettingBlock
          title="Fuente de las letras"
          description="Personaliza la tipografía de las letras sincronizadas en pantalla completa y en el reproductor flotante."
          searchQuery={searchQuery}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-[10px] pt-1">
            {LYRICS_FONT_OPTIONS.map((opt) => {
              const active = lyricsFont === opt.value;
              const previewFamily = resolveLyricsFontCss(opt.value, layoutPreset === "auto" ? "default" : layoutPreset);
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setLyricsFont(opt.value);
                    toast(`Fuente de letras cambiada a ${opt.label}`, "success");
                  }}
                  aria-pressed={active}
                  className={`flex flex-col justify-between p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                    active
                      ? "bg-[var(--accent-primary,#00f59b)]/10 border-[var(--accent-primary,#00f59b)] ring-1 ring-[var(--accent-primary,#00f59b)]/40"
                      : "bg-white/[0.03] border-white/[0.08] hover:border-white/25 hover:bg-white/[0.05]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 w-full">
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold text-[#f4f7f5] truncate">
                        {opt.label}
                      </div>
                      <div className="text-[11px] text-white/55 truncate mt-0.5">
                        {opt.subtitle}
                      </div>
                    </div>
                    {active && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-[var(--accent-primary,#00f59b)] text-[var(--btn-primary-text,#05120a)] shrink-0">
                        <CheckLine size={11} />
                        Activo
                      </span>
                    )}
                  </div>

                  <div
                    className="mt-2.5 pt-2 border-t border-white/[0.07] text-[13px] text-[#e8f0ed] truncate"
                    style={{ fontFamily: previewFamily }}
                  >
                    {opt.sample}
                  </div>
                </button>
              );
            })}
          </div>
        </SettingBlock>

        <SettingRow
          title="Tamaño de texto de las letras"
          description="Ajusta el tamaño de lectura de las letras en pantalla completa y en el reproductor flotante."
          searchQuery={searchQuery}
          control={
            <SegmentedControl<LyricsSizePreset>
              ariaLabel="Tamaño de texto de las letras"
              value={lyricsSize}
              onChange={(next) => setLyricsSize(next)}
              options={[
                { value: "compact", label: "Compacto" },
                { value: "normal", label: "Normal" },
                { value: "large", label: "Grande" },
              ]}
            />
          }
        />

        <SettingRow
          title="Alineación de las letras"
          description="Alinea las líneas a la izquierda, centradas o según el estilo del tema."
          searchQuery={searchQuery}
          control={
            <SegmentedControl<LyricsAlignPreset>
              ariaLabel="Alineación de las letras"
              value={lyricsAlign}
              onChange={(next) => setLyricsAlign(next)}
              options={[
                { value: "auto", label: "Automática" },
                { value: "left", label: "Izquierda" },
                { value: "center", label: "Centrada" },
              ]}
            />
          }
        />

        <SettingRow
          title="Desenfoque en líneas inactivas"
          description="Suaviza las líneas lejanas en modo Cinemático (apagado mantiene todo nítido y consume menos GPU)."
          searchQuery={searchQuery}
          control={
            <ToggleSwitch
              checked={lyricsBlurInactive}
              onChange={setLyricsBlurInactive}
              disabled={lowPowerVisuals}
              ariaLabel="Desenfoque en líneas inactivas"
            />
          }
        />

        <SettingBlock
          title="Distribución de las secciones de la app"
          description="Elige el diseño estructural de Inicio, Reproductor y Overlay (puedes combinar cualquier diseño con Verde Esmeralda o tu propio fondo)."
          searchQuery={searchQuery}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-[10px] pt-1">
            {LAYOUT_PRESET_OPTIONS.map((opt) => {
              const active = layoutPreset === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setLayoutPreset(opt.value);
                    toast(`Distribución "${opt.label}" aplicada`, "success");
                  }}
                  aria-pressed={active}
                  className={`flex flex-col justify-between gap-2.5 p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                    active
                      ? "bg-[var(--accent-primary,#00f59b)]/10 border-[var(--accent-primary,#00f59b)] ring-1 ring-[var(--accent-primary,#00f59b)]/40"
                      : "bg-white/[0.03] border-white/[0.08] hover:border-white/25 hover:bg-white/[0.05]"
                  }`}
                >
                  <LayoutWireframePreview variant={opt.wireframe} active={active} />

                  <div className="flex items-start justify-between gap-2 w-full">
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold text-[#f4f7f5] truncate">
                        {opt.label}
                      </div>
                      <p className="text-[11px] text-white/55 line-clamp-2 mt-0.5 mb-0 leading-snug">
                        {opt.subtitle}
                      </p>
                    </div>
                    {active && (
                      <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[var(--accent-primary,#00f59b)] text-[var(--btn-primary-text,#05120a)] shrink-0 mt-0.5">
                        <CheckLine size={12} />
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {(lyricsFont !== "auto" ||
            lyricsSize !== "normal" ||
            lyricsAlign !== "auto" ||
            lyricsBlurInactive ||
            layoutPreset !== "auto") && (
            <div className="pt-3 flex justify-end">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setLyricsFont("auto");
                  setLyricsSize("normal");
                  setLyricsAlign("auto");
                  setLyricsBlurInactive(false);
                  setLayoutPreset("auto");
                  toast("Letras y distribución restablecidas a Automático", "info");
                }}
                className="!h-[30px] !px-3 !text-[12px]"
              >
                <Refresh2Line size={14} className="mr-1.5" />
                Restablecer letras y distribución automática
              </Button>
            </div>
          )}
        </SettingBlock>
      </SettingSection>

      {/* ── Rendimiento Visual y Accesibilidad ── */}
      <SettingSection label="Rendimiento Visual y Accesibilidad">
        <SettingRow
          title="Modo bajo consumo / Reducir efectos"
          description="Desactiva shaders WebGL, desenfoques backdrop-blur y animaciones pesadas en cualquier tema o fondo personalizado."
          searchQuery={searchQuery}
          control={
            <ToggleSwitch
              checked={lowPowerVisuals}
              onChange={(next) => {
                setLowPowerVisuals(next);
                toast(
                  next
                    ? "Modo bajo consumo visual activado"
                    : "Efectos visuales restaurados",
                  "info",
                );
              }}
              ariaLabel="Modo bajo consumo visual"
            />
          }
        />

        <SettingRow
          title="Densidad de tarjetas"
          description="Controla el espaciado de filas y carátulas en Inicio y Biblioteca."
          searchQuery={searchQuery}
          control={
            <SegmentedControl<UiDensityPreset>
              ariaLabel="Densidad de tarjetas"
              value={uiDensity}
              onChange={(next) => setUiDensity(next)}
              options={[
                { value: "comfortable", label: "Cómoda" },
                { value: "compact", label: "Compacta" },
              ]}
            />
          }
        />
      </SettingSection>

      {/* ── Secciones visibles en Inicio ── */}
      <SettingSection label="Secciones visibles en Inicio">
        <SettingRow
          title="Resumen superior y Mixes destacados"
          description="Muestra el panel principal superior adaptado al diseño activo."
          searchQuery={searchQuery}
          control={
            <ToggleSwitch
              checked={homeShowShowcase}
              onChange={setHomeShowShowcase}
              ariaLabel="Mostrar resumen superior en Inicio"
            />
          }
        />

        <SettingRow
          title="Estantería 3D (Cover Flow)"
          description="Muestra el carrusel 3D con contraportada física en Inicio (siempre disponible en Biblioteca)."
          searchQuery={searchQuery}
          control={
            <ToggleSwitch
              checked={homeShowCoverFlow}
              onChange={setHomeShowCoverFlow}
              ariaLabel="Mostrar Estantería 3D en Inicio"
            />
          }
        />

        <SettingRow
          title="Tendencias y listas globales"
          description="Muestra Lo que todos están escuchando, Más escuchadas, Álbumes populares y Playlists populares."
          searchQuery={searchQuery}
          control={
            <ToggleSwitch
              checked={homeShowGlobalSections}
              onChange={setHomeShowGlobalSections}
              ariaLabel="Mostrar secciones globales en Inicio"
            />
          }
        />
      </SettingSection>
    </div>
  );
}
