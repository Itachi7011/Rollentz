import type { Metadata } from "next";
import { Space_Grotesk, IBM_Plex_Sans, IBM_Plex_Mono } from "next/font/google";
import { ThemeProvider } from "@/context/ThemeContext";
import "./globals.css";

const display = Space_Grotesk({ subsets: ["latin"], variable: "--font-display", display: "swap" });
const body = IBM_Plex_Sans({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-body", display: "swap" });
const data = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-data", display: "swap" });

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://rollentz.example.com";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Rollentz — Feature Flags & Gradual Rollouts",
    template: "%s · Rollentz",
  },
  description:
    "Ship features safely with gradual rollouts, targeted segments, and built-in A/B testing. Feature flag infrastructure for teams that release often.",
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    siteName: "Rollentz",
    title: "Rollentz — Feature Flags & Gradual Rollouts",
    description: "Ship features safely with gradual rollouts, targeted segments, and built-in A/B testing.",
    url: SITE_URL,
  },
  twitter: {
    card: "summary_large_image",
    title: "Rollentz — Feature Flags & Gradual Rollouts",
    description: "Ship features safely with gradual rollouts, targeted segments, and built-in A/B testing.",
  },
};

// Runs before React hydrates — reads the saved theme and sets data-theme on
// <html> immediately, so there's no flash of the wrong theme on load.
const ANTI_FLASH_SCRIPT = `
(function () {
  try {
    var stored = window.localStorage.getItem('rollentz-theme');
    var themes = ['light', 'dark', 'terminal', 'amber'];
    var theme = themes.indexOf(stored) !== -1 ? stored : 'dark';
    document.documentElement.setAttribute('data-theme', theme);
  } catch (e) {
    document.documentElement.setAttribute('data-theme', 'dark');
  }
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${display.variable} ${body.variable} ${data.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: ANTI_FLASH_SCRIPT }} />
      </head>
      <body className="font-body antialiased">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
