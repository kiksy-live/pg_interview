import type { Metadata, Viewport } from "next";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import MobileNav from "@/components/layout/MobileNav";
import "@/app/globals.css";

export const metadata: Metadata = {
  title: "NEET PG / INI-CET Study Workspace",
  description:
    "RAG-powered study platform for NEET PG & INI-CET aspirants — 19 subjects, video hub, PYQ diagnostic engine, and LLM viva simulator.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className="h-[100dvh] w-full bg-background overflow-hidden">
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
          <div className="flex flex-col h-[100dvh] w-full overflow-hidden">
            <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
              {children}
            </div>
            <MobileNav />
          </div>
        </ThemeProvider>
      </body>
    </html>
  );
}
