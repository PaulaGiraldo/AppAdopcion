import SolicitudesFundacionesList from "./SolicitudesFundacionesList";
import Image from "next/image";

export default function SolicitudesFundaciones() {
    return (

        <div className="min-h-screen relative"> 


            {/* Contenido principal */}
            <div className="relative z-10 flex flex-col items-center mt-8" > 
                <p className="text-xl font-bold text-[#DD944A]">Solicitudes de fundaciones</p>
                <SolicitudesFundacionesList />
            </div>
        </div>
    )
}