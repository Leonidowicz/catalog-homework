export default function ErrorMessage({ error }) {
  return (
    <div
      role="alert"
      className="flex min-h-screen flex-col items-center justify-center gap-6 bg-black px-6 text-center motion-safe:animate-fade-in"
    >
      <h2 className="toon-text max-w-3xl font-display text-4xl leading-tight text-portal sm:text-6xl">
        Ой! Портал до бази персонажів не відкрився.
      </h2>
      <p className="max-w-xl text-lg font-bold text-white/90 sm:text-xl">
        Схоже, хтось у сусідньому вимірі висмикнув шнур із розетки. Ми вже відправили туди
        найхоробрішого стажера з подовжувачем.
      </p>
      <p className="font-mono text-xs text-white/40">
        Технічні деталі: {error?.message || String(error)}
      </p>
    </div>
  )
}
