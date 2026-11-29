import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "BookShelf — início" },
    { name: "description", content: "BookShelf, seu app de leitura de clássicos em domínio público." },
    { property: "og:title", content: "BookShelf — início" },
    { property: "og:description", content: "Clássicos em domínio público, no seu ritmo." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  beforeLoad: () => { throw redirect({ to: "/componentes" }); },
});
