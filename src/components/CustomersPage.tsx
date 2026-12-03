import type { Location, Worker } from '../domain/types'

interface CustomersPageProps {
  locations: readonly Location[]
  rows: readonly Location[]
  workers: readonly Worker[]
  selectedArea: string
  areaNames: readonly string[]
  page: number
  onAreaChange: (area: string) => void
  onPageChange: (page: number) => void
  onOpenDetails: (location: Location) => void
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

export function CustomersPage({
  locations,
  rows,
  workers,
  selectedArea,
  areaNames,
  page,
  onAreaChange,
  onPageChange,
  onOpenDetails,
}: CustomersPageProps) {
  const visibleRows = rows.slice((page - 1) * 20, page * 20)

  return (
    <main className="ml-[216px] mt-[72px] p-6">
      <div className="flex items-end justify-between">
        <div><p className="text-xs font-black uppercase text-slate-500">Asiakaskanta</p><h1 className="mt-1 text-2xl font-black">Kohteet ({locations.length})</h1><p className="mt-1 text-sm text-slate-500">{locations.length} asiakasta · {locations.length} kohdetta</p></div>
        <select aria-label="Kohteiden alue" className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm" value={selectedArea} onChange={event => onAreaChange(event.target.value)}>{areaNames.map(area => <option key={area}>{area}</option>)}</select>
      </div>
      <div className="mt-5 overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full min-w-[1180px] text-sm">
          <thead className="bg-slate-50 text-left"><tr>{['Asiakas', 'Osoite', 'Vakiosiivooja', 'Kesto', 'Tyyppi', 'Kieli', 'Lemmikki', 'Avain', 'Työohje'].map(label => <th key={label} className="border-b px-3 py-3">{label}</th>)}</tr></thead>
          <tbody>{visibleRows.map(location => (
            <tr key={location.id} className="border-b last:border-0">
              <td className="px-3 py-3 font-bold"><button type="button" onClick={() => onOpenDetails(location)} className="text-left underline decoration-slate-300 underline-offset-2 hover:text-blue-700">{location.customerName ?? location.name}</button></td>
              <td className="px-3 py-3">{location.address}, {location.postalCode}</td>
              <td className="px-3 py-3">{workers.find(worker => worker.id === location.regularWorkerId)?.name ?? 'Määrittämättä'}</td>
              <td className="px-3 py-3">{location.duration ?? 3} h</td>
              <td className="px-3 py-3">{contractTypeLabel(location.contractType)}</td>
              <td className="px-3 py-3">{languageLabel(location.language)}</td>
              <td className="px-3 py-3">{location.petInfo ?? 'Ei lemmikkejä'}</td>
              <td className="px-3 py-3">{location.accessInfo ?? 'Ei tietoa'}</td>
              <td className="max-w-[280px] px-3 py-3">{location.instructions ?? 'Vakiosiivous.'}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
      <div className="mt-4 flex justify-end gap-2">
        <button disabled={page === 1} onClick={() => onPageChange(page - 1)} className="rounded border px-3 py-2 text-sm disabled:opacity-40">Edellinen</button>
        <span className="px-3 py-2 text-sm">Sivu {page}</span>
        <button disabled={page * 20 >= rows.length} onClick={() => onPageChange(page + 1)} className="rounded border px-3 py-2 text-sm disabled:opacity-40">Seuraava</button>
      </div>
    </main>
  )
}
