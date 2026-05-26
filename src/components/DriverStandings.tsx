import { useEffect, useState } from 'react';
import { fetchDriverStandings } from '../api/f1';
import { DriverStanding } from '../types/f1';
import { Trophy, Zap } from 'lucide-react';
import { motion } from 'framer-motion';

export const DriverStandingsTable = () => {
  const [standings, setStandings] = useState<DriverStanding[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const getData = async () => {
      try {
        const data = await fetchDriverStandings();
        setStandings(data);
      } catch (error) {
        console.error('Error fetching driver standings:', error);
      } finally {
        setLoading(false);
      }
    };
    getData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-20">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-red-600"></div>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-[2.5rem] glass-dark shadow-2xl">
      <table className="w-full text-left">
        <thead className="bg-white/5">
          <tr>
            <th className="px-8 py-6 text-[10px] font-black text-white/40 uppercase tracking-[0.4em]">Rank</th>
            <th className="px-8 py-6 text-[10px] font-black text-white/40 uppercase tracking-[0.4em]">Driver Portfolio</th>
            <th className="px-8 py-6 text-[10px] font-black text-white/40 uppercase tracking-[0.4em] hidden sm:table-cell">Constructor</th>
            <th className="px-8 py-6 text-[10px] font-black text-white/40 uppercase tracking-[0.4em]">PTS</th>
            <th className="px-8 py-6 text-[10px] font-black text-white/40 uppercase tracking-[0.4em] hidden md:table-cell">Victories</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/5">
          {standings.map((standing, index) => {
            const pos = parseInt(standing.position);
            return (
              <motion.tr 
                initial={{ opacity: 0, x: -10 }}
                whileInView={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                viewport={{ once: true }}
                key={standing.Driver.driverId} 
                className="hover:bg-white/5 transition-colors group"
              >
                <td className="px-8 py-6">
                  <div className="flex items-center gap-4">
                    <span className={`w-1.5 h-10 rounded-full transition-all group-hover:h-12 ${
                      pos === 1 ? 'bg-yellow-500 shadow-[0_0_12px_rgba(234,179,8,0.5)]' :
                      pos === 2 ? 'bg-slate-300 shadow-[0_0_12px_rgba(203,213,225,0.4)]' :
                      pos === 3 ? 'bg-amber-600 shadow-[0_0_12px_rgba(217,119,6,0.4)]' :
                      'bg-white/10'
                    }`} />
                    <span className={`font-black text-2xl italic tracking-tighter ${
                      pos <= 3 ? 'text-white' : 'text-white/60'
                    }`}>{standing.position}</span>
                  </div>
                </td>
                <td className="px-8 py-6">
                  <div className="flex items-center gap-4">
                    <div>
                      <div className="font-black text-white text-xl group-hover:text-red-500 transition-colors uppercase tracking-tight leading-none">
                        {standing.Driver.givenName} <span className="text-2xl">{standing.Driver.familyName}</span>
                      </div>
                      <div className="text-[10px] text-gray-500 font-black tracking-[0.2em] uppercase mt-2 italic">
                        {standing.Driver.nationality}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-8 py-6 hidden sm:table-cell">
                  <span className="text-white/70 font-black uppercase tracking-widest text-xs italic">
                    {standing.Constructors[0]?.name}
                  </span>
                </td>
                <td className="px-8 py-6">
                  <div className="flex items-center gap-2">
                    <span className="bg-red-600/10 text-red-600 font-black text-xl px-4 py-2 rounded-2xl border border-red-600/20 italic shadow-lg shadow-red-600/5">
                      {standing.points}
                    </span>
                  </div>
                </td>
                <td className="px-8 py-6 hidden md:table-cell">
                  <div className="flex items-center gap-3 text-white/30 font-black italic">
                    <Trophy size={18} className={parseInt(standing.wins) > 0 ? 'text-yellow-500 drop-shadow-[0_0_8px_rgba(234,179,8,0.3)]' : 'opacity-20'} />
                    <span className={parseInt(standing.wins) > 0 ? 'text-white text-lg' : ''}>{standing.wins}</span>
                  </div>
                </td>
              </motion.tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

