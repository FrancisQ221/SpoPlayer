import { useState, useMemo, useEffect } from "react";
import { FaUser } from "react-icons/fa";

export interface UserAvatarProps {
  user?: {
    avatarUrl?: string | null;
    displayName?: string | null;
    username?: string | null;
    email?: string | null;
  } | null;
  size?: number;
  className?: string;
}

export function UserAvatar({ user, size = 36, className = "" }: UserAvatarProps) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [user?.avatarUrl]);

  const initial = useMemo(() => {
    if (!user) return "";
    const name = user.displayName?.trim() || user.username?.trim() || user.email?.trim() || "";
    return name ? name[0].toUpperCase() : "";
  }, [user]);

  const hasImage = Boolean(user?.avatarUrl && !imgError);
  const roundedClass = className.includes("rounded-") ? "" : "rounded-full";

  return (
    <div
      className={`${roundedClass} bg-white/[0.05] flex items-center justify-center text-text-secondary border border-white/[0.08] flex-shrink-0 overflow-hidden select-none ${className}`}
      style={{ width: size, height: size }}
    >
      {hasImage ? (
        <img
          src={user!.avatarUrl!}
          alt={user?.displayName || user?.username || "Avatar"}
          className="w-full h-full object-cover"
          onError={() => setImgError(true)}
          draggable={false}
        />
      ) : initial ? (
        <span
          className="text-[#f5ede2] font-semibold select-none"
          style={{ fontSize: Math.max(12, Math.floor(size * 0.42)) }}
        >
          {initial}
        </span>
      ) : (
        <FaUser size={Math.floor(size * 0.45)} />
      )}
    </div>
  );
}

export default UserAvatar;
