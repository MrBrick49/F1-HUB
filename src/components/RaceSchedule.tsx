import { useEffect, useMemo, useState } from 'react';
import { fetchRaceSchedule, F1_SEASON } from '../api/f1';
import { Race } from '../types/f1';
import { Calendar, ChevronRight, Clock3, Flag, MapPin, Radio } from 'lucide-react';
import { addDays, addHours, format, isAfter, isPast, isWithinInterval, parseISO } from 'date-fns';
import { motion } from 'framer-motion';

interface RaceScheduleTableProps {
  season?: string;
  featuredRound?: string;
  selectedRound?: string;
  onSelectRace?: (race: Race) => void;
  races?: Race[];
}

function parseRaceDateTime(race: Race) {
  return parseISO(`${race.date}T${race.time || '00:00:00Z'}`);
}

function isRaceWeekend(race: Race, now: Date) {
  const raceStart = addDays(parseRaceDateTime(race), -2);
  const raceEnd = addHours(parseRaceDateTime(race), 4);
  return isWithinInterval(now, { start: raceStart, end: raceEnd });
}

function getRaceState(race: Race, now: Date) {
  if (isRaceWeekend(race, now)) {
    return {
      label: 'Live weekend',
      tone: 'border-red-500/40 bg-red-500/10 text-red-200',
    };
  }

  if (isAfter(parseRaceDateTime(race), now)) {
    return {
      label: 'Upcoming',
      tone: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200',
    };
  }

  return {
    label: 'Completed',
    tone: 'border-white/10 bg-white/5 text-white/60',
  };
}

export const RaceScheduleTable = ({
  season = F1_SEASON,
  featuredRound,
  selectedRound,
  onSelectRace,
  races: preloadedRaces,
}: RaceScheduleTableProps) => {
  const [races, setRaces] = useState<Race[]>(preloadedRaces || []);
  const [loading, setLoading] = useState(!preloadedRaces);

  useEffect(() => {
    if (preloadedRaces) {
      setRaces(preloadedRaces);
      setLoading(false);
      return;
    }

    const getData = async () => {
      try {
        const data = await fetchRaceSchedule(season);
        setRaces(data);
      } catch (error) {
        console.error('Error fetching race schedule:', error);
      } finally {
        setLoading(false);
      }
    };

    getData();
  }, [season, preloadedRaces]);

  const stats = useMemo(() => {
    const now = new Date();

    return {
      total: races.length,
      upcoming: races.filter((race) => isAfter(parseRaceDateTime(race), now)).length,
      completed: races.filter((race) => isPast(parseRaceDateTime(race))).length,
    };
  }, [races]);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-20">
        <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-t-2 border-red-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <p className="mb-1 text-[10px] font-black uppercase tracking-[0.4em] text-red-500">
            Season calendar
          </p>
          <h3 className="text-3xl font-black uppercase tracking-tighter text-white italic">
            Every race at a glance
          </h3>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/60">
            The calendar is laid out like an agenda so date, location, status, and quick access to
            the selected round all stay together in each row.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="glass-dark min-w-[150px] rounded-[1.5rem] p-4">
            <p className="text-[10px] font-black uppercase tracking-[0.25em] text-white/35">
              Races
            </p>
            <p className="mt-3 text-3xl font-black text-white">{stats.total}</p>
          </div>
          <div className="glass-dark min-w-[150px] rounded-[1.5rem] p-4">
            <p className="text-[10px] font-black uppercase tracking-[0.25em] text-white/35">
              Remaining
            </p>
            <p className="mt-3 text-3xl font-black text-emerald-300">{stats.upcoming}</p>
          </div>
          <div className="glass-dark min-w-[150px] rounded-[1.5rem] p-4">
            <p className="text-[10px] font-black uppercase tracking-[0.25em] text-white/35">
              Completed
            </p>
            <p className="mt-3 text-3xl font-black text-white">{stats.completed}</p>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {races.map((race, index) => {
          const now = new Date();
          const raceDate = parseRaceDateTime(race);
          const featured = featuredRound === race.round;
          const selected = selectedRound === race.round;
          const state = getRaceState(race, now);

          return (
            <motion.div
              key={`${race.season}-${race.round}`}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.03, duration: 0.35 }}
              viewport={{ once: true }}
              role="button"
              tabIndex={0}
              onClick={() => onSelectRace?.(race)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  onSelectRace?.(race);
                }
              }}
              className={`group rounded-[2rem] border p-5 transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-red-500/50 lg:p-6 ${
                selected
                  ? 'border-red-500/50 bg-red-500/10 shadow-xl shadow-red-950/20'
                  : 'border-white/8 bg-zinc-950/60 hover:border-white/15 hover:bg-white/5'
              }`}
            >
              <div className="grid gap-5 lg:grid-cols-[110px_1fr_auto] lg:items-center">
                <div className="rounded-[1.5rem] border border-white/8 bg-black/30 p-4 text-center">
                  <p className="text-[10px] font-black uppercase tracking-[0.3em] text-white/35">
                    Round {race.round}
                  </p>
                  <p className="mt-3 text-4xl font-black uppercase tracking-tighter text-white">
                    {format(raceDate, 'dd')}
                  </p>
                  <p className="text-xs font-bold uppercase tracking-[0.25em] text-white/45">
                    {format(raceDate, 'MMM yyyy')}
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex rounded-full border px-3 py-1 text-[10px] font-black uppercase tracking-[0.25em] ${state.tone}`}
                    >
                      {state.label}
                    </span>
                    {featured && !selected && (
                      <span className="inline-flex rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[10px] font-black uppercase tracking-[0.25em] text-white/75">
                        Focus
                      </span>
                    )}
                    {selected && (
                      <span className="inline-flex rounded-full border border-red-400/40 bg-white px-3 py-1 text-[10px] font-black uppercase tracking-[0.25em] text-black">
                        Selected
                      </span>
                    )}
                  </div>

                  <div>
                    <h4 className="text-2xl font-black uppercase tracking-tighter text-white transition-colors group-hover:text-red-400">
                      {race.raceName}
                    </h4>
                    <p className="mt-1 text-sm font-medium text-white/55">{race.Circuit.circuitName}</p>
                  </div>

                  <div className="grid gap-3 text-sm text-white/70 md:grid-cols-3">
                    <div className="rounded-[1.25rem] border border-white/6 bg-white/[0.03] p-3">
                      <p className="text-[10px] font-black uppercase tracking-[0.25em] text-white/35">
                        Location
                      </p>
                      <p className="mt-2 flex items-center gap-2 font-semibold text-white">
                        <MapPin size={14} className="text-red-400" />
                        {race.Circuit.Location.locality}, {race.Circuit.Location.country}
                      </p>
                    </div>
                    <div className="rounded-[1.25rem] border border-white/6 bg-white/[0.03] p-3">
                      <p className="text-[10px] font-black uppercase tracking-[0.25em] text-white/35">
                        Start
                      </p>
                      <p className="mt-2 flex items-center gap-2 font-semibold text-white">
                        <Clock3 size={14} className="text-red-400" />
                        {format(raceDate, 'EEE, dd MMM - HH:mm')}
                      </p>
                    </div>
                    <div className="rounded-[1.25rem] border border-white/6 bg-white/[0.03] p-3">
                      <p className="text-[10px] font-black uppercase tracking-[0.25em] text-white/35">
                        Source
                      </p>
                      <a
                        href={race.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(event) => event.stopPropagation()}
                        className="mt-2 flex items-center gap-2 font-semibold text-white transition-colors hover:text-red-400"
                      >
                        <Radio size={14} className="text-red-400" />
                        More info
                      </a>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-start gap-4 lg:items-end">
                  <div className="text-left lg:text-right">
                    <p className="text-[10px] font-black uppercase tracking-[0.25em] text-white/35">
                      Weekend window
                    </p>
                    <p className="mt-2 text-lg font-black uppercase tracking-tight text-white">
                      {format(raceDate, 'dd MMMM yyyy')}
                    </p>
                    <p className="text-sm font-semibold text-white/55">
                      Starts at {format(raceDate, 'HH:mm')}
                    </p>
                  </div>

                  <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-[10px] font-black uppercase tracking-[0.25em] text-white/70 transition-colors group-hover:text-white">
                    <Flag size={12} className="text-red-400" />
                    View round
                    <ChevronRight size={12} className="transition-transform group-hover:translate-x-1" />
                  </div>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      <div className="glass-dark flex flex-col gap-3 rounded-[1.75rem] p-5 text-sm text-white/60 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Calendar size={18} className="text-red-400" />
          <span>
            The calendar uses your browser's local time, making race times easier to understand at
            a glance.
          </span>
        </div>
        <div className="text-[10px] font-black uppercase tracking-[0.25em] text-white/35">
          Season {season}
        </div>
      </div>
    </div>
  );
};
