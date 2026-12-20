const STORAGE_KEY = "liberal_pwa_state_v5";

const DEFAULT_DATA = {
  cabinet: {
    name: "Cabinet Infirmier Saint-Michel",
    city: "Lyon",
    nurses: [
      { id: "idel-1", name: "Camille Laurent", role: "Titulaire", share: 100 },
      { id: "idel-2", name: "Thomas Bernard", role: "Associé", share: 100 },
      { id: "idel-3", name: "Léa Moreau", role: "Remplaçante", share: 85 }
    ]
  },
  visits: [
    {
      id: "v1",
      patientName: "Mme Jeanne Dupont",
      age: 82,
      address: "14 Rue Victor Hugo, 69002 Lyon",
      accessCode: "Digicode 4521A • 2e étage droite",
      phone: "06 12 34 56 78",
      slot: "matin",
      time: "07:30",
      status: "todo",
      nurseId: "idel-1",
      acts: ["AMI 4", "IFD"],
      price: 15.10,
      priority: "high",
      allergies: ["Pénicilline"],
      alerts: "Insuline à heure fixe (07:30)",
      vitals: { ta: "135/82", fc: "74", temp: "36.7", glyc: "1.18" },
      transmissions: [
        { date: "18/12/2026 07:45", author: "Camille Laurent", text: "Glycémie à jeun 1.18 g/L. Injection réalisée cuisse gauche. RAS." }
      ]
    },
    {
      id: "v2",
      patientName: "M. Henri Martin",
      age: 74,
      address: "8 Avenue Jean Jaurès, 69007 Lyon",
      accessCode: "Boîte à clés 1948 • Porte bleue",
      phone: "06 23 45 67 89",
      slot: "matin",
      time: "08:15",
      status: "done",
      nurseId: "idel-1",
      acts: ["BSI B", "IFD"],
      price: 20.70,
      priority: "normal",
      allergies: [],
      alerts: "Ordonnance à renouveler dans 6 jours",
      vitals: { ta: "128/78", fc: "68", temp: "36.5", glyc: "" },
      transmissions: [
        { date: "19/12/2026 08:28", author: "Camille Laurent", text: "Toilette et aide à l'habillage effectuées. Bonne mobilité ce matin." }
      ]
    },
    {
      id: "v3",
      patientName: "Mme Claire Petit",
      age: 66,
      address: "22 Rue de la République, 69002 Lyon",
      accessCode: "Interphone PETIT • RDC",
      phone: "06 34 56 78 90",
      slot: "midi",
      time: "12:15",
      status: "todo",
      nurseId: "idel-2",
      acts: ["AMI 4 (Pansement lourd)", "MCI", "IFD"],
      price: 20.10,
      priority: "high",
      allergies: ["Iode"],
      alerts: "Pansement ulcère jambe droite — photo de suivi J+7",
      vitals: { ta: "140/85", fc: "76", temp: "36.9", glyc: "" },
      transmissions: [
        { date: "17/12/2026 12:30", author: "Thomas Bernard", text: "Berges propres, peu d'exsudat. Protocole hydrocellulaire maintenu." }
      ]
    },
    {
      id: "v4",
      patientName: "M. Robert Lefèvre",
      age: 79,
      address: "5 Cours Gambetta, 69003 Lyon",
      accessCode: "Digicode B209 • Ascenseur B",
      phone: "06 45 67 89 01",
      slot: "soir",
      time: "18:30",
      status: "todo",
      nurseId: "idel-3",
      acts: ["AMI 1.5", "AMI 1/2", "IFD"],
      price: 8.80,
      priority: "normal",
      allergies: ["Latex"],
      alerts: "Suivi anticoagulant (AVK)",
      vitals: { ta: "132/80", fc: "72", temp: "36.6", glyc: "1.05" },
      transmissions: [
        { date: "18/12/2026 18:45", author: "Léa Moreau", text: "Passage du soir RAS. Pilulier vérifié." }
      ]
    }
  ],
  rates: {
    keyLetters: { AMI: 3.15, AMX: 3.15, DI: 10.0 },
    bsiForfaits: { BSA: 13.0, BSB: 18.2, BSC: 28.7 },
    travel: { IFD: 2.75, IK_plaine: 0.35, IK_montagne: 0.5 },
    majorations: { dimanche_ferie: 8.5, nuit_20_23_5_8: 9.15, nuit_23_5: 18.3, mci: 5.0 }
  }
};

let state = {
  offline: false,
  syncQueue: 0,
  slotFilter: "all",
  cabinet: DEFAULT_DATA.cabinet,
  visits: [...DEFAULT_DATA.visits],
  rates: DEFAULT_DATA.rates,
  activeVisitId: null
};

function populateNurseSelect() {
  const select = document.getElementById("npNurse");
  if (!select) return;
  const nurses = (state.cabinet && state.cabinet.nurses && state.cabinet.nurses.length)
    ? state.cabinet.nurses
    : DEFAULT_DATA.cabinet.nurses;
  select.innerHTML = nurses.map((n) =>
    `<option value="${n.id}">${n.name} (${n.role})</option>`
  ).join("");
}

window.openNewPatientModal = function () {
  populateNurseSelect();
  const form = document.getElementById("newPatientForm");
  if (form) form.reset();
  const modal = document.getElementById("newPatientModal");
  if (modal) {
    modal.classList.add("open");
    modal.style.display = "flex";
  }
};

window.closeNewPatientModal = function () {
  const modal = document.getElementById("newPatientModal");
  if (modal) {
    modal.classList.remove("open");
    modal.style.display = "none";
  }
};

async function init() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      state = { ...state, ...parsed };
    } else {
      await loadDefaults();
    }
  } catch (e) {
    await loadDefaults();
  }
  bindEvents();
  renderAll();
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
}

async function loadDefaults() {
  try {
    const [pRes, rRes] = await Promise.all([
      fetch("./data/patients.json"),
      fetch("./data/ngap-rates.json")
    ]);
    if (!pRes.ok || !rRes.ok) throw new Error("HTTP error");
    const pData = await pRes.json();
    const rData = await rRes.json();
    state.cabinet = pData.cabinet;
    state.visits = pData.visits;
    state.rates = rData;
  } catch (err) {
    state.cabinet = JSON.parse(JSON.stringify(DEFAULT_DATA.cabinet));
    state.visits = JSON.parse(JSON.stringify(DEFAULT_DATA.visits));
    state.rates = JSON.parse(JSON.stringify(DEFAULT_DATA.rates));
  }
  saveState();
}

function saveState(enqueue = false) {
  if (enqueue && state.offline) state.syncQueue += 1;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {}
  updateStatusPill();
}

function updateStatusPill() {
  const pill = document.getElementById("offlineToggle");
  if (!pill) return;
  if (state.offline) {
    pill.textContent = `Hors ligne (${state.syncQueue} en attente)`;
    pill.classList.add("offline");
  } else {
    pill.textContent = "En ligne";
    pill.classList.remove("offline");
  }
}

function showToast(msg) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 2600);
}

function bindEvents() {
  const offlineBtn = document.getElementById("offlineToggle");
  if (offlineBtn) {
    offlineBtn.addEventListener("click", () => {
      state.offline = !state.offline;
      if (!state.offline && state.syncQueue > 0) {
        showToast(`${state.syncQueue} action(s) synchronisée(s) !`);
        state.syncQueue = 0;
      } else {
        showToast(state.offline ? "Mode hors ligne activé" : "Connexion rétablie");
      }
      saveState(false);
    });
  }

  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".nav-btn").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      const panel = document.getElementById(btn.dataset.tab);
      if (panel) panel.classList.add("active");
    });
  });

  document.querySelectorAll(".chip[data-slot]").forEach((chip) => {
    chip.addEventListener("click", () => {
      document.querySelectorAll(".chip[data-slot]").forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      state.slotFilter = chip.dataset.slot;
      renderVisits();
    });
  });

  const openNpBtn = document.getElementById("openNewPatientBtn");
  if (openNpBtn) openNpBtn.addEventListener("click", window.openNewPatientModal);

  const closeNpBtn = document.getElementById("closeNewPatientModal");
  if (closeNpBtn) closeNpBtn.addEventListener("click", window.closeNewPatientModal);

  const npForm = document.getElementById("newPatientForm");
  if (npForm) npForm.addEventListener("submit", createNewPatient);

  const closeDsiBtn = document.getElementById("closeDsiModal");
  if (closeDsiBtn) {
    closeDsiBtn.addEventListener("click", () => {
      const m = document.getElementById("dsiModal");
      if (m) { m.classList.remove("open"); m.style.display = "none"; }
    });
  }

  const saveTxBtn = document.getElementById("saveTxBtn");
  if (saveTxBtn) saveTxBtn.addEventListener("click", addTransmission);

  const voiceBtn = document.getElementById("voiceBtn");
  if (voiceBtn) voiceBtn.addEventListener("click", startVoiceDictation);

  ["act1Type", "act1Coeff", "act2Type", "act2Coeff", "travelIfd", "travelIk", "majSelect"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener("input", computeNgap);
      el.addEventListener("change", computeNgap);
    }
  });

  const addCalcBtn = document.getElementById("addCalcVisitBtn");
  if (addCalcBtn) addCalcBtn.addEventListener("click", addCalculatedVisit);

  const expCsvBtn = document.getElementById("exportCsvBtn");
  if (expCsvBtn) expCsvBtn.addEventListener("click", exportCSV);

  const expJsonBtn = document.getElementById("exportJsonBtn");
  if (expJsonBtn) expJsonBtn.addEventListener("click", exportJSON);

  const resetBtn = document.getElementById("resetDataBtn");
  if (resetBtn) {
    resetBtn.addEventListener("click", async () => {
      localStorage.removeItem(STORAGE_KEY);
      await loadDefaults();
      renderAll();
      showToast("Données de démo réinitialisées");
    });
  }
}

function createNewPatient(e) {
  e.preventDefault();
  const patientName = document.getElementById("npName").value.trim();
  const ageVal = document.getElementById("npAge").value;
  const age = ageVal ? Number(ageVal) : 0;
  const address = document.getElementById("npAddress").value.trim();
  const accessCode = document.getElementById("npAccess").value.trim();
  const phone = document.getElementById("npPhone").value.trim();
  const slot = document.getElementById("npSlot").value;
  const time = document.getElementById("npTime").value || "09:00";
  const nurseId = document.getElementById("npNurse").value || "idel-1";
  const priority = document.getElementById("npPriority").value;
  const actsRaw = document.getElementById("npActs").value.trim();
  const priceVal = document.getElementById("npPrice").value;
  const price = priceVal ? Number(priceVal) : 0;
  const allergiesRaw = document.getElementById("npAllergies").value.trim();
  const alerts = document.getElementById("npAlerts").value.trim();

  const vitals = {
    ta: document.getElementById("npTa").value.trim(),
    fc: document.getElementById("npFc").value.trim(),
    temp: document.getElementById("npTemp").value.trim(),
    glyc: document.getElementById("npGlyc").value.trim()
  };

  if (!patientName || !address) {
    showToast("Veuillez saisir le nom et l'adresse du patient.");
    return;
  }

  const acts = actsRaw ? actsRaw.split(",").map((a) => a.trim()).filter(Boolean) : ["IFD"];
  const allergies = allergiesRaw ? allergiesRaw.split(",").map((a) => a.trim()).filter(Boolean) : [];

  state.visits.push({
    id: "v" + Date.now(),
    patientName,
    age: age || "—",
    address,
    accessCode: accessCode || "Non renseigné",
    phone,
    slot,
    time,
    status: "todo",
    nurseId,
    acts,
    price: Number(price.toFixed(2)),
    priority,
    allergies,
    alerts,
    vitals,
    transmissions: []
  });

  saveState(true);
  renderAll();
  window.closeNewPatientModal();
  showToast(`Patient ${patientName} ajouté à la tournée`);
}

function renderAll() {
  updateStatusPill();
  populateNurseSelect();
  renderKPIs();
  renderVisits();
  computeNgap();
  renderCabinet();
}

function renderKPIs() {
  const total = state.visits.length;
  const done = state.visits.filter((v) => v.status === "done").length;
  const ca = state.visits.reduce((sum, v) => sum + Number(v.price || 0), 0);
  document.getElementById("kpiTotal").textContent = `${done}/${total}`;
  document.getElementById("kpiTodo").textContent = total - done;
  document.getElementById("kpiCa").textContent = `${ca.toFixed(2)} €`;
}

function renderVisits() {
  const list = document.getElementById("visitList");
  if (!list) return;
  const filtered = state.visits
    .filter((v) => state.slotFilter === "all" || v.slot === state.slotFilter)
    .sort((a, b) => a.time.localeCompare(b.time));

  if (!filtered.length) {
    list.innerHTML = `<div class="card">Aucun passage sur ce créneau.</div>`;
    return;
  }

  const nurseMap = Object.fromEntries((state.cabinet.nurses || []).map((n) => [n.id, n.name]));

  list.innerHTML = filtered.map((v) => {
    const actsBadges = (v.acts || []).map((a) => `<span class="badge badge-act">${a}</span>`).join("");
    const alertBadge = v.alerts ? `<span class="badge badge-alert">${v.alerts}</span>` : "";
    const statusBadge = v.status === "done" ? `<span class="badge badge-done">Fait</span>` : "";
    const allergyBadge = (v.allergies || []).length
      ? `<span class="badge badge-danger">Allergie : ${v.allergies.join(", ")}</span>`
      : "";
    const nurseName = nurseMap[v.nurseId] || "Non assigné";
    return `
      <div class="visit-card ${v.status === "done" ? "done" : v.priority === "high" ? "high" : ""}">
        <div class="visit-top">
          <div>
            <div class="visit-time">${v.time} • ${v.slot.toUpperCase()} • ${nurseName}</div>
            <div class="visit-name">${v.patientName} <span style="font-weight:400;font-size:0.85rem;color:var(--muted);">(${v.age} ans)</span></div>
          </div>
          <div style="text-align:right;font-weight:700;color:var(--primary);">${Number(v.price || 0).toFixed(2)} €</div>
        </div>
        <div class="visit-meta">${v.address}<br>${v.accessCode || ""}</div>
        <div>${statusBadge}${actsBadges}${allergyBadge}${alertBadge}</div>
        <div class="visit-actions">
          <button class="btn ${v.status === "done" ? "btn-secondary" : "btn-success"}" onclick="toggleDone('${v.id}')">
            ${v.status === "done" ? "Marquer à faire" : "Valider le soin"}
          </button>
          <button class="btn btn-primary" onclick="openDsi('${v.id}')">Dossier / DSI</button>
          <a class="btn btn-outline" href="https://maps.google.com/?q=${encodeURIComponent(v.address)}" target="_blank" rel="noopener">GPS</a>
          <a class="btn btn-outline" href="tel:${(v.phone || "").replace(/\s/g, "")}">Appeler</a>
        </div>
      </div>
    `;
  }).join("");
}

window.toggleDone = function (id) {
  const visit = state.visits.find((v) => v.id === id);
  if (!visit) return;
  visit.status = visit.status === "done" ? "todo" : "done";
  saveState(true);
  renderAll();
  showToast(visit.status === "done" ? "Passage validé" : "Passage repassé à faire");
};

window.openDsi = function (id) {
  const v = state.visits.find((x) => x.id === id);
  if (!v) return;
  state.activeVisitId = id;
  document.getElementById("dsiTitle").textContent = v.patientName;
  document.getElementById("dsiInfo").innerHTML = `
    <p><strong>Adresse :</strong> ${v.address}</p>
    <p><strong>Accès :</strong> ${v.accessCode || "—"}</p>
    <p><strong>Téléphone :</strong> ${v.phone || "—"}</p>
    <p><strong>Constantes :</strong> TA ${v.vitals?.ta || "—"} | FC ${v.vitals?.fc || "—"} | T° ${v.vitals?.temp || "—"}°C | Glyc. ${v.vitals?.glyc || "—"} g/L</p>
    <p><strong>Allergies :</strong> ${(v.allergies || []).length ? v.allergies.join(", ") : "Aucune connue"}</p>
  `;
  renderTransmissions(v);
  const m = document.getElementById("dsiModal");
  if (m) { m.classList.add("open"); m.style.display = "flex"; }
};

function renderTransmissions(v) {
  const container = document.getElementById("dsiTransmissions");
  if (!v.transmissions || !v.transmissions.length) {
    container.innerHTML = `<p style="color:var(--muted);font-size:0.85rem;">Aucune transmission enregistrée.</p>`;
    return;
  }
  container.innerHTML = v.transmissions.map((t) => `
    <div class="tx-item">
      <strong>${t.date} — ${t.author}</strong><br>${t.text}
    </div>
  `).join("");
}

function addTransmission() {
  const input = document.getElementById("txInput");
  const text = input.value.trim();
  if (!text) return;
  const v = state.visits.find((x) => x.id === state.activeVisitId);
  if (!v) return;
  const now = new Date();
  const stamp = now.toLocaleDateString("fr-FR") + " " + now.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  v.transmissions = v.transmissions || [];
  v.transmissions.unshift({ date: stamp, author: "Camille Laurent", text });
  input.value = "";
  saveState(true);
  renderTransmissions(v);
  showToast("Transmission ajoutée");
}

function startVoiceDictation() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    showToast("Dictée vocale non supportée sur ce navigateur.");
    return;
  }
  const recog = new SpeechRecognition();
  recog.lang = "fr-FR";
  recog.start();
  showToast("Parlez maintenant…");
  recog.onresult = (e) => {
    const transcript = e.results[0][0].transcript;
    const input = document.getElementById("txInput");
    input.value = (input.value ? input.value + " " : "") + transcript;
  };
}

function computeNgap() {
  const r = state.rates;
  const act1Type = document.getElementById("act1Type").value;
  const act1Coeff = Number(document.getElementById("act1Coeff").value || 0);
  const act2Type = document.getElementById("act2Type").value;
  const act2Coeff = Number(document.getElementById("act2Coeff").value || 0);
  const ifd = document.getElementById("travelIfd").checked ? r.travel.IFD : 0;
  const ikCount = Number(document.getElementById("travelIk").value || 0);
  const majKey = document.getElementById("majSelect").value;

  const base1 = r.bsiForfaits[act1Type] ?? ((r.keyLetters[act1Type] || 0) * act1Coeff);
  const base2Raw = act2Type === "none" ? 0 : (r.keyLetters[act2Type] || 0) * act2Coeff;
  const base2 = base2Raw * 0.5;
  const ikTotal = ikCount * r.travel.IK_plaine;
  const maj = majKey === "none" ? 0 : (r.majorations[majKey] || 0);

  const total = base1 + base2 + ifd + ikTotal + maj;
  document.getElementById("calcTotal").textContent = `${total.toFixed(2)} €`;
  document.getElementById("calcBreakdown").textContent =
    `Acte 1 (100%) : ${base1.toFixed(2)} € • Acte 2 (50%) : ${base2.toFixed(2)} € • IFD/IK : ${(ifd + ikTotal).toFixed(2)} € • Majoration : ${maj.toFixed(2)} €`;
  return total;
}

function addCalculatedVisit() {
  const name = document.getElementById("calcPatient").value.trim() || "Nouveau Patient";
  const address = document.getElementById("calcAddress").value.trim() || "Adresse à préciser";
  const slot = document.getElementById("calcSlot").value;
  const time = document.getElementById("calcTime").value || "10:00";
  const act1Type = document.getElementById("act1Type").value;
  const act1Coeff = document.getElementById("act1Coeff").value;
  const price = computeNgap();

  const label = state.rates.bsiForfaits[act1Type] ? act1Type : `${act1Type} ${act1Coeff}`;
  state.visits.push({
    id: "v" + Date.now(),
    patientName: name,
    age: 75,
    address,
    accessCode: "À compléter",
    phone: "",
    slot,
    time,
    status: "todo",
    nurseId: "idel-1",
    acts: [label, "IFD"],
    price: Number(price.toFixed(2)),
    priority: "normal",
    allergies: [],
    alerts: "",
    vitals: { ta: "", fc: "", temp: "", glyc: "" },
    transmissions: []
  });
  saveState(true);
  renderAll();
  showToast("Passage ajouté à la tournée");
  document.querySelector('.nav-btn[data-tab="tabTour"]').click();
}

function renderCabinet() {
  const tbody = document.getElementById("cabinetTableBody");
  if (!tbody) return;
  const rows = state.cabinet.nurses.map((n) => {
    const visits = state.visits.filter((v) => v.nurseId === n.id);
    const ca = visits.reduce((s, v) => s + Number(v.price || 0), 0);
    return `
      <tr>
        <td><strong>${n.name}</strong><br><span style="font-size:0.75rem;color:var(--muted);">${n.role}</span></td>
        <td>${visits.length}</td>
        <td>${ca.toFixed(2)} €</td>
        <td>${n.share}%</td>
      </tr>
    `;
  }).join("");
  tbody.innerHTML = rows;
}

function downloadFile(filename, content, type) {
  const blob = new Blob([content], { type });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

function exportCSV() {
  const header = "Heure,Creneau,Patient,Adresse,Actes,Statut,Montant_EUR\n";
  const rows = state.visits.map((v) =>
    `"${v.time}","${v.slot}","${v.patientName}","${v.address}","${(v.acts || []).join(" + ")}","${v.status}",${Number(v.price || 0).toFixed(2)}`
  ).join("\n");
  downloadFile("liberal-tournee.csv", header + rows, "text/csv;charset=utf-8");
  showToast("Export CSV téléchargé");
}

function exportJSON() {
  downloadFile("liberal-tournee.json", JSON.stringify(state.visits, null, 2), "application/json");
  showToast("Export JSON téléchargé");
}

document.addEventListener("DOMContentLoaded", init);
