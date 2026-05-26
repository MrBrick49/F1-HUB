const SEASON = "2026";
const ERGAST_BASE_URL = "https://api.jolpi.ca/ergast/f1";

const fallbackDrivers = [
  ["1", "Max Verstappen", "Red Bull Racing", "0"],
  ["2", "Lando Norris", "McLaren", "0"],
  ["3", "Charles Leclerc", "Ferrari", "0"],
  ["4", "Lewis Hamilton", "Ferrari", "0"],
  ["5", "George Russell", "Mercedes", "0"],
];

const fallbackConstructors = [
  ["1", "McLaren", "0", "0"],
  ["2", "Ferrari", "0", "0"],
  ["3", "Red Bull Racing", "0", "0"],
  ["4", "Mercedes", "0", "0"],
  ["5", "Aston Martin", "0", "0"],
];

const fallbackRaces = [
  {
    round: "1",
    raceName: "Bahrain Grand Prix",
    date: "2026-03-08",
    time: "15:00:00Z",
    Circuit: {
      circuitName: "Bahrain International Circuit",
      Location: { locality: "Sakhir", country: "Bahrain" },
    },
  },
  {
    round: "2",
    raceName: "Saudi Arabian Grand Prix",
    date: "2026-03-15",
    time: "17:00:00Z",
    Circuit: {
      circuitName: "Jeddah Corniche Circuit",
      Location: { locality: "Jeddah", country: "Saudi Arabia" },
    },
  },
  {
    round: "3",
    raceName: "Australian Grand Prix",
    date: "2026-03-29",
    time: "05:00:00Z",
    Circuit: {
      circuitName: "Albert Park Grand Prix Circuit",
      Location: { locality: "Melbourne", country: "Australia" },
    },
  },
];

const fallbackResults = [
  ["1", "No race data yet", "season starts soon"],
  ["2", "Live results", "appear automatically"],
  ["3", "Fallback active", "when the API is unavailable"],
];

const $ = (selector) => document.querySelector(selector);

const tableState = {
  driversExpanded: false,
  constructorsExpanded: false,
  driversRows: fallbackDrivers,
  constructorsRows: fallbackConstructors,
};

function setStatus(selector, text, fallback = false) {
  const element = $(selector);
  if (!element) return;
  element.textContent = text;
  element.classList.toggle("is-fallback", fallback);
}

async function fetchJson(url) {
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Request failed: ${response.status}`);
  }
  return response.json();
}

function formatDate(date, time) {
  const value = new Date(`${date}T${time || "00:00:00Z"}`);
  return new Intl.DateTimeFormat("en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(value);
}

function getRaceTime(race) {
  return new Date(`${race.date}T${race.time || "00:00:00Z"}`).getTime();
}

function pickFocusRace(races) {
  const now = Date.now();
  return races.find((race) => getRaceTime(race) >= now) || races[races.length - 1] || null;
}

function renderDrivers(rows, fallback = false) {
  tableState.driversRows = rows;
  const visibleRows = tableState.driversExpanded ? rows : rows.slice(0, 8);

  $("#drivers-table").innerHTML = visibleRows
    .map(([position, driver, team, points]) => {
      return `
        <tr>
          <td>${position}</td>
          <td>${driver}</td>
          <td><span class="muted">${team}</span></td>
          <td>${points}</td>
        </tr>
      `;
    })
    .join("");
  setStatus("#drivers-status", fallback ? "Fallback" : "Live", fallback);
  $("#leader-name").textContent = rows[0]?.[1]?.split(" ").slice(-1)[0] || "--";

  const toggle = $("#drivers-toggle");
  toggle.hidden = rows.length <= 8;
  toggle.textContent = tableState.driversExpanded
    ? "Collapse Driver Standings"
    : `Show Full Driver Standings (${rows.length})`;
}

function renderConstructors(rows, fallback = false) {
  tableState.constructorsRows = rows;
  const visibleRows = tableState.constructorsExpanded ? rows : rows.slice(0, 8);

  $("#constructors-table").innerHTML = visibleRows
    .map(([position, team, wins, points]) => {
      return `
        <tr>
          <td>${position}</td>
          <td>${team}</td>
          <td><span class="muted">${wins}</span></td>
          <td>${points}</td>
        </tr>
      `;
    })
    .join("");
  setStatus("#constructors-status", fallback ? "Fallback" : "Live", fallback);

  const toggle = $("#constructors-toggle");
  toggle.hidden = rows.length <= 8;
  toggle.textContent = tableState.constructorsExpanded
    ? "Collapse Constructor Standings"
    : `Show Full Constructor Standings (${rows.length})`;
}

function renderCalendar(races) {
  $("#race-count").textContent = races.length || "--";
  $("#calendar-list").innerHTML = races
    .map((race) => {
      return `
        <article class="calendar-item">
          <div class="round">${race.round}</div>
          <div>
            <h3>${race.raceName}</h3>
            <p>${race.Circuit.circuitName} - ${race.Circuit.Location.locality}, ${race.Circuit.Location.country}</p>
          </div>
          <span class="date-chip">${formatDate(race.date, race.time)}</span>
        </article>
      `;
    })
    .join("");

  const focus = pickFocusRace(races);
  if (!focus) return;

  const details = `${focus.Circuit.circuitName} - ${focus.Circuit.Location.locality}, ${focus.Circuit.Location.country}`;
  const isUpcoming = getRaceTime(focus) >= Date.now();

  $("#next-race-name").textContent = focus.raceName;
  $("#next-race-meta").textContent = formatDate(focus.date, focus.time);
  $("#focus-race-name").textContent = focus.raceName;
  $("#focus-race-details").textContent = details;
  $("#focus-date").textContent = formatDate(focus.date, focus.time);
  $("#focus-location").textContent = focus.Circuit.Location.locality;
  $("#focus-status").textContent = isUpcoming ? "Upcoming" : "Completed";
}

function renderResults(rows, fallback = false) {
  $("#result-list").innerHTML = rows
    .slice(0, 5)
    .map(([position, driver, detail]) => {
      return `
        <li>
          <span>${position}. <strong>${driver}</strong></span>
          <span>${detail}</span>
        </li>
      `;
    })
    .join("");
  setStatus("#results-status", fallback ? "Fallback" : "Live", fallback);
}

async function loadDrivers() {
  try {
    const data = await fetchJson(`${ERGAST_BASE_URL}/${SEASON}/driverstandings.json`);
    const standings = data.MRData.StandingsTable.StandingsLists[0]?.DriverStandings || [];
    if (!standings.length) throw new Error("No driver standings");
    renderDrivers(
      standings.map((item) => [
        item.position,
        `${item.Driver.givenName} ${item.Driver.familyName}`,
        item.Constructors[0]?.name || "Unknown",
        item.points,
      ])
    );
  } catch (error) {
    console.warn(error);
    renderDrivers(fallbackDrivers, true);
  }
}

async function loadConstructors() {
  try {
    const data = await fetchJson(`${ERGAST_BASE_URL}/${SEASON}/constructorstandings.json`);
    const standings = data.MRData.StandingsTable.StandingsLists[0]?.ConstructorStandings || [];
    if (!standings.length) throw new Error("No constructor standings");
    renderConstructors(
      standings.map((item) => [item.position, item.Constructor.name, item.wins, item.points])
    );
  } catch (error) {
    console.warn(error);
    renderConstructors(fallbackConstructors, true);
  }
}

async function loadCalendar() {
  try {
    const data = await fetchJson(`${ERGAST_BASE_URL}/${SEASON}.json`);
    const races = data.MRData.RaceTable.Races || [];
    if (!races.length) throw new Error("No races");
    renderCalendar(races);
  } catch (error) {
    console.warn(error);
    renderCalendar(fallbackRaces);
  }
}

async function loadResults() {
  try {
    const data = await fetchJson(`${ERGAST_BASE_URL}/current/last/results.json`);
    const results = data.MRData.RaceTable.Races[0]?.Results || [];
    if (!results.length) throw new Error("No race results");
    renderResults(
      results.map((item) => [
        item.position,
        `${item.Driver.givenName} ${item.Driver.familyName}`,
        item.Time?.time || item.status,
      ])
    );
  } catch (error) {
    console.warn(error);
    renderResults(fallbackResults, true);
  }
}

async function init() {
  document.querySelectorAll("[data-season]").forEach((node) => {
    node.textContent = SEASON;
  });

  $("#drivers-toggle").addEventListener("click", () => {
    tableState.driversExpanded = !tableState.driversExpanded;
    renderDrivers(tableState.driversRows);
  });

  $("#constructors-toggle").addEventListener("click", () => {
    tableState.constructorsExpanded = !tableState.constructorsExpanded;
    renderConstructors(tableState.constructorsRows);
  });

  await Promise.allSettled([loadDrivers(), loadConstructors(), loadCalendar(), loadResults()]);

  window.setTimeout(() => {
    $("#loading-screen").classList.add("is-hidden");
  }, 420);
}

init();
