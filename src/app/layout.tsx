import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Plus_Jakarta_Sans } from "next/font/google";
import { Toaster } from "sonner";
import { Background } from "@/components/background";
import "./globals.css";

const display = Bricolage_Grotesque({ variable: "--font-display", subsets: ["latin"] });
const body = Plus_Jakarta_Sans({ variable: "--font-body", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Hangout — find a day everyone's free",
  description: "Create an event, share the link, and let your friends paint the days they're free for lunch or dinner.",
};

export const viewport: Viewport = {
  themeColor: "#faf5ff",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} h-full antialiased`}>
      <body className="grain min-h-full flex flex-col">
        <Background />
        {children}
        <Toaster position="top-center" richColors toastOptions={{ className: "!rounded-2xl" }} />
      </body>
    </html>
  );
}
