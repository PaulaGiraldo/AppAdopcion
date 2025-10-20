'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';

export default function NavbarDrawer({color}) {
    const [isOpen, setIsOpen] = useState(false);
    const bgColor = color || '#2B2A55';

    return (
        <>

            <button onClick={() => setIsOpen(true)} aria-label="Abrir menú de navegación" className="flex flex-col gap-1 group cursor-pointer">
                {[1, 2, 3].map((i) => (
                    <div
                        key={i}
                        className="w-10 h-2 rounded-full group-hover:bg-[#6AB9F7] transition"
                        style={{ backgroundColor: bgColor }}
                    />
                ))}
            </button>


            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ x: '-100%' }}
                        animate={{ x: 0 }}
                        exit={{ x: '-100%' }}
                        transition={{ type: 'tween', duration: 0.3 }}
                        className="fixed top-0 left-0 h-dvh w-full md:w-1/3 bg-[#FFE68E] z-[60] flex flex-col items-center justify-center pt-24 px-6"
                    >

                        <button onClick={() => setIsOpen(false)} aria-label="Cerrar menú de navegación" className="absolute top-6 right-6 z-[100] text-3xl font-bold text-[#2B2A55] hover:text-[#6AB9F7] cursor-pointer">
                            ✕
                        </button>


                        <nav className="space-y-16 md:space-y-10 text-2xl sm:text-lg md:text-xl lg:text-2xl text-[#2B2A55] mt-8 w-full text-left">
                            {[
                                <Link href="/home/adoptar" className="text-[#2B2A55] hover:text-[#6AB9F7]">Adoptar</Link>,
                                'Publica un animal',
                                <Link href="/asociate" className="text-[#2B2A55] hover:text-[#6AB9F7]">Asóciate con nosotros</Link>,
                                <Link href="/comentarios" className="text-[#2B2A55] hover:text-[#6AB9F7]">Comentarios o sugerencias</Link>,
                                <Link href="/sobre-nosotros" className="text-[#2B2A55] hover:text-[#6AB9F7]">Sobre nosotros</Link>,
                            ].map((texto, idx) => (
                                <div
                                    key={idx}
                                    className="border-b-2 border-[#DD944A] pb-3 sm:w-20 w-95 xl:w-80 2xl:w-120 hover:text-[#6AB9F7] cursor-pointer"
                                >
                                    {texto}
                                </div>
                            ))}
                        </nav>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
}
