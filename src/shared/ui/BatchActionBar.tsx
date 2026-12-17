import { useCallback, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AddLine,
  PlayFill,
  PlaylistFill,
  DownloadLine,
  HeartFill,
  CloseLine,
  CheckLine,
} from "@mingcute/react";
import DropdownMenu, { type DropdownMenuItem } from "./DropdownMenu";
import { useToast } from "./Toast";
import type { Track } from "@/shared/types";
import { playerEngine } from "@/features/player";
import { usePlaylistsList, useAddPlaylistTracks, useLikeTrack } from "@/features/library/hooks";
import { offlineManager } from "@/features/offline";

export function useTrackSelection(tracks: Track[]) {
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const lastIndexRef = useRef<number | null>(null);

  const toggleTrackSelection = useCallback(
    (trackId: string, index: number, shiftKey = false) => {
      setSelectionMode(true);
      setSelectedIds((prev) => {
        const next = new Set(prev);
        if (shiftKey && lastIndexRef.current !== null && tracks.length > 0) {
          const start = Math.max(0, Math.min(lastIndexRef.current, index));
          const end = Math.min(tracks.length - 1, Math.max(lastIndexRef.current, index));
          for (let i = start; i <= end; i++) {
            const t = tracks[i];
            if (t?.id) next.add(t.id);
          }
        } else if (next.has(trackId)) {
          next.delete(trackId);
        } else {
          next.add(trackId);
        }
        return next;
      });
      lastIndexRef.current = index;
    },
    [tracks],
  );

  const selectAll = useCallback(() => {
    setSelectionMode(true);
    setSelectedIds(new Set(tracks.map((t) => t.id)));
  }, [tracks]);

  const clearSelection = useCallback(() => {
    setSelectionMode(false);
    setSelectedIds(new Set());
    lastIndexRef.current = null;
  }, []);

  const selectedTracks = useMemo(
    () => tracks.filter((t) => selectedIds.has(t.id)),
    [tracks, selectedIds],
  );

  return {
    selectionMode,
    setSelectionMode,
    selectedIds,
    selectedTracks,
    toggleTrackSelection,
    selectAll,
    clearSelection,
  };
}

export interface BatchActionBarProps {
  selectedTracks: Track[];
  totalCount: number;
  contextTitle?: string;
  onSelectAll: () => void;
  onClear: () => void;
}

export function BatchActionBar({
  selectedTracks,
  totalCount,
  contextTitle = "Selección",
  onSelectAll,
  onClear,
}: BatchActionBarProps) {
  const { toast } = useToast();
  const { data: playlistsData } = usePlaylistsList();
  const addTrack = useAddPlaylistTracks();
  const likeTrack = useLikeTrack();
  const [busy, setBusy] = useState(false);

  const count = selectedTracks.length;
  const allSelected = totalCount > 0 && count >= totalCount;

  const handlePlayNextBatch = () => {
    if (count === 0) return;
    // Reverse so first selected plays next cleanly
    for (let i = selectedTracks.length - 1; i >= 0; i--) {
      playerEngine.playNext(selectedTracks[i]);
    }
    toast(`${count} ${count === 1 ? "pista añadida" : "pistas añadidas"} a continuación`, "checkmark");
    onClear();
  };

  const handleAddQueueBatch = () => {
    if (count === 0) return;
    for (const track of selectedTracks) {
      playerEngine.addToQueue(track);
    }
    toast(`${count} ${count === 1 ? "pista agregada" : "pistas agregadas"} a la cola`, "checkmark");
    onClear();
  };

  const handleLikeBatch = async () => {
    if (count === 0 || busy) return;
    setBusy(true);
    try {
      for (const track of selectedTracks) {
        await likeTrack.mutateAsync(track.id).catch(() => {});
      }
      toast(`${count} ${count === 1 ? "pista guardada" : "pistas guardadas"} en Me Gustas`, "checkmark");
      onClear();
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadBatch = async () => {
    if (count === 0 || busy) return;
    setBusy(true);
    try {
      toast(`Descargando ${count} ${count === 1 ? "pista" : "pistas"} offline...`, "info");
      await offlineManager.downloadPlaylist(contextTitle, selectedTracks);
      onClear();
    } finally {
      setBusy(false);
    }
  };

  const playlistItems = useMemo<DropdownMenuItem[]>(() => {
    const list = playlistsData?.playlists ?? [];
    return list.map((pl) => ({
      id: `batch-pl-${pl.id}`,
      icon: <PlaylistFill size={14} />,
      label: pl.title,
      onClick: async () => {
        if (count === 0 || busy) return;
        setBusy(true);
        let added = 0;
        try {
          for (const track of selectedTracks) {
            try {
              await addTrack.mutateAsync({ playlistId: pl.id, trackId: track.id });
              added++;
            } catch {}
          }
          toast(
            added > 0
              ? `${added} ${added === 1 ? "pista añadida" : "pistas añadidas"} a "${pl.title}"`
              : `Las pistas ya estaban en "${pl.title}"`,
            added > 0 ? "checkmark" : "info",
          );
          onClear();
        } finally {
          setBusy(false);
        }
      },
    }));
  }, [playlistsData?.playlists, count, busy, selectedTracks, addTrack, toast, onClear]);

  return (
    <AnimatePresence>
      {count > 0 && (
        <motion.div
          key="batch-action-bar"
          initial={{ opacity: 0, y: 20, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.97 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          className="fixed bottom-[106px] left-1/2 -translate-x-1/2 z-[65] flex flex-wrap items-center gap-1.5 px-3 py-2 rounded-2xl bg-[#13161b]/95 border border-[var(--accent-primary,#00f59b)]/35 shadow-[0_12px_36px_rgba(0,0,0,0.65)] backdrop-blur-2xl select-none max-w-[calc(100vw-48px)]"
        >
          <span className="px-2 py-0.5 rounded-lg bg-[var(--accent-primary,#00f59b)]/15 text-[var(--accent-primary,#00f59b)] text-[12px] font-bold tabular-nums">
            {count} {count === 1 ? "pista" : "pistas"}
          </span>

          <button
            type="button"
            onClick={allSelected ? onClear : onSelectAll}
            className="px-2 py-1 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-[11.5px] font-medium text-text-secondary hover:text-text-primary transition-colors cursor-pointer border-0"
          >
            {allSelected ? "Ninguna" : "Todas"}
          </button>

          <div className="w-px h-4 bg-white/10 mx-0.5" />

          <button
            type="button"
            onClick={handlePlayNextBatch}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/[0.05] hover:bg-[var(--accent-primary,#00f59b)]/20 text-[11.5px] font-medium text-text-primary transition-colors cursor-pointer border-0"
            title="Reproducir selección a continuación"
          >
            <PlayFill size={13} className="text-[var(--accent-primary,#00f59b)]" />
            <span>Siguiente</span>
          </button>

          <button
            type="button"
            onClick={handleAddQueueBatch}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/[0.05] hover:bg-white/[0.12] text-[11.5px] font-medium text-text-primary transition-colors cursor-pointer border-0"
            title="Añadir selección al final de la cola"
          >
            <AddLine size={13} />
            <span>Cola</span>
          </button>

          {playlistItems.length > 0 && (
            <DropdownMenu
              side="top"
              align="start"
              items={playlistItems}
              trigger={
                <button
                  type="button"
                  disabled={busy}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/[0.05] hover:bg-white/[0.12] text-[11.5px] font-medium text-text-primary transition-colors cursor-pointer border-0 disabled:opacity-50"
                  title="Añadir selección a una playlist"
                >
                  <PlaylistFill size={13} />
                  <span>Playlist</span>
                </button>
              }
            />
          )}

          <button
            type="button"
            disabled={busy}
            onClick={() => void handleLikeBatch()}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/[0.05] hover:bg-rose-500/20 text-[11.5px] font-medium text-text-primary transition-colors cursor-pointer border-0 disabled:opacity-50"
            title="Guardar selección en Mis Me Gustas"
          >
            <HeartFill size={13} className="text-rose-400" />
            <span>Me gusta</span>
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => void handleDownloadBatch()}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/[0.05] hover:bg-emerald-500/20 text-[11.5px] font-medium text-text-primary transition-colors cursor-pointer border-0 disabled:opacity-50"
            title="Descargar selección offline"
          >
            <DownloadLine size={13} className="text-emerald-400" />
            <span>Offline</span>
          </button>

          <button
            type="button"
            onClick={onClear}
            aria-label="Cerrar selección múltiple"
            title="Cancelar selección"
            className="ml-0.5 w-7 h-7 rounded-lg bg-transparent hover:bg-white/[0.1] text-text-tertiary hover:text-white flex items-center justify-center transition-colors cursor-pointer border-0"
          >
            <CloseLine size={15} />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
