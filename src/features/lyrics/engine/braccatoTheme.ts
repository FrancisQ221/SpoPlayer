import {
  resolveLyricsFontCss,
  type LyricsFontPreset,
  type LyricsSizePreset,
  type LyricsAlignPreset,
} from "@/features/settings/store/customizationStore";

export function getBraccatoThemeCss(
  themeId: string,
  lyricsFont: LyricsFontPreset = "auto",
  lyricsSize: LyricsSizePreset = "normal",
  lyricsAlign: LyricsAlignPreset = "auto",
): string {
  const fontFamily = resolveLyricsFontCss(lyricsFont, themeId);
  const fontSize =
    lyricsSize === "compact"
      ? "1.55rem"
      : lyricsSize === "large"
        ? "2.45rem"
        : "2rem";
  const alignCss =
    lyricsAlign === "center"
      ? "text-align: center;"
      : lyricsAlign === "left"
        ? "text-align: left;"
        : "";
  let fontWeight = "600";
  let activeCss = "";

  if (themeId === "nocturne-vinyl") {
    activeCss = `
      .blyrics-container > div.blyrics--active {
        color: #ffedd5;
        text-shadow: 0 0 22px rgba(249, 115, 22, 0.65);
        border-bottom: 1.5px solid rgba(249, 115, 22, 0.55);
        padding-bottom: 4px;
      }
    `;
  } else if (themeId === "cosmos") {
    activeCss = `
      .blyrics-container > div.blyrics--active {
        color: #e0f2fe;
        text-shadow: 0 0 26px rgba(56, 189, 248, 0.80);
      }
    `;
  } else if (themeId === "nebula") {
    activeCss = `
      .blyrics-container > div.blyrics--active {
        color: #f5d0fe;
        text-shadow: 0 0 24px rgba(192, 132, 252, 0.78), 0 0 12px rgba(34, 211, 238, 0.45);
      }
    `;
  } else if (themeId === "initial-d") {
    fontWeight = "800";
    activeCss = `
      .blyrics-container > div {
        font-style: italic;
        text-transform: uppercase;
        letter-spacing: -0.01em;
      }
      .blyrics-container > div.blyrics--active {
        background: #ffffff;
        color: #141416;
        border-radius: 6px;
        box-shadow: 4px 4px 0 #ef4444;
      }
    `;
  } else if (themeId === "neo-tokyo") {
    activeCss = `
      .blyrics-container > div.blyrics--active {
        color: #fff0fa;
        text-shadow: 0 0 10px #ff71ce, 0 0 24px #01cdfe;
      }
    `;
  } else {
    activeCss = `
      .blyrics-container > div {
        color: rgba(210, 224, 219, 0.52);
        transition: color 0.16s ease, background-color 0.16s ease;
      }
      .blyrics-container > div.blyrics--active {
        color: #f4f7f5;
        background: rgba(0, 245, 155, 0.08);
        border-left: 3px solid var(--accent-primary, #00f59b);
        padding-left: 14px;
        border-radius: 10px;
      }
    `;
  }

  return `
.blyrics-container {
  --blyrics-font-family: ${fontFamily};
  --blyrics-font-size: ${fontSize};
  --blyrics-font-weight: ${fontWeight};
  --blyrics-line-height: 1.4;
  --blyrics-padding: 1.25rem;
  --blyrics-glow-color: transparent;
  --blyrics-highlight-color: transparent;
  --blyrics-scale: 1;
  --blyrics-animate-word-wobble: 0;
  --blyrics-wobble-duration: 0s;
  --blyrics-word-wobble-transform-from: none;
  --blyrics-word-wobble-transform-peak: none;
  --blyrics-word-wobble-transform-settle: none;
  --blyrics-word-wobble-transform-to: none;
}

.blyrics-container > div {
  transform: none !important;
  ${alignCss}
}

.blyrics-container > div:hover {
  transform: none !important;
}

.blyrics-background-lyric {
  font-size: 0.9em;
}

.blyrics--word,
.blyrics--word::after,
.blyrics-word-highlight {
  --blyrics-glow-color: transparent;
  --blyrics-highlight-color: transparent;
  transform: none !important;
}

.blyrics--word[data-long-word],
.blyrics--word[data-long-word]::after,
.blyrics--word[data-long-word] > .blyrics-word-highlight {
  --blyrics-glow-color: color(display-p3 1 1 1 / 1);
  --blyrics-highlight-color: color(display-p3 1 1 1 / 1);
  transform: none !important;
}
${activeCss}
`;
}

export const braccatoThemeCss = getBraccatoThemeCss("default");
