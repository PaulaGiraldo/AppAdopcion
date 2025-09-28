import { Outfit } from "next/font/google";
import "./globals.css";
import Header from "./components/Header";

const OutfitFont = Outfit({ variable: "--font-outfit", subsets: ["latin"] });

export const metadata = { title: "App Adopción" };

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body className={`${OutfitFont.className} pt-20`}> 
        <Header />
        <main>{children}</main>
      </body>
    </html>
  );
}
