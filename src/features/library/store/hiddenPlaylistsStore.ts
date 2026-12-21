import { create } from "zustand";
import { persist } from "zustand/middleware";

interface HiddenPlaylistsState {
  hiddenIds: string[];
  showHiddenInLibrary: boolean;
  hidePlaylist: (id: string) => void;
  unhidePlaylist: (id: string) => void;
  toggleHidden: (id: string) => boolean;
  setShowHiddenInLibrary: (show: boolean) => void;
}

export const useHiddenPlaylistsStore = create<HiddenPlaylistsState>()(
  persist(
    (set, get) => ({
      hiddenIds: [],
      showHiddenInLibrary: false,

      hidePlaylist: (id) =>
        set((state) =>
          state.hiddenIds.includes(id)
            ? state
            : { hiddenIds: [...state.hiddenIds, id] },
        ),

      unhidePlaylist: (id) =>
        set((state) => ({
          hiddenIds: state.hiddenIds.filter((item) => item !== id),
        })),

      toggleHidden: (id) => {
        const currentlyHidden = get().hiddenIds.includes(id);
        if (currentlyHidden) {
          get().unhidePlaylist(id);
          return false;
        }
        get().hidePlaylist(id);
        return true;
      },

      setShowHiddenInLibrary: (showHiddenInLibrary) =>
        set({ showHiddenInLibrary }),
    }),
    {
      name: "spoplayer_hidden_playlists_v1",
      partialize: (state) => ({
        hiddenIds: state.hiddenIds,
      }),
    },
  ),
);
