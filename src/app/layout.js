import { Outfit } from "next/font/google";
import "./globals.css";
import Image from "next/image";
import NavbarDrawer from "./components/NavBar";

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
        <div>
          <Image
            src="/logo.svg"
            alt="Logo"
            width={275}
            height={70}
            className="absolute top-5 mx-auto inset-x-0 z-50">
          </Image>
        </div>

        <NavbarDrawer />
        {children}
      </body>
    </html>
  );
}
