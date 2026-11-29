import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";
import { assertLocalHost } from "@/server/portable/host";
import { isPortable } from "@/server/config";
import { Heartbeat } from "@/components/Heartbeat";

export const metadata: Metadata = {
  title: "Vaultbook",
  description: "Privacy-first inventory and pricing",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await assertLocalHost();
  return (
    <html
      lang="en"
      className={`${GeistSans.variable} ${GeistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {isPortable ? <Heartbeat /> : null}
        {children}
      </body>
    </html>
  );
}
