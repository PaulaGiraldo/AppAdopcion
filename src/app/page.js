import Image from "next/image";
import Link from "next/link";

export default function Home() {
  return (
    <section className="relative min-h-[calc(100dvh)] -mt-20 bg-[url('/bluespots.svg')] bg-cover bg-center">
      <div className="mx-auto max-w-6xl px-4 py-10 pt-30 grid gap-8 items-center text-white md:[grid-template-columns:1.1fr_0.9fr]">
        {/* Columna izquierda: logo grande + copy + CTA */}
        <div className="max-w-md">
          <Image
            src="/yellowlogo.svg"
            alt="hachiko"
            width={340}
            height={120}
            priority
            className="w-[260px] md:w-[340px] h-auto"
          />

          <p className="mt-6 text-sm md:text-base text-white/90">
            Hay un peludito esperando por ti. <br />
            Explora, adopta, y cambia su mundo para siempre
          </p>

          <Link
            href="/home/adoptar"
            className="mt-6 inline-block rounded-[999px] bg-[#DD944A] text-[#2B2A55]
                       font-semibold px-8 py-3 hover:bg-[#c57f37] transition"
          >
            Adoptar
          </Link>
        </div>

        {/* Columna derecha*/}
        <div className="relative select-none pointer-events-none">
          <Image
            src="ko1.svg"   
            alt="Ilustración KO"
            width={700}
            height={520}
            priority
            className="w-full h-auto opacity-90"
          />
        </div>
      </div>

      {/* Enlace Manual de Usuario */}
      <Link
        href="https://hachiko-1.gitbook.io/hachiko-docs/"
        className="fixed bottom-6 left-6 text-white text-sm underline hover:text-[#FFE68E] transition z-10"
      >
        Manual de usuario
      </Link>
    </section>
  );
}
