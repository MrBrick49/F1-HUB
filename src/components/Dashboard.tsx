import { useEffect, useState } from 'react';
import { fetchLastRaceResults, fetchDriverStandings, F1_SEASON } from '../api/f1';
import { Race, DriverStanding } from '../types/f1';
import { Trophy, ArrowRight, MapPin, Zap } from 'lucide-react';
import { motion } from 'framer-motion';

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.5,
      ease: [0.16, 1, 0.3, 1],
    },
  },
};

export const Dashboard = ({ onNavigate }: { onNavigate: (tab: string) => void }) => {
  const [lastRace, setLastRace] = useState<Race | null>(null);
  const [topDrivers, setTopDrivers] = useState<DriverStanding[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const getData = async () => {
      try {
        const [lastRaceData, standingsData] = await Promise.all([
          fetchLastRaceResults(),
          fetchDriverStandings(),
        ]);
        setLastRace(lastRaceData);
        setTopDrivers(standingsData.slice(0, 3));
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };
    getData();
  }, []);

  if (loading) {
    return (
      <div className="mt-20 flex items-center justify-center p-20">
        <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-t-2 border-red-600"></div>
      </div>
    );
  }

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="space-y-12 pb-20"
    >
      <motion.section
        variants={item}
        className="group relative h-[500px] w-full overflow-hidden rounded-[3rem] shadow-2xl shadow-red-900/10 md:h-[700px]"
      >
        <div className="absolute inset-0">
          <img
            src="./images/f1-hero.jpg"
            alt="F1 Hero"
            className="h-full w-full object-cover transition-transform duration-[2000ms] group-hover:scale-110"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black via-black/40 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent" />
        </div>

        <div className="absolute inset-0 flex max-w-5xl flex-col justify-center px-8 md:px-16">
          <motion.div
            initial={{ x: -20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="mb-6 flex w-fit items-center gap-3 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 backdrop-blur-md"
          >
            <div className="h-2 w-2 animate-pulse rounded-full bg-red-600 shadow-[0_0_8px_rgba(220,38,38,0.8)]" />
            <span className="text-[10px] font-black uppercase tracking-[0.3em] text-white">
              {F1_SEASON} HUB LIVE
            </span>
          </motion.div>

          <h1 className="mb-8 text-5xl font-black italic leading-[0.9] tracking-tighter text-white drop-shadow-2xl md:text-8xl">
            SPEED IS <br />
            <span className="bg-gradient-to-r from-red-600 to-red-400 bg-clip-text text-transparent">
              UNCOMPROMISING
            </span>
          </h1>

          <p className="mb-12 max-w-xl text-lg font-medium leading-relaxed text-gray-300 drop-shadow md:text-xl">
            Dive into the world of Formula 1 with live data, sharp analysis, and a full view of
            the {F1_SEASON} season.
          </p>

          <div className="flex flex-wrap gap-6">
            <button
              onClick={() => onNavigate('drivers')}
              className="group/btn flex items-center gap-3 rounded-2xl bg-red-600 px-10 py-4 text-sm font-black uppercase tracking-widest text-white transition-all hover:-translate-y-1 hover:bg-red-700 hover:shadow-2xl hover:shadow-red-600/40"
            >
              Explore Drivers
              <motion.div animate={{ x: [0, 5, 0] }} transition={{ repeat: Infinity, duration: 1.5 }}>
                <ArrowRight size={20} className="transition-transform group-hover/btn:translate-x-1" />
              </motion.div>
            </button>
            <button
              onClick={() => onNavigate('race')}
              className="glass group/btn rounded-2xl px-10 py-4 text-sm font-black uppercase tracking-widest text-white transition-all hover:-translate-y-1 hover:bg-white/20"
            >
              Race Overview
            </button>
          </div>
        </div>

        <div className="absolute bottom-10 right-10 hidden flex-col items-end gap-1 opacity-40 lg:flex">
          <Zap size={60} className="text-red-600" />
          <p className="vertical-text text-[10px] font-black uppercase tracking-[0.5em] text-white">
            PREMIUM TRACKING
          </p>
        </div>
      </motion.section>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
        {lastRace && (
          <motion.div
            variants={item}
            whileHover={{ y: -5 }}
            className="group glass-dark relative overflow-hidden rounded-[2.5rem] p-10 shadow-xl"
          >
            <div className="mb-10 flex items-center justify-between">
              <div>
                <p className="mb-2 text-[10px] font-black uppercase tracking-[0.4em] text-red-500">
                  Previous Round
                </p>
                <h2 className="text-3xl font-black uppercase tracking-tighter text-white italic">
                  Latest Results
                </h2>
                <div className="mt-2 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-gray-400">
                  <MapPin size={14} className="text-red-600" />
                  {lastRace.Circuit.Location.locality}, {lastRace.Circuit.Location.country}
                </div>
              </div>
              <div className="rounded-[2rem] border border-white/5 bg-white/5 p-4 transition-all group-hover:border-red-600/30">
                <Trophy
                  size={32}
                  className="text-yellow-500 drop-shadow-[0_0_8px_rgba(234,179,8,0.3)]"
                />
              </div>
            </div>

            <div className="space-y-4">
              {lastRace.Results?.slice(0, 3).map((result, idx) => (
                <div
                  key={result.Driver.driverId}
                  className="group flex items-center justify-between rounded-3xl border border-white/5 bg-white/2 p-5 transition-all hover:border-red-600/30"
                >
                  <div className="flex items-center gap-6">
                    <span
                      className={`text-3xl font-black italic ${
                        idx === 0 ? 'text-yellow-500' : idx === 1 ? 'text-slate-300' : 'text-amber-600'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <div>
                      <div className="text-lg font-black uppercase tracking-tight text-white transition-colors group-hover:text-red-500">
                        {result.Driver.familyName}
                      </div>
                      <div className="mt-1 text-[10px] font-black uppercase tracking-widest text-gray-500">
                        {result.Constructor.name}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-sm font-black text-white">
                      {result.Time?.time || result.status}
                    </div>
                    <div className="mt-1 flex items-center justify-end gap-1 text-[10px] font-black uppercase tracking-widest text-red-500">
                      <Zap size={10} />
                      +{result.points} PTS
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-10 flex flex-col items-center border-t border-white/5 pt-10">
              <p className="mb-4 text-[11px] font-black uppercase tracking-[0.3em] text-white/30">
                Venue
              </p>
              <h3 className="max-w-xs text-center text-2xl font-black uppercase tracking-tighter text-white italic">
                {lastRace.raceName}
              </h3>
            </div>

            <div className="pointer-events-none absolute -bottom-10 -right-10 opacity-[0.03] transition-opacity group-hover:opacity-[0.05]">
              <Trophy size={300} className="text-white" />
            </div>
          </motion.div>
        )}

        <motion.div
          variants={item}
          whileHover={{ y: -5 }}
          className="glass-dark relative overflow-hidden rounded-[2.5rem] p-10 shadow-xl"
        >
          <div className="mb-10 flex items-center justify-between">
            <div>
              <p className="mb-2 text-[10px] font-black uppercase tracking-[0.4em] text-red-500">
                Championship
              </p>
              <h2 className="text-3xl font-black uppercase tracking-tighter text-white italic">
                Championship Leaders
              </h2>
            </div>
            <div className="rounded-[2rem] border border-red-600/20 bg-red-600/20 p-4">
              <Zap size={32} className="text-red-500" />
            </div>
          </div>

          <div className="relative z-10 space-y-8">
            {topDrivers.map((standing, idx) => (
              <div key={standing.Driver.driverId} className="group">
                <div className="mb-3 flex items-center gap-6">
                  <div
                    className={`flex h-14 w-14 items-center justify-center rounded-2xl border text-2xl font-black transition-all ${
                      idx === 0
                        ? 'border-yellow-500 bg-yellow-500 text-black shadow-lg shadow-yellow-500/20'
                        : idx === 1
                          ? 'border-white/20 bg-white/10 text-white'
                          : 'border-white/10 bg-white/5 text-white/80'
                    }`}
                  >
                    {idx + 1}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-xl font-black uppercase tracking-tighter text-white transition-colors group-hover:text-red-500">
                          {standing.Driver.givenName} {standing.Driver.familyName}
                        </h3>
                        <p className="mt-1 text-[10px] font-black uppercase tracking-[0.2em] text-gray-500">
                          {standing.Constructors[0]?.name}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-black italic leading-none text-white">
                          {standing.points}
                        </p>
                        <p className="mt-1 text-[10px] font-black uppercase tracking-tighter text-red-600">
                          points
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="ml-20 h-1.5 overflow-hidden rounded-full bg-white/5">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{
                      width: `${(parseInt(standing.points) / parseInt(topDrivers[0].points)) * 100}%`,
                    }}
                    transition={{ duration: 1, delay: 0.5 + idx * 0.1 }}
                    className={`relative h-full ${
                      idx === 0 ? 'bg-yellow-500' : idx === 1 ? 'bg-white' : 'bg-red-600'
                    }`}
                  >
                    <div className="absolute inset-0 animate-shimmer bg-[linear-gradient(90deg,transparent_0%,rgba(255,255,255,0.4)_50%,transparent_100%)]" />
                  </motion.div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-12">
            <button
              onClick={() => onNavigate('drivers')}
              className="w-full rounded-[1.5rem] border border-white/5 bg-white/5 py-5 text-[10px] font-black uppercase tracking-[0.3em] text-white transition-all hover:border-red-600/30 hover:bg-white/10 active:scale-[0.98]"
            >
              View Full Standings
            </button>
          </div>

          <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 opacity-[0.02]">
            <Zap size={400} className="text-white" />
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
};
