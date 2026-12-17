import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Track } from "@/shared/types";
import { api } from "@/shared/api";
import { localLibrary } from "@/shared/api/localLibraryStorage";
import { useStatsStore } from "@/features/stats/store/statsStore";
import {
  arrangeMixTracks,
  buildPersonalizedDailyMixes,
  getDailyMixArtists,
} from "./useDailyMixes";

function makeTrack(id: string, title: string, artist: string): Track {
  return {
    id,
    title,
    artists: artist,
    artistList: [{ id: `art-${artist}`, name: artist }],
    coverUrl: `https://example.com/${id}.jpg`,
    durationMs: 180_000,
    playCount: 1,
  };
}

describe("useDailyMixes helpers", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    useStatsStore.setState({ records: [] });
  });

  it("getDailyMixArtists deduplicates and skips unknown placeholders", () => {
    const tracks = [
      makeTrack("t1", "Song 1", "Artista desconocido"),
      makeTrack("t2", "Song 2", "Daft Punk"),
      makeTrack("t3", "Song 3", "Justice, Daft Punk"),
      makeTrack("t4", "Song 4", "Unknown"),
      makeTrack("t5", "Song 5", "Phoenix"),
    ];
    const result = getDailyMixArtists(["Daft Punk"], tracks, 4);
    expect(result).toEqual(["Daft Punk", "Justice", "Phoenix"]);
  });

  it("arrangeMixTracks interleaves tracks so consecutive artists differ when possible", () => {
    const tracks = [
      makeTrack("1", "A1", "Artist A"),
      makeTrack("2", "A2", "Artist A"),
      makeTrack("3", "A3", "Artist A"),
      makeTrack("4", "B1", "Artist B"),
      makeTrack("5", "B2", "Artist B"),
      makeTrack("6", "C1", "Artist C"),
    ];

    const arranged = arrangeMixTracks(tracks, 0);
    expect(arranged).toHaveLength(6);
    for (let i = 1; i < arranged.length; i++) {
      const prevArtist = arranged[i - 1].artists;
      const curArtist = arranged[i].artists;
      if (i < 4) {
        expect(curArtist).not.toBe(prevArtist);
      }
    }
  });

  it("buildPersonalizedDailyMixes builds 6 mixes with 15 to 20 tracks each", async () => {
    useStatsStore.setState({
      records: [
        { trackId: "rec-1", title: "One More Time", artist: "Daft Punk", playedAt: Date.now(), durationMs: 200_000 },
        { trackId: "rec-2", title: "1901", artist: "Phoenix", playedAt: Date.now() - 1000, durationMs: 190_000 },
        { trackId: "rec-3", title: "Genesis", artist: "Justice", playedAt: Date.now() - 2000, durationMs: 210_000 },
      ],
    });

    vi.spyOn(localLibrary, "getLikes").mockReturnValue([]);
    vi.spyOn(localLibrary, "getAllPlaylistTracks").mockReturnValue([]);
    vi.spyOn(api, "getHistory").mockResolvedValue({ items: [], nextCursor: null } as any);
    vi.spyOn(api, "listLikedTracks").mockResolvedValue({ items: [], total: 0, nextCursor: null } as any);
    vi.spyOn(api, "listPlaylists").mockResolvedValue({ items: [] } as any);

    let searchCall = 0;
    vi.spyOn(api, "search").mockImplementation(async (query: string) => {
      searchCall += 1;
      const batch = Array.from({ length: 22 }, (_, idx) => ({
        type: "track" as const,
        id: `search-${searchCall}-${idx}`,
        title: `${query} Track ${idx + 1}`,
        artists: [{ id: `a-${idx % 4}`, name: `Artist ${searchCall}-${idx % 4}` }],
        durationMs: 200_000,
        cover: { url: `https://example.com/${searchCall}-${idx}.jpg` },
      }));
      return { items: batch } as any;
    });

    const mixes = await buildPersonalizedDailyMixes("2026-11-25");

    expect(mixes).toHaveLength(6);
    for (let i = 0; i < mixes.length; i++) {
      expect(mixes[i].id).toBe(`daily-mix-${i + 1}`);
      expect(mixes[i].title).toBe(`Daily Mix ${i + 1}`);
      expect(mixes[i].trackCount).toBeGreaterThanOrEqual(15);
      expect(mixes[i].trackCount).toBeLessThanOrEqual(20);
      expect(mixes[i].tracks).toHaveLength(mixes[i].trackCount);
    }
  });
});
