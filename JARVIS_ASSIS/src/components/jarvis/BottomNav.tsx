import { useNavigate, useLocation } from "@tanstack/react-router";
import {
  Cog, Sparkles, Video, Newspaper, Target, FlaskConical, Radio, Gauge, Gamepad
} from "lucide-react";

const navItems = [
  { icon: Cog, label: "SYSTEMS", route: "/" },
  { icon: Sparkles, label: "COMPANION", route: "/companion" },
  { icon: Video, label: "VIDEO EDIT", route: "/video-studio" },
  { icon: Newspaper, label: "NEWS", route: "/news" },
  { icon: Target, label: "FILES", route: "/files" },
  { icon: FlaskConical, label: "LAB", route: null },
  { icon: Radio, label: "COMMS", route: null },
  { icon: Gauge, label: "LOCATIONS", route: null },
  { icon: Gamepad, label: "GAMES", route: "/games" },
] as const;

export function BottomNav() {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <nav className="hud-panel flex items-stretch gap-1 rounded-sm px-2 py-1.5">
      {navItems.map(({ icon: Icon, label, route }) => {
        const isActive = route !== null && (route === "/" ? location.pathname === "/" : location.pathname.startsWith(route));
        return (
          <button
            key={label}
            onClick={() => {
              if (route) {
                navigate({ to: route });
              }
            }}
            className={`group relative flex flex-1 items-center justify-center gap-2 px-3 py-2 transition-all duration-300 ${
              isActive ? "-translate-y-1" : "hover:-translate-y-0.5"
            }`}
            style={{
              background: isActive
                ? "linear-gradient(180deg, oklch(0.85 0.18 220 / 0.2), transparent)"
                : "transparent",
            }}
          >
            <Icon
              className={`h-4 w-4 transition-colors ${
                isActive ? "text-hud-cyan" : "text-muted-foreground group-hover:text-hud-cyan"
              }`}
              style={isActive ? { filter: "drop-shadow(0 0 6px var(--hud-cyan))" } : {}}
            />
            <span
              className={`font-display text-[10px] tracking-[0.25em] transition-colors ${
                isActive ? "text-hud-cyan hud-text-glow" : "text-muted-foreground group-hover:text-hud-cyan"
              }`}
            >
              {label}
            </span>
            {isActive && (
              <span
                className="absolute -bottom-0.5 left-1/2 h-px w-12 -translate-x-1/2 bg-hud-cyan"
                style={{ boxShadow: "0 0 8px var(--hud-cyan)" }}
              />
            )}
          </button>
        );
      })}
    </nav>
  );
}
