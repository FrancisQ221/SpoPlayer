import { useCallback, useEffect, useState } from "react";
import { api, toClientTrack, type ApiTrack } from "@/shared/api";
import { localLibrary } from "@/shared/api/localLibraryStorage";
import { useStatsStore } from "@/features/stats/store/statsStore";
import { queryCache } from "@/shared/cache/queryCache";
import type { Track } from "@/shared/types";
import type { CollectionPageData } from "@/features/collection/hooks/useCollection";
import { useSessionOwner } from "./sessionAwareLoad";

export interface DailyMix {
  id: string;
  title: string;
  description: string;
  clusterArtists: string[];
  coverUrl?: string;
  trackCount: number;
  tracks: Track[];
}

const TARGET_MIX_COUNT = 6;
const MIN_MIX_TRACKS = 15;
const MAX_MIX_TRACKS = 20;
const COLLECTION_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const CACHE_KEY_VERSION = "v2";

const IGNORED_ARTIST_NAMES = new Set([
  "unknown",
  "desconocido",
  "artista desconocido",
  "various artists",
  "varios artistas",
]);

function isValidArtistName(raw?: string): raw is string {
  if (!raw) return false;
  const trimmed = raw.trim();
  return Boolean(trimmed) && !IGNORED_ARTIST_NAMES.has(trimmed.toLowerCase());
}

export function getDailyMixArtists(
  clusterArtists?: string[],
  tracks?: Track[],
  targetCount: number = 4,
): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  const addName = (raw?: string) => {
    if (!raw) return;
    const parts = raw.includes(",") ? raw.split(",") : [raw];
    for (const part of parts) {
      if (!isValidArtistName(part)) continue;
      const name = part.trim();
      const key = name.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      result.push(name);
      if (result.length >= targetCount) return;
    }
  };

  if (Array.isArray(clusterArtists)) {
    for (const name of clusterArtists) {
      addName(name);
      if (result.length >= targetCount) return result;
    }
  }

  if (Array.isArray(tracks)) {
    for (const track of tracks) {
      if (track.artistList && track.artistList.length > 0) {
        for (const a of track.artistList) {
          addName(a.name);
          if (result.length >= targetCount) return result;
        }
      } else if (track.artists) {
        const parts = track.artists.split(",").map((p) => p.trim()).filter(Boolean);
        for (const part of parts) {
          addName(part);
          if (result.length >= targetCount) return result;
        }
      }
    }
  }

  return result;
}

// ─── Generación de semilla y mezcla diaria ─────────────────────────────────────

function getTodayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function pseudoRandomSeed(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

// 6 temas de respaldo por día de la semana (para usuarios nuevos o completar mixes)
const WEEKDAY_THEMES = [
  // Domingo (0)
  [
    { query: "Chill Vibes Relax", name: "Domingo de Calma" },
    { query: "Top Hits Latino", name: "Éxitos del Fin de Semana" },
    { query: "Acoustic Pop Chill", name: "Sesiones Acústicas" },
    { query: "Lo-Fi Beats Study", name: "Zona Lo-Fi" },
    { query: "Indie Folk Relax", name: "Domingo Indie" },
    { query: "Soul Classics Chill", name: "Clásicos Soul" },
  ],
  // Lunes (1)
  [
    { query: "Energia Motivation Hits", name: "Energía para la Semana" },
    { query: "Top Pop Hits", name: "Éxitos Globales" },
    { query: "Rock Classics Hits", name: "Poder Rock" },
    { query: "Morning Coffee Music", name: "Ritmo de Lunes" },
    { query: "Latin Pop Exitos", name: "Pop Latino" },
    { query: "Synthwave Electronic Beats", name: "Pulso Electrónico" },
  ],
  // Martes (2)
  [
    { query: "Latin Urbano Reggaeton", name: "Urbano & Ritmo" },
    { query: "Indie Pop Discovery", name: "Descubrimiento Indie" },
    { query: "Deep Focus Electronic", name: "Enfoque & Beats" },
    { query: "Top 50 Songs", name: "Tendencias del Momento" },
    { query: "Alternative Rock Hits", name: "Alternativo" },
    { query: "R&B Nocturno", name: "R&B Suave" },
  ],
  // Miércoles (3)
  [
    { query: "Pop En Espanol Exitos", name: "Pop en Tu Idioma" },
    { query: "R&B Soul Chill", name: "Vibras R&B" },
    { query: "Classic Rock Anthems", name: "Himnos del Rock" },
    { query: "Midweek Vibes Mix", name: "Mitad de Semana" },
    { query: "Latin Alternative Indie", name: "Indie Latino" },
    { query: "Dance Pop Hits", name: "Ritmo & Pop" },
  ],
  // Jueves (4)
  [
    { query: "Throwback 2000s Hits", name: "Nostalgia 2000s" },
    { query: "Electro Dance Pop", name: "Electro Pop" },
    { query: "Trap Latino Urbano", name: "Trap & Urbano" },
    { query: "Acoustic Covers Hits", name: "Versiones Acústicas" },
    { query: "90s Rock Classics", name: "Clásicos 90s" },
    { query: "Chillhop Beats", name: "Beats Relajados" },
  ],
  // Viernes (5)
  [
    { query: "Fiesta Party Hits", name: "Modo Fiesta Viernes" },
    { query: "Top Hits Global", name: "Lo Mejor del Momento" },
    { query: "Reggaeton Duro Hits", name: "Viernes de Perreo" },
    { query: "Electronic Dance Club", name: "Club & Beats" },
    { query: "Pop Latino Fiesta", name: "Hits Latinos" },
    { query: "Hip Hop Party Anthems", name: "Hip Hop & Flow" },
  ],
  // Sábado (6)
  [
    { query: "Fin de Semana Party", name: "Sábado en Grande" },
    { query: "Exitos Pop Internacional", name: "Pop Internacional" },
    { query: "Rock En Espanol Clasicos", name: "Rock en Español" },
    { query: "Chill Sunset Beach", name: "Atardecer & Relax" },
    { query: "Urban Latin Mix", name: "Mix Urbano" },
    { query: "Disco Funk Classics", name: "Funk & Groove" },
  ],
];

interface UserTasteProfile {
  artists: string[];
  seedTracks: Track[];
}

function addArtistWeight(
  weights: Map<string, { display: string; score: number }>,
  rawName: string | undefined,
  weight: number,
) {
  if (!isValidArtistName(rawName)) return;
  const clean = rawName.trim();
  const key = clean.toLowerCase();
  const existing = weights.get(key);
  if (existing) {
    existing.score += weight;
  } else {
    weights.set(key, { display: clean, score: weight });
  }
}

function addArtistsFromTrack(
  weights: Map<string, { display: string; score: number }>,
  track: Track,
  weight: number,
) {
  if (track.artistList && track.artistList.length > 0) {
    for (const a of track.artistList) {
      addArtistWeight(weights, a.name, weight);
    }
    return;
  }
  if (track.artists) {
    const parts = track.artists.split(",").map((p) => p.trim()).filter(Boolean);
    for (const part of parts) {
      addArtistWeight(weights, part, weight);
    }
  }
}

function safeApiTrackToClient(raw: ApiTrack | undefined): Track | null {
  if (!raw || !raw.id || !raw.title) return null;
  try {
    return toClientTrack(raw);
  } catch {
    return null;
  }
}

/**
 * Recolecta los gustos y escuchas recientes del usuario desde:
 * - Historial local de reproducción (useStatsStore)
 * - Historial remoto (api.getHistory)
 * - Canciones con Me Gusta (localLibrary + Supabase/API)
 * - Playlists del usuario / importadas (localLibrary + Supabase/API)
 */
async function getUserTasteProfile(): Promise<UserTasteProfile> {
  const artistWeights = new Map<string, { display: string; score: number }>();
  const seedTrackMap = new Map<string, Track>();

  const pushSeedTrack = (track: Track | null) => {
    if (!track || !track.id || !track.title || seedTrackMap.has(track.id)) return;
    seedTrackMap.set(track.id, track);
  };

  // 1. Escuchas recientes locales (mayor peso a las más recientes)
  try {
    const records = useStatsStore.getState().records || [];
    const recentRecords = records.slice(0, 150);
    recentRecords.forEach((rec, index) => {
      const recencyWeight = index < 20 ? 4 : index < 60 ? 2.5 : 1.5;
      if (rec.artist) {
        const parts = rec.artist.split(",").map((p) => p.trim()).filter(Boolean);
        for (const p of parts) {
          addArtistWeight(artistWeights, p, recencyWeight);
        }
      }
      if (rec.trackId && rec.title) {
        pushSeedTrack({
          id: rec.trackId,
          title: rec.title,
          artists: rec.artist || "Artista desconocido",
          coverUrl: rec.coverUrl || "",
          durationMs: rec.durationMs || 0,
          playCount: 1,
        });
      }
    });
  } catch {}

  // 2. Me Gusta locales
  try {
    const localLikes = localLibrary.getLikes();
    for (const like of localLikes) {
      const clientTrack = safeApiTrackToClient(like.trackData);
      if (clientTrack) {
        addArtistsFromTrack(artistWeights, clientTrack, 3.5);
        pushSeedTrack(clientTrack);
      }
    }
  } catch {}

  // 3. Playlists locales / importadas (con tope por artista para mantener variedad)
  try {
    const playlistArtistCap = new Map<string, number>();
    const localPlaylistTracks = localLibrary.getAllPlaylistTracks();
    for (const item of localPlaylistTracks.slice(0, 300)) {
      const clientTrack = safeApiTrackToClient(item.trackData);
      if (!clientTrack) continue;
      pushSeedTrack(clientTrack);
      const firstArtist = clientTrack.artists.split(",")[0]?.trim().toLowerCase() || "";
      if (firstArtist) {
        const count = playlistArtistCap.get(firstArtist) || 0;
        if (count < 6) {
          playlistArtistCap.set(firstArtist, count + 1);
          addArtistsFromTrack(artistWeights, clientTrack, 1.5);
        }
      }
    }
  } catch {}

  // 4. Fuentes remotas/Supabase en paralelo (si están disponibles)
  const [historyRes, likedRes, playlistsRes] = await Promise.allSettled([
    api.getHistory(undefined, 50),
    api.listLikedTracks(100),
    api.listPlaylists(),
  ]);

  if (historyRes.status === "fulfilled") {
    const items = historyRes.value.items || [];
    items.forEach((h, idx) => {
      const clientTrack = safeApiTrackToClient(h.track);
      if (!clientTrack) return;
      const weight = idx < 15 ? 3.5 : 2;
      addArtistsFromTrack(artistWeights, clientTrack, weight);
      pushSeedTrack(clientTrack);
    });
  }

  if (likedRes.status === "fulfilled") {
    for (const item of likedRes.value.items || []) {
      const clientTrack = safeApiTrackToClient(item.track);
      if (!clientTrack) continue;
      addArtistsFromTrack(artistWeights, clientTrack, 3.5);
      pushSeedTrack(clientTrack);
    }
  }

  if (playlistsRes.status === "fulfilled") {
    const userPlaylists = (playlistsRes.value.items || []).slice(0, 4);
    const playlistDetails = await Promise.allSettled(
      userPlaylists.map((pl) => api.getUserPlaylist(pl.id)),
    );
    const remoteArtistCap = new Map<string, number>();
    for (const res of playlistDetails) {
      if (res.status !== "fulfilled") continue;
      for (const item of (res.value.items || []).slice(0, 60)) {
        const clientTrack = safeApiTrackToClient(item.track);
        if (!clientTrack) continue;
        pushSeedTrack(clientTrack);
        const key = clientTrack.artists.split(",")[0]?.trim().toLowerCase() || "";
        if (key) {
          const count = remoteArtistCap.get(key) || 0;
          if (count < 5) {
            remoteArtistCap.set(key, count + 1);
            addArtistsFromTrack(artistWeights, clientTrack, 1.25);
          }
        }
      }
    }
  }

  const sortedArtists = Array.from(artistWeights.values())
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.display);

  return {
    artists: sortedArtists,
    seedTracks: Array.from(seedTrackMap.values()),
  };
}

function trackFingerprint(track: Track): string {
  const normTitle = track.title.toLowerCase().replace(/\s+/g, " ").trim();
  const normArtist = (track.artists || "").split(",")[0]?.toLowerCase().trim() || "";
  return `${normTitle}::${normArtist}`;
}

function trackMatchesArtist(track: Track, artistName: string): boolean {
  const needle = artistName.toLowerCase().trim();
  if (!needle) return false;
  if (track.artists.toLowerCase().includes(needle)) return true;
  return Boolean(track.artistList?.some((a) => a.name.toLowerCase().includes(needle)));
}

async function searchTracksSafe(query: string): Promise<Track[]> {
  if (!query.trim()) return [];
  try {
    const searchRes = await api.search(query, "track");
    return (searchRes.items || [])
      .filter((it) => it.type === "track")
      .map((it) => toClientTrack(it));
  } catch {
    return [];
  }
}

/**
 * Intercala canciones evitando repetir el mismo artista principal muchas veces seguidas,
 * aplicando un desplazamiento determinista con la semilla del día.
 */
export function arrangeMixTracks(tracks: Track[], seed: number): Track[] {
  if (tracks.length <= 2) return tracks;

  const shift = seed % tracks.length;
  const rotated = [...tracks.slice(shift), ...tracks.slice(0, shift)];

  const result: Track[] = [];
  const pool = [...rotated];
  let lastArtist = "";

  while (pool.length > 0) {
    let pickIndex = pool.findIndex((t) => {
      const first = t.artists.split(",")[0]?.trim().toLowerCase() || "";
      return first !== lastArtist;
    });
    if (pickIndex === -1) pickIndex = 0;
    const [picked] = pool.splice(pickIndex, 1);
    result.push(picked);
    lastArtist = picked.artists.split(",")[0]?.trim().toLowerCase() || "";
  }

  return result;
}

interface MixSlotPlan {
  mixNumber: number;
  mixId: string;
  mainArtist?: string;
  primaryQuery: string;
  secondaryQuery: string;
  fallbackQuery: string;
  defaultDesc: string;
  targetSize: number;
}

export async function buildPersonalizedDailyMixes(
  todayKey: string,
  salt: string = "",
): Promise<DailyMix[]> {
  const { artists, seedTracks } = await getUserTasteProfile();
  const dayOfWeek = new Date().getDay();
  const daySeed = pseudoRandomSeed(`${todayKey}:${salt}`);
  const weekdayDefaults = WEEKDAY_THEMES[dayOfWeek] || WEEKDAY_THEMES[0];

  // Planificar 6 slots distintos combinando artistas del usuario y temas del día
  const plans: MixSlotPlan[] = [];
  for (let i = 0; i < TARGET_MIX_COUNT; i++) {
    const mixNumber = i + 1;
    const mixId = `daily-mix-${mixNumber}`;
    const theme = weekdayDefaults[i % weekdayDefaults.length];
    const targetSize = MIN_MIX_TRACKS + ((daySeed + i * 3) % (MAX_MIX_TRACKS - MIN_MIX_TRACKS + 1));

    if (artists.length > i) {
      const mainArtist = artists[i];
      const queryVariations = [
        `${mainArtist} mix`,
        `${mainArtist} radio`,
        `${mainArtist} exitos`,
        `${mainArtist} similares`,
      ];
      const primaryIndex = (daySeed + i) % queryVariations.length;
      const secondaryIndex = (primaryIndex + 1) % queryVariations.length;

      plans.push({
        mixNumber,
        mixId,
        mainArtist,
        primaryQuery: queryVariations[primaryIndex],
        secondaryQuery: queryVariations[secondaryIndex],
        fallbackQuery: theme.query,
        defaultDesc: `Música de ${mainArtist} y artistas similares`,
        targetSize,
      });
    } else if (artists.length > 0) {
      // Si el usuario tiene menos de 6 artistas, derivamos mixes complementarios de sus favoritos + tema del día
      const anchorArtist = artists[i % artists.length];
      plans.push({
        mixNumber,
        mixId,
        mainArtist: undefined,
        primaryQuery: `${anchorArtist} ${theme.query.split(" ")[0]}`,
        secondaryQuery: theme.query,
        fallbackQuery: `${anchorArtist} similares`,
        defaultDesc: `${theme.name} • Inspirado en ${anchorArtist}`,
        targetSize,
      });
    } else {
      plans.push({
        mixNumber,
        mixId,
        primaryQuery: theme.query,
        secondaryQuery: weekdayDefaults[(i + 1) % weekdayDefaults.length].query,
        fallbackQuery: "Top Hits",
        defaultDesc: theme.name,
        targetSize,
      });
    }
  }

  // Ejecutar búsquedas primarias de los 6 mixes en paralelo para mayor velocidad
  const primarySearchResults = await Promise.all(
    plans.map((plan) => searchTracksSafe(plan.primaryQuery)),
  );

  const mixes: DailyMix[] = [];
  const globalUsedIds = new Set<string>();
  const globalUsedFingerprints = new Set<string>();

  for (let i = 0; i < plans.length; i++) {
    const plan = plans[i];
    const localIds = new Set<string>();
    const localFingerprints = new Set<string>();
    const selectedTracks: Track[] = [];
    const reserveDuplicates: Track[] = [];

    const tryAddTrack = (track: Track) => {
      if (!track.id || !track.title) return;
      const fp = trackFingerprint(track);
      if (localIds.has(track.id) || localFingerprints.has(fp)) return;

      if (globalUsedIds.has(track.id) || globalUsedFingerprints.has(fp)) {
        reserveDuplicates.push(track);
        return;
      }

      localIds.add(track.id);
      localFingerprints.add(fp);
      selectedTracks.push(track);
    };

    // 1. Incluir hasta 4 canciones reales del historial/gustos del usuario para este artista
    if (plan.mainArtist && seedTracks.length > 0) {
      const matchingSeeds = seedTracks.filter((t) => trackMatchesArtist(t, plan.mainArtist!));
      for (const seedTrack of matchingSeeds.slice(0, 4)) {
        tryAddTrack(seedTrack);
      }
    }

    // 2. Añadir resultados de la búsqueda primaria
    for (const track of primarySearchResults[i]) {
      tryAddTrack(track);
      if (selectedTracks.length >= plan.targetSize) break;
    }

    // 3. Si faltan canciones para llegar al mínimo de 15-20, hacer búsqueda secundaria
    if (selectedTracks.length < plan.targetSize) {
      const secondaryResults = await searchTracksSafe(plan.secondaryQuery);
      for (const track of secondaryResults) {
        tryAddTrack(track);
        if (selectedTracks.length >= plan.targetSize) break;
      }
    }

    // 4. Último refuerzo con búsqueda fallback si aún no llegamos a 15
    if (selectedTracks.length < MIN_MIX_TRACKS) {
      const fallbackResults = await searchTracksSafe(plan.fallbackQuery);
      for (const track of fallbackResults) {
        tryAddTrack(track);
        if (selectedTracks.length >= plan.targetSize) break;
      }
    }

    // 5. Si todavía está por debajo de 15, permitir canciones de reserva para garantizar 15-20
    if (selectedTracks.length < MIN_MIX_TRACKS && reserveDuplicates.length > 0) {
      for (const track of reserveDuplicates) {
        const fp = trackFingerprint(track);
        if (localIds.has(track.id) || localFingerprints.has(fp)) continue;
        localIds.add(track.id);
        localFingerprints.add(fp);
        selectedTracks.push(track);
        if (selectedTracks.length >= MIN_MIX_TRACKS) break;
      }
    }

    const finalTracks = arrangeMixTracks(
      selectedTracks.slice(0, MAX_MIX_TRACKS),
      daySeed + i * 7,
    );

    if (finalTracks.length === 0) continue;

    for (const track of finalTracks) {
      globalUsedIds.add(track.id);
      globalUsedFingerprints.add(trackFingerprint(track));
    }

    const computedArtists = getDailyMixArtists(undefined, finalTracks, 4);
    const primaryCover = finalTracks.find((t) => Boolean(t.coverUrl))?.coverUrl || "";

    const mixItem: DailyMix = {
      id: plan.mixId,
      title: `Daily Mix ${plan.mixNumber}`,
      description: computedArtists.length > 0 ? computedArtists.join(", ") : plan.defaultDesc,
      clusterArtists: computedArtists,
      coverUrl: primaryCover,
      trackCount: finalTracks.length,
      tracks: finalTracks,
    };

    mixes.push(mixItem);
  }

  syncMixesToQueryCache(mixes);
  return mixes;
}

// ─── Cache con fecha del día ──────────────────────────────────────────────────

const MEM_CACHE: { data: DailyMix[]; dateKey: string; owner: string } = {
  data: [],
  dateKey: "",
  owner: "",
};

function toCollectionData(mix: DailyMix): CollectionPageData {
  const computedArtists = getDailyMixArtists(mix.clusterArtists, mix.tracks, 4);
  return {
    type: "playlist",
    title: mix.title,
    author: computedArtists.length > 0 ? computedArtists.join(", ") : "Daily Mix",
    description: mix.description,
    coverUrl: mix.coverUrl || mix.tracks[0]?.coverUrl || "",
    tracks: mix.tracks,
    isDailyMix: true,
  };
}

function syncMixesToQueryCache(mixes: DailyMix[]): void {
  for (const mix of mixes) {
    queryCache.set(
      `collection:playlist:${mix.id}`,
      toCollectionData(mix),
      COLLECTION_CACHE_TTL_MS,
      COLLECTION_CACHE_TTL_MS,
    );
  }
}

function getCacheStorageKey(owner: string, dateKey: string): string {
  return `spoplayer:daily-mixes:${CACHE_KEY_VERSION}:${dateKey}:${owner}`;
}

function getLocalDailyCache(owner: string, dateKey: string): DailyMix[] | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(getCacheStorageKey(owner, dateKey));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DailyMix[];
    return Array.isArray(parsed) && parsed.length >= TARGET_MIX_COUNT ? parsed : null;
  } catch {
    return null;
  }
}

function setLocalDailyCache(owner: string, dateKey: string, mixes: DailyMix[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(getCacheStorageKey(owner, dateKey), JSON.stringify(mixes));
  } catch {}
}

/**
 * Permite a CollectionPage recuperar un Daily Mix generado localmente incluso tras recargar.
 */
export function getCachedDailyMixCollection(mixId: string): CollectionPageData | null {
  const todayKey = getTodayKey();
  const fromMem = MEM_CACHE.data.find((m) => m.id === mixId);
  if (fromMem) return toCollectionData(fromMem);

  if (typeof window === "undefined") return null;
  try {
    const prefix = `spoplayer:daily-mixes:${CACHE_KEY_VERSION}:${todayKey}:`;
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith(prefix)) continue;
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const mixes = JSON.parse(raw) as DailyMix[];
      const found = Array.isArray(mixes) ? mixes.find((m) => m.id === mixId) : undefined;
      if (found) return toCollectionData(found);
    }
  } catch {}

  return null;
}

export function useDailyMixes() {
  const owner = useSessionOwner() || "local";
  const todayKey = getTodayKey();

  const [data, setData] = useState<DailyMix[]>(() => {
    if (MEM_CACHE.owner === owner && MEM_CACHE.dateKey === todayKey && MEM_CACHE.data.length >= TARGET_MIX_COUNT) {
      syncMixesToQueryCache(MEM_CACHE.data);
      return MEM_CACHE.data;
    }
    const saved = getLocalDailyCache(owner, todayKey);
    if (saved) {
      syncMixesToQueryCache(saved);
    }
    return saved || [];
  });

  const [isLoading, setIsLoading] = useState(() => data.length === 0);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const refresh = useCallback(async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    try {
      const salt = String(Date.now());
      const mixes = await buildPersonalizedDailyMixes(todayKey, salt);
      if (mixes.length > 0) {
        MEM_CACHE.data = mixes;
        MEM_CACHE.dateKey = todayKey;
        MEM_CACHE.owner = owner;
        setLocalDailyCache(owner, todayKey, mixes);
        setData(mixes);
      }
    } catch {
      // Keep existing mixes if refresh fails
    } finally {
      setIsRefreshing(false);
    }
  }, [isRefreshing, owner, todayKey]);

  useEffect(() => {
    if (MEM_CACHE.owner === owner && MEM_CACHE.dateKey === todayKey && MEM_CACHE.data.length >= TARGET_MIX_COUNT) {
      syncMixesToQueryCache(MEM_CACHE.data);
      setData(MEM_CACHE.data);
      setIsLoading(false);
      return;
    }

    const saved = getLocalDailyCache(owner, todayKey);
    if (saved && saved.length >= TARGET_MIX_COUNT) {
      MEM_CACHE.data = saved;
      MEM_CACHE.dateKey = todayKey;
      MEM_CACHE.owner = owner;
      syncMixesToQueryCache(saved);
      setData(saved);
      setIsLoading(false);
      return;
    }

    let active = true;
    setIsLoading(true);

    buildPersonalizedDailyMixes(todayKey)
      .then((mixes) => {
        if (!active) return;
        MEM_CACHE.data = mixes;
        MEM_CACHE.dateKey = todayKey;
        MEM_CACHE.owner = owner;
        setLocalDailyCache(owner, todayKey, mixes);
        setData(mixes);
      })
      .catch(() => {
        if (active) setData([]);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [owner, todayKey]);

  return { data, isLoading, isRefreshing, refresh };
}
