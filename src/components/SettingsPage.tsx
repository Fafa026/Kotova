import { ScoreBreakdown } from './ScoreBreakdown'
import type { ReplacementScoreBreakdown } from '../domain/replacementScoring'
import type { Location, ReplacementModel, Shift, Worker } from '../domain/types'

interface SettingsPageProps {
  models: ReplacementModel[]
  activeModelId: string
  activeModel: ReplacementModel
  onChangeModel: (id: string) => void
  onUpdateModels: (models: ReplacementModel[]) => void
  onUpdateScoreWeight: (key: keyof ReplacementModel['weights'], value: number) => void
  openInfoId: string | null
  onToggleInfo: (id: string) => void
  previewShift: Shift
  previewLocation: Location | undefined
  previewCandidates: { worker: Worker; score: ReplacementScoreBreakdown }[]
}

function InfoHint({ id, label, text, open, onToggle }: {
  id: string
  label: string
  text: string
  open: boolean
  onToggle: (id: string) => void
}) {
  return (
    <span id={`info-${id}`} className="relative inline-block align-middle">
      <button
        type="button"
        aria-label={`${label}: lisätietoja`}
        aria-expanded={open}
        onClick={() => onToggle(id)}
        className="grid h-5 w-5 place-items-center rounded-full border border-slate-400 text-[11px] font-black text-slate-600 hover:bg-slate-100"
      >
        i
      </button>
      {open && (
        <span role="note" className="absolute left-0 top-7 z-20 w-64 rounded-lg border border-slate-200 bg-white p-3 text-xs font-normal leading-5 text-slate-700 shadow-lg">
          {text}
        </span>
      )}
    </span>
  )
}

export function SettingsPage({
  models,
  activeModelId,
  activeModel,
  onChangeModel,
  onUpdateModels,
  onUpdateScoreWeight,
  openInfoId,
  onToggleInfo,
  previewShift,
  previewLocation,
  previewCandidates,
}: SettingsPageProps) {
  return (
    <main className="ml-[216px] mt-[72px] grid min-h-[calc(100vh-72px)] grid-cols-[1fr_420px] bg-slate-50">
      <section className="p-6">
        <p className="text-xs font-black uppercase text-slate-500">Sijaishaku</p><h1 className="mt-1 text-2xl font-black">Asetusmallit</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">Valitse malli. Enimmäissiirtymä rajaa liian kaukana olevat ehdokkaat pois. Kolme painotusta vaikuttaa sekä tämän esikatselun että työvuorolistan pistejärjestykseen. Muutokset eivät tallennu sivun uudelleenlatauksen jälkeen.</p>
        <div className="mt-5 grid grid-cols-2 gap-3">{models.map(model => <button key={model.id} type="button" onClick={() => onChangeModel(model.id)} className={`rounded-xl border p-4 text-left ${model.id === activeModelId ? 'border-blue-500 bg-blue-50' : 'border-slate-200 bg-white'}`}><strong>{model.name}</strong><p className="mt-1 text-xs text-slate-500">{model.description}</p></button>)}</div>
        <div className="mt-5 rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="font-black">Kovat rajat</h2>
          <div className="mt-4">
            <div className="flex items-center gap-2 text-sm font-bold">
              <label htmlFor="max-travel">Maksimisiirtymä</label>
              <InfoHint id="max-travel" label="Maksimisiirtymä" open={openInfoId === 'max-travel'} onToggle={onToggleInfo} text="Suurin sallittu arvioitu matka-aika työntekijän ja kohteen välillä. Pienempi arvo rajaa useampia ehdokkaita pois." />
              <span className="ml-auto">{activeModel.maxTravelMinutes} min</span>
            </div>
            <input id="max-travel" type="range" min="15" max="90" value={activeModel.maxTravelMinutes} onChange={event => onUpdateModels(models.map(model => model.id === activeModel.id ? { ...model, maxTravelMinutes: Number(event.target.value) } : model))} className="mt-2 w-full" />
            <div className="mt-1 flex justify-between text-xs text-slate-500"><span>15 min · tiukin</span><span>90 min · sallivin</span></div>
          </div>
          <div className="mt-6 flex items-center gap-2">
            <h2 className="font-black">Ehdokkaan pisteet</h2>
            <InfoHint id="score-weights" label="Ehdokkaan pisteet" open={openInfoId === 'score-weights'} onToggle={onToggleInfo} text="Painot vaikuttavat esikatselun pisteisiin. Suurempi paino tarkoittaa, että kyseinen asia vaikuttaa vertailuun enemmän." />
          </div>
          {([
            ['travel', 'Lyhyt siirtymä', 'Lyhyempi arvioitu matka tuo enemmän pisteitä.'],
            ['familiarity', 'Kohteen tuttuus', 'Kohteen tunteva työntekijä saa enemmän pisteitä.'],
            ['loadBalance', 'Päivän kuorma', 'Vähemmän vuoroja kyseisenä päivänä tuo enemmän pisteitä.'],
          ] as const).map(([key, label, description]) => (
            <div key={key} className="mt-4">
              <div className="flex items-center gap-2 text-sm font-bold">
                <label htmlFor={`weight-${key}`}>{label}</label>
                <InfoHint id={`weight-${key}`} label={label} open={openInfoId === `weight-${key}`} onToggle={onToggleInfo} text={`${description} Arvo 0 tarkoittaa, ettei tämä ominaisuus vaikuta pisteisiin. Arvo 10 tarkoittaa, että sillä on suurin vaikutus pisteisiin.`} />
                <span className="ml-auto">{activeModel.weights[key]}</span>
              </div>
              <input id={`weight-${key}`} type="range" min="0" max="10" step="0.5" value={activeModel.weights[key]} onChange={event => onUpdateScoreWeight(key, Number(event.target.value))} className="mt-2 w-full" />
              <div className="mt-1 flex justify-between text-xs text-slate-500"><span>0 · Ei vaikutusta</span><span>10 · Suurin vaikutus</span></div>
            </div>
          ))}
        </div>
      </section>
      <aside className="border-l border-slate-200 bg-white p-5">
        <h2 className="font-black">Reaaliaikainen esikatselu</h2>
        <p className="mt-1 text-xs text-slate-500">Esimerkkivuoro: {previewLocation?.customerName ?? previewLocation?.name} · {previewShift.start}–{previewShift.end}</p>
        <p className="mt-1 text-xs text-slate-500">Kelvolliset sijaiset, paras ensin</p>
        <ol aria-label="Kelvolliset sijaiset pistejärjestyksessä" className="mt-4 space-y-2">
          {previewCandidates.map(({ worker, score }) => (
            <li key={worker.id} className="rounded-lg border border-emerald-200 bg-emerald-50 p-3">
              <h3 className="mb-1 text-sm font-bold">{worker.name}</h3>
              <ScoreBreakdown score={score} />
            </li>
          ))}
        </ol>
        {previewCandidates.length === 0 && <p className="mt-4 text-sm text-slate-500">Tälle vuorolle ei ole kelvollisia sijaisia.</p>}
      </aside>
    </main>
  )
}
