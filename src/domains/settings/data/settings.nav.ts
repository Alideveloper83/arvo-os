import { User, Bell, Palette, KeyRound, Plug, Cpu, Info, Wrench } from "lucide-react";
import type { SettingsSection } from "../types/settings.types";

export const sections: SettingsSection[] = [
  { id: "general", label: "General", icon: User },
  { id: "appearance", label: "Appearance", icon: Palette },
  { id: "ai", label: "AI", icon: Cpu },
  { id: "builder", label: "Builder", icon: Wrench },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "keyboard", label: "Keyboard", icon: KeyRound },
  { id: "connections", label: "Connections", icon: Plug },
  { id: "about", label: "About", icon: Info },
];
