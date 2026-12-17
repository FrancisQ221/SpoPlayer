import { useState, useEffect, useRef } from "react";
import {
  CloseLine,
  CheckLine,
  Upload2Line,
  Delete2Line,
  PicLine,
  CameraLine,
  CloudLine,
} from "@mingcute/react";
import Dialog from "@/shared/ui/Dialog";
import { UserAvatar } from "@/shared/ui";
import { useAuthStore } from "@/features/auth";
import { compressImageFile } from "@/shared/utils/imageCompressor";

export const BANNER_PRESETS = [
  { id: "amber", name: "Nocturne Ámbar", url: "https://images.unsplash.com/photo-1539185441755-769473a23570?auto=format&fit=crop&w=1200&q=80" },
  { id: "vinyl", name: "Vinilo Clásico", url: "https://images.unsplash.com/photo-1603048588665-791ca8aea617?auto=format&fit=crop&w=1200&q=80" },
  { id: "cosmos", name: "Cosmos Estelar", url: "https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?auto=format&fit=crop&w=1200&q=80" },
  { id: "cyber", name: "Cyber Neón", url: "https://images.unsplash.com/photo-1508739773434-c26b3d09e071?auto=format&fit=crop&w=1200&q=80" },
  { id: "studio", name: "Estudio Vintage", url: "https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=1200&q=80" },
];

interface EditProfileModalProps {
  open: boolean;
  onClose: () => void;
}

export function EditProfileModal({ open, onClose }: EditProfileModalProps) {
  const user = useAuthStore((state) => state.user);
  const status = useAuthStore((state) => state.status);
  const updateProfile = useAuthStore((state) => state.updateProfile);

  const [displayName, setDisplayName] = useState(user?.displayName || "");
  const [username, setUsername] = useState(user?.username || "");
  const [bio, setBio] = useState(user?.bio || "");
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || "");
  const [bannerUrl, setBannerUrl] = useState(user?.bannerUrl || "");

  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [isUploadingBanner, setIsUploadingBanner] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const avatarInputRef = useRef<HTMLInputElement>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open && user) {
      setDisplayName(user.displayName || "");
      setUsername(user.username || "");
      setBio(user.bio || "");
      setAvatarUrl(user.avatarUrl || "");
      setBannerUrl(user.bannerUrl || "");
      setFeedback(null);
    }
  }, [open, user]);

  const handleAvatarFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingAvatar(true);
    setFeedback(null);
    try {
      const dataUrl = await compressImageFile(file, 256, 256, 0.82);
      setAvatarUrl(dataUrl);
    } catch (err: any) {
      setFeedback({ type: "error", text: err?.message || "Error al procesar la foto" });
    } finally {
      setIsUploadingAvatar(false);
      e.target.value = "";
    }
  };

  const handleBannerFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingBanner(true);
    setFeedback(null);
    try {
      const dataUrl = await compressImageFile(file, 1200, 420, 0.82);
      setBannerUrl(dataUrl);
    } catch (err: any) {
      setFeedback({ type: "error", text: err?.message || "Error al procesar el banner" });
    } finally {
      setIsUploadingBanner(false);
      e.target.value = "";
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setFeedback(null);

    try {
      await updateProfile({
        displayName: displayName.trim() || undefined,
        username: username.trim() || undefined,
        bio: bio.trim() || undefined,
        avatarUrl: avatarUrl.trim() || null,
        bannerUrl: bannerUrl.trim() || null,
      });

      setFeedback({ type: "success", text: "¡Perfil guardado y sincronizado con éxito!" });
      setTimeout(() => {
        onClose();
      }, 700);
    } catch (err: any) {
      console.error("[EditProfileModal] Error saving:", err);
      setFeedback({
        type: "error",
        text: err?.message || "No se pudo sincronizar en la nube. Cambios guardados localmente.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const previewUser = {
    ...user,
    displayName: displayName || "Tu Nombre",
    username: username || "usuario",
    avatarUrl: avatarUrl || null,
    bannerUrl: bannerUrl || null,
    bio: bio || null,
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => (!next ? onClose() : undefined)}
      maxWidth={680}
      className="p-0 max-h-[90vh] !bg-[#17171a] !border !border-[var(--accent-primary,#d4a373)]/30 !rounded-3xl shadow-[0_25px_80px_rgba(0,0,0,0.9),0_0_40px_rgba(212,163,115,0.12)] overflow-hidden flex flex-col font-manrope text-[#f5ede2]"
    >
      {/* Hidden file inputs */}
      <input
        ref={avatarInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        onChange={handleAvatarFile}
        className="hidden"
      />
      <input
        ref={bannerInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        onChange={handleBannerFile}
        className="hidden"
      />

      {/* Header */}
      <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-white/[0.08] shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[var(--accent-primary,#d4a373)]/15 border border-[var(--accent-primary,#d4a373)]/30 flex items-center justify-center text-[var(--accent-primary,#d4a373)]">
            <CameraLine size={18} />
          </div>
          <div>
            <h3 className="font-garamond text-xl font-bold text-[#f5ede2] leading-tight">
              Personalizar Perfil
            </h3>
            <span className="text-[11px] font-mono text-[var(--accent-secondary,#e6c594)] flex items-center gap-1">
              <CloudLine size={12} />
              {status === "authenticated" ? "Sincronizado con Supabase" : "Guardado en modo local"}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-8 h-8 rounded-full bg-white/[0.05] hover:bg-white/[0.1] text-white/70 hover:text-white flex items-center justify-center transition-all cursor-pointer"
          title="Cerrar"
        >
          <CloseLine size={18} />
        </button>
      </div>

      {/* Scrollable Body */}
      <form onSubmit={handleSave} className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
        {/* Live Preview Card */}
        <div className="relative w-full rounded-2xl overflow-hidden border border-white/[0.1] shadow-xl bg-[#121214] min-h-[160px]">
          {/* Banner */}
          {bannerUrl ? (
            <img
              src={bannerUrl}
              alt="Banner de perfil"
              className="absolute inset-0 w-full h-full object-cover transition-opacity duration-500"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-[#26201a] via-[#1a181c] to-[#121214]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#121214] via-[#121214]/70 to-transparent pointer-events-none" />

          {/* User Details over Banner */}
          <div className="relative z-10 p-5 flex items-end gap-4 mt-12">
            <div className="relative group shrink-0">
              <div className="w-20 h-20 rounded-full p-1 bg-gradient-to-tr from-[#50453b] via-[#d4a373] to-[#f2be8c] shadow-xl flex items-center justify-center">
                <div className="w-full h-full rounded-full overflow-hidden bg-[#0e0e10]">
                  <UserAvatar user={previewUser} size={72} className="w-full h-full object-cover" />
                </div>
              </div>
            </div>

            <div className="flex-1 min-w-0">
              <h4 className="font-garamond text-2xl font-bold text-[#f5ede2] truncate leading-tight">
                {displayName || "Nombre de Usuario"}
              </h4>
              <span className="font-mono text-xs text-[var(--accent-primary,#d4a373)] bg-[#201f21]/80 px-2 py-0.5 rounded border border-white/[0.08]">
                @{username || "usuario"}
              </span>
              <p className="text-xs text-white/80 line-clamp-2 mt-1">
                {bio || "Sin biografía definida aún."}
              </p>
            </div>
          </div>
        </div>

        {/* 1. Foto de Perfil */}
        <div className="p-4 rounded-2xl bg-[#121214] border border-white/[0.06] space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-white/90 flex items-center gap-2">
              <CameraLine size={15} className="text-[var(--accent-primary,#d4a373)]" />
              <span>Foto de Perfil (Avatar)</span>
            </span>
            {avatarUrl && (
              <button
                type="button"
                onClick={() => setAvatarUrl("")}
                className="text-[11px] text-red-400 hover:text-red-300 flex items-center gap-1 cursor-pointer"
              >
                <Delete2Line size={13} />
                <span>Quitar foto</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              disabled={isUploadingAvatar}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--accent-primary,#d4a373)] text-[#121214] font-semibold text-xs hover:brightness-110 active:scale-95 transition-all shadow-md cursor-pointer disabled:opacity-50"
            >
              <Upload2Line size={15} />
              <span>{isUploadingAvatar ? "Cargando..." : "Subir Foto desde tu PC"}</span>
            </button>
            <span className="text-xs text-white/40">o URL:</span>
            <input
              type="url"
              value={avatarUrl}
              onChange={(e) => setAvatarUrl(e.target.value)}
              placeholder="https://ejemplo.com/tu-foto.jpg"
              className="flex-1 min-w-[200px] h-9 px-3 rounded-lg bg-[#18181b] border border-white/[0.08] focus:border-[var(--accent-primary,#d4a373)] text-xs text-white outline-none"
            />
          </div>
        </div>

        {/* 2. Banner de Portada */}
        <div className="p-4 rounded-2xl bg-[#121214] border border-white/[0.06] space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-white/90 flex items-center gap-2">
              <PicLine size={15} className="text-[var(--accent-primary,#d4a373)]" />
              <span>Banner de Portada</span>
            </span>
            {bannerUrl && (
              <button
                type="button"
                onClick={() => setBannerUrl("")}
                className="text-[11px] text-red-400 hover:text-red-300 flex items-center gap-1 cursor-pointer"
              >
                <Delete2Line size={13} />
                <span>Quitar banner</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => bannerInputRef.current?.click()}
              disabled={isUploadingBanner}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--accent-primary,#d4a373)] text-[#121214] font-semibold text-xs hover:brightness-110 active:scale-95 transition-all shadow-md cursor-pointer disabled:opacity-50"
            >
              <Upload2Line size={15} />
              <span>{isUploadingBanner ? "Cargando..." : "Subir Banner desde tu PC"}</span>
            </button>
            <span className="text-xs text-white/40">o URL:</span>
            <input
              type="url"
              value={bannerUrl}
              onChange={(e) => setBannerUrl(e.target.value)}
              placeholder="https://ejemplo.com/banner.jpg"
              className="flex-1 min-w-[200px] h-9 px-3 rounded-lg bg-[#18181b] border border-white/[0.08] focus:border-[var(--accent-primary,#d4a373)] text-xs text-white outline-none"
            />
          </div>

          {/* Preset Buttons */}
          <div className="pt-1">
            <span className="block text-[10px] font-mono uppercase tracking-wider text-white/40 mb-2">
              Banners Estéticos Recomendados:
            </span>
            <div className="flex flex-wrap gap-2">
              {BANNER_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setBannerUrl(preset.url)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all cursor-pointer ${
                    bannerUrl === preset.url
                      ? "bg-[var(--accent-primary,#d4a373)] text-[#121214] border-[var(--accent-primary,#d4a373)] font-bold shadow-md"
                      : "bg-[#18181b] text-white/70 hover:text-white border-white/[0.08] hover:border-white/25"
                  }`}
                >
                  {preset.name}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 3. Nombre y Usuario */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-white/80 mb-1.5">
              Nombre para Mostrar
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Tu nombre o apodo"
              className="w-full h-10 px-3.5 rounded-xl bg-[#121214] border border-white/[0.08] focus:border-[var(--accent-primary,#d4a373)] text-xs text-white outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-white/80 mb-1.5">
              Nombre de Usuario (@usuario)
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="nombre_usuario"
              className="w-full h-10 px-3.5 rounded-xl bg-[#121214] border border-white/[0.08] focus:border-[var(--accent-primary,#d4a373)] text-xs text-white outline-none"
            />
          </div>
        </div>

        {/* 4. Biografía */}
        <div>
          <label className="block text-xs font-semibold text-white/80 mb-1.5">
            Biografía / Descripción del Perfil
          </label>
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Escribe sobre tus gustos musicales, colecciones de vinilos o artistas preferidos..."
            className="w-full p-3.5 rounded-xl bg-[#121214] border border-white/[0.08] focus:border-[var(--accent-primary,#d4a373)] text-xs text-white outline-none resize-none leading-relaxed"
          />
        </div>

        {/* Feedback Alert */}
        {feedback && (
          <div
            className={`p-3.5 rounded-xl text-xs flex items-center gap-2 animate-fade-in ${
              feedback.type === "success"
                ? "bg-[var(--accent-primary,#d4a373)]/15 border border-[var(--accent-primary,#d4a373)] text-[var(--accent-primary,#d4a373)] font-semibold"
                : "bg-red-500/15 border border-red-500/30 text-red-400"
            }`}
          >
            {feedback.type === "success" ? <CheckLine size={16} /> : <span>⚠️</span>}
            <span>{feedback.text}</span>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/[0.08]">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-xs text-white/70 hover:text-white transition-all cursor-pointer font-medium"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={isSaving || isUploadingAvatar || isUploadingBanner}
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[var(--accent-primary,#d4a373)] text-[#121214] text-xs font-bold hover:brightness-110 active:scale-95 disabled:opacity-50 transition-all cursor-pointer shadow-[0_0_20px_rgba(212,163,115,0.4)]"
          >
            <CloudLine size={16} />
            <span>{isSaving ? "Guardando..." : "Guardar Cambios"}</span>
          </button>
        </div>
      </form>
    </Dialog>
  );
}
