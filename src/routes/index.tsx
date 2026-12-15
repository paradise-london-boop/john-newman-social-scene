import { createFileRoute } from "@tanstack/react-router";
import { Dashboard } from "@/components/dashboard/Dashboard";

const TITLE = "John Newman – Social Dashboard";
const DESCRIPTION =
  "Live social stats for John Newman across Instagram, TikTok, YouTube and Facebook.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { name: "author", content: "John Newman" },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { property: "og:image", content: "https://johnnewmansocial.paradise.london/images/hero-mainstage.jpg" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESCRIPTION },
      { name: "twitter:image", content: "https://johnnewmansocial.paradise.london/images/hero-mainstage.jpg" },
    ],
  }),
  component: Dashboard,
});
