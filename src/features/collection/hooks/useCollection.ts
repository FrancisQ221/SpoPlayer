import { useEffect, useState } from "react";
import { api, mediaUrl, toClientTrack } from "@/shared/api";
import { queryCache } from "@/shared/cache/queryCache";
import { getCachedDailyMixCollection } from "@/features/home/hooks/useDailyMixes";
import type { Track } from "@/shared/types";
// Helper inline: extrae los artistas principales de un Daily Mix
function getDailyMixArtists(
  clusterArtists: string[] | undefined,
  tracks: import("@/shared/types").Track[],
  max: number,
): string[] {
  if (clusterArtists && clusterArtists.length > 0) return clusterArtists.slice(0, max);
  const seen = new Set<string>();
  const result: string[] = [];
  for (const t of tracks) {
    const artist = Array.isArray(t.artists) ? t.artists[0] : t.artists;
    if (artist && !seen.has(artist)) { seen.add(artist); result.push(artist); }
    if (result.length >= max) break;
  }
  return result;
}

export interface CollectionPageData {
  type?: "playlist" | "album";
  title: string;
  author?: string;
  artists?: { id: string; name: string }[];
  description?: string;
  year?: number;
  coverUrl: string;
  tracks: Track[];
  isDailyMix?: boolean;
}

export function useCollection(type: string | null, id: string | null) {
  const cacheKey = type && id ? `collection:${type}:${id}` : null;
  const cached = cacheKey ? queryCache.get<CollectionPageData>(cacheKey) : undefined;
  const [data, setData] = useState<CollectionPageData | null>(cached ?? null);
  const [loading, setLoading] = useState<boolean>(!cached && Boolean(type && id));

  useEffect(() => {
    if (!type || !id || !cacheKey) {
      setData(null);
      setLoading(false);
      return;
    }

    const initial = queryCache.get<CollectionPageData>(cacheKey);
    if (initial) {
      setData(initial);
      setLoading(false);
    } else {
      setData(null);
      setLoading(true);
    }

    let active = true;

    const unsubscribe = queryCache.subscribe<CollectionPageData>(cacheKey, (updated) => {
      if (active) {
        setData(updated);
        setLoading(false);
      }
    });

    void queryCache
      .fetchWithSwr(
        cacheKey,
        async () => {
          const decodedId = id ? decodeURIComponent(id) : "";
          const isDailyMix =
            decodedId.startsWith("daily-mix") ||
            decodedId.startsWith("mix-") ||
            id.startsWith("daily-mix") ||
            id.startsWith("mix-");

          if (type === "playlist" && isDailyMix) {
            const cachedMix =
              getCachedDailyMixCollection(decodedId) ||
              getCachedDailyMixCollection(id);
            if (cachedMix) {
              return cachedMix;
            }

            const mixesRes = await api.getDailyMixes();
            const found = mixesRes.items?.find((m) => m.id === id || m.id === decodedId);
            if (found) {
              const clientTracks = (found.tracks || []).map((t) => toClientTrack(t));
              const primaryCover = found.cover?.url
                ? mediaUrl(found.cover.url)
                : (clientTracks[0]?.coverUrl || clientTracks[1]?.coverUrl || "");
              const computedArtists = getDailyMixArtists(found.clusterArtists, clientTracks, 4);
              const formatted: CollectionPageData = {
                type: "playlist",
                title: found.title,
                author: computedArtists.length > 0 ? computedArtists.join(", ") : "Daily Mix",
                description: found.description,
                coverUrl: primaryCover,
                tracks: clientTracks,
                isDailyMix: true,
              };
              return formatted;
            }
          }

          const collection =
            type === "playlist"
              ? await api.getPlaylist(id)
              : await api.getAlbum(id);

          if ((collection as any).playlist && Array.isArray((collection as any).items)) {
            // The API may return a user-playlist shape `{ playlist, items[] }` for
            // some endpoints — this is a known alternative response structure that
            // doesn't match the catalog `CatalogPlaylistDetails` contract.
            type UserPlaylistResponse = {
              playlist: { title: string; description?: string; owner?: { displayName?: string; username?: string } };
              items: Array<{ track: Parameters<typeof toClientTrack>[0] }>;
            };
            const { playlist: userPlaylist, items: userItems } = collection as unknown as UserPlaylistResponse;
            const covers = userItems
              .map((i) => (i.track?.cover ? mediaUrl(i.track.cover.url) : ""))
              .filter(Boolean)
              .filter((url, idx, arr) => arr.indexOf(url) === idx)
              .slice(0, 4);
            const tracks: Track[] = userItems.map((item) => toClientTrack(item.track));
            const ownerName = userPlaylist.owner?.displayName || userPlaylist.owner?.username || "";
            const formatted: CollectionPageData = {
              type: "playlist",
              title: userPlaylist.title,
              author: ownerName || undefined,
              description: userPlaylist.description || undefined,
              coverUrl: covers[0] || "",
              tracks,
            };
            return formatted;
          }

          const collectionCoverUrl = collection.cover ? mediaUrl(collection.cover.url) : "";
          const tracks = (collection.tracks || []).map((t: any) => {
            const clientTrack = toClientTrack(t);
            let updated = clientTrack;
            if (collection.type === "album") {
              const albumData = {
                id: decodedId,
                title: collection.title,
              };
              updated = {
                ...updated,
                album: updated.album?.id ? updated.album : albumData,
              };
              if (collectionCoverUrl && (!updated.coverUrl || updated.coverUrl.includes("i.ytimg.com"))) {
                updated = { ...updated, coverUrl: collectionCoverUrl };
              }
            }
            return updated;
          });

          const formatted: CollectionPageData = {
            type: collection.type,
            title: collection.title,
            author: collection.type === "playlist" ? collection.author : undefined,
            artists: collection.type === "album" ? collection.artists : undefined,
            // `description` only exists on CatalogPlaylistDetails, not AlbumDetails.
            description: collection.type === "playlist" ? collection.description : undefined,
            year: collection.year,
            coverUrl: collectionCoverUrl,
            tracks,
          };
          return formatted;
        },
        { staleTimeMs: 5 * 60 * 1000 },
      )
      .then(({ data: result }) => {
        if (active) {
          setData(result);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active && !queryCache.get(cacheKey)) {
          setData(null);
          setLoading(false);
        }
      });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [type, id, cacheKey]);

  return { data, loading };
}
