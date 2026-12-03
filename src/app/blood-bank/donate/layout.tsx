import type { Metadata } from "next";

const title = "Become a Blood Donor";
const description =
  "Join Tshastho's blood donor list. Register in a minute, get found by patients nearby, and help save a life.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: {
    title: `${title} - Tshastho`,
    description,
    siteName: "Tshastho",
    type: "website",
    images: [{ url: "/og-image.png", width: 1200, height: 630 }],
  },
  twitter: { card: "summary_large_image", title: `${title} - Tshastho`, description, images: ["/og-image.png"] },
};

export default function DonateLayout({ children }: { children: React.ReactNode }) {
  return children;
}
