import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "psuedocod",
  description: "psuedocod",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
