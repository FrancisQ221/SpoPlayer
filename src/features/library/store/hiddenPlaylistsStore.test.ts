import { beforeEach, describe, expect, it } from "vitest";
import { useHiddenPlaylistsStore } from "./hiddenPlaylistsStore";

describe("useHiddenPlaylistsStore", () => {
  beforeEach(() => {
    useHiddenPlaylistsStore.setState({
      hiddenIds: [],
      showHiddenInLibrary: false,
    });
  });

  it("hides and unhides playlists without duplicates", () => {
    const store = useHiddenPlaylistsStore.getState();
    store.hidePlaylist("pl-1");
    store.hidePlaylist("pl-1");
    expect(useHiddenPlaylistsStore.getState().hiddenIds).toEqual(["pl-1"]);

    store.unhidePlaylist("pl-1");
    expect(useHiddenPlaylistsStore.getState().hiddenIds).toEqual([]);
  });

  it("toggles playlist hidden state cleanly", () => {
    const first = useHiddenPlaylistsStore.getState().toggleHidden("pl-2");
    expect(first).toBe(true);
    expect(useHiddenPlaylistsStore.getState().hiddenIds).toEqual(["pl-2"]);

    const second = useHiddenPlaylistsStore.getState().toggleHidden("pl-2");
    expect(second).toBe(false);
    expect(useHiddenPlaylistsStore.getState().hiddenIds).toEqual([]);
  });
});
