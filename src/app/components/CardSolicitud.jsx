import Image from 'next/image';

export default function CardSolicitud({
  nombreFundacion,
  fecha,
  fotoUrl,
  fondo = '#E9E7EC',
  onVerMas,
  onAprobar,
}) {
  return (
    <div
      className="flex items-center justify-between w-full rounded-xl px-4 py-3 shadow-sm"
      style={{ backgroundColor: fondo }}
    >
      {/* Foto */}
      <div className="flex items-center gap-4">
        <div className="w-16 h-16 rounded-xl overflow-hidden">
          <Image
            src={fotoUrl}
            alt="Foto fundación"
            width={64}
            height={64}
            className="w-full h-full object-cover"
          />
        </div>

        {/* Nombre fundación */}
        <p className="text-[#2B2A55] font-semibold text-sm md:text-base">
          {nombreFundacion}
        </p>
      </div>

      {/* Fecha */}
      <p className="text-sm md:text-base font-semibold text-black">
        Fecha: {fecha}
      </p>

      {/* Botones */}
      <div className="flex gap-2">
        <button
          onClick={onVerMas}
          className="bg-[#6AB9F7] hover:bg-[#2B2A55] text-[#2B2A55] hover:text-white px-4 py-2 text-sm rounded-full transition cursor-pointer"
        >
          Ver más
        </button>

        {onAprobar && (
          <button
            onClick={onAprobar}
            className="bg-[#6AB9F7] hover:bg-[#2B2A55] text-[#2B2A55] hover:text-white px-4 py-2 text-sm rounded-full transition cursor-pointer"
          >
            Aprobar
          </button>
        )}
      </div>
    </div>
  );
}
