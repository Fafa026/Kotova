const workers = [
  { id: "liisa", name: "Liisa Koskinen", initials: "LK", present: true },
  { id: "mikko", name: "Mikko Laine", initials: "ML", present: true },
  { id: "aisha", name: "Aisha Nurmi", initials: "AN", present: true },
  { id: "jani", name: "Jani Virtanen", initials: "JV", present: false }
];

const seedJobs = [
  { id: 1, date: "2026-11-29", name: "Aino Lehto — Esimerkkitie 12 A 4", time: "08:00", hours: 2, workerId: "liisa", status: "done", area: "68 m²", key: "Naapuri A, 2. kerroksen lokerikko", pets: "1 rauhallinen kissa", notes: "Avaimet aina paluutelineeseen." },
  { id: 2, date: "2026-11-29", name: "Matti Niemi — Koivukatu 8 B 12", time: "08:30", hours: 1.5, workerId: "mikko", status: "progress", area: "54 m²", key: "Porttikoodin alla avainkotelossa", pets: "Ei lemmikkejä", notes: "Portin demo-koodi 1234." },
  { id: 3, date: "2026-11-29", name: "Laura Mäkinen — Näytepolku 5 C 2", time: "13:30", hours: 3, workerId: "aisha", status: "todo", area: "92 m²", key: "Asiakas antaa oven vieressä", pets: "Pieni koira — sulje ovi huolellisesti", notes: "Lisäpuhdistus kylpyhuoneeseen." },
  { id: 4, date: "2026-11-29", name: "Olli Virtanen — Mallitie 21 As 7", time: "11:00", hours: 2.5, workerId: "jani", status: "todo", area: "76 m²", key: "Avain toimitetaan lounasmajan ovella", pets: "Kaksi marsua", notes: "Marsujen häkkia ei siirretä." },
  { id: 5, date: "2026-11-29", name: "Sanna Rautiainen — Kuvitteellinenkuja 3", time: "16:30", hours: 2, workerId: "liisa", status: "todo", area: "61 m²", key: "Ovikello 5; avain ojennetaan", pets: "Ei lemmikkejä", notes: "Älä siirrä olohuoneen kukkia." }
];

let jobs = loadJobs();
let activeFilter = "all";
let activeDate = "2026-11-29";

function loadJobs() {
  try {
    const saved = JSON.parse(localStorage.getItem("siivousvuoro-demo"));
    if (Array.isArray(saved)) {
      return saved.map(job => ({ date: "2026-11-29", ...job }));
    }
  } catch {}
  return structuredClone(seedJobs);
}

function saveJobs() {
  localStorage.setItem("siivousvuoro-demo", JSON.stringify(jobs));
}

function workerById(id) {
  return workers.find(worker => worker.id === id);
}

function statusText(status) {
  return { todo: "Odottava", progress: "Meneillään", done: "Valmis" }[status];
}

function render() {
  const search = document.querySelector("#searchInput").value.trim().toLowerCase();
  const filtered = jobs.filter(job => {
    const worker = workerById(job.workerId);
    const matchesDate = (job.date || "2026-11-29") === activeDate;
    const matchesFilter = activeFilter === "all" || job.status === activeFilter;
    const matchesSearch = !search ||
      job.name.toLowerCase().includes(search) ||
      worker.name.toLowerCase().includes(search);
    return matchesDate && matchesFilter && matchesSearch;
  }).sort((a, b) => a.time.localeCompare(b.time));

  const list = document.querySelector("#jobList");
  if (!filtered.length) {
    list.innerHTML = '<div class="empty">Ei näytettäviä kohteita.</div>';
  } else {
    list.innerHTML = filtered.map(job => {
      const worker = workerById(job.workerId);
      return `
        <article class="job-card">
          <time class="time">${job.time}</time>
          <div class="job-main">
            <strong>${escapeHtml(job.name)}</strong>
            <small>${job.hours} h • ${worker.present ? "Paikalla" : "Poissa"}</small>
          </div>
          <div class="worker">
            <span class="worker-avatar">${worker.initials}</span>
            <button class="worker-button" data-action="absence" data-worker="${worker.id}" title="Käsittele poissaolo">
              <span class="worker-name">${worker.name}</span>
            </button>
          </div>
          <span class="status ${job.status}">${statusText(job.status)}</span>
          <button class="info-button" data-action="info" data-id="${job.id}" title="Näytä kohteen lisätiedot">Info</button>
          <button class="card-menu" data-action="advance" data-id="${job.id}" title="Muuta tilaa" aria-label="Muuta kohteen tilaa">⋯</button>
        </article>`;
    }).join("");
  }
  updateSummary();
  updateBadges();
}

function updateSummary() {
  const dayJobs = jobs.filter(job => (job.date || "2026-11-29") === activeDate);
  document.querySelector("#jobCount").textContent = dayJobs.length;
  document.querySelector("#doneCount").textContent = dayJobs.filter(job => job.status === "done").length;
  document.querySelector("#hoursCount").textContent =
    `${dayJobs.reduce((sum, job) => sum + Number(job.hours), 0)} h`;
  document.querySelector("#workerCount").textContent = workers.filter(worker => worker.present).length;
}

function updateBadges() {
  const dayJobs = jobs.filter(job => (job.date || "2026-11-29") === activeDate);
  document.querySelector("#allBadge").textContent = dayJobs.length;
  document.querySelector("#todoBadge").textContent = dayJobs.filter(job => job.status === "todo").length;
  document.querySelector("#progressBadge").textContent = dayJobs.filter(job => job.status === "progress").length;
  document.querySelector("#doneBadge").textContent = dayJobs.filter(job => job.status === "done").length;
}

function escapeHtml(value) {
  const element = document.createElement("span");
  element.textContent = value;
  return element.innerHTML;
}

function showToast(message) {
  const toast = document.querySelector("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 2600);
}

function populateWorkerSelects() {
  const options = workers.map(worker => `<option value="${worker.id}">${worker.name}</option>`).join("");
  document.querySelector("#workerSelect").innerHTML = options;
  document.querySelector("#replacementSelect").innerHTML =
    workers.filter(worker => worker.present).map(worker => `<option value="${worker.id}">${worker.name}</option>`).join("");
}

function timeToMinutes(time) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

const demoTravelMinutes = [
  { addresses: ["Esimerkkitie", "Koivukatu"], minutes: 25 },
  { addresses: ["Esimerkkitie", "Näytepolku"], minutes: 35 },
  { addresses: ["Esimerkkitie", "Mallitie"], minutes: 20 },
  { addresses: ["Esimerkkitie", "Kuvitteellinenkuja"], minutes: 30 },
  { addresses: ["Koivukatu", "Näytepolku"], minutes: 30 },
  { addresses: ["Koivukatu", "Mallitie"], minutes: 40 },
  { addresses: ["Koivukatu", "Kuvitteellinenkuja"], minutes: 25 },
  { addresses: ["Näytepolku", "Mallitie"], minutes: 25 },
  { addresses: ["Näytepolku", "Kuvitteellinenkuja"], minutes: 35 },
  { addresses: ["Mallitie", "Kuvitteellinenkuja"], minutes: 20 }
];

function estimatedTravelMinutes(fromJob, toJob) {
  if (!fromJob || !toJob) return 30;
  const fromAddress = fromJob.name;
  const toAddress = toJob.name;
  const route = demoTravelMinutes.find(item =>
    item.addresses.every(address => fromAddress.includes(address) || toAddress.includes(address))
  );
  if (route) return route.minutes;
  if (fromAddress.includes(toAddress) || toAddress.includes(fromAddress)) return 10;
  return 30;
}

function canAssignWorker(workerId, candidate, excludedId = null, schedule = jobs) {
  const existing = schedule.filter(job =>
    job.workerId === workerId &&
    job.id !== excludedId &&
    (job.date || "2026-11-29") === candidate.date
  );
  if (existing.length >= 3) {
    return "Siivoojalla on jo kolme asuntoa, joten hänelle ei ole varattavissa neljättä.";
  }

  const candidateStart = timeToMinutes(candidate.time);
  const candidateEnd = candidateStart + Math.round(Number(candidate.hours) * 60);

  for (const job of existing) {
    const start = timeToMinutes(job.time);
    const end = start + Math.round(Number(job.hours) * 60);
    const candidateBeforeJob = candidateEnd <= start;
    const travelBuffer = candidateBeforeJob
      ? estimatedTravelMinutes(candidate, job)
      : estimatedTravelMinutes(job, candidate);
    const hasEnoughTime =
      candidateEnd + travelBuffer <= start ||
      end + travelBuffer <= candidateStart;
    if (!hasEnoughTime) {
      return `Aikavaraus ei riitä kohteen ${job.name} ja siirtymäpuskurin kanssa.`;
    }
  }
  return null;
}

document.querySelector("#addJobButton").addEventListener("click", () => {
  populateWorkerSelects();
  document.querySelector("#jobDate").value = activeDate;
  document.querySelector("#jobDialog").showModal();
});

document.querySelector("#jobForm").addEventListener("submit", event => {
  event.preventDefault();
  const form = event.currentTarget;
  if (!form.reportValidity()) return;
  const data = new FormData(form);
  const candidate = {
    id: Date.now(),
    date: data.get("date"),
    name: data.get("name").trim(),
    time: data.get("time"),
    hours: Number(data.get("hours")),
    workerId: data.get("worker"),
    status: "todo",
    area: data.get("area").trim() || "Ei ilmoitettu",
    key: data.get("key").trim() || "Ei ilmoitettu",
    pets: data.get("pets").trim() || "Ei tietoa",
    notes: data.get("notes").trim() || "Ei lisäohjeita"
  };
  const conflict = canAssignWorker(candidate.workerId, candidate);
  if (conflict) {
    showToast(conflict);
    return;
  }
  jobs.push(candidate);
  saveJobs();
  activeDate = candidate.date;
  document.querySelector("#datePicker").value = activeDate;
  render();
  form.closest("dialog").close();
  form.reset();
  showToast("Uusi kohde lisätty.");
});

document.querySelector("#jobList").addEventListener("click", event => {
  const actionButton = event.target.closest("[data-action]");
  if (!actionButton) return;
  if (actionButton.dataset.action === "advance") {
    const job = jobs.find(item => item.id === Number(actionButton.dataset.id));
    const next = { todo: "progress", progress: "done", done: "todo" };
    job.status = next[job.status];
    saveJobs();
    render();
    showToast(`${job.name}: ${statusText(job.status).toLowerCase()}.`);
  }
  if (actionButton.dataset.action === "absence") {
    openAbsence(actionButton.dataset.worker);
  }
  if (actionButton.dataset.action === "info") {
    openInfo(Number(actionButton.dataset.id));
  }
});

function openInfo(jobId) {
  const job = jobs.find(item => item.id === jobId);
  document.querySelector("#infoTitle").textContent = job.name;
  document.querySelector("#infoArea").textContent = job.area || "Ei ilmoitettu";
  document.querySelector("#infoKey").textContent = job.key || "Ei ilmoitettu";
  document.querySelector("#infoPets").textContent = job.pets || "Ei tietoa";
  document.querySelector("#infoNotes").textContent = job.notes || "Ei lisäohjeita";
  document.querySelector("#infoDialog").showModal();
}

function openAbsence(workerId) {
  const worker = workerById(workerId);
  const affected = jobs.filter(job =>
    job.workerId === workerId &&
    job.status !== "done" &&
    (job.date || "2026-11-29") === activeDate
  );
  const form = document.querySelector("#absenceForm");
  form.elements.workerId.value = workerId;
  document.querySelector("#absenceCopy").textContent =
    `${worker.name} on merkitty poissaolevaksi. Tarkistetaan, että varaajalle jää enintään kolme asuntoa sekä riittävä osoitteiden välinen siirtymäaika.`;
  populateWorkerSelects();
  [...document.querySelector("#replacementSelect").options].forEach(option => {
    if (option.value === workerId) {
      option.disabled = true;
      return;
    }
    let conflict = null;
    const plannedJobs = jobs
      .filter(job =>
        job.workerId === option.value &&
        (job.date || "2026-11-29") === activeDate
      )
      .map(job => ({ ...job }));
    for (const affectedJob of affected) {
      const candidate = { ...affectedJob, workerId: option.value };
      conflict = canAssignWorker(option.value, candidate, null, plannedJobs);
      if (!conflict) plannedJobs.push(candidate);
      if (conflict) break;
    }
    if (conflict) option.disabled = true;
  });
  document.querySelector("#absenceDialog").showModal();
}

document.querySelector("#absenceForm").addEventListener("submit", event => {
  event.preventDefault();
  const form = event.currentTarget;
  if (!form.reportValidity()) return;
  const data = new FormData(form);
  const absentId = data.get("workerId");
  const replacementId = data.get("replacement");
  const absent = workerById(absentId);
  const replacement = workerById(replacementId);
  const affected = jobs.filter(job =>
    job.workerId === absentId &&
    job.status !== "done" &&
    (job.date || "2026-11-29") === activeDate
  );
  const plannedJobs = jobs
    .filter(job =>
      job.workerId === replacementId &&
      (job.date || "2026-11-29") === activeDate
    )
    .map(job => ({ ...job }));
  for (const affectedJob of affected) {
    const candidate = { ...affectedJob, workerId: replacementId };
    const conflict = canAssignWorker(replacementId, candidate, null, plannedJobs);
    if (conflict) {
      showToast(conflict);
      return;
    }
    plannedJobs.push(candidate);
  }
  absent.present = false;
  let moved = 0;
  jobs.forEach(job => {
    if (
      job.workerId === absentId &&
      job.status !== "done" &&
      (job.date || "2026-11-29") === activeDate
    ) {
      job.workerId = replacementId;
      moved++;
    }
  });
  saveJobs();
  render();
  form.closest("dialog").close();
  showToast(`${moved} kohdetta siirretty tekijälle ${replacement.name}.`);
});

document.querySelectorAll("[data-close]").forEach(button => {
  button.addEventListener("click", () => document.querySelector(`#${button.dataset.close}`).close());
});

document.querySelectorAll(".tab").forEach(tab => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach(item => item.classList.remove("active"));
    tab.classList.add("active");
    activeFilter = tab.dataset.filter;
    render();
  });
});

document.querySelector("#searchInput").addEventListener("input", render);
function updateSelectedDate() {
  document.querySelector("#datePicker").value = activeDate;
  const date = new Date(`${activeDate}T12:00:00`);
  document.querySelector("#selectedDateLabel").textContent =
    date.toLocaleDateString("fi-FI", {
      weekday: "long",
      day: "numeric",
      month: "numeric",
      year: "numeric"
    });
}

document.querySelector("#datePicker").addEventListener("change", event => {
  if (!event.target.value) return;
  activeDate = event.target.value;
  updateSelectedDate();
  render();
});

document.querySelector("#resetButton").addEventListener("click", () => {
  localStorage.removeItem("siivousvuoro-demo");
  jobs = structuredClone(seedJobs);
  workers.forEach(worker => { worker.present = worker.id !== "jani"; });
  activeDate = "2026-11-29";
  updateSelectedDate();
  render();
  showToast("Esimerkkitiedot palautettu.");
});

const profileButton = document.querySelector("#profileButton");
const profileMenu = document.querySelector("#profileMenu");
profileButton.addEventListener("click", () => {
  const isOpen = !profileMenu.hidden;
  profileMenu.hidden = isOpen;
  profileButton.setAttribute("aria-expanded", String(!isOpen));
});
document.querySelector("#profileReset").addEventListener("click", () => {
  document.querySelector("#resetButton").click();
  profileMenu.hidden = true;
  profileButton.setAttribute("aria-expanded", "false");
});
document.addEventListener("click", event => {
  if (!event.target.closest(".profile")) {
    profileMenu.hidden = true;
    profileButton.setAttribute("aria-expanded", "false");
  }
});

populateWorkerSelects();
updateSelectedDate();
render();
