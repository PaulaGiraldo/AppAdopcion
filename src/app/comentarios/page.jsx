'use client';

import Link from 'next/link';

export default function ComentariosPage() {
    return (
        <main className="max-w-6xl mx-auto px-4 md:px-6 py-8 md:py-10">
            {/* Título */}
            <header className="mb-6 items-center text-center">
                <div className="inline-block rounded-3xl px-6 py-4 bg-[url('/yellowspots.svg')] bg-cover">
                    <h1 className="text-3xl md:text-4xl font-extrabold text-[#2B2A55]">
                        Comentarios y sugerencias
                    </h1>
                </div>
            </header>

            {/* Dos columnas */}
            <section className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                {/* Columna izquierda */}
                <div className="space-y-6">
                    <div className="rounded-3xl border-2 border-[#6AB9F7] p-5 md:p-7">
                        <h2 className="text-[#2B2A55] text-lg font-semibold mb-4 text-center">
                            Encuentra toda la información general
                        </h2>
                        <br />
                        <div className="flex justify-center mb-5">
                            <Link
                                href="/comentarios/nuevo"
                                className="rounded-full bg-[#FFE68E] text-[#2B2A55] px-25 py-3 font-semibold hover:bg-[#f7d86a] transition"
                            >
                                Diligenciar comentario o sugerencia
                            </Link>
                        </div>
                    </div>
                    <div className="rounded-3xl border-2 border-[#6AB9F7] p-5 md:p-7">
                        <h3 className="font-semibold text-[#2B2A55] mb-2 text-center">Transparencia de revisión</h3>
                        <p className="text-sm text-[#2B2A55]">
                            Los comentarios o sugerencias serán revisados y recopilados por el portal antes de ser remitidos a la entidad o persona relacionada.
                        </p>
                        <br />
                        <h3 className="font-semibold text-[#2B2A55] mb-2 text-center">Política de Atención Prioritaria</h3>
                        <p className="text-sm text-[#2B2A55]">
                            En caso de recibir comentarios sensibles o urgentes, realizaremos una remisión prioritaria a los responsables. No garantizamos respuesta inmediata, pero daremos trámite para que reciban atención a la mayor brevedad.
                        </p>
                        <br />
                        <h3 className="font-semibold text-[#2B2A55] mb-2 text-center">Recomendaciones</h3>
                        <p className="text-sm text-[#2B2A55]">
                            Agradecemos que sus comentarios sean expresados de manera constructiva y respetuosa, en pro del mejoramiento de su experiencia como usuario y el bienestar de los animales. Sus opiniones son de gran importancia y serán transmitidas con compromiso.
                        </p>

                    </div>
                </div>
                {/* Columna derecha (tres tarjetas) */}
                <div className="space-y-6">
                    <div className="rounded-3xl border-2 border-[#6AB9F7] p-5 md:p-7">
                        <h3 className="font-semibold text-[#2B2A55] mb-2 text-center">Aviso de alcance limitado</h3>
                        <p className="text-sm text-[#2B2A55]">
                            Hachiko ofrece este espacio de comunicación para recibir comentarios, sugerencias, quejas y felicitaciones sobre el proceso de adopción y el trato a los animales. Sin embargo, es importante aclarar que nuestra función es únicamente de intermediarios en la transmisión de sus comentarios hacia la fundación/asociación/albergue o persona brindando hogar de paso asociado.
                        </p>
                        <br />
                        <h3 className="font-semibold text-[#2B2A55] mb-2 text-center">
                            Alcance del Servicio
                        </h3>

                        <p className="text-sm text-[#2B2A55]">
                            La responsabilidad de tomar acciones o decisiones relacionadas con sus comentarios recae exclusivamente en la fundación/asociación/albergue o persona brindando hogar de paso con la que colaboramos. Por lo tanto, no podemos garantizar que sus comentarios resulten en cambios o soluciones directas. Nos comprometemos, sin embargo, a transmitir sus opiniones y sugerencias de manera puntual y respetuosa.

                            Agradecemos su comprensión y le invitamos a seguir compartiendo sus observaciones, pues son valiosas para contribuir a mejorar continuamente el bienestar animal y la experiencia de adopción.
                        </p>
                    </div>

                    <div className="rounded-3xl border-2 border-[#6AB9F7] p-5 md:p-7">
                        <h3 className="font-semibold text-[#2B2A55] mb-2 text-center">Respuestas</h3>
                        <p className="text-sm text-[#2B2A55]">
                            Los comentarios y sugerencias serán respondidos en un plazo máximo de 15 días hábiles. En el caso de ser comentarios sensibles se le dará una prioridad y se le otorgará una respuesta en máximo 10 días hábiles.                        </p>
                    </div>


                </div>
            </section>
        </main>
    );
}
