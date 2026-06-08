import type { Metadata } from "next";
import "./styles.css";
import { Providers } from "./providers";
import { AuthGate } from "@/components/AuthGate";

export const metadata: Metadata = {
  title: "Relay — Ad Orchestration",
  description: "Describe one campaign. Launch everywhere.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>
          <AuthGate>{children}</AuthGate>
        </Providers>
      </body>
    </html>
  );
}
