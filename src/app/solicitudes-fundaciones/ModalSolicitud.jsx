'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useEffect } from 'react';

export default function ModalSolicitud({ isOpen, onClose, data, onAceptar, onRechazar }) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40 backdrop-blur-sm px-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            className="bg-white rounded-2xl p-6 max-w-xl w-full shadow-lg relative"
            initial={{ scale: 0.9, y: 40 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.9, y: 40 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          >
            <button
              onClick={onClose}
              className="absolute top-4 right-4 text-2xl text-gray-600 hover:text-red-500 cursor-pointer"
            >
              &times;
            </button>

            <h2 className="text-xl font-semibold text-[#2B2A55] mb-4">Solicitud de Fundación</h2>

            <div className="space-y-2 text-[#2B2A55]">
              <p><span className="font-medium">Nombre:</span> {data.nombreFundacion}</p>
              <p><span className="font-medium">Representante legal:</span> {data.nombre}</p>
              <p><span className="font-medium">Documento:</span> {data.documento}</p>
              <p><span className="font-medium">Dirección:</span> {data.direccion}</p>
              <p><span className="font-medium">Teléfono:</span> {data.celular}</p>
              <p><span className="font-medium">Correo:</span> {data.correo}</p>
              <p>
                <span className="font-medium">Certificado de existencia:</span>
                {data.certificadoUrl ? (
                  <a
                    href={data.certificadoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 underline ml-1"
                  >
                    Ver documento
                  </a>
                ) : (
                  <span className="text-gray-500 ml-1">No disponible</span>
                )}
              </p>
            </div>

            <div className="mt-6 flex justify-end gap-4">
              <button
                onClick={onRechazar}
                className="bg-red-500 text-white py-2 px-4 rounded-full hover:bg-red-600 transition cursor-pointer"
              >
                Rechazar
              </button>
              <button
                onClick={onAceptar}
                className="bg-green-500 text-white py-2 px-4 rounded-full hover:bg-green-600 transition cursor-pointer"
              >
                Aceptar
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
