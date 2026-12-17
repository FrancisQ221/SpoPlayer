import { useEffect, useState } from "react";

const dominantColorCache = new Map<string, string>();
const MAX_CACHE_ENTRIES = 120;

function boostLuminance(r: number, g: number, b: number): string {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  // If cover is almost monochrome dark, return soft emerald tint fallback
  if (max < 28) {
    return "rgba(0, 245, 155, 0.32)";
  }
  const boost = max < 140 ? 140 / Math.max(max, 1) : 1;
  const nr = Math.min(245, Math.round(r * boost + (max - min < 18 ? 10 : 0)));
  const ng = Math.min(245, Math.round(g * boost + (max - min < 18 ? 10 : 0)));
  const nb = Math.min(245, Math.round(b * boost + (max - min < 18 ? 10 : 0)));
  return `rgb(${nr}, ${ng}, ${nb})`;
}

export async function extractDominantCoverColor(coverUrl?: string | null): Promise<string | null> {
  if (!coverUrl || typeof document === "undefined") return null;
  const cached = dominantColorCache.get(coverUrl);
  if (cached) return cached;

  return new Promise((resolve) => {
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = 24;
        canvas.height = 24;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, 24, 24);
        const { data } = ctx.getImageData(0, 0, 24, 24);
        let rSum = 0;
        let gSum = 0;
        let bSum = 0;
        let wSum = 0;

        for (let i = 0; i < data.length; i += 4) {
          const a = data[i + 3];
          if (a < 128) continue;
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const sat = Math.max(r, g, b) - Math.min(r, g, b);
          const luma = (r * 299 + g * 587 + b * 114) / 1000;
          if (luma < 14 || luma > 246) continue;
          const weight = 1 + (sat / 255) * 3.5;
          rSum += r * weight;
          gSum += g * weight;
          bSum += b * weight;
          wSum += weight;
        }

        const result =
          wSum > 0
            ? boostLuminance(rSum / wSum, gSum / wSum, bSum / wSum)
            : "rgba(0, 245, 155, 0.35)";

        if (dominantColorCache.size >= MAX_CACHE_ENTRIES) {
          const firstKey = dominantColorCache.keys().next().value;
          if (firstKey) dominantColorCache.delete(firstKey);
        }
        dominantColorCache.set(coverUrl, result);
        resolve(result);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = coverUrl;
  });
}

export function useCoverDominantColor(coverUrl?: string | null): string | null {
  const [color, setColor] = useState<string | null>(() =>
    coverUrl ? dominantColorCache.get(coverUrl) ?? null : null,
  );

  useEffect(() => {
    if (!coverUrl) {
      setColor(null);
      return;
    }
    const cached = dominantColorCache.get(coverUrl);
    if (cached) {
      setColor(cached);
      return;
    }
    let cancelled = false;
    void extractDominantCoverColor(coverUrl).then((res) => {
      if (!cancelled) setColor(res);
    });
    return () => {
      cancelled = true;
    };
  }, [coverUrl]);

  return color;
}
