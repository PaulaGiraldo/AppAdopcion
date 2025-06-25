'use client';

import ImageCarousel from '@/app/components/ImageCarousel.jsx';


const DEFAULT_PHOTO = '/imagen.png';

const PerroDetalle = ({ perro }) => {
  if (!perro) return <p className="text-center text-red-500">No se encontró la información del perro.</p>;

  const rasgosPersonalidad = [
    { name: 'reactividad', label: 'Reactivo' },
    { name: 'miedosidad', label: 'Miedoso' },
    { name: 'actividad', label: 'Activo' },
    { name: 'sociabilidad', label: 'Sociable' },
    { name: 'entrenabilidad', label: 'Entrenable' },
    { name: 'sumision', label: 'Sumiso' },
    { name: 'agresividad', label: 'Agresivo' },
  ];

  const camposCompatibilidad = [
    { name: 'ninos', label: 'Niños' },
    { name: 'adultos', label: 'Adultos' },
    { name: 'otrosPerros', label: 'Otros perros' },
    { name: 'otrosAnimales', label: 'Otros animales' },
  ];

  return (
    <div className="px-4 w-full max-w-5xl mx-auto py-10 space-y-8">
      <h1 className="text-3xl font-bold text-[#2B2A55] text-center">{perro.nombre}</h1>

      <ImageCarousel images={perro.imagenes?.length > 0 ? perro.imagenes : [DEFAULT_PHOTO]} />

      <div className="grid md:grid-cols-2 gap-8">
        <div className="space-y-4">
          <p><strong>Sexo:</strong> {perro.sexo}</p>
          <p><strong>Tamaño:</strong> {perro.tamano}</p>
          <p><strong>Nacimiento:</strong> {new Date(perro.nacimiento).toLocaleDateString()}</p>
          <p><strong>Condición médica:</strong> {perro.condicion}</p>
          <p><strong>Descripción condición:</strong> {perro.descripcionCondicion}</p>
        </div>
        <div>
          <p className="text-sm font-medium text-[#2B2A55] mb-2">Mi historia</p>
          <div className="border border-[#FFE68E] rounded-lg p-4 text-sm text-[#2B2A55] bg-[#FFFDF5]">
            {perro.historia || 'Sin historia disponible.'}
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        <div>
          <h3 className="text-lg font-semibold text-[#2B2A55] mb-4">Personalidad</h3>
          <div className="space-y-2">
            {rasgosPersonalidad.map(({ name, label }) => (
              <div key={name} className="flex justify-between text-sm">
                <span>{label}</span>
                <span>{perro.personalidad?.[name] || 0}/5</span>
              </div>
            ))}
          </div>
        </div>
        <div>
          <h3 className="text-lg font-semibold text-[#2B2A55] mb-4">Bueno con</h3>
          <div className="space-y-2">
            {camposCompatibilidad.map(({ name, label }) => (
              <div key={name} className="flex justify-between text-sm">
                <span>{label}</span>
                <span>{perro.compatibilidad?.[name] || 0}/5</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PerroDetalle;
