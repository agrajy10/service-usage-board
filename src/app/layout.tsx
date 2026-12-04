import type { Metadata } from "next";
import "./globals.css";
import { QueryProvider } from "./query-provider";

export const metadata: Metadata = { title: "Service usage" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
}
