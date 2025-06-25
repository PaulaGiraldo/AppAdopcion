import NuevoPerroForm from "./NuevoPerroForm";

export default function NuevoPerro() {
    return (

        <div className="min-h-screen relative"> 


            {/* Contenido principal */}
            <div className="relative z-10 flex flex-col items-center" > 
                
                <NuevoPerroForm />
            </div>
        </div>
    )
}