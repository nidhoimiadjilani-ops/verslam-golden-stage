import { createFileRoute } from "@tanstack/react-router";
import { EventsManager } from "@/components/EventsManager";

export const Route = createFileRoute("/organisation")({
  head: () => ({
    meta: [
      { title: "Gestion des événements — VerSlam" },
      { name: "description", content: "Crée et gère tes événements VerSlam : dates, lieux, prix, capacité et réservations." },
      { property: "og:title", content: "Gestion des événements — VerSlam" },
      { property: "og:description", content: "Espace organisateur et administrateur pour les événements VerSlam." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: OrganisationPage,
});

function OrganisationPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <div className="eyebrow">Organisateur</div>
      <h1 className="mt-2 mb-6 text-4xl">Gestion des événements</h1>
      <EventsManager />
    </main>
  );
}
