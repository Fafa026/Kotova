import type { ReplacementScoreBreakdown } from '../domain/replacementScoring'

function formatPoints(points: number) {
  return points.toLocaleString('fi-FI', { maximumFractionDigits: 1 })
}

export function ScoreBreakdown({ score }: { score: ReplacementScoreBreakdown }) {
  const factors = [
    ['Lyhyt siirtymä', score.travel],
    ['Sijaisen rooli', score.role],
    ['Kohteen tuntemus', score.familiarity],
    ['Yhteinen kieli', score.language],
    ['Päivän kuorma', score.loadBalance],
  ] as const

  return (
    <div>
      <div className="flex items-center justify-between text-xs">
        <span>Kokonaispisteet</span>
        <strong>{formatPoints(score.total)}</strong>
      </div>
      <dl aria-label="Piste-erittely" className="mt-1 grid grid-cols-2 gap-x-2 text-[10px] leading-4 text-slate-600">
        {factors.map(([label, points]) => (
          <div key={label} className="flex justify-between gap-1">
            <dt>{label}</dt>
            <dd>{formatPoints(points)}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
