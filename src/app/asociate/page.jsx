import Image from "next/image";
import AsociateForm from "./AsociateForm";

export default function ReestablecerPassword() {
    return (

        <div className="min-h-screen relative overflow-x-hidden px-4 ">
            <div className=" rounded-[32px] max-w-[960px] bg-[url('/bluehair.svg')] bg-cover bg-cover p-8 space-y-4  mx-auto">
                <p className="text-5xl font-bold text-[#DD944A]">Hola,</p>
                <p className="text-3xl font-semibold text-[#FFE68E]">¿Tienes una fundación y quieres asociarte a nuestro portal para publicar a los peluditos a tu cuidado?</p>
                <p className="text-base text-white">Carga los documentos, el administrador revisará que todo esté en regla y te notificaremos sobre la decisión a tu correo electrónico.</p>
            </div>
            {/* Contenido principal */}
            <div className="relative z-10">
                <AsociateForm />
            </div>
        </div>
    )
}