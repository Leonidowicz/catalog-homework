import { residentsGenitive } from '../format.js'

export default function NothingFound({ query, total }) {
  const everyone = Number.isFinite(total) ? `усіх ${total} ${residentsGenitive(total)}` : 'усіх мешканців'

  return (
    <section
      role="status"
      className="mx-auto max-w-2xl rounded-3xl border-4 border-ink bg-white p-8 text-center shadow-toon motion-safe:animate-fade-in-up dark:bg-tea dark:text-cream"
    >
      <h2 className="toon-text font-display text-4xl leading-tight text-sun sm:text-5xl">
        Порожньо в усіх вимірах!
      </h2>
      <p className="mt-4 text-lg font-bold">
        Ми обшукали {everyone} мультивсесвіту, зазирнули під кожен диван і в кожну шухляду з шкарпетками, але
        «{query}» ніде не прописаний. Можливо, він вийшов по хліб у паралельний всесвіт і досі стоїть у черзі.
      </p>
    </section>
  )
}
