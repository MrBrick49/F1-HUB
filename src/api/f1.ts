import {
  OpenF1Driver,
  OpenF1Interval,
  OpenF1Meeting,
  OpenF1Position,
  OpenF1Session,
  OpenF1SessionResult,
} from '../types/f1';

const ERGAST_BASE_URL = 'https://api.jolpi.ca/ergast/f1';
const OPENF1_BASE_URL = 'https://api.openf1.org/v1';

export const F1_SEASON = '2026';

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url, { cache: 'no-store' });

  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }

  return response.json() as Promise<T>;
}

export const fetchDriverStandings = async (season: string = F1_SEASON) => {
  const data = await fetchJson<any>(`${ERGAST_BASE_URL}/${season}/driverstandings.json`);
  return data.MRData.StandingsTable.StandingsLists[0]?.DriverStandings || [];
};

export const fetchConstructorStandings = async (season: string = F1_SEASON) => {
  const data = await fetchJson<any>(`${ERGAST_BASE_URL}/${season}/constructorstandings.json`);
  return data.MRData.StandingsTable.StandingsLists[0]?.ConstructorStandings || [];
};

export const fetchRaceSchedule = async (season: string = F1_SEASON) => {
  const data = await fetchJson<any>(`${ERGAST_BASE_URL}/${season}.json`);
  return data.MRData.RaceTable.Races || [];
};

export const fetchLastRaceResults = async () => {
  const data = await fetchJson<any>(`${ERGAST_BASE_URL}/current/last/results.json`);
  return data.MRData.RaceTable.Races[0] || null;
};

export const fetchRaceResults = async (season: string, round: string) => {
  const data = await fetchJson<any>(`${ERGAST_BASE_URL}/${season}/${round}/results.json`);
  return data.MRData.RaceTable.Races[0] || null;
};

export const fetchLatestRaceMeeting = async () => {
  const meetings = await fetchJson<OpenF1Meeting[]>(
    `${OPENF1_BASE_URL}/meetings?meeting_key=latest`
  );

  return meetings[0] || null;
};

export const fetchMeetingSessions = async (meetingKey: number | string = 'latest') => {
  return fetchJson<OpenF1Session[]>(`${OPENF1_BASE_URL}/sessions?meeting_key=${meetingKey}`);
};

export const fetchSessionDrivers = async (sessionKey: number | string = 'latest') => {
  return fetchJson<OpenF1Driver[]>(`${OPENF1_BASE_URL}/drivers?session_key=${sessionKey}`);
};

export const fetchSessionPositions = async (sessionKey: number | string = 'latest') => {
  return fetchJson<OpenF1Position[]>(`${OPENF1_BASE_URL}/position?session_key=${sessionKey}`);
};

export const fetchSessionIntervals = async (sessionKey: number | string = 'latest') => {
  return fetchJson<OpenF1Interval[]>(`${OPENF1_BASE_URL}/intervals?session_key=${sessionKey}`);
};

export const fetchSessionResults = async (sessionKey: number | string = 'latest') => {
  return fetchJson<OpenF1SessionResult[]>(
    `${OPENF1_BASE_URL}/session_result?session_key=${sessionKey}`
  );
};
