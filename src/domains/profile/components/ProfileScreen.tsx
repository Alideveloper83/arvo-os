import { Link } from "@tanstack/react-router";
import { PageHeader } from "@/shared/components/page-header";
import { Button } from "@/shared/ui/button";
import { LogOut, Settings as SettingsIcon } from "lucide-react";
import { useProfile } from "../hooks/useProfile";
import { ProfileHeaderCard } from "./ProfileHeaderCard";
import { ProfileStats } from "./ProfileStats";
import { ProfilePinned } from "./ProfilePinned";

export function ProfileScreen() {
  const { name, email, avatar, initials, uploadAvatar, activePins, stats, logout } = useProfile();

  return (
    <div className="flex flex-col">
      <PageHeader
        title="Profile"
        description="Your Arvo operator identity."
        actions={
          <div className="flex items-center gap-1.5 flex-wrap">
            <Button variant="outline" size="sm" className="h-8 gap-1.5 text-xs" asChild>
              <Link to="/settings"><SettingsIcon className="h-3.5 w-3.5" /> Preferences</Link>
            </Button>
            <Button variant="ghost" size="sm" className="h-8 gap-1.5 text-xs text-destructive hover:text-destructive"
              onClick={logout}>
              <LogOut className="h-3.5 w-3.5" /> Log out
            </Button>
          </div>
        }
      />
      <div className="mx-auto w-full max-w-[1000px] p-4 sm:p-6 space-y-6">
        <ProfileHeaderCard name={name} email={email} avatar={avatar} initials={initials} onAvatar={uploadAvatar} />
        <ProfileStats stats={stats} />
        <ProfilePinned pins={activePins} />
      </div>
    </div>
  );
}
