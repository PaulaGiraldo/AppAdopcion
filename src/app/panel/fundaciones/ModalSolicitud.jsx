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

  if (!data) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2B2A55]/50 bg-opacity-40 backdrop-blur-sm px-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            className="bg-white rounded-2xl p-6 max-w-xl w-full shadow-lg relative max-h-[90vh] overflow-y-auto"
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
              <p><span className="font-medium">Nombre de la fundación:</span> {data.nombreFundacion}</p>
              <p><span className="font-medium">Representante legal:</span> {data.nombre}</p>
              <p><span className="font-medium">Documento:</span> {data.documento}</p>
              <p><span className="font-medium">Teléfono:</span> {data.celular}</p>
              <p><span className="font-medium">Correo:</span> {data.correo}</p>
              
              {/* Sección de archivos adjuntos */}
              {data.archivos && data.archivos.length > 0 && (
                <div className="mt-4">
                  <p className="font-medium mb-2">Documentos adjuntos ({data.archivos.length}):</p>
                  <div className="space-y-2 pl-2">
                    {data.archivos.map((archivo, index) => (
                      <div 
                        key={index} 
                        className="flex items-center gap-2 bg-gray-50 p-3 rounded-lg border border-gray-200 hover:bg-gray-100 transition"
                      >
                        <svg
                          className="w-5 h-5 text-[#6AB9F7] flex-shrink-0"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                          />
                        </svg>
                        <div className="flex-1 min-w-0">
                          <a
                            href={archivo.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:text-blue-800 underline text-sm truncate block"
                          >
                            {archivo.nombre}
                          </a>
                          <div className="flex gap-2 text-xs text-gray-500 mt-1">
                            {archivo.tamaño && (
                              <span>
                                {(archivo.tamaño / 1024).toFixed(1)} KB
                              </span>
                            )}
                            {archivo.tipo && (
                              <span className="text-gray-400">
                                • {archivo.tipo.split('/')[1]?.toUpperCase() || 'Archivo'}
                              </span>
                            )}
                          </div>
                        </div>
                        <a
                          href={archivo.url}
                          download={archivo.nombre}
                          className="flex-shrink-0 p-2 text-[#2B2A55] hover:text-[#6AB9F7] transition cursor-pointer"
                          title="Descargar archivo"
                        >
                          <svg
                            className="w-5 h-5"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                            />
                          </svg>
                        </a>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Fecha de creación */}
              {data.fechaCreacion && (
                <p className="text-sm text-gray-600 mt-2">
                  Enviado el: {new Date(data.fechaCreacion.seconds * 1000).toLocaleDateString('es-ES', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </p>
              )}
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
