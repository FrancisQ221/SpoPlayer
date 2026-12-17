import { useEffect } from "react";
import { useCustomizationStore, getTintedLogo } from "@/features/settings";
import defaultLogo from "@/assets/spoplayer-logo.png";

async function renderIconDataUrl(logoSrc: string): Promise<string> {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  const img = new Image();
  img.crossOrigin = "anonymous";
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error("Failed to load app icon"));
    img.src = logoSrc;
  });

  ctx.drawImage(img, 0, 0, 512, 512);
  return canvas.toDataURL("image/png");
}

export function useAppIconSync() {
  const backgroundImage = useCustomizationStore((state) => state.backgroundImage);
  const dynamicAccent = useCustomizationStore((state) => state.dynamicAccent);
  const wallpaperAccentColor = useCustomizationStore((state) => state.wallpaperAccentColor);

  useEffect(() => {
    let active = true;

    async function syncIcon() {
      const hasCustomWallpaper = Boolean(
        backgroundImage && dynamicAccent && wallpaperAccentColor,
      );

      const logoSrc =
        hasCustomWallpaper && wallpaperAccentColor
          ? await getTintedLogo(wallpaperAccentColor, 512)
          : defaultLogo;

      if (!active) return;

      const dataUrl = await renderIconDataUrl(logoSrc);
      if (!active || !dataUrl) return;

      if (window.spoplayerElectron?.setAppIcon) {
        window.spoplayerElectron.setAppIcon(dataUrl, {
          isDefault: !hasCustomWallpaper,
        });
      }

      let favicon = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
      if (!favicon) {
        favicon = document.createElement("link");
        favicon.rel = "icon";
        document.head.appendChild(favicon);
      }
      favicon.href = dataUrl;
    }

    void syncIcon();

    return () => {
      active = false;
    };
  }, [backgroundImage, dynamicAccent, wallpaperAccentColor]);
}
