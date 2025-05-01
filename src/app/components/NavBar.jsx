'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export default function NavbarDrawer() {
    const [isOpen, setIsOpen] = useState(false);

    return (
        <>

            <button onClick={() => setIsOpen(true)} className="fixed top-4 left-4 z-50">
                <div className="w-15 h-3 bg-[#2B2A55] mb-1.5 rounded-full" />
                <div className="w-15 h-3 bg-[#2B2A55] mb-1.5 rounded-full" />
                <div className="w-15 h-3 bg-[#2B2A55] rounded-full" />
            </button>


            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ x: '-100%' }}
                        animate={{ x: 0 }}
                        exit={{ x: '-100%' }}
                        transition={{ type: 'tween', duration: 0.3 }}
                        className="fixed top-0 left-0 w-1/4 h-full bg-[#FFE68E] z-40 flex flex-col items-center justify-center text-lg font-medium"
                    >

                        <button onClick={() => setIsOpen(false)} className="absolute top-4 right-4 text-3xl font-bold text-[#2B2A55]">
                            ✕
                        </button>


                        <nav className="space-y-6 text-3xl text-[#2B2A55]">
                            <div className="border-b-2 border-[#DD944A] pb-4">Adoptar</div>
                            <div className="border-b-2 border-[#DD944A] pb-4">Publica un animal</div>
                            <div className="border-b-2 border-[#DD944A] pb-4">Asociate con nosotros</div>
                            <div className="border-b-2 border-[#DD944A] pb-4">Comentarios o sugerencias</div>
                            <div className="border-b-2 border-[#DD944A] pb-4">Sobre nosotros</div>
                        </nav>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
}
