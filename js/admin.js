// admin.js - adminmodus, indexatie en engine-instellingen
const ADMIN_PASSWORD="admin123";
const ADMIN_STORE="v9_admin_settings";
let adminSettings = {
  ffShift: 42.20,

  weekdayShiftPct: {
    none:0,
    Vroege:2.60,
    Late:8.60,
    Nacht:25.60
  },

  saturdayShiftPct: {
    none:0,
    Vroege:26.60,
    Late:46.60,
    Nacht:73.80
  },

  sunFactor:2,

  indexFactor:1,

  currentIndexDate:"",

  indexHistory:[]
};

function loadAdminSettings(){const saved=localStorage.getItem(ADMIN_STORE);
                             if(!saved)return;
                             try{const p=JSON.parse(saved);
                                 adminSettings={...adminSettings,...p,weekdayShiftPct:{...adminSettings.weekdayShiftPct,...(p.weekdayShiftPct||{})},saturdayShiftPct:{...adminSettings.saturdayShiftPct,...(p.saturdayShiftPct||{})}}}catch{}}
function saveAdminSettings(){localStorage.setItem(ADMIN_STORE,JSON.stringify(adminSettings))}

function initAdmin() {
  loadAdminSettings();

  const toggle = document.getElementById("adminToggle");
  const adminBtn = document.querySelector(
    '.main-tab[data-page="admin"]'
  );

  if (!toggle || !adminBtn) return;

  // Admin standaard verborgen
  toggle.checked = false;
  adminBtn.style.display = "none";

  toggle.onchange = () => {

    if (toggle.checked) {

      const pwd = prompt("Admin wachtwoord:");

      if (pwd === ADMIN_PASSWORD) {

        adminBtn.style.display = "inline-block";

        if (typeof bindAdminInputs === "function") {
          bindAdminInputs();
        }

      } else {

        alert("Fout wachtwoord");
        toggle.checked = false;
        adminBtn.style.display = "none";

      }

    } else {

      adminBtn.style.display = "none";

      // Terug naar Payroll wanneer Admin actief was
      if (adminBtn.classList.contains("active")) {

        const payrollBtn = document.querySelector(
          '.main-tab[data-page="payroll"]'
        );

        if (payrollBtn) payrollBtn.click();
      }
    }
  };
}

function setAdminValue(id,value){const el=document.getElementById(id);

                                 if(el)el.value=String(value).replace('.',',')}
function bindAdminNumber(id,getter,setter){const el=document.getElementById(id);
                                  if(!el)return;setAdminValue(id,getter());
                                           el.oninput=e=>{setter(parseNum(e.target.value));
                                                          saveAdminSettings();
                                                          triggerRecalc()}}

function bindAdminInputs(){
  bindAdminNumber('adminIndexFactor',
                  ()=>adminSettings.indexFactor,
                  v=>adminSettings.indexFactor=v||1);bindAdminNumber('adminFfShift',
                                                                     ()=>adminSettings.ffShift,
                                                                     v=>adminSettings.ffShift=v||0);
  bindAdminNumber('adminWeekVroege',
                  ()=>adminSettings.weekdayShiftPct.Vroege,
                  v=>adminSettings.weekdayShiftPct.Vroege=v||0);
  bindAdminNumber('adminWeekLate',
                  ()=>adminSettings.weekdayShiftPct.Late,
                  v=>adminSettings.weekdayShiftPct.Late=v||0);
  bindAdminNumber('adminWeekNacht',()=>adminSettings.weekdayShiftPct.Nacht,
                  v=>adminSettings.weekdayShiftPct.Nacht=v||0);
  bindAdminNumber('adminSatVroege',()=>adminSettings.saturdayShiftPct.Vroege
                  ,v=>adminSettings.saturdayShiftPct.Vroege=v||0);
  bindAdminNumber('adminSatLate',
                  ()=>adminSettings.saturdayShiftPct.Late,
                  v=>adminSettings.saturdayShiftPct.Late=v||0);
  bindAdminNumber('adminSatNacht',
                  ()=>adminSettings.saturdayShiftPct.Nacht,
                  v=>adminSettings.saturdayShiftPct.Nacht=v||0);
  bindAdminNumber('adminSunFactor',
                  ()=>adminSettings.sunFactor,
                  v=>adminSettings.sunFactor=v||2);
  const reset=document.getElementById('adminResetBtn');
  if(reset){reset.onclick=()=>{localStorage.removeItem(ADMIN_STORE);
                               adminSettings={ffShift:42.20,weekdayShiftPct:{none:0,Vroege:2.60,Late:8.60,Nacht:25.60},saturdayShiftPct:{none:0,Vroege:26.60,Late:46.60,Nacht:73.80},sunFactor:2,indexFactor:1};
                               bindAdminInputs();
                               bindIndexationButtons();
                               triggerRecalc()}}}

function triggerRecalc(){if(typeof renderRows==='function')renderRows()}

// ======================================================
// INDEXATIE
// ======================================================

function saveIndexSnapshot(factor) {

  if (!adminSettings.indexHistory) {
    adminSettings.indexHistory = [];
  }

  const indexDate =
    document.getElementById("adminIndexDate")?.value || "";

  adminSettings.indexHistory.push({

    timestamp: new Date().toISOString(),

    effectiveDate: indexDate,

    factor,

    snapshot: {

      loonMatrix: structuredClone(loonBaremaMatrix),

      extraRates:
        typeof extraRates !== "undefined"
          ? structuredClone(extraRates)
          : null,

      smartHoursValues:
        structuredClone(
          adminSettings.smartHoursValues || {}
        )

    }

  });

  saveAdminSettings();
}

function simulateIndexation() {

  const input =
    document.getElementById("adminIndexFactor");
  
  // omzetting % naar getal voor berekening 1.94% --> 1.0194) //
  const percentage =
  parseNum(input?.value) || 0;

const factor =
  1 + (percentage / 100);

state.indexFactor = factor;
state.indexSimulationActive = true;

adminSettings.indexFactor = factor;

saveAdminSettings();

  if (typeof renderAdminLoonMatrix === "function") {
    renderAdminLoonMatrix();
  }
}

function applyIndexation() {

  const factor = state.indexFactor || 1;

  // snapshot nemen VOOR wijziging
  saveIndexSnapshot(factor);

  adminSettings.currentIndexDate =
  document.getElementById("adminIndexDate")?.value || "";

  Object.keys(loonBaremaMatrix).forEach(b => {

    const row = loonBaremaMatrix[b];

    Object.keys(row).forEach(cat => {
      row[cat] = row[cat] * factor;
    });

  });

  if (typeof extraRates !== "undefined") {

    Object.keys(extraRates).forEach(k => {
      extraRates[k] = extraRates[k] * factor;
    });

  }

  state.indexSimulationActive = false;
  state.indexFactor = 1;

  saveAdminSettings();
  renderIndexHistory();

  if (typeof renderCurrentIndexInfo === "function") {
  renderCurrentIndexInfo();
}

  if (typeof renderLoonMatrix === "function")
    renderLoonMatrix();

  if (typeof renderAdminLoonMatrix === "function")
    renderAdminLoonMatrix();

  triggerRecalc();
}
// SIMULATIE WISSEN

function resetIndexSimulation() {

  state.indexSimulationActive = false;
  state.indexFactor = 1;

  adminSettings.indexFactor = 1;

  const input =
    document.getElementById("adminIndexFactor");

  if (input) {
    input.value = "1";
  }

  saveAdminSettings();

  if (typeof renderAdminLoonMatrix === "function") {
    renderAdminLoonMatrix();
  }
}
function renderIndexHistory() {

  const container =
    document.getElementById("indexHistoryTable");

  if (!container) return;

  const history =
    adminSettings.indexHistory || [];

  if (!history.length) {

    container.innerHTML = `
      <p class="hint">
        Nog geen indexaties uitgevoerd.
      </p>
    `;

    return;
  }

  const rows =
    [...history]
      .reverse()
      .map(item => {

        const date =
          new Date(item.timestamp)
            .toLocaleString("nl-BE");

        return `
          <tr>
            <td>${date}</td>
            <td>${nfmt(item.factor,4)}</td>
            <td>
              ${Object.keys(
                item.snapshot?.loonMatrix || {}
              ).length}
              barema's
            </td>
          </tr>
        `;
      })
      .join("");

  container.innerHTML = `
    <table class="admin-history-table">
      <thead>
        <tr>
          <th>Datum</th>
          <th>Factor</th>
          <th>Snapshot</th>
        </tr>
      </thead>

      <tbody>
        ${rows}
      </tbody>

    </table>
  `;
}

// ======================================================
// ADMIN · UREN PER CODE
// Clean vervanging voor admin-smart-hours add-ons
// ======================================================

window.SMART_HOURS_DEFAULTS = {
  FF: 7.5,
  Q: 7.5,
  I: 7.5,
  W: 7.5,
  RO: 7.5,
  FD: null,
  OU: null,
  S: 0,
  T: 0,
  IN: 0
};


function ensureSmartHoursValues() {
  if (typeof adminSettings === "undefined") {
    window.adminSettings = {};
  }

  // Nieuwe clean opslagvorm
  if (!adminSettings.smartHoursValues) {
    adminSettings.smartHoursValues = { ...window.SMART_HOURS_DEFAULTS };
  } else {
    adminSettings.smartHoursValues = {
      ...window.SMART_HOURS_DEFAULTS,
      ...adminSettings.smartHoursValues
    };
  }

  // Migratie vanaf oude addon met smartHoursRules
  // auto/manual/zero → concrete values
  if (adminSettings.smartHoursRules && !adminSettings._smartHoursValuesMigrated) {
    const rules = adminSettings.smartHoursRules;

    if (Array.isArray(rules.auto)) {
      rules.auto.forEach(code => {
        if (typeof dayCodeRules !== "undefined" && dayCodeRules[code]) {
          adminSettings.smartHoursValues[code] =
            dayCodeRules[code].standardHours ?? 0;
        }
      });
    }

    if (Array.isArray(rules.manual)) {
      rules.manual.forEach(code => {
        adminSettings.smartHoursValues[code] = null;
      });
    }

    if (Array.isArray(rules.zero)) {
      rules.zero.forEach(code => {
        adminSettings.smartHoursValues[code] = 0;
      });
    }

    adminSettings._smartHoursValuesMigrated = true;

    if (typeof saveAdminSettings === "function") {
      saveAdminSettings();
    }
  }
}


function getHoursMode(value) {
  if (value === null || value === "" || value === undefined) {
    return "manual";
  }

  if (parseNum(value) === 0) {
    return "zero";
  }

  return "auto";
}


function getHoursModeLabel(value) {
  const mode = getHoursMode(value);

  if (mode === "manual") return "Manueel";
  if (mode === "zero") return "0 uren";

  return "Auto";
}


// Globaal beschikbaar voor ui.js
window.getSmartHoursValueForCode = function(code) {
  ensureSmartHoursValues();

  if (!code) return undefined;

  if (
    adminSettings.smartHoursValues &&
    Object.prototype.hasOwnProperty.call(adminSettings.smartHoursValues, code)
  ) {
    return adminSettings.smartHoursValues[code];
  }

  if (typeof dayCodeRules !== "undefined" && dayCodeRules[code]) {
    return dayCodeRules[code].standardHours ?? "";
  }

  return undefined;
};


function renderSmartHoursValuesTable() {
  ensureSmartHoursValues();

  const container = document.getElementById("adminSmartHoursValuesTable");
  if (!container) return;

  if (typeof dayCodeRules === "undefined") return;

  const rows = Object.entries(dayCodeRules).map(([code, rule]) => {
    const value = adminSettings.smartHoursValues[code];
    const mode = getHoursMode(value);

    const displayValue =
      value === null || value === undefined
        ? ""
        : String(value).replace(".", ",");

    return `
      <div class="admin-hours-row">
        <div><strong>${code}</strong></div>
        <div>${rule.label || ""}</div>
        <div>
          <input
            type="text"
            inputmode="decimal"
            data-smart-hour-code="${code}"
            value="${displayValue}"
            placeholder="manueel"
          >
        </div>
        <div>
          <span class="admin-hours-badge ${mode}">
            ${getHoursModeLabel(value)}
          </span>
        </div>
      </div>
    `;
  }).join("");

  container.innerHTML = `
    <div class="admin-hours-row header">
      <div>Code</div>
      <div>Omschrijving</div>
      <div>Uren</div>
      <div>Gedrag</div>
    </div>
    ${rows}
  `;

  bindSmartHoursInputs();
}


function bindSmartHoursInputs() {
  document.querySelectorAll("[data-smart-hour-code]").forEach(input => {
    input.onchange = e => {
      const code = e.target.dataset.smartHourCode;
      const raw = e.target.value.trim();

      if (raw === "") {
        adminSettings.smartHoursValues[code] = null;
      } else {
        adminSettings.smartHoursValues[code] = parseNum(raw);
      }

      if (typeof saveAdminSettings === "function") {
        saveAdminSettings();
      }

      renderSmartHoursValuesTable();

      if (typeof renderRows === "function") {
        renderRows();
      }
    };
  });
}


// Expliciete init-functie voor app.js/tab-switch
window.initSmartHoursAdmin = function() {

  ensureSmartHoursValues();

  renderSmartHoursValuesTable();

  renderIndexHistory();

  bindIndexationButtons();
};

function bindIndexationButtons() {

  const btnSim =
    document.getElementById("btnSimulate");

  if (btnSim) {
    btnSim.onclick = simulateIndexation;
  }

  const btnApply =
    document.getElementById("btnApply");

  if (btnApply) {
    btnApply.onclick = applyIndexation;
  }

  const btnReset =
    document.getElementById("btnReset");

  if (btnReset) {
    btnReset.onclick = resetIndexSimulation;
  }
}

