import { useCustomizationStore } from "../store/customizationStore";
import { playerEngine, usePlayerStore } from "@/features/player";
import { sleepTimerManager } from "@/features/player/engine/sleepTimer";
import { useEqualizerStore } from "@/features/player/store/equalizerStore";
import { setVinylDustFxEnabled } from "@/features/player/engine/equalizerEngine";

export type SessionProfileId = "night" | "focus" | "studio" | "normal";

export interface SessionProfile {
  id: SessionProfileId;
  label: string;
  description: string;
  badge: string;
}

export const SESSION_PROFILES: SessionProfile[] = [
  {
    id: "night",
    label: "Modo Noche",
    description: "Negro OLED + volumen suave + temporizador 30 min + calidez analógica",
    badge: "OLED · 30m",
  },
  {
    id: "focus",
    label: "Modo Enfoque",
    description: "Interfaz compacta + bajo consumo visual + letras grandes legibles",
    badge: "Ligero · Estudio",
  },
  {
    id: "studio",
    label: "Estudio Hi-Fi",
    description: "Ecualizador activo + Audio Espacial 3D + tono oscuro estándar",
    badge: "3D · EQ",
  },
  {
    id: "normal",
    label: "Restaurar Normal",
    description: "Densidad cómoda, sin temporizador, efectos visuales por defecto",
    badge: "Default",
  },
];

export function applySessionProfile(profileId: SessionProfileId): SessionProfile {
  const custom = useCustomizationStore.getState();
  const player = usePlayerStore.getState();
  const eq = useEqualizerStore.getState();

  switch (profileId) {
    case "night": {
      custom.setDarkTone("oled");
      custom.setLowPowerVisuals(false);
      setVinylDustFxEnabled(true);
      const currentVol = playerEngine.getSnapshot().volume ?? 1;
      if (currentVol > 0.38) {
        playerEngine.setVolume(0.35);
      }
      sleepTimerManager.setTimer(30);
      break;
    }
    case "focus": {
      custom.setUiDensity("compact");
      custom.setLowPowerVisuals(true);
      custom.setLyricsSize("large");
      custom.setLyricsBlurInactive(false);
      setVinylDustFxEnabled(false);
      player.setSpatialAudioEnabled(false);
      break;
    }
    case "studio": {
      custom.setDarkTone("standard");
      custom.setUiDensity("comfortable");
      custom.setLowPowerVisuals(false);
      setVinylDustFxEnabled(false);
      eq.setEnabled(true);
      player.setSpatialAudioEnabled(true);
      sleepTimerManager.setTimer(null);
      break;
    }
    case "normal":
    default: {
      custom.setDarkTone("standard");
      custom.setUiDensity("comfortable");
      custom.setLowPowerVisuals(false);
      custom.setLyricsSize("normal");
      setVinylDustFxEnabled(false);
      player.setSpatialAudioEnabled(false);
      sleepTimerManager.setTimer(null);
      break;
    }
  }

  return SESSION_PROFILES.find((p) => p.id === profileId) ?? SESSION_PROFILES[3];
}
