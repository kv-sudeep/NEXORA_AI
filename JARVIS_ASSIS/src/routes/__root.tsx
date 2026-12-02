import { Outlet, Link, createRootRoute, HeadContent, Scripts, useLocation } from "@tanstack/react-router";
import { useState, useEffect } from "react";

import appCss from "../styles.css?url";
import { AuthProvider } from "@/components/jarvis/AuthContext";
import { AuthScreen } from "@/components/jarvis/AuthScreen";
import { setToken, type LoginResponse } from "@/lib/auth_api";

// Only truly public routes — no PIN gate required
// All NEXORA AI routes require the PIN/voice authentication
const PUBLIC_ROUTES = ['/auth', '/games', '/game'];

// Session key: persists within the browser tab only
const SESSION_KEY = "nexora_session_v1";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "NEXORA AI — Intelligent Interface" },
      { name: "description", content: "NEXORA AI holographic AI control interface — live diagnostics, voice recognition, and environmental telemetry." },
      { name: "author", content: "NEXORA AI" },
      { property: "og:title", content: "NEXORA AI — Intelligent Interface" },
      { property: "og:description", content: "NEXORA AI — Owner-authenticated AI interface." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  // Persist auth across in-app navigation using sessionStorage
  // (token itself stays in-memory in auth_api.ts module; sessionStorage only marks the session)
  const [authenticated, setAuthenticated] = useState(false);
  const location = useLocation();

  // Keep session marker in sync when user authenticates
  const handleAuthenticated = (result: LoginResponse) => {
    if (result.token) {
      setToken(result.token);
    }
    try {
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch { /* private browsing */ }
    setAuthenticated(true);
  };

  // Clear session on explicit sign-out (listen to storage events from other tabs)
  useEffect(() => {
    try {
      setAuthenticated(sessionStorage.getItem(SESSION_KEY) === "1");
    } catch {
      setAuthenticated(false);
    }

    const onStorage = (e: StorageEvent) => {
      if (e.key === SESSION_KEY && e.newValue === null) {
        setAuthenticated(false);
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // Check if current route is public
  const isPublicRoute = PUBLIC_ROUTES.some(route => location.pathname.startsWith(route));

  return (
    <AuthProvider>
      {!authenticated && !isPublicRoute ? (
        <AuthScreen onAuthenticated={handleAuthenticated} />
      ) : (
        <Outlet />
      )}
    </AuthProvider>
  );
}
