import { Outfit } from "next/font/google";
import "./globals.css";

export const OutfitFont = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
});

export const metadata = {
  title: "App Adopción",
  //description: "Aplicación web para adopción de perros y gatos",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body
        className={OutfitFont.className}
      >
        {children}
      </body>
    </html>
  );
}
