import EditarPerfilForm from "./EditarPerfilForm";
import Image from "next/image";

export default function Registro() {
    return (

        <div className="min-h-screen relative"> 
            {/* Fondo decorativo */}
            <div className="fixed bottom-0 left-0 z-0">
                <Image
                    src="/yellowdoodle.svg"
                    alt="Doodle decorativo"
                    width={230}
                    height={261}
                    className="object-contain"
                />
            </div>
            <div className="fixed top-30 right-0 z-0">
                <Image
                    src="/orangedoodle.svg"
                    alt="Doodle decorativo"
                    width={345}
                    height={392}
                    className="object-contain"
                />
            </div>

            {/* Contenido principal */}
            <div className="relative z-10"> 
                <EditarPerfilForm />
            </div>
        </div>
    )
}