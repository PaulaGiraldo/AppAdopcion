import { Outfit } from "next/font/google";
import "./globals.css";
import Image from "next/image";
import NavbarDrawer from "./components/NavBar";
import Link from "next/link";
import HomeButton from "./components/HomeButton";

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
        style={{ paddingTop: '100px' }} 
      >
        <div className="fixed z-50 w-full flex flex-col items-center justify-center top-0 left-0 bg-white shadow-lg h-[100px]">
          <div className="flex items-center justify-center h-full">
            <HomeButton />
            <div className="ml-4">
              <NavbarDrawer />
            </div>
          </div>
        </div>
        <main className="w-full px-2" style={{ marginTop: '0px' }}>{children}</main>
      </body>
    </html>
  );
}
