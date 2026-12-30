import { strategyIcon } from "./strategyIcons.js";

export function initLayoutController() {
  const tabs = [...document.querySelectorAll("[data-layout-tab]")];
  const panels = [...document.querySelectorAll("[data-layout-panel]")];
  const left = document.getElementById("leftPanel");
  const inspector = document.getElementById("hexInspector");
  const backdrop = document.getElementById("mobileBackdrop");
  const bottomButtons = [...document.querySelectorAll("[data-layout-open]")];
  let openPanel = null;

  const selectTab = name => {
    tabs.forEach(tab => {
      const active = tab.dataset.layoutTab === name;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", String(active));
    });
    panels.forEach(panel => panel.classList.toggle("active", panel.dataset.layoutPanel === name));
  };
  tabs.forEach(tab => tab.addEventListener("click", () => selectTab(tab.dataset.layoutTab)));
  const status = document.getElementById("placingStatus");
  const civChip = document.getElementById("strategyCivChip");
  const refreshBuildingStatus = () => {
    const selected = document.querySelector(".district-pick-btn.active");
    status.textContent = selected
      ? "PLACING: " + (selected.title || selected.textContent.trim()).toUpperCase()
      : "Select a building to highlight valid tiles";
    const mainCiv = document.getElementById("mainCiv")?.value;
    const civilization = mainCiv || "NO CIVILIZATION";
    const icon = mainCiv ? strategyIcon("civilization", civilization) : "";
    civChip.innerHTML = icon + "<span>" + civilization.replace(/[&<>"]/g, char => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"
    })[char]) + " · Strategy</span>";
  };
  document.getElementById("districtPicker").addEventListener("click", event => {
    if (event.target.closest(".district-pick-btn")) setTimeout(refreshBuildingStatus, 0);
  });
  document.querySelectorAll("[data-brush]").forEach(button => button.addEventListener("click", () => setTimeout(refreshBuildingStatus, 0)));
  civChip.addEventListener("click", () => document.getElementById("strategyToggleBtn").click());
  document.getElementById("strategyCiv")?.addEventListener("change", refreshBuildingStatus);
  document.getElementById("mainCiv")?.addEventListener("change", refreshBuildingStatus);
  refreshBuildingStatus();
  setTimeout(refreshBuildingStatus, 0);

  const closeMobile = () => {
    left.classList.remove("is-open");
    inspector.classList.remove("is-open");
    backdrop.classList.remove("is-open");
    bottomButtons.forEach(button => button.classList.remove("active"));
    openPanel = null;
  };
  const openMobile = name => {
    if (openPanel === name) return closeMobile();
    closeMobile();
    openPanel = name;
    const target = name === "inspector" ? inspector : left;
    if (name === "terrain" || name === "buildings") selectTab(name);
    target.classList.add("is-open");
    backdrop.classList.add("is-open");
    bottomButtons.find(button => button.dataset.layoutOpen === name)?.classList.add("active");
  };
  bottomButtons.forEach(button => button.addEventListener("click", () => {
    if (button.dataset.layoutOpen === "actions") openActions();
    else openMobile(button.dataset.layoutOpen);
  }));
  document.getElementById("leftPanelCloseBtn").addEventListener("click", () => {
    if (window.matchMedia("(min-width: 1024px)").matches) {
      left.classList.add("is-collapsed");
      document.getElementById("planner").classList.add("left-collapsed");
    } else closeMobile();
  });
  document.getElementById("inspectorCloseBtn").addEventListener("click", () => {
    if (window.matchMedia("(min-width: 1024px)").matches) {
      inspector.classList.toggle("is-collapsed");
      document.getElementById("planner").classList.toggle("inspector-collapsed");
    } else closeMobile();
  });
  backdrop.addEventListener("click", closeMobile);
  window.addEventListener("keydown", event => {
    if (event.key === "Escape") closeMobile();
  });

  const capital = document.getElementById("capitalToggleBtn");
  const strategyCapital = document.getElementById("strategyCapital");
  const syncCapital = () => {
    const active = strategyCapital.checked;
    capital.setAttribute("aria-pressed", String(active));
  };
  capital.addEventListener("click", () => {
    strategyCapital.checked = !strategyCapital.checked;
    strategyCapital.dispatchEvent(new Event("change"));
    syncCapital();
  });
  strategyCapital.addEventListener("change", syncCapital);
  syncCapital();

  document.getElementById("resetMapBtn").addEventListener("click", () => {
    localStorage.removeItem("civ7_district_planner_v2");
    location.reload();
  });

  const leftReopen = document.createElement("button");
  leftReopen.type = "button";
  leftReopen.className = "panel-reopen left-reopen";
  leftReopen.textContent = "TOOLS";
  leftReopen.addEventListener("click", () => {
    left.classList.remove("is-collapsed");
    document.getElementById("planner").classList.remove("left-collapsed");
  });
  const inspectorReopen = document.createElement("button");
  inspectorReopen.type = "button";
  inspectorReopen.className = "panel-reopen inspector-reopen";
  inspectorReopen.textContent = "INSPECTOR";
  inspectorReopen.addEventListener("click", () => {
    inspector.classList.remove("is-collapsed");
    document.getElementById("planner").classList.remove("inspector-collapsed");
  });
  document.getElementById("planner").append(leftReopen, inspectorReopen);

  function openActions() {
    const existing = document.getElementById("actionsSheet");
    if (existing) return existing.remove();
    const sheet = document.createElement("section");
    sheet.id = "actionsSheet";
    sheet.className = "actions-sheet";
    sheet.innerHTML = '<header><strong>ACTIONS</strong><button type="button" aria-label="Close actions">×</button></header><div><button type="button" data-action="auto">AUTO-PLACE</button><button type="button" data-action="clear">CLEAR ERA</button><button type="button" data-action="strategy">STRATEGY</button><button type="button" data-action="reset">RESET</button></div>';
    sheet.querySelector("header button").addEventListener("click", () => sheet.remove());
    sheet.querySelectorAll("[data-action]").forEach(button => button.addEventListener("click", () => {
      const id = { auto: "autoPlaceBtn", clear: "clearDistrictsBtn", strategy: "strategyToggleBtn", reset: "resetMapBtn" }[button.dataset.action];
      document.getElementById(id).click();
      sheet.remove();
    }));
    document.body.appendChild(sheet);
  }
}
