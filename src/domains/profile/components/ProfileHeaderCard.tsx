import type { ChangeEvent } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/ui/avatar";
import { Badge } from "@/shared/ui/badge";
import { Camera } from "lucide-react";

interface ProfileHeaderCardProps {
  name: string;
  email: string;
  avatar: string | null;
  initials: string;
  onAvatar: (e: ChangeEvent<HTMLInputElement>) => void;
}

export function ProfileHeaderCard({ name, email, avatar, initials, onAvatar }: ProfileHeaderCardProps) {
  return (
    <section className="rounded-2xl border border-border bg-gradient-to-br from-card via-card to-primary/[0.05] p-5 sm:p-6">
      <div className="flex items-center gap-4 flex-wrap">
        <label className="relative group cursor-pointer">
          <Avatar className="h-16 w-16 sm:h-20 sm:w-20 ring-2 ring-primary/20">
            {avatar && <AvatarImage src={avatar} alt={name} />}
            <AvatarFallback className="text-lg bg-primary/20 text-primary">{initials}</AvatarFallback>
          </Avatar>
          <span className="absolute inset-0 rounded-full grid place-items-center bg-black/50 text-white opacity-0 group-hover:opacity-100 transition-opacity">
            <Camera className="h-4 w-4" />
          </span>
          <input type="file" accept="image/*" className="hidden" onChange={onAvatar} aria-label="Upload avatar" />
        </label>
        <div className="min-w-0">
          <h2 className="text-lg font-semibold truncate">{name}</h2>
          <p className="text-xs text-muted-foreground truncate">{email}</p>
          <div className="mt-2 flex items-center gap-1.5 flex-wrap">
            <Badge variant="secondary" className="text-[10px]">Founder</Badge>
            <Badge variant="outline" className="text-[10px]">Arvo v1.0</Badge>
          </div>
        </div>
      </div>
    </section>
  );
}
