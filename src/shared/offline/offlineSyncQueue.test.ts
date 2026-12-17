import { describe, it, expect, beforeEach, vi } from "vitest";
import { offlineSyncQueue, type OfflineSyncItem } from "./offlineSyncQueue";

describe("offlineSyncQueue", () => {
  beforeEach(() => {
    offlineSyncQueue.clear();
  });

  it("enqueues actions and saves them to localStorage", () => {
    offlineSyncQueue.enqueue("LIKE_TRACK", {
      trackId: "track_123",
      track: { id: "track_123", title: "Test Song", artists: "Test Artist", coverUrl: "", durationMs: 180000, playCount: 0 },
    });

    const items = offlineSyncQueue.getQueue();
    expect(items.length).toBe(1);
    expect(items[0].type).toBe("LIKE_TRACK");
    expect(items[0].payload.trackId).toBe("track_123");
    expect(items[0].payload.track?.title).toBe("Test Song");
  });

  it("deduplicates actions for the same track id", () => {
    offlineSyncQueue.enqueue("LIKE_TRACK", { trackId: "track_abc" });
    offlineSyncQueue.enqueue("UNLIKE_TRACK", { trackId: "track_abc" });

    const items = offlineSyncQueue.getQueue();
    expect(items.length).toBe(1);
    expect(items[0].type).toBe("UNLIKE_TRACK");
  });

  it("processes queue and removes successfully executed items", async () => {
    offlineSyncQueue.enqueue("LIKE_TRACK", { trackId: "track_1" });
    offlineSyncQueue.enqueue("LIKE_TRACK", { trackId: "track_2" });

    const executor = vi.fn(async (item: OfflineSyncItem) => {
      return item.payload.trackId === "track_1"; // track_1 succeeds, track_2 fails
    });

    await offlineSyncQueue.processQueue(executor);

    expect(executor).toHaveBeenCalledTimes(2);
    const remaining = offlineSyncQueue.getQueue();
    expect(remaining.length).toBe(1);
    expect(remaining[0].payload.trackId).toBe("track_2");
    expect(remaining[0].attempts).toBe(1);
  });

  it("clears all queued actions", () => {
    offlineSyncQueue.enqueue("LIKE_TRACK", { trackId: "track_x" });
    expect(offlineSyncQueue.getQueue().length).toBe(1);

    offlineSyncQueue.clear();
    expect(offlineSyncQueue.getQueue().length).toBe(0);
  });

  it("supersedes pending playlist edits when DELETE_PLAYLIST is queued", () => {
    const plId = "22222222-2222-4222-8222-222222222222";
    offlineSyncQueue.enqueue("CREATE_PLAYLIST", { playlistId: plId, title: "Temp" });
    offlineSyncQueue.enqueue("ADD_PLAYLIST_TRACK", { playlistId: plId, trackId: "t1", itemId: "33333333-3333-4333-8333-333333333333" });
    offlineSyncQueue.enqueue("DELETE_PLAYLIST", { playlistId: plId });

    const items = offlineSyncQueue.getQueue();
    expect(items.length).toBe(1);
    expect(items[0].type).toBe("DELETE_PLAYLIST");
    expect(offlineSyncQueue.getPendingDeletedPlaylistIds().has(plId)).toBe(true);
  });
});
