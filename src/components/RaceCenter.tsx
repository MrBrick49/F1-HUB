import { useEffect, useMemo, useState } from 'react';
import {
  fetchLatestRaceMeeting,
  fetchMeetingSessions,
  fetchRaceResults,
  fetchRaceSchedule,
  fetchSessionDrivers,
  fetchSessionIntervals,
  fetchSessionPositions,
  fetchSessionResults,
  F1_SEASON,
} from '../api/f1';
import {
  OpenF1Driver,
  OpenF1Interval,
  OpenF1Meeting,
  OpenF1Position,
  OpenF1Session,
  OpenF1SessionResult,
  Race,
} from '../types/f1';
import { RaceScheduleTable } from './RaceSchedule';
import {
  Activity,
  CalendarClock,
  Flag,
  MapPin,
  Medal,
  Radio,
  TimerReset,
  Zap,
} from 'lucide-react';
import { addDays, addHours, format, isAfter, isPast, isWithinInterval, parseISO } from 'date-fns';
import { AnimatePresence, motion } from 'framer-motion';

interface LiveLeaderboardRow {
  driverNumber: number;
  position: number;
  name: string;
  team: string;
  teamColour?: string;
  interval: string;
  gapToLeader: string;
}

const RACE_SESSION_KEYWORDS = ['race', 'grand prix', 'sprint'];

function parseRaceDateTime(race: Race) {
  return parseISO(`${race.date}T${race.time || '00:00:00Z'}`);
}

function isRaceWeekend(race: Race, now: Date) {
  const raceStart = addDays(parseRaceDateTime(race), -2);
  const raceEnd = addHours(parseRaceDateTime(race), 4);
  return isWithinInterval(now, { start: raceStart, end: raceEnd });
}

function formatGap(value: number | string | null | undefined) {
  if (value === null || value === undefined || value === '') {
    return '--';
  }

  if (typeof value === 'number') {
    return value === 0 ? 'Leader' : `+${value.toFixed(3)}s`;
  }

  return String(value);
}

function toLatestByDriver<T extends { date: string; driver_number: number }>(items: T[]) {
  const latest = new Map<number, T>();

  items.forEach((item) => {
    const existing = latest.get(item.driver_number);
    if (!existing || new Date(item.date).getTime() > new Date(existing.date).getTime()) {
      latest.set(item.driver_number, item);
    }
  });

  return latest;
}

function isRaceLikeSession(session: OpenF1Session | null) {
  if (!session) {
    return false;
  }

  const name = `${session.session_name} ${session.session_type}`.toLowerCase();
  return RACE_SESSION_KEYWORDS.some((keyword) => name.includes(keyword));
}

function pickPrimaryRace(races: Race[], now: Date) {
  const currentRace = races.find((race) => isRaceWeekend(race, now));
  const nextRace = races.find((race) => isAfter(parseRaceDateTime(race), now));
  const latestCompletedRace = [...races]
    .reverse()
    .find((race) => !isAfter(parseRaceDateTime(race), now));

  return currentRace || nextRace || latestCompletedRace || null;
}

function pickFeaturedSession(sessions: OpenF1Session[], now: Date) {
  const sortedSessions = [...sessions].sort(
    (a, b) => new Date(a.date_start).getTime() - new Date(b.date_start).getTime()
  );

  const activeSession = sortedSessions.find((session) =>
    isWithinInterval(now, {
      start: parseISO(session.date_start),
      end: parseISO(session.date_end),
    })
  );

  if (activeSession) {
    return activeSession;
  }

  const latestStartedSession = [...sortedSessions]
    .reverse()
    .find((session) => !isAfter(parseISO(session.date_start), now));

  if (latestStartedSession) {
    return latestStartedSession;
  }

  return sortedSessions[0] || null;
}

function buildLeaderboard(
  drivers: OpenF1Driver[],
  positions: OpenF1Position[],
  intervals: OpenF1Interval[],
  results: OpenF1SessionResult[]
) {
  const driversByNumber = new Map(drivers.map((driver) => [driver.driver_number, driver]));
  const latestPositions = toLatestByDriver(positions);
  const latestIntervals = toLatestByDriver(intervals);

  const liveRows = Array.from(latestPositions.values())
    .sort((a, b) => a.position - b.position)
    .map((positionSample) => {
      const driver = driversByNumber.get(positionSample.driver_number);
      const interval = latestIntervals.get(positionSample.driver_number);

      return {
        driverNumber: positionSample.driver_number,
        position: positionSample.position,
        name:
          driver?.broadcast_name ||
          driver?.full_name ||
          `Driver #${positionSample.driver_number}`,
        team: driver?.team_name || 'Unknown team',
        teamColour: driver?.team_colour ? `#${driver.team_colour}` : undefined,
        interval: formatGap(interval?.interval),
        gapToLeader: formatGap(interval?.gap_to_leader),
      };
    });

  if (liveRows.length > 0) {
    return liveRows;
  }

  return results
    .map((result, index) => {
      const driver = driversByNumber.get(result.driver_number);
      const resolvedPosition =
        result.position || result.classification_position || index + 1;

      return {
        driverNumber: result.driver_number,
        position: resolvedPosition,
        name: driver?.broadcast_name || driver?.full_name || `Driver #${result.driver_number}`,
        team: driver?.team_name || 'Unknown team',
        teamColour: driver?.team_colour ? `#${driver.team_colour}` : undefined,
        interval: formatGap(result.gap_to_leader),
        gapToLeader: formatGap(result.gap_to_leader),
      };
    })
    .sort((a, b) => a.position - b.position);
}

function getRaceStatus(race: Race | null, now: Date) {
  if (!race) {
    return {
      label: 'No data',
      tone: 'border-white/10 bg-white/5 text-white/65',
    };
  }

  if (isRaceWeekend(race, now)) {
    return {
      label: 'Live race weekend',
      tone: 'border-red-500/40 bg-red-500/12 text-red-200',
    };
  }

  if (isAfter(parseRaceDateTime(race), now)) {
    return {
      label: 'Next event',
      tone: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200',
    };
  }

  return {
    label: 'Completed',
    tone: 'border-white/10 bg-white/5 text-white/65',
  };
}

function getSessionStatus(session: OpenF1Session | null, now: Date) {
  if (!session) {
    return {
      label: 'Nothing live right now',
      tone: 'border-white/10 bg-white/5 text-white/65',
    };
  }

  const start = parseISO(session.date_start);
  const end = parseISO(session.date_end);

  if (isWithinInterval(now, { start, end })) {
    return {
      label: 'Live',
      tone: 'border-red-500/40 bg-red-500/12 text-red-200',
    };
  }

  if (isAfter(start, now)) {
    return {
      label: 'Up next',
      tone: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200',
    };
  }

  return {
    label: 'Finished',
    tone: 'border-white/10 bg-white/5 text-white/65',
  };
}

function formatSessionWindow(session: OpenF1Session | null) {
  if (!session) {
    return 'No times available yet';
  }

  return `${format(parseISO(session.date_start), 'EEE, dd MMM - HH:mm')} to ${format(
    parseISO(session.date_end),
    'HH:mm'
  )}`;
}

export const RaceCenter = () => {
  const [races, setRaces] = useState<Race[]>([]);
  const [selectedRace, setSelectedRace] = useState<Race | null>(null);
  const [selectedRaceResults, setSelectedRaceResults] = useState<Race | null>(null);
  const [meeting, setMeeting] = useState<OpenF1Meeting | null>(null);
  const [sessions, setSessions] = useState<OpenF1Session[]>([]);
  const [featuredSession, setFeaturedSession] = useState<OpenF1Session | null>(null);
  const [leaderboard, setLeaderboard] = useState<LiveLeaderboardRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [selectedRaceLoading, setSelectedRaceLoading] = useState(false);

  useEffect(() => {
    const loadRaceCenter = async () => {
      try {
        const now = new Date();
        const [scheduleData, latestMeeting] = await Promise.all([
          fetchRaceSchedule(F1_SEASON),
          fetchLatestRaceMeeting().catch(() => null),
        ]);

        setRaces(scheduleData);
        setMeeting(latestMeeting);
        setSelectedRace(pickPrimaryRace(scheduleData, now));

        if (!latestMeeting) {
          setLiveError('There is no active race weekend available right now.');
          return;
        }

        const meetingSessions = await fetchMeetingSessions(latestMeeting.meeting_key);
        setSessions(meetingSessions);

        const selectedSession = pickFeaturedSession(meetingSessions, now);
        setFeaturedSession(selectedSession);

        if (!selectedSession || !isRaceLikeSession(selectedSession)) {
          return;
        }

        const [drivers, positions, intervals, results] = await Promise.all([
          fetchSessionDrivers(selectedSession.session_key).catch(() => []),
          fetchSessionPositions(selectedSession.session_key).catch(() => []),
          fetchSessionIntervals(selectedSession.session_key).catch(() => []),
          fetchSessionResults(selectedSession.session_key).catch(() => []),
        ]);

        setLeaderboard(buildLeaderboard(drivers, positions, intervals, results).slice(0, 10));

        if (positions.length === 0 && results.length === 0) {
          setLiveError('Live positions are not available yet.');
        }
      } catch (error) {
        console.error('Error loading race center:', error);
        setLiveError('The race page could not be fully loaded right now.');
      } finally {
        setLoading(false);
      }
    };

    loadRaceCenter();
  }, []);

  const featuredRace = useMemo(() => {
    return pickPrimaryRace(races, new Date());
  }, [races]);

  const upcomingRaces = useMemo(() => {
    const now = new Date();
    return races.filter((race) => isAfter(parseRaceDateTime(race), now)).slice(0, 3);
  }, [races]);

  const raceStatus = useMemo(() => getRaceStatus(featuredRace, new Date()), [featuredRace]);
  const sessionStatus = useMemo(() => getSessionStatus(featuredSession, new Date()), [featuredSession]);

  useEffect(() => {
    const loadSelectedRaceResults = async () => {
      if (!selectedRace || !isPast(parseRaceDateTime(selectedRace))) {
        setSelectedRaceResults(null);
        return;
      }

      try {
        setSelectedRaceLoading(true);
        const results = await fetchRaceResults(selectedRace.season, selectedRace.round);
        setSelectedRaceResults(results);
      } catch (error) {
        console.error('Error loading selected race results:', error);
        setSelectedRaceResults(null);
      } finally {
        setSelectedRaceLoading(false);
      }
    };

    loadSelectedRaceResults();
  }, [selectedRace]);

  if (loading) {
    return (
      <div className="mt-20 flex items-center justify-center p-20">
        <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-t-2 border-red-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-20">
      <div className="grid gap-8 xl:grid-cols-[1.7fr_1fr]">
        <motion.section
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="relative overflow-hidden rounded-[2.75rem] border border-red-500/15 bg-gradient-to-br from-zinc-950 via-black to-red-950/40 p-8 shadow-2xl lg:p-10"
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(220,38,38,0.16),transparent_38%)]" />
          <div className="relative space-y-8">
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-3 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-[10px] font-black uppercase tracking-[0.35em] text-red-400">
                <Radio size={14} className="animate-pulse" />
                Race Overview {F1_SEASON}
              </div>
              <span
                className={`inline-flex rounded-full border px-3 py-1 text-[10px] font-black uppercase tracking-[0.25em] ${raceStatus.tone}`}
              >
                {raceStatus.label}
              </span>
            </div>

            <div className="max-w-4xl">
              <h3 className="text-4xl font-black uppercase tracking-tighter text-white md:text-6xl">
                {featuredRace?.raceName || 'Season at a glance'}
              </h3>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/65 md:text-lg">
                See the next race, the full weekend schedule, and the live running order whenever
                the action is on track.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <div className="glass-dark rounded-[1.6rem] p-5">
                <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.25em] text-red-400">
                  <Flag size={14} />
                  Status
                </div>
                <p className="mt-4 text-xl font-black uppercase tracking-tight text-white">
                  {raceStatus.label}
                </p>
                <p className="mt-2 text-sm text-white/50">
                  {featuredRace ? format(parseRaceDateTime(featuredRace), 'dd MMM yyyy - HH:mm') : 'To be confirmed'}
                </p>
              </div>

              <div className="glass-dark rounded-[1.6rem] p-5">
                <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.25em] text-red-400">
                  <MapPin size={14} />
                  Location
                </div>
                <p className="mt-4 text-xl font-black uppercase tracking-tight text-white">
                  {featuredRace?.Circuit.Location.locality || meeting?.location || 'To be confirmed'}
                </p>
                <p className="mt-2 text-sm text-white/50">
                  {featuredRace?.Circuit.Location.country || meeting?.country_name || 'Region unavailable'}
                </p>
              </div>

              <div className="glass-dark rounded-[1.6rem] p-5">
                <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.25em] text-red-400">
                  <CalendarClock size={14} />
                  Race start
                </div>
                <p className="mt-4 text-xl font-black uppercase tracking-tight text-white">
                  {featuredRace ? format(parseRaceDateTime(featuredRace), 'EEE, dd MMM') : 'To be confirmed'}
                </p>
                <p className="mt-2 text-sm text-white/50">
                  {featuredRace ? `${format(parseRaceDateTime(featuredRace), 'HH:mm')} local time` : 'Loading'}
                </p>
              </div>

              <div className="glass-dark rounded-[1.6rem] p-5">
                <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.25em] text-red-400">
                  <TimerReset size={14} />
                  Calendar
                </div>
                <p className="mt-4 text-xl font-black uppercase tracking-tight text-white">
                  {races.length} races
                </p>
                <p className="mt-2 text-sm text-white/50">
                  {upcomingRaces.length} still to come
                </p>
              </div>
            </div>

            {upcomingRaces.length > 0 && (
              <div className="rounded-[1.8rem] border border-white/8 bg-black/25 p-5">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-[0.3em] text-white/35">
                      Coming up
                    </p>
                    <h4 className="mt-2 text-xl font-black uppercase tracking-tight text-white">
                      The next race weekends
                    </h4>
                  </div>
                  <div className="rounded-2xl border border-white/8 bg-white/5 p-3">
                    <Zap size={22} className="text-red-400" />
                  </div>
                </div>

                <div className="mt-5 grid gap-3 md:grid-cols-3">
                  {upcomingRaces.map((race) => (
                    <button
                      key={`${race.season}-${race.round}`}
                      onClick={() => setSelectedRace(race)}
                      className="rounded-[1.4rem] border border-white/8 bg-white/[0.03] p-4 text-left transition-all hover:border-red-400/30 hover:bg-white/6"
                    >
                      <p className="text-[10px] font-black uppercase tracking-[0.3em] text-white/35">
                        Round {race.round}
                      </p>
                      <p className="mt-3 text-lg font-black uppercase tracking-tight text-white">
                        {race.raceName}
                      </p>
                      <p className="mt-1 text-sm text-white/55">
                        {format(parseRaceDateTime(race), 'dd MMM yyyy - HH:mm')}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </motion.section>

        <motion.section
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="glass-dark flex h-full flex-col rounded-[2.75rem] p-8 shadow-2xl"
        >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.35em] text-red-400">
                  Live overview
                </p>
                <h3 className="mt-2 text-3xl font-black uppercase tracking-tighter text-white">
                  {featuredSession?.session_name || 'Nothing live right now'}
                </h3>
              </div>
            <div className="rounded-[1.4rem] border border-red-500/20 bg-red-500/10 p-4">
              <Activity size={28} className="animate-pulse text-red-400" />
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex rounded-full border px-3 py-1 text-[10px] font-black uppercase tracking-[0.25em] ${sessionStatus.tone}`}
            >
              {sessionStatus.label}
            </span>
            <span className="inline-flex rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[10px] font-black uppercase tracking-[0.25em] text-white/65">
              {leaderboard.length > 0 ? `${leaderboard.length} drivers live` : 'No live data'}
            </span>
          </div>

          <div className="mt-6 space-y-4">
            <div className="rounded-[1.6rem] border border-white/8 bg-white/[0.03] p-5">
              <p className="text-[10px] font-black uppercase tracking-[0.25em] text-white/35">
                Current weekend
              </p>
              <p className="mt-3 text-xl font-black uppercase tracking-tight text-white">
                {meeting?.meeting_name || 'No active race weekend right now'}
              </p>
              <p className="mt-2 text-sm text-white/55">
                {meeting ? `${meeting.location}, ${meeting.country_name}` : 'Details will appear here once a race weekend becomes active.'}
              </p>
            </div>

            <div className="rounded-[1.6rem] border border-white/8 bg-white/[0.03] p-5">
              <p className="text-[10px] font-black uppercase tracking-[0.25em] text-white/35">
                Schedule
              </p>
              <p className="mt-3 text-base font-black uppercase tracking-tight text-white">
                {formatSessionWindow(featuredSession)}
              </p>
              <p className="mt-2 text-sm text-white/55">
                See at a glance when each part of the weekend starts and ends.
              </p>
            </div>

            <div className="rounded-[1.6rem] border border-red-500/15 bg-red-500/6 p-5 text-sm leading-relaxed text-white/65">
              When nothing is live, this area stays focused on the schedule. Once the race starts,
              it automatically shifts attention to live data.
            </div>
          </div>

          <div className="mt-6 flex-1 rounded-[1.8rem] border border-white/8 bg-black/25 p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.25em] text-white/35">
                  Schnellblick
                </p>
                <h4 className="mt-2 text-xl font-black uppercase tracking-tight text-white">
                  Live Top 3
                </h4>
              </div>
              <Radio size={20} className="text-red-400" />
            </div>

            {leaderboard.length > 0 ? (
              <div className="mt-5 space-y-3">
                {leaderboard.slice(0, 3).map((row) => (
                  <div
                    key={row.driverNumber}
                    className="flex items-center justify-between rounded-[1.25rem] border border-white/8 bg-white/[0.03] px-4 py-3"
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/8 text-lg font-black text-white">
                        {row.position}
                      </div>
                      <div>
                        <p className="font-black uppercase tracking-tight text-white">{row.name}</p>
                        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40">
                          {row.team}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-mono text-sm font-black text-white">{row.gapToLeader}</p>
                      <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40">
                        Gap
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-5 rounded-[1.25rem] border border-dashed border-white/10 bg-white/[0.02] p-5 text-sm leading-relaxed text-white/55">
                {liveError || 'The live order will appear here as soon as a race or sprint is underway.'}
              </div>
            )}
          </div>
        </motion.section>
      </div>

      <motion.section
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="glass-dark rounded-[2.75rem] p-8 shadow-2xl lg:p-10"
      >
        <div className="flex flex-col gap-6 xl:flex-row xl:items-start xl:justify-between">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.35em] text-red-400">
              Weekend schedule
            </p>
            <h3 className="mt-2 text-3xl font-black uppercase tracking-tighter text-white">
              Every session at a glance
            </h3>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/60">
              Practice, qualifying, sprint, and race sessions are listed in clear chronological
              order.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-[1.4rem] border border-white/8 bg-white/[0.03] p-4">
              <p className="text-[10px] font-black uppercase tracking-[0.25em] text-white/35">
                Sessions
              </p>
              <p className="mt-3 text-3xl font-black text-white">{sessions.length}</p>
            </div>
            <div className="rounded-[1.4rem] border border-white/8 bg-white/[0.03] p-4">
              <p className="text-[10px] font-black uppercase tracking-[0.25em] text-white/35">
                Location
              </p>
              <p className="mt-3 text-lg font-black uppercase tracking-tight text-white">
                {meeting?.location || 'To be confirmed'}
              </p>
            </div>
            <div className="rounded-[1.4rem] border border-white/8 bg-white/[0.03] p-4">
              <p className="text-[10px] font-black uppercase tracking-[0.25em] text-white/35">
                Next highlight
              </p>
              <p className="mt-3 text-lg font-black uppercase tracking-tight text-white">
                {featuredSession?.session_type || 'To be confirmed'}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-8 grid gap-8 xl:grid-cols-[1.4fr_1fr]">
          <div className="space-y-4">
            {sessions.length > 0 ? (
              sessions.map((session) => {
                const active = featuredSession?.session_key === session.session_key;
                const status = getSessionStatus(session, new Date());

                return (
                  <div
                    key={session.session_key}
                    className={`rounded-[1.75rem] border p-5 transition-all ${
                      active
                        ? 'border-red-500/35 bg-red-500/8'
                        : 'border-white/8 bg-white/[0.03]'
                    }`}
                  >
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[10px] font-black uppercase tracking-[0.3em] text-white/35">
                            {session.session_type}
                          </span>
                          <span
                            className={`inline-flex rounded-full border px-3 py-1 text-[10px] font-black uppercase tracking-[0.25em] ${status.tone}`}
                          >
                            {status.label}
                          </span>
                        </div>
                        <h4 className="mt-3 text-2xl font-black uppercase tracking-tight text-white">
                          {session.session_name}
                        </h4>
                        <p className="mt-1 text-sm text-white/55">
                          {session.location}, {session.country_name}
                        </p>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2 lg:min-w-[360px]">
                        <div className="rounded-[1.2rem] border border-white/8 bg-black/20 p-4">
                          <p className="text-[10px] font-black uppercase tracking-[0.25em] text-white/35">
                            Start
                          </p>
                          <p className="mt-2 text-base font-black uppercase tracking-tight text-white">
                            {format(parseISO(session.date_start), 'EEE, dd MMM')}
                          </p>
                          <p className="text-sm text-white/55">
                            {format(parseISO(session.date_start), 'HH:mm')}
                          </p>
                        </div>
                        <div className="rounded-[1.2rem] border border-white/8 bg-black/20 p-4">
                          <p className="text-[10px] font-black uppercase tracking-[0.25em] text-white/35">
                            Ende
                          </p>
                          <p className="mt-2 text-base font-black uppercase tracking-tight text-white">
                            {format(parseISO(session.date_end), 'EEE, dd MMM')}
                          </p>
                          <p className="text-sm text-white/55">
                            {format(parseISO(session.date_end), 'HH:mm')}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="rounded-[1.75rem] border border-dashed border-white/10 bg-white/[0.02] p-8 text-sm leading-relaxed text-white/55">
                Times for this race weekend are not available yet.
              </div>
            )}
          </div>

          <div className="space-y-4">
            <div className="rounded-[1.75rem] border border-white/8 bg-black/25 p-5">
              <p className="text-[10px] font-black uppercase tracking-[0.3em] text-red-400">
                Selected round
              </p>
              <h4 className="mt-3 text-2xl font-black uppercase tracking-tight text-white">
                {selectedRace?.raceName || 'No race selected yet'}
              </h4>
              <p className="mt-2 text-sm text-white/55">
                {selectedRace
                  ? `${selectedRace.Circuit.circuitName} - ${selectedRace.Circuit.Location.locality}, ${selectedRace.Circuit.Location.country}`
                  : 'Choose a race from the calendar below.'}
              </p>

              {selectedRace && (
                <div className="mt-5 grid gap-3">
                  <div className="rounded-[1.2rem] border border-white/8 bg-white/[0.03] p-4">
                    <p className="text-[10px] font-black uppercase tracking-[0.25em] text-white/35">
                      Race date
                    </p>
                    <p className="mt-2 text-lg font-black uppercase tracking-tight text-white">
                      {format(parseRaceDateTime(selectedRace), 'dd MMM yyyy')}
                    </p>
                    <p className="text-sm text-white/55">
                      Starts at {format(parseRaceDateTime(selectedRace), 'HH:mm')}
                    </p>
                  </div>
                  <div className="rounded-[1.2rem] border border-white/8 bg-white/[0.03] p-4">
                    <p className="text-[10px] font-black uppercase tracking-[0.25em] text-white/35">
                      Status
                    </p>
                    <p className="mt-2 text-lg font-black uppercase tracking-tight text-white">
                      {isPast(parseRaceDateTime(selectedRace)) ? 'Results available' : 'Still upcoming'}
                    </p>
                    <p className="text-sm text-white/55">
                      {isPast(parseRaceDateTime(selectedRace))
                        ? 'The section below shows the official results.'
                        : 'The results view will appear here once the race is finished.'}
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="rounded-[1.75rem] border border-red-500/15 bg-red-500/6 p-5 text-sm leading-relaxed text-white/65">
              Use the calendar below if you want to jump straight to a different weekend.
            </div>
          </div>
        </div>
      </motion.section>

      <motion.section
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="glass-dark overflow-hidden rounded-[2.75rem] p-8 shadow-2xl lg:p-10"
      >
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.35em] text-red-400">
              Live race
            </p>
            <h3 className="mt-2 text-3xl font-black uppercase tracking-tighter text-white">
              Order and gaps
            </h3>
          </div>
          <div className="rounded-[1.4rem] border border-white/8 bg-white/[0.03] px-4 py-3 text-sm text-white/60">
            {featuredSession ? `${featuredSession.session_name} - ${featuredSession.session_type}` : 'Nothing live right now'}
          </div>
        </div>

        <AnimatePresence mode="wait">
          {leaderboard.length > 0 ? (
            <motion.div
              key="leaderboard"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="mt-8 overflow-x-auto rounded-[1.9rem] border border-white/8 bg-black/25"
            >
              <table className="w-full min-w-[760px] text-left">
                <thead className="bg-white/5">
                  <tr>
                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-[0.25em] text-white/40">
                      Pos
                    </th>
                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-[0.25em] text-white/40">
                      Driver
                    </th>
                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-[0.25em] text-white/40">
                      Team
                    </th>
                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-[0.25em] text-white/40">
                      Interval
                    </th>
                    <th className="px-6 py-4 text-right text-[10px] font-black uppercase tracking-[0.25em] text-white/40">
                      Gap to leader
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/6">
                  {leaderboard.map((row) => (
                    <tr key={row.driverNumber} className="transition-colors hover:bg-white/5">
                      <td className="px-6 py-5 text-2xl font-black italic text-white">{row.position}</td>
                      <td className="px-6 py-5">
                        <div className="font-black uppercase tracking-tight text-white">{row.name}</div>
                        <div className="mt-1 text-[10px] font-black uppercase tracking-[0.2em] text-white/35">
                          #{row.driverNumber}
                        </div>
                      </td>
                      <td className="px-6 py-5">
                        <span
                          className="inline-flex rounded-xl border px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-white"
                          style={{
                            borderColor: row.teamColour || 'rgba(255,255,255,0.1)',
                            backgroundColor: row.teamColour ? `${row.teamColour}22` : 'rgba(255,255,255,0.04)',
                          }}
                        >
                          {row.team}
                        </span>
                      </td>
                      <td className="px-6 py-5 font-mono text-sm font-black text-white/75">{row.interval}</td>
                      <td className="px-6 py-5 text-right font-mono text-sm font-black text-white/75">
                        {row.gapToLeader}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </motion.div>
          ) : (
            <motion.div
              key="no-data"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="mt-8 rounded-[1.9rem] border border-dashed border-white/10 bg-white/[0.02] p-10 text-center"
            >
              <Zap size={36} className="mx-auto text-white/15" />
              <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-white/55">
                {liveError || 'The live order will appear here automatically once a race is live.'}
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.section>

      <section className="glass-dark relative overflow-hidden rounded-[2.75rem] p-8 shadow-2xl lg:p-10">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.35em] text-red-400">
              Race analysis
            </p>
            <h3 className="mt-2 text-3xl font-black uppercase tracking-tighter text-white">
              Official results by race
            </h3>
          </div>
          <div className="rounded-[1.4rem] border border-white/8 bg-white/[0.03] p-4">
            <Medal size={24} className="text-red-400" />
          </div>
        </div>

        {selectedRace ? (
          <div className="mt-8 space-y-8">
            <div className="grid gap-4 md:grid-cols-3">
              <div className="rounded-[1.5rem] border border-white/8 bg-white/[0.03] p-5">
                <p className="text-[10px] font-black uppercase tracking-[0.25em] text-white/35">
                  Event
                </p>
                <p className="mt-3 text-xl font-black uppercase tracking-tight text-white">
                  {selectedRace.raceName}
                </p>
                <p className="mt-2 text-sm text-white/55">{format(parseRaceDateTime(selectedRace), 'dd MMM yyyy')}</p>
              </div>
              <div className="rounded-[1.5rem] border border-white/8 bg-white/[0.03] p-5">
                <p className="text-[10px] font-black uppercase tracking-[0.25em] text-white/35">
                  Track
                </p>
                <p className="mt-3 text-xl font-black uppercase tracking-tight text-white">
                  {selectedRace.Circuit.circuitName}
                </p>
                <p className="mt-2 text-sm text-white/55">
                  {selectedRace.Circuit.Location.locality}, {selectedRace.Circuit.Location.country}
                </p>
              </div>
              <div className="rounded-[1.5rem] border border-white/8 bg-white/[0.03] p-5">
                <p className="text-[10px] font-black uppercase tracking-[0.25em] text-white/35">
                  Status
                </p>
                <p className="mt-3 text-xl font-black uppercase tracking-tight text-white">
                  {isPast(parseRaceDateTime(selectedRace)) ? 'Completed' : 'Upcoming'}
                </p>
                <p className="mt-2 text-sm text-white/55">
                  {isPast(parseRaceDateTime(selectedRace))
                    ? 'Results and points are available.'
                    : 'This race weekend has not happened yet.'}
                </p>
              </div>
            </div>

            {selectedRaceLoading ? (
              <div className="flex items-center justify-center p-20">
                <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-t-2 border-red-600"></div>
              </div>
            ) : selectedRaceResults?.Results?.length ? (
              <div className="overflow-x-auto rounded-[1.9rem] border border-white/8 bg-black/25">
                <table className="w-full min-w-[760px] text-left">
                  <thead className="bg-white/5">
                    <tr>
                      <th className="px-6 py-4 text-[10px] font-black uppercase tracking-[0.25em] text-white/40">
                        Pos
                      </th>
                      <th className="px-6 py-4 text-[10px] font-black uppercase tracking-[0.25em] text-white/40">
                        Driver
                      </th>
                      <th className="px-6 py-4 text-[10px] font-black uppercase tracking-[0.25em] text-white/40">
                        Team
                      </th>
                      <th className="px-6 py-4 text-[10px] font-black uppercase tracking-[0.25em] text-white/40">
                        Time / Status
                      </th>
                      <th className="px-6 py-4 text-right text-[10px] font-black uppercase tracking-[0.25em] text-white/40">
                        Points
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/6">
                    {selectedRaceResults.Results.map((result) => (
                      <tr key={result.Driver.driverId} className="transition-colors hover:bg-white/5">
                        <td className="px-6 py-5 text-2xl font-black italic text-white">
                          {result.position}
                        </td>
                        <td className="px-6 py-5">
                          <div className="font-black uppercase tracking-tight text-white">
                            {result.Driver.givenName} {result.Driver.familyName}
                          </div>
                          <div className="mt-1 text-[10px] font-black uppercase tracking-[0.2em] text-white/35">
                            {result.Driver.nationality}
                          </div>
                        </td>
                        <td className="px-6 py-5 text-sm font-black uppercase tracking-[0.2em] text-white/75">
                          {result.Constructor.name}
                        </td>
                        <td className="px-6 py-5 font-mono text-sm font-black text-white/75">
                          {result.Time?.time || result.status}
                        </td>
                        <td className="px-6 py-5 text-right text-xl font-black text-red-400">
                          {result.points}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="rounded-[1.9rem] border border-dashed border-white/10 bg-white/[0.02] p-10 text-center">
                <Radio size={36} className="mx-auto text-white/15" />
                <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-white/55">
                  Official results for this event will appear after the race is finished.
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="mt-8 rounded-[1.9rem] border border-dashed border-white/10 bg-white/[0.02] p-10 text-center text-sm leading-relaxed text-white/55">
            Choose a race from the season calendar below to view it in detail.
          </div>
        )}
      </section>

      <section>
        <RaceScheduleTable
          season={F1_SEASON}
          races={races}
          featuredRound={featuredRace?.round}
          selectedRound={selectedRace?.round}
          onSelectRace={setSelectedRace}
        />
      </section>
    </div>
  );
};
