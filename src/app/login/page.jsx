import LoginForm from "./LoginForm"
import Image from "next/image";

export default function Login() {
    return (

        <div className="min-h-screen relative overflow-x-hidden"> 
            {/* Fondo decorativo */}
            <div className="fixed bottom-0 left-0 z-0 max-w-[50vw] overflow-hidden">
                <Image
                    src="/bluedoodle.svg"
                    alt="Doodle decorativo"
                    width={230}
                    height={261}
                    className="w-full h-auto object-contain"
                />
            </div>
            <div className="fixed top-0 right-0 z-0 max-w-[60vw] overflow-hidden">
                <Image
                    src="/yellowdoodle2.svg"
                    alt="Doodle decorativo"
                    width={345}
                    height={392}
                    className="w-full h-auto object-contain"
                />
            </div>

            {/* Contenido principal */}
            <div className="relative z-10"> 
                <LoginForm />
            </div>
        </div>
    )
}