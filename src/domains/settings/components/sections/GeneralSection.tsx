import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Separator } from "@/shared/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { toast } from "sonner";
import { usePersistedState } from "@/shared/hooks/use-persisted-state";
import { useIdentity } from "@/shared/hooks/use-identity";
import { storageKeys } from "@/infrastructure/persistence";
import { SectionHeader } from "../SectionHeader";

const TIMEZONES = ["America/New_York", "America/Los_Angeles", "Europe/London", "Europe/Berlin", "Asia/Tokyo", "Australia/Sydney"];

export function GeneralSection() {
  const { name, setName, avatar, setAvatar, initials, uploadAvatar } = useIdentity();
  const [timezone, setTimezone] = usePersistedState(storageKeys.settings.timezone, "America/New_York");

  return (
    <div className="space-y-5">
      <SectionHeader title="General" description="Your identity across Arvo." />
      <div className="flex items-center gap-4 flex-wrap">
        <Avatar className="h-16 w-16">
          {avatar && <AvatarImage src={avatar} alt={name} />}
          <AvatarFallback className="bg-primary/20 text-primary">{initials}</AvatarFallback>
        </Avatar>
        <div>
          <label className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md border border-border text-xs cursor-pointer hover:bg-accent transition-colors">
            <input type="file" accept="image/*" className="hidden" onChange={uploadAvatar} />
            Upload avatar
          </label>
          {avatar && (
            <Button variant="ghost" size="sm" className="ml-2 h-8 text-xs text-muted-foreground" onClick={() => { setAvatar(null); toast("Avatar removed"); }}>
              Remove
            </Button>
          )}
          <p className="text-[11px] text-muted-foreground mt-1.5">JPG, PNG or GIF. Max 2MB.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label className="text-xs">Full name</Label>
          <Input value={name} onChange={(e) => setName(e.target.value)} className="h-9" />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs">Timezone</Label>
          <Select value={timezone} onValueChange={setTimezone}>
            <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              {TIMEZONES.map((tz) => (
                <SelectItem key={tz} value={tz}>{tz}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Separator />
      <div className="flex justify-end">
        <Button size="sm" onClick={() => toast.success("Preferences saved")}>Save changes</Button>
      </div>
    </div>
  );
}
