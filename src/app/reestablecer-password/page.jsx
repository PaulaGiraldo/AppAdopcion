import Image from "next/image";
import PasswordReset from "./ReestablecerForm"

export default function ReestablecerPassword() {
    return (

        <div className="min-h-screen relative overflow-x-hidden px-4">
            {/* Fondo decorativo */}
            <div className="fixed bottom-0 left-0 z-0 max-w-[40vw] sm:max-w-[30vw] hidden sm:block">
                <Image
                    src="/yellowdoodle.svg"
                    alt="Doodle decorativo"
                    width={230}
                    height={261}
                    className="w-full h-auto object-contain"
                />
            </div>
            <div className="fixed top-20 right-0 z-0 max-w-[50vw] sm:max-w-[35vw] hidden sm:block">
                <Image
                    src="/orangedoodle.svg"
                    alt="Doodle decorativo"
                    width={345}
                    height={392}
                    className="w-full h-auto object-contain"
                />
            </div>

            {/* Contenido principal */}
            <div className="relative z-10 max-w-xl mx-auto pt-20">
                <PasswordReset />
            </div>
        </div>
    )
}