import cosmosBg from "@/assets/wallpapers/cosmos.jpg";
import nebulaBg from "@/assets/wallpapers/nebula.jpg";
import initialDBg from "@/assets/wallpapers/initial-d.jpg";
import neoTokyoBg from "@/assets/wallpapers/neo-tokyo.jpg";
import nocturneVinylBg from "@/assets/wallpapers/nocturne-vinyl.png";

export interface AppThemeVariables {
  themeId: "nocturne-vinyl" | "cosmos" | "nebula" | "initial-d" | "neo-tokyo";
  accentPrimary: string;
  accentSecondary: string;
  accentTertiary: string;
  bgCanvas: string;
  bgSurface: string;
  themeBorder: string;
  themeBorderHover: string;
  themeGlow: string;
  themeGlowSm: string;
  lyricsActiveColor: string;
  lyricsActiveGlow: string;
  turntableTonearm: string;
  turntableNeedle: string;
  turntableNeedleHalo: string;
  overlayBg: string;
  overlayBorder: string;
  overlayAccent: string;
  btnPrimaryBg: string;
  btnPrimaryText: string;
}

export interface WallpaperTheme {
  id: string;
  name: string;
  subtitle: string;
  image: string;
  accentColor: string;
  gradient: [string, string];
  recommendedDim: number;
  recommendedBlur: number;
  theme: AppThemeVariables;
}

export const WALLPAPER_THEMES: WallpaperTheme[] = [
  {
    id: "nocturne-vinyl",
    name: "Nocturne Vinyl",
    subtitle: "Cobre Cálido & Ámbar Tostado",
    image: nocturneVinylBg,
    accentColor: "#F97316",
    gradient: ["#F97316", "#9A3412"],
    recommendedDim: 18,
    recommendedBlur: 0,
    theme: {
      themeId: "nocturne-vinyl",
      accentPrimary: "#F97316",
      accentSecondary: "#FB923C",
      accentTertiary: "#FED7AA",
      bgCanvas: "#0C0907",
      bgSurface: "rgba(24, 17, 13, 0.88)",
      themeBorder: "rgba(249, 115, 22, 0.24)",
      themeBorderHover: "rgba(251, 146, 60, 0.52)",
      themeGlow: "rgba(234, 88, 12, 0.48)",
      themeGlowSm: "rgba(249, 115, 22, 0.22)",
      lyricsActiveColor: "#FFEDD5",
      lyricsActiveGlow: "rgba(249, 115, 22, 0.70)",
      turntableTonearm: "linear-gradient(to right, #EA580C, #FB923C, #431407)",
      turntableNeedle: "#FED7AA",
      turntableNeedleHalo: "rgba(249, 115, 22, 0.38)",
      overlayBg: "rgba(14, 10, 7, 0.94)",
      overlayBorder: "rgba(249, 115, 22, 0.32)",
      overlayAccent: "#F97316",
      btnPrimaryBg: "#F97316",
      btnPrimaryText: "#120B07",
    },
  },
  {
    id: "cosmos",
    name: "Cosmos",
    subtitle: "Cristal Espacial & Azul Cobalto",
    image: cosmosBg,
    accentColor: "#3B82F6",
    gradient: ["#3B82F6", "#1D4ED8"],
    recommendedDim: 18,
    recommendedBlur: 0,
    theme: {
      themeId: "cosmos",
      accentPrimary: "#3B82F6",
      accentSecondary: "#60A5FA",
      accentTertiary: "#DBEAFE",
      bgCanvas: "#080F1E",
      bgSurface: "rgba(14, 25, 50, 0.84)",
      themeBorder: "rgba(59, 130, 246, 0.26)",
      themeBorderHover: "rgba(96, 165, 250, 0.56)",
      themeGlow: "rgba(37, 99, 235, 0.55)",
      themeGlowSm: "rgba(59, 130, 246, 0.24)",
      lyricsActiveColor: "#93C5FD",
      lyricsActiveGlow: "rgba(59, 130, 246, 0.75)",
      turntableTonearm: "linear-gradient(to right, #2563EB, #60A5FA, #1E3A8A)",
      turntableNeedle: "#BFDBFE",
      turntableNeedleHalo: "rgba(59, 130, 246, 0.40)",
      overlayBg: "rgba(8, 15, 30, 0.94)",
      overlayBorder: "rgba(96, 165, 250, 0.32)",
      overlayAccent: "#3B82F6",
      btnPrimaryBg: "#2563EB",
      btnPrimaryText: "#FFFFFF",
    },
  },
  {
    id: "nebula",
    name: "Nébula",
    subtitle: "Obsidiana & Violeta Eléctrico",
    image: nebulaBg,
    accentColor: "#8B5CF6",
    gradient: ["#8B5CF6", "#6D28D9"],
    recommendedDim: 20,
    recommendedBlur: 0,
    theme: {
      themeId: "nebula",
      accentPrimary: "#8B5CF6",
      accentSecondary: "#C084FC",
      accentTertiary: "#F5D0FE",
      bgCanvas: "#0D0C14",
      bgSurface: "rgba(23, 21, 34, 0.88)",
      themeBorder: "rgba(139, 92, 246, 0.28)",
      themeBorderHover: "rgba(192, 132, 252, 0.58)",
      themeGlow: "rgba(139, 92, 246, 0.52)",
      themeGlowSm: "rgba(139, 92, 246, 0.24)",
      lyricsActiveColor: "#E9D5FF",
      lyricsActiveGlow: "rgba(168, 85, 247, 0.72)",
      turntableTonearm: "linear-gradient(to right, #8B5CF6, #C084FC, #3B0764)",
      turntableNeedle: "#E9D5FF",
      turntableNeedleHalo: "rgba(168, 85, 247, 0.40)",
      overlayBg: "rgba(15, 13, 24, 0.94)",
      overlayBorder: "rgba(168, 85, 247, 0.34)",
      overlayAccent: "#A855F7",
      btnPrimaryBg: "#8B5CF6",
      btnPrimaryText: "#FFFFFF",
    },
  },
  {
    id: "initial-d",
    name: "Initial D",
    subtitle: "Minimalista Manga Noir & Grafito Blanco",
    image: initialDBg,
    accentColor: "#FFFFFF",
    gradient: ["#FFFFFF", "#27272A"],
    recommendedDim: 0,
    recommendedBlur: 4,
    theme: {
      themeId: "initial-d",
      accentPrimary: "#FFFFFF",
      accentSecondary: "#E4E4E7",
      accentTertiary: "#A1A1AA",
      bgCanvas: "#0C0C0E",
      bgSurface: "rgba(22, 22, 26, 0.85)",
      themeBorder: "rgba(255, 255, 255, 0.14)",
      themeBorderHover: "rgba(255, 255, 255, 0.35)",
      themeGlow: "rgba(255, 255, 255, 0.25)",
      themeGlowSm: "rgba(255, 255, 255, 0.10)",
      lyricsActiveColor: "#FFFFFF",
      lyricsActiveGlow: "rgba(255, 255, 255, 0.75)",
      turntableTonearm: "linear-gradient(to right, #E4E4E7, #FFFFFF, #52525B)",
      turntableNeedle: "#FFFFFF",
      turntableNeedleHalo: "rgba(255, 255, 255, 0.30)",
      overlayBg: "rgba(18, 18, 22, 0.95)",
      overlayBorder: "rgba(255, 255, 255, 0.18)",
      overlayAccent: "#FFFFFF",
      btnPrimaryBg: "#FFFFFF",
      btnPrimaryText: "#141416",
    },
  },
  {
    id: "neo-tokyo",
    name: "Neo Tokyo",
    subtitle: "Ciruela Oscuro & Malva Ahumado",
    image: neoTokyoBg,
    accentColor: "#C89BB6",
    gradient: ["#C89BB6", "#6D4C61"],
    recommendedDim: 18,
    recommendedBlur: 0,
    theme: {
      themeId: "neo-tokyo",
      accentPrimary: "#C89BB6",
      accentSecondary: "#E5C4D8",
      accentTertiary: "#F5E6EF",
      bgCanvas: "#0A080B",
      bgSurface: "rgba(22, 17, 23, 0.88)",
      themeBorder: "rgba(200, 155, 182, 0.24)",
      themeBorderHover: "rgba(229, 196, 216, 0.48)",
      themeGlow: "rgba(200, 155, 182, 0.38)",
      themeGlowSm: "rgba(200, 155, 182, 0.18)",
      lyricsActiveColor: "#F3D9E8",
      lyricsActiveGlow: "rgba(200, 155, 182, 0.65)",
      turntableTonearm: "linear-gradient(to right, #C89BB6, #E5C4D8, #4A3342)",
      turntableNeedle: "#F5E6EF",
      turntableNeedleHalo: "rgba(200, 155, 182, 0.35)",
      overlayBg: "rgba(12, 9, 13, 0.94)",
      overlayBorder: "rgba(200, 155, 182, 0.30)",
      overlayAccent: "#C89BB6",
      btnPrimaryBg: "#C89BB6",
      btnPrimaryText: "#120D11",
    },
  },
];

export function findWallpaperTheme(imageOrId: string | null): WallpaperTheme | undefined {
  if (!imageOrId) return undefined;
  return WALLPAPER_THEMES.find(
    (t) => t.id === imageOrId || t.image === imageOrId || (typeof imageOrId === "string" && imageOrId.includes(t.id))
  );
}
