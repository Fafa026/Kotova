import { useRef } from 'react'
import type { Location, Shift } from '../domain/types'
import { useModalDialog } from '../hooks/useModalDialog'

interface OpenShiftLocationDialogProps {
  location: Location
  shift?: Shift
  onClose: () => void
  onRemove?: () => void
}

function contractTypeLabel(contractType: Location['contractType']) {
  switch (contractType) {
    case 'joka_toinen_viikko':
      return 'Joka toinen viikko'
    case 'kuukausittain':
      return 'Kerran kuukaudessa'
    case 'kertatyö':
      return 'Kertakäynti'
    default:
      return 'Joka viikko'
  }
}

function languageLabel(language: Location['language']) {
  switch (language) {
    case 'sv':
      return 'Ruotsi'
    case 'en':
      return 'Englanti'
    default:
      return 'Suomi'
  }
}

function skillLabel(skill: Location['requiredSkill']) {
  switch (skill) {
    case 'ikkunanpesu':
      return 'Ikkunanpesu'
    case 'lattiahoito':
      return 'Lattiahoito'
    case 'rakennussiivous':
      return 'Rakennussiivous'
    case 'hygieniasiivous':
      return 'Hygieniasiivous'
    default:
      return 'Perussiivous'
  }
}

export function OpenShiftLocationDialog({ location, shift, onClose, onRemove }: OpenShiftLocationDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  useModalDialog(true, dialogRef)

  return (
    <dialog
      ref={dialogRef}
      className="fixed inset-y-0 right-0 z-50 m-0 h-full max-h-full w-[min(460px,100vw)] border-0 p-0 shadow-2xl"
      aria-labelledby="open-location-heading"
      onCancel={event => { event.preventDefault(); onClose() }}
    >
      <div className="h-full overflow-y-auto p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-black uppercase tracking-wide text-slate-500">{shift ? 'Avoin siivouskäynti' : 'Asiakastiedot'}</p>
            <h2 id="open-location-heading" className="mt-1 text-xl font-black">{location.customerName ?? location.name}</h2>
          </div>
          <button type="button" onClick={onClose} className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-slate-100 text-lg" aria-label="Sulje asiakkaan tiedot">×</button>
        </div>

        {shift && (
          <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 text-sm">
            <div><span className="text-xs text-slate-500">Käyntiaika</span><strong className="mt-1 block">{shift.start}–{shift.end}</strong></div>
            <div><span className="text-xs text-slate-500">Kesto</span><strong className="mt-1 block">{location.duration ?? 3} tuntia</strong></div>
          </div>
        )}

        <dl className="mt-5 space-y-4 text-sm">
          <div>
            <dt className="text-xs font-black uppercase tracking-wide text-slate-500">Siivouskohteen osoite</dt>
            <dd className="mt-1 font-bold">{location.address}</dd>
            <dd className="text-slate-600">{location.postalCode} {location.regionName} · {location.municipality}</dd>
          </div>
          <div>
            <dt className="text-xs font-black uppercase tracking-wide text-slate-500">Mitä siivotaan</dt>
            <dd className="mt-1 leading-6">{location.instructions ?? 'Tavallinen ylläpitosiivous.'}</dd>
          </div>
          <div>
            <dt className="text-xs font-black uppercase tracking-wide text-slate-500">Siivouksen tyyppi</dt>
            <dd className="mt-1 font-bold">{skillLabel(location.requiredSkill)}</dd>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div><dt className="text-xs font-black uppercase tracking-wide text-slate-500">Asiakaskäynti</dt><dd className="mt-1">{contractTypeLabel(location.contractType)}</dd></div>
            <div><dt className="text-xs font-black uppercase tracking-wide text-slate-500">Asiointikieli</dt><dd className="mt-1">{languageLabel(location.language)}</dd></div>
          </div>
          <div>
            <dt className="text-xs font-black uppercase tracking-wide text-slate-500">Sopimuksen kesto</dt>
            <dd className="mt-1">{location.contractTerm === 'vuoden_maaraaikainen' ? 'Vuoden määräaikainen sopimus' : 'Toistaiseksi voimassa oleva sopimus'}</dd>
          </div>
          <div>
            <dt className="text-xs font-black uppercase tracking-wide text-slate-500">Lemmikit</dt>
            <dd className="mt-1 leading-6">{location.petInfo ?? 'Ei lemmikkejä.'}</dd>
          </div>
          <div>
            <dt className="text-xs font-black uppercase tracking-wide text-slate-500">Avain ja sisäänpääsy</dt>
            <dd className="mt-1 leading-6">{location.accessInfo ?? 'Sisäänpääsystä ei ole lisätietoa.'}</dd>
          </div>
        </dl>
        {onRemove && (
          <div className="mt-7 border-t border-slate-200 pt-4">
            <p className="mb-3 text-xs leading-5 text-slate-500">Poistaminen poistaa asiakkaan kohteen ja siihen liittyvät tulevat ja aiemmat vuorot tästä demosta.</p>
            <button type="button" onClick={onRemove} className="rounded-lg border border-red-200 px-3 py-2 text-sm font-bold text-red-700 hover:bg-red-50">Poista asiakas</button>
          </div>
        )}
      </div>
    </dialog>
  )
}
