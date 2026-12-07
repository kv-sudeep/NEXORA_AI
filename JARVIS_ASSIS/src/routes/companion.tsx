import { createFileRoute } from "@tanstack/react-router";
import { CompanionWorkspace } from "@/components/companion/CompanionWorkspace";

export const Route = createFileRoute("/companion")({
  component: CompanionPage,
  head: () => ({
    meta: [
      { title: "NEXORA AI — Real-Time Desktop Companion" },
      { name: "description", content: "3D holographic AI avatar, live screen awareness, voice conversation, browser intelligence, and Windows desktop control." },
    ],
  }),
});

function CompanionPage() {
  return <CompanionWorkspace />;
}
