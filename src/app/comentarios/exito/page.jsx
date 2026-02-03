import { redirect } from 'next/navigation';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';

export default async function Page({ searchParams }) {
  const params = await searchParams;
  const raw = params?.radicado;
  const radicado = Array.isArray(raw) ? raw[0] : raw;

  if (!radicado) {
    redirect('/comentarios/nuevo');
  }

  const ref = doc(db, 'comentarios', radicado);
  const snap = await getDoc(ref);

  if (!snap.exists()) {
    redirect('/comentarios/nuevo');
  }

  return (
    <main className="max-w-4xl mx-auto px-4 md:px-6 py-8">
      <h1 className="text-center text-[#DD944A] font-extrabold mb-4">Enviado</h1>

      <section className="rounded-[28px] p-6 md:p-10 bg-[url('/bluehair2.svg')] bg-cover bg-center text-white shadow">
        <p className="text-base md:text-lg leading-relaxed max-w-3xl">
          Muchas gracias por tus comentarios o sugerencias, nuestro equipo los va a revisar
          y se te enviará la respuesta mediante correo electrónico.
        </p>

        <div className="mt-8">
          <p className="text-center text-lg md:text-xl">Número de radicado:</p>
          <p className="text-center text-4xl md:text-5xl font-extrabold mt-2 text-[#FFE68E]">
            {radicado ? `#${radicado}` : '—'}
          </p>
        </div>

        <div className="mt-10 flex flex-col md:flex-row gap-4 justify-center">
          <a
            href="/comentarios#respuestas"
            className="inline-block text-center rounded-full bg-[#6AB9F7] text-[#2B2A55] px-6 py-3 font-semibold hover:bg-[#B6D8FF] transition"
          >
            Tiempos de respuesta
          </a>
          <a
            href="/comentarios#aviso"
            className="inline-block text-center rounded-full bg-[#6AB9F7] text-[#2B2A55] px-6 py-3 font-semibold hover:bg-[#B6D8FF] transition"
          >
            Aviso de alcance
          </a>
          <a
            href="/comentarios/nuevo"
            className="inline-block text-center rounded-full bg-[#FFE68E] text-[#2B2A55] px-6 py-3 font-semibold hover:bg-[#f7d86a] transition"
          >
            Diligenciar otro
          </a>
        </div>
      </section>
    </main>
  );
}
