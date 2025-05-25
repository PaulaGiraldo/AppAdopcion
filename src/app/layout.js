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
        <div className="relative z-50 w-full flex justify-center mt-8 md:mt-2 md:fixed md:top-4 md:left-1/2 md:-translate-x-1/2 md:w-[275px]">
          <Image
            src="/logo.svg"
            alt="Logo"
            width={275}
            height={70}
            className="w-40 md:w-full h-auto">
          </Image>
        </div>

        <NavbarDrawer />
        <main className="mt-5 md:mt-0 md:pt-32 min-h-screen">{children}</main>
      </body>
    </html>
  );
}
