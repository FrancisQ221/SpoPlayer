import { useNavigate } from "react-router-dom";
import { useAuthStore } from "@/features/auth";
import { playerEngine } from "@/features/player";
import CoverImage from "@/features/covers/ui/CoverImage";
import {
  useCustomizationStore,
  useEffectiveLayoutId,
} from "@/features/settings/store/customizationStore";
import type { DailyMix } from "../hooks/useDailyMixes";
import type { PopularItem } from "../hooks/usePopularTracks";
import type { Track } from "@/shared/types";
import { PlayFill, HeartFill, SparklesFill } from "@mingcute/react";

export interface ThemedHomeShowcaseProps {
  dailyMixes: DailyMix[];
  quickRecentItems: PopularItem[];
  popularTracks: PopularItem[];
  likedCount: number;
}

function playMix(mix: DailyMix | undefined) {
  if (!mix || mix.tracks.length === 0) return;
  const first = mix.tracks[0];
  if (!first) return;
  void playerEngine.playTrack(first, mix.tracks, mix.title, mix.coverUrl || first.coverUrl);
}

function playQuickEntry(entry: PopularItem, navigate: (path: string) => void) {
  if (entry.type === "album") {
    navigate(`/collection?type=album&id=${encodeURIComponent(entry.item.id)}`);
    return;
  }
  if (entry.type === "track") {
    const track = entry.item as Track;
    void playerEngine.playTrack(track, [track], `${track.title} Radio`, track.coverUrl);
  }
}

function getEntryMeta(entry: PopularItem) {
  if (entry.type === "album") {
    return {
      id: entry.item.id,
      title: entry.item.title,
      subtitle: entry.item.artist,
      coverUrl: entry.item.coverUrl || "",
    };
  }
  const track = entry.item as Track;
  return {
    id: track.id,
    title: track.title,
    subtitle: track.artists,
    coverUrl: track.coverUrl || "",
  };
}

/**
 * Renders a distinct top dashboard layout per active wallpaper theme,
 * matching the structural layout of each visual reference.
 */
export default function ThemedHomeShowcase({
  dailyMixes,
  quickRecentItems,
  popularTracks,
  likedCount,
}: ThemedHomeShowcaseProps) {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const backgroundImage = useCustomizationStore((s) => s.backgroundImage);
  const themeId = useEffectiveLayoutId();
  const displayName = user?.displayName || user?.username || "Melómano";

  const mix1 = dailyMixes[0];
  const mix2 = dailyMixes[1];
  const mix3 = dailyMixes[2];
  const mix4 = dailyMixes[3];
  const mix5 = dailyMixes[4];

  // 1. NEBULA — Sapphire UI Bento Dashboard
  if (themeId === "nebula") {
    return (
      <section className="px-8 pt-5 pb-2">
        <div className="mb-4">
          <p className="text-[12px] font-medium text-purple-300/80 tracking-wide">
            Hola, {displayName}
          </p>
          <h1 className="text-[26px] font-bold text-text-primary tracking-tight leading-tight">
            ¿Qué quieres escuchar hoy?
          </h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
          {/* Left Bento Stats / Likes */}
          <div
            onClick={() => navigate("/library/playlist?id=likes")}
            className="lg:col-span-3 rounded-[18px] p-4 bg-[#191726]/95 border border-purple-400/20 hover:border-purple-400/50 cursor-pointer transition-all flex flex-col justify-between min-h-[180px]"
          >
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-semibold text-white/85 flex items-center gap-1.5">
                <HeartFill size={14} className="text-purple-400" />
                Tus Favoritos
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-200 border border-purple-400/25">
                Biblioteca
              </span>
            </div>
            <div>
              <div className="text-[32px] font-extrabold text-white tracking-tight">
                {likedCount}
              </div>
              <p className="text-[11.5px] text-white/55">canciones guardadas</p>
            </div>
            <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
              <div className="h-full w-3/4 rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-400" />
            </div>
          </div>

          {/* Center Hero Bento Card */}
          <div
            onClick={() => mix1 && navigate(`/collection?type=playlist&id=${encodeURIComponent(mix1.id)}`)}
            className="lg:col-span-5 relative rounded-[18px] p-5 overflow-hidden border border-purple-400/45 shadow-[0_0_28px_rgba(139,92,246,0.28)] cursor-pointer group min-h-[180px] flex flex-col justify-between bg-[#151226]"
          >
            {mix1?.coverUrl && (
              <CoverImage
                src={mix1.coverUrl}
                alt={mix1.title}
                fill
                sizes="420px"
                className="object-cover opacity-35 group-hover:scale-105 transition-transform duration-500"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-tr from-[#130f24] via-[#1b1536]/80 to-purple-600/25 pointer-events-none" />
            <div className="relative z-10 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-purple-200 bg-purple-500/25 px-2.5 py-1 rounded-full border border-purple-300/25">
                <SparklesFill size={12} />
                Mix Destacado
              </span>
              {mix1 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    playMix(mix1);
                  }}
                  className="h-9 w-9 rounded-full bg-gradient-to-br from-violet-500 to-purple-600 text-white flex items-center justify-center shadow-lg hover:scale-105 active:scale-95 transition-transform cursor-pointer border-0"
                  title="Reproducir Mix 1"
                >
                  <PlayFill size={16} />
                </button>
              )}
            </div>
            <div className="relative z-10 mt-6">
              <h3 className="text-[20px] font-bold text-white leading-snug">
                {mix1?.title || "Daily Mix 1"}
              </h3>
              <p className="text-[12px] text-purple-100/75 truncate mt-0.5">
                {mix1?.description || "Personalizado con tus escuchas recientes"}
              </p>
            </div>
          </div>

          {/* Right Bento Mix List */}
          <div className="lg:col-span-4 rounded-[18px] p-4 bg-[#191726]/95 border border-purple-400/20 flex flex-col justify-between min-h-[180px]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[12px] font-semibold text-white/85">Tus Mixes de Hoy</span>
              <span className="text-[10.5px] text-purple-300">{dailyMixes.length} listas</span>
            </div>
            <div className="flex flex-col gap-2">
              {[mix2, mix3, mix4].filter(Boolean).map((mix) => (
                <button
                  key={mix!.id}
                  type="button"
                  onClick={() => navigate(`/collection?type=playlist&id=${encodeURIComponent(mix!.id)}`)}
                  className="flex items-center gap-2.5 p-1.5 rounded-xl bg-white/[0.04] hover:bg-purple-500/15 border border-white/[0.05] hover:border-purple-400/35 transition-all cursor-pointer text-left"
                >
                  <div className="relative w-9 h-9 rounded-lg overflow-hidden shrink-0 bg-white/10">
                    {mix!.coverUrl && (
                      <CoverImage src={mix!.coverUrl} alt={mix!.title} fill sizes="36px" className="object-cover" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[12.5px] font-semibold text-white truncate">{mix!.title}</div>
                    <div className="text-[10.5px] text-white/55 truncate">{mix!.description}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    );
  }

  // 2. INITIAL D — Manga Noir Graphite & High-Contrast Precision
  if (themeId === "initial-d") {
    return (
      <section className="px-8 pt-5 pb-2">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-[26px] font-bold text-white tracking-tight">
            Hola, {displayName}
          </h1>
          <button
            type="button"
            onClick={() => playMix(mix1)}
            className="px-4 py-1.5 rounded-full bg-white text-[#141416] text-[12px] font-bold hover:bg-zinc-200 transition-colors cursor-pointer border-0 shadow-md"
          >
            Reproducir Mix 1
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
          {/* Dark Charcoal Contrast Block */}
          <div className="lg:col-span-4 rounded-[20px] p-4 bg-[#141416]/95 border border-white/12 text-white flex flex-col justify-between shadow-lg min-h-[180px]">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-semibold">Resumen Musical</span>
              <span className="text-[11px] text-white/60">Hoy</span>
            </div>
            <div className="flex items-baseline gap-4 my-2">
              <div>
                <span className="text-[28px] font-bold">{likedCount}</span>
                <span className="ml-1.5 text-[11px] text-white/60">Me gusta</span>
              </div>
              <div>
                <span className="text-[28px] font-bold">{dailyMixes.length}</span>
                <span className="ml-1.5 text-[11px] text-white/60">Mixes</span>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[mix1, mix2, mix3].filter(Boolean).map((m, idx) => (
                <button
                  key={m!.id}
                  type="button"
                  onClick={() => navigate(`/collection?type=playlist&id=${encodeURIComponent(m!.id)}`)}
                  className="rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/10 p-2 text-left hover:scale-[1.02] transition-transform cursor-pointer"
                >
                  <div className="text-[15px] font-extrabold leading-none">{m!.trackCount}</div>
                  <div className="text-[10px] text-zinc-400 mt-1 truncate">Mix {idx + 1}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Center Card: Recent Activity */}
          <div className="lg:col-span-4 rounded-[20px] p-4 bg-[#16161a]/95 border border-white/10 text-white flex flex-col justify-between min-h-[180px] shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[13px] font-bold text-white">Escuchas recientes</span>
              <span className="text-[10.5px] px-2 py-0.5 rounded-full bg-white/15 text-white font-medium border border-white/10">
                En vivo
              </span>
            </div>
            <div className="flex flex-col gap-1.5">
              {quickRecentItems.slice(0, 3).map((entry, idx) => {
                const meta = getEntryMeta(entry);
                return (
                  <button
                    key={`idraft-recent-${meta.id}-${idx}`}
                    type="button"
                    onClick={() => playQuickEntry(entry, navigate)}
                    className="flex items-center gap-2.5 p-1.5 rounded-xl hover:bg-white/10 transition-colors cursor-pointer text-left border-0 bg-transparent"
                  >
                    <div className="relative w-8 h-8 rounded-lg overflow-hidden bg-zinc-800 shrink-0">
                      {meta.coverUrl && (
                        <CoverImage src={meta.coverUrl} alt={meta.title} fill sizes="32px" className="object-cover" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[12px] font-semibold text-white truncate">{meta.title}</div>
                      <div className="text-[10.5px] text-zinc-400 truncate">{meta.subtitle}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Card: Featured Mix */}
          <div
            onClick={() => mix2 && navigate(`/collection?type=playlist&id=${encodeURIComponent(mix2.id)}`)}
            className="lg:col-span-4 rounded-[20px] p-4 bg-[#16161a]/95 border border-white/10 text-white flex flex-col justify-between min-h-[180px] shadow-sm cursor-pointer hover:border-white/25 transition-colors"
          >
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-bold text-white">Mix Recomendado</span>
              <span className="text-[11px] font-semibold text-zinc-400">{mix2?.trackCount ?? 0} pistas</span>
            </div>
            <div className="flex items-center gap-3 my-2">
              <div className="relative w-14 h-14 rounded-2xl overflow-hidden bg-zinc-800 shrink-0 border border-white/10">
                {mix2?.coverUrl && (
                  <CoverImage src={mix2.coverUrl} alt={mix2.title} fill sizes="56px" className="object-cover" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[15px] font-bold text-white truncate">{mix2?.title || "Daily Mix 2"}</div>
                <div className="text-[11.5px] text-zinc-400 line-clamp-2">{mix2?.description}</div>
              </div>
            </div>
            <div className="flex items-center justify-between pt-1 border-t border-white/10">
              <span className="text-[11px] font-medium text-zinc-400">Edición diaria</span>
              <span className="text-[11px] font-bold text-white">Abrir lista →</span>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // 3. COSMOS — G.Take 2-Column Deep Space Glass
  if (themeId === "cosmos") {
    return (
      <section className="px-8 pt-5 pb-2">
        <div className="mb-4">
          <h1 className="text-[26px] font-bold tracking-tight bg-gradient-to-r from-blue-400 via-sky-200 to-white bg-clip-text text-transparent">
            Explora tu Cosmos, {displayName}
          </h1>
          <p className="text-[12.5px] text-blue-200/70">
            Selección espacial personalizada con tus artistas y escuchas recientes.
          </p>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-[1.45fr_0.95fr] gap-4">
          {/* Left Column: Stacked Space Glass Mix Cards */}
          <div className="flex flex-col gap-2.5">
            {[mix1, mix2, mix3].filter(Boolean).map((mix, idx) => {
              const isHighlighted = idx === 1 || (idx === 0 && !mix2);
              return (
                <div
                  key={mix!.id}
                  onClick={() => navigate(`/collection?type=playlist&id=${encodeURIComponent(mix!.id)}`)}
                  className={`rounded-[18px] p-3.5 border backdrop-blur-xl cursor-pointer transition-all flex items-center gap-3.5 ${
                    isHighlighted
                      ? "bg-gradient-to-r from-blue-600/35 via-blue-900/50 to-slate-900/70 border-blue-400/50 shadow-[0_0_28px_rgba(37,99,235,0.32)]"
                      : "bg-[#0d1832]/70 border-blue-400/20 hover:border-blue-400/45"
                  }`}
                >
                  <div className="relative w-12 h-12 rounded-xl overflow-hidden shrink-0 border border-blue-300/25">
                    {mix!.coverUrl && (
                      <CoverImage src={mix!.coverUrl} alt={mix!.title} fill sizes="48px" className="object-cover" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[14px] font-bold text-white">{mix!.title}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-500/25 text-blue-200 border border-blue-400/30">
                        {mix!.trackCount} pistas
                      </span>
                    </div>
                    <p className="text-[11.5px] text-blue-100/65 truncate mt-0.5">{mix!.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      playMix(mix);
                    }}
                    className="h-9 w-9 rounded-full bg-blue-500 hover:bg-blue-400 text-white flex items-center justify-center shadow-[0_0_16px_rgba(59,130,246,0.55)] cursor-pointer border-0 shrink-0"
                    title={`Reproducir ${mix!.title}`}
                  >
                    <PlayFill size={15} />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Right Column: Glowing Likes Card + Recent Tracks */}
          <div className="flex flex-col gap-3">
            <div
              onClick={() => navigate("/library/playlist?id=likes")}
              className="rounded-[18px] p-4 bg-gradient-to-br from-blue-600/30 via-[#0e1b38]/85 to-[#091226]/90 border border-blue-400/35 backdrop-blur-xl cursor-pointer hover:border-blue-300/60 transition-all"
            >
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-bold text-white">Tus Favoritos Estelares</span>
                <HeartFill size={16} className="text-blue-400" />
              </div>
              <p className="text-[12px] text-blue-100/75 mt-1">
                {likedCount} canciones listas en tu órbita personal.
              </p>
            </div>

            <div className="rounded-[18px] p-4 bg-[#0d1832]/70 border border-blue-400/20 backdrop-blur-xl flex-1">
              <div className="text-[12.5px] font-bold text-white mb-2">Actividad Reciente</div>
              <div className="flex flex-col gap-2">
                {quickRecentItems.slice(0, 3).map((entry, idx) => {
                  const meta = getEntryMeta(entry);
                  return (
                    <button
                      key={`cosmos-rec-${meta.id}-${idx}`}
                      type="button"
                      onClick={() => playQuickEntry(entry, navigate)}
                      className="flex items-center gap-2.5 p-1.5 rounded-xl bg-white/[0.03] hover:bg-blue-500/20 border border-transparent hover:border-blue-400/30 transition-all cursor-pointer text-left"
                    >
                      <div className="relative w-8 h-8 rounded-lg overflow-hidden shrink-0">
                        {meta.coverUrl && (
                          <CoverImage src={meta.coverUrl} alt={meta.title} fill sizes="32px" className="object-cover" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[12px] font-semibold text-white truncate">{meta.title}</div>
                        <div className="text-[10.5px] text-blue-200/60 truncate">{meta.subtitle}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // 4. NEO TOKYO — Helios Dark Luxury 3-Column Grid
  if (themeId === "neo-tokyo") {
    return (
      <section className="px-8 pt-5 pb-2">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h1 className="text-[24px] font-semibold text-white tracking-tight">
              Bienvenido, <span className="text-[#c89bb6]">{displayName}</span>
            </h1>
            <p className="text-[12px] text-white/55">Panel curado de tu colección musical</p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => navigate("/library")}
              className="px-3 py-1 rounded-full text-[11.5px] font-medium bg-[#c89bb6]/20 text-[#f5e6ef] border border-[#c89bb6]/40 cursor-pointer"
            >
              Biblioteca
            </button>
            <button
              type="button"
              onClick={() => navigate("/library/playlist?id=likes")}
              className="px-3 py-1 rounded-full text-[11.5px] font-medium bg-white/[0.04] hover:bg-white/[0.08] text-white/75 border border-white/15 cursor-pointer"
            >
              Favoritos ({likedCount})
            </button>
            <button
              type="button"
              onClick={() => playMix(mix1)}
              className="px-3.5 py-1 rounded-full text-[11.5px] font-semibold bg-[#c89bb6] text-[#120d11] cursor-pointer border-0"
            >
              ▶ Mix 1
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
          {/* Col 1: Library Highlight */}
          <div className="lg:col-span-4 rounded-[14px] p-4 bg-[#151118] border border-[#e5c4d8]/15 flex flex-col justify-between min-h-[190px] relative overflow-hidden">
            <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#c89bb6]/15 to-transparent pointer-events-none" />
            <div>
              <span className="text-[11px] uppercase tracking-wider text-white/50">Colección Activa</span>
              <div className="text-[28px] font-bold text-white mt-1 tabular-nums">{likedCount} pistas</div>
            </div>
            <div className="relative z-10 mt-3 pt-3 border-t border-white/10">
              <div className="text-[13px] font-semibold text-white">{mix1?.title || "Daily Mix 1"}</div>
              <p className="text-[11px] text-white/60 truncate mt-0.5">{mix1?.description}</p>
              <button
                type="button"
                onClick={() => mix1 && navigate(`/collection?type=playlist&id=${encodeURIComponent(mix1.id)}`)}
                className="mt-2.5 px-3.5 py-1 rounded-full bg-[#c89bb6]/25 hover:bg-[#c89bb6]/40 border border-[#c89bb6]/40 text-[11px] font-semibold text-[#f5e6ef] cursor-pointer"
              >
                Explorar Mix
              </button>
            </div>
          </div>

          {/* Col 2: Watchlist-style Recent Tracks */}
          <div className="lg:col-span-4 rounded-[14px] p-4 bg-[#151118] border border-[#e5c4d8]/15 flex flex-col justify-between min-h-[190px]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[12.5px] font-semibold text-white">Escuchas Recientes</span>
              <span className="text-[10.5px] px-2 py-0.5 rounded-full border border-white/15 text-white/70">
                Top
              </span>
            </div>
            <div className="flex flex-col gap-1.5">
              {quickRecentItems.slice(0, 4).map((entry, idx) => {
                const meta = getEntryMeta(entry);
                return (
                  <button
                    key={`nt-watch-${meta.id}-${idx}`}
                    type="button"
                    onClick={() => playQuickEntry(entry, navigate)}
                    className="flex items-center justify-between gap-2 py-1 px-1.5 rounded-lg hover:bg-white/[0.04] transition-colors cursor-pointer bg-transparent border-0 text-left"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="relative w-7 h-7 rounded-md overflow-hidden shrink-0">
                        {meta.coverUrl && (
                          <CoverImage src={meta.coverUrl} alt={meta.title} fill sizes="28px" className="object-cover" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-[12px] font-medium text-white truncate">{meta.title}</div>
                        <div className="text-[10px] text-white/50 truncate">{meta.subtitle}</div>
                      </div>
                    </div>
                    <span className="text-[10px] font-mono text-emerald-400 shrink-0">PLAY</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Col 3: 2x2 Portfolio Grid of Daily Mixes */}
          <div className="lg:col-span-4 rounded-[14px] p-4 bg-[#151118] border border-[#e5c4d8]/15 flex flex-col justify-between min-h-[190px]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[12.5px] font-semibold text-white">Mixes Diarios</span>
              <span className="text-[11px] text-[#c89bb6]">6 listas</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[mix1, mix2, mix3, mix4].filter(Boolean).map((m) => (
                <button
                  key={`nt-grid-${m!.id}`}
                  type="button"
                  onClick={() => navigate(`/collection?type=playlist&id=${encodeURIComponent(m!.id)}`)}
                  className="p-2.5 rounded-xl bg-white/[0.03] hover:bg-[#c89bb6]/15 border border-white/[0.07] hover:border-[#c89bb6]/40 transition-all text-left cursor-pointer"
                >
                  <div className="text-[12px] font-bold text-white truncate">{m!.title}</div>
                  <div className="text-[10px] text-emerald-400 mt-0.5">{m!.trackCount} pistas</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    );
  }

  // 5. NOCTURNE VINYL — Warm Copper Studio (Asymmetric 2-Column with Copper Deck)
  if (themeId === "nocturne-vinyl") {
    return (
    <section className="px-8 pt-5 pb-2">
      <div className="grid grid-cols-1 xl:grid-cols-[1.5fr_1fr] gap-4">
        {/* Left Column: Trending / Recent + Copper Highlight Card */}
        <div className="flex flex-col gap-3.5">
          <div className="rounded-[16px] p-4 bg-[#17110d] border border-orange-500/20">
            <div className="flex items-center justify-between mb-3">
              <div>
                <span className="text-[11px] uppercase tracking-wider text-orange-300/80 font-semibold">
                  Estudio Nocturne
                </span>
                <h1 className="text-[22px] font-bold text-orange-50 leading-tight">
                  Sesión de {displayName}
                </h1>
              </div>
              <span className="text-[11px] font-mono text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/25">
                {likedCount} Favoritos
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(popularTracks.slice(0, 4).length > 0 ? popularTracks.slice(0, 4) : quickRecentItems.slice(0, 4)).map((entry, idx) => {
                const meta = getEntryMeta(entry);
                return (
                  <button
                    key={`nv-top-${meta.id}-${idx}`}
                    type="button"
                    onClick={() => playQuickEntry(entry, navigate)}
                    className="p-2 rounded-xl bg-white/[0.03] hover:bg-orange-500/15 border border-white/[0.06] hover:border-orange-400/35 transition-all text-left cursor-pointer"
                  >
                    <div className="relative aspect-square w-full rounded-lg overflow-hidden mb-1.5 bg-black/40">
                      {meta.coverUrl && (
                        <CoverImage src={meta.coverUrl} alt={meta.title} fill sizes="120px" className="object-cover" />
                      )}
                    </div>
                    <div className="text-[11.5px] font-semibold text-orange-50 truncate">{meta.title}</div>
                    <div className="text-[10px] text-orange-200/55 truncate">{meta.subtitle}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* Vibrant Copper Card */}
            <div className="rounded-[16px] p-4 bg-gradient-to-br from-orange-500 via-orange-600 to-amber-800 text-white flex flex-col justify-between shadow-[0_12px_30px_rgba(234,88,12,0.28)]">
              <div>
                <div className="text-[15px] font-bold leading-snug">
                  Tus Canciones Favoritas
                </div>
                <p className="text-[11.5px] text-orange-100/90 mt-1">
                  Acceso directo a tus {likedCount} pistas guardadas en alta fidelidad.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate("/library/playlist?id=likes")}
                className="mt-3 w-full py-2 rounded-xl bg-white text-[#1a0e07] text-[12px] font-bold hover:bg-orange-50 transition-colors cursor-pointer border-0"
              >
                Abrir Favoritos
              </button>
            </div>

            {/* Dark Copper Mix Card */}
            <div
              onClick={() => mix1 && navigate(`/collection?type=playlist&id=${encodeURIComponent(mix1.id)}`)}
              className="rounded-[16px] p-4 bg-[#17110d] border border-orange-500/20 hover:border-orange-400/50 cursor-pointer transition-all flex flex-col justify-between"
            >
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-semibold text-orange-100">{mix1?.title || "Daily Mix 1"}</span>
                <span className="text-[11px] font-mono text-emerald-400">{mix1?.trackCount ?? 15} pistas</span>
              </div>
              <p className="text-[11.5px] text-orange-100/65 line-clamp-2 my-2">
                {mix1?.description || "Selección cálida basada en tus artistas favoritos"}
              </p>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  playMix(mix1);
                }}
                className="px-3 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-400 text-white text-[11.5px] font-semibold cursor-pointer border-0 self-start"
              >
                ▶ Reproducir ahora
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Copper Deck of Daily Mixes */}
        <div className="rounded-[16px] p-4 bg-gradient-to-b from-orange-600/25 via-[#17110d] to-[#130e0a] border border-orange-500/25 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[13px] font-bold text-orange-50">Mixes del Día</span>
              <span className="text-[11px] text-orange-300">{dailyMixes.length} listas</span>
            </div>
            <div className="flex flex-col gap-2">
              {[mix2, mix3, mix4, mix5].filter(Boolean).map((m) => (
                <button
                  key={`nv-deck-${m!.id}`}
                  type="button"
                  onClick={() => navigate(`/collection?type=playlist&id=${encodeURIComponent(m!.id)}`)}
                  className="flex items-center justify-between gap-2.5 p-2 rounded-xl bg-black/35 hover:bg-orange-500/20 border border-white/[0.06] hover:border-orange-400/40 transition-all cursor-pointer text-left"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="relative w-9 h-9 rounded-lg overflow-hidden shrink-0">
                      {m!.coverUrl && (
                        <CoverImage src={m!.coverUrl} alt={m!.title} fill sizes="36px" className="object-cover" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-[12.5px] font-semibold text-orange-50 truncate">{m!.title}</div>
                      <div className="text-[10.5px] text-orange-200/60 truncate">{m!.description}</div>
                    </div>
                  </div>
                  <span className="text-[10.5px] font-mono text-orange-300 shrink-0">{m!.trackCount}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
    );
  }

  // 6. DEFAULT (Verde Esmeralda #00f59b) & CUSTOM WALLPAPER (Dynamic Dominant Accent)
  //    En modo predeterminado (sin fondo) usa superficies sólidas mate sin backdrop-blur para cero consumo GPU.
  const cardSurface = backgroundImage
    ? "bg-white/[0.04] backdrop-blur-sm border border-[var(--accent-primary,#00f59b)]/25"
    : "bg-[#121619] border border-white/[0.08]";

  return (
    <section className="px-8 pt-5 pb-2">
      <div className="grid grid-cols-1 xl:grid-cols-[1.5fr_1fr] gap-4">
        {/* Left Column */}
        <div className="flex flex-col gap-3.5">
          <div className={`rounded-2xl p-4 ${cardSurface}`}>
            <div className="flex items-center justify-between mb-3 gap-3">
              <div>
                <span className="text-[11px] uppercase tracking-wider text-[var(--accent-primary,#00f59b)] font-semibold">
                  {backgroundImage ? "Estilo Personalizado" : "Inicio · Verde Esmeralda"}
                </span>
                <h1 className="text-[22px] font-bold text-[#f4f7f5] leading-tight m-0 mt-0.5">
                  Hola, {displayName}
                </h1>
              </div>
              <button
                type="button"
                onClick={() => navigate("/library/playlist?id=likes")}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-[11.5px] font-semibold text-[var(--accent-primary,#00f59b)] bg-[var(--accent-primary,#00f59b)]/12 border border-[var(--accent-primary,#00f59b)]/30 hover:bg-[var(--accent-primary,#00f59b)]/20 cursor-pointer shrink-0 transition-colors"
              >
                <HeartFill size={13} />
                <span>{likedCount} Favoritos</span>
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {(popularTracks.slice(0, 4).length > 0 ? popularTracks.slice(0, 4) : quickRecentItems.slice(0, 4)).map((entry, idx) => {
                const meta = getEntryMeta(entry);
                return (
                  <button
                    key={`def-top-${meta.id}-${idx}`}
                    type="button"
                    onClick={() => playQuickEntry(entry, navigate)}
                    className="group p-2 rounded-xl bg-white/[0.03] hover:bg-[var(--accent-primary,#00f59b)]/12 border border-white/[0.06] hover:border-[var(--accent-primary,#00f59b)]/45 transition-colors text-left cursor-pointer"
                  >
                    <div className="relative aspect-square w-full rounded-lg overflow-hidden mb-1.5 bg-black/40">
                      {meta.coverUrl && (
                        <CoverImage src={meta.coverUrl} alt={meta.title} fill sizes="120px" className="object-cover" />
                      )}
                    </div>
                    <div className="text-[12px] font-semibold text-[#f4f7f5] truncate">{meta.title}</div>
                    <div className="text-[10.5px] text-[#9aa8a5] truncate">{meta.subtitle}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* Favorites Clear Card */}
            <div className={`rounded-2xl p-4 flex flex-col justify-between ${cardSurface}`}>
              <div>
                <div className="text-[15px] font-bold text-[#f4f7f5] leading-snug">
                  Tus Canciones Favoritas
                </div>
                <p className="text-[12px] text-[#9aa8a5] mt-1 mb-0">
                  {likedCount} canciones guardadas listas para reproducir al instante.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate("/library/playlist?id=likes")}
                className="mt-3.5 w-full h-9 rounded-xl bg-[var(--accent-primary,#00f59b)] text-[var(--btn-primary-text,#05120a)] text-[12.5px] font-bold hover:brightness-110 transition-all cursor-pointer border-0 flex items-center justify-center gap-1.5"
              >
                <HeartFill size={14} />
                <span>Abrir Favoritos</span>
              </button>
            </div>

            {/* Primary Mix Card */}
            <div
              onClick={() => mix1 && navigate(`/collection?type=playlist&id=${encodeURIComponent(mix1.id)}`)}
              className={`rounded-2xl p-4 hover:border-[var(--accent-primary,#00f59b)]/45 cursor-pointer transition-colors flex flex-col justify-between ${cardSurface}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-bold text-[#f4f7f5] truncate">{mix1?.title || "Daily Mix 1"}</span>
                <span className="text-[11px] font-mono text-[var(--accent-primary,#00f59b)] shrink-0">
                  {mix1?.trackCount ?? 15} pistas
                </span>
              </div>
              <p className="text-[12px] text-[#9aa8a5] line-clamp-2 my-2">
                {mix1?.description || "Selección ligera basada en tus artistas favoritos"}
              </p>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  playMix(mix1);
                }}
                className="h-9 px-3.5 rounded-xl bg-[var(--accent-primary,#00f59b)] hover:brightness-110 text-[var(--btn-primary-text,#05120a)] text-[12px] font-bold cursor-pointer border-0 self-start inline-flex items-center gap-1.5 transition-all"
              >
                <PlayFill size={13} />
                <span>Reproducir Mix</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Mixes List */}
        <div className={`rounded-2xl p-4 flex flex-col justify-between ${cardSurface}`}>
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[13.5px] font-bold text-[#f4f7f5]">Mixes recomendados</span>
              <span className="text-[11px] text-[var(--accent-primary,#00f59b)] font-medium">
                {dailyMixes.length} listas
              </span>
            </div>
            <div className="flex flex-col gap-2">
              {[mix2, mix3, mix4, mix5].filter(Boolean).map((m) => (
                <button
                  key={`def-deck-${m!.id}`}
                  type="button"
                  onClick={() => navigate(`/collection?type=playlist&id=${encodeURIComponent(m!.id)}`)}
                  className="flex items-center justify-between gap-2.5 p-2 rounded-xl bg-white/[0.03] hover:bg-[var(--accent-primary,#00f59b)]/12 border border-white/[0.06] hover:border-[var(--accent-primary,#00f59b)]/40 transition-colors cursor-pointer text-left"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="relative w-10 h-10 rounded-lg overflow-hidden shrink-0 bg-black/40">
                      {m!.coverUrl && (
                        <CoverImage src={m!.coverUrl} alt={m!.title} fill sizes="40px" className="object-cover" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-[12.5px] font-semibold text-[#f4f7f5] truncate">{m!.title}</div>
                      <div className="text-[11px] text-[#9aa8a5] truncate">{m!.description}</div>
                    </div>
                  </div>
                  <span className="text-[11px] font-mono text-[var(--accent-primary,#00f59b)] shrink-0">
                    {m!.trackCount}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
