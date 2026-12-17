import { useEffect } from "react";
import { useTheme } from "next-themes";
import {
  useCustomizationStore,
  selectIsGlassThemeActive,
} from "../store/customizationStore";
import {
  extractPaletteFromImage,
  applyDynamicPalette,
  applyFullAppTheme,
} from "../lib/extractPalette";
import { findWallpaperTheme } from "../data/wallpaperThemes";

// keeps light theme disabled and forces dark mode when wallpaper glass is active,
// and extracts dominant palette from wallpaper to adapt accent colors when dynamicAccent is enabled.
export function useThemeCustomizationSync() {
  const { theme, resolvedTheme, setTheme } = useTheme();
  const isGlassActive = useCustomizationStore(selectIsGlassThemeActive);
  const backgroundImage = useCustomizationStore((s) => s.backgroundImage);
  const dynamicAccent = useCustomizationStore((s) => s.dynamicAccent);
  const lowPowerVisuals = useCustomizationStore((s) => s.lowPowerVisuals);
  const uiDensity = useCustomizationStore((s) => s.uiDensity);
  const darkTone = useCustomizationStore((s) => s.darkTone);
  const setWallpaperAccentColor = useCustomizationStore((s) => s.setWallpaperAccentColor);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    if (lowPowerVisuals) {
      root.setAttribute("data-low-power", "true");
    } else {
      root.removeAttribute("data-low-power");
    }
    root.setAttribute("data-density", uiDensity);
    root.setAttribute("data-dark-tone", darkTone);
  }, [lowPowerVisuals, uiDensity, darkTone]);

  useEffect(() => {
    // light theme on transparent blurred wallpaper has contrast issues, force dark
    if (isGlassActive && (theme === "light" || resolvedTheme === "light")) {
      setTheme("dark");
    }
  }, [isGlassActive, theme, resolvedTheme, setTheme]);

  useEffect(() => {
    let cancelled = false;

    if (dynamicAccent && backgroundImage) {
      const knownTheme = findWallpaperTheme(backgroundImage);
      if (knownTheme) {
        applyFullAppTheme(knownTheme.theme);
        setWallpaperAccentColor(knownTheme.theme.accentPrimary);
      } else {
        void extractPaletteFromImage(backgroundImage).then((palette) => {
          if (!cancelled) {
            applyDynamicPalette(palette);
            setWallpaperAccentColor(palette?.primary ?? null);
          }
        });
      }
    } else {
      applyFullAppTheme(null);
      setWallpaperAccentColor(null);
    }

    return () => {
      cancelled = true;
    };
  }, [dynamicAccent, backgroundImage, setWallpaperAccentColor]);

  return { isGlassActive };
}
