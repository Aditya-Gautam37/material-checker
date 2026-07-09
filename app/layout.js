import "./globals.css";

export const metadata = {
  title: "Material Checker — Smart Buying Guide for Kanpur Homeowners",
  description:
    "AI-powered construction material buying tips tailored for first-time homeowners in Kanpur. Check TMT bars, cement, tiles, bricks, sand, paint and more.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
