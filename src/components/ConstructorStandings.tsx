import { useEffect, useState } from 'react';
import { fetchConstructorStandings } from '../api/f1';
import { ConstructorStanding } from '../types/f1';
import { Trophy, Zap } from 'lucide-react';
import { motion } from 'framer-motion';

export const ConstructorStandingsTable = () => {
  const [standings, setStandings] = useState<ConstructorStanding[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const getData = async () => {
      try {
        const data = await fetchConstructorStandings();
        setStandings(data);
      } catch (error) {
        console.error('Error fetching constructor standings:', error);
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
            <th className="px-8 py-6 text-[10px] font-black text-white/40 uppercase tracking-[0.4em]">Constructor Entity</th>
            <th className="px-8 py-6 text-[10px] font-black text-white/40 uppercase tracking-[0.4em]">Base</th>
            <th className="px-8 py-6 text-[10px] font-black text-white/40 uppercase tracking-[0.4em]">PTS</th>
            <th className="px-8 py-6 text-[10px] font-black text-white/40 uppercase tracking-[0.4em]">Victories</th>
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
                key={standing.Constructor.constructorId} 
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
                    <span className={`text-2xl font-black italic tracking-tighter ${
                      pos <= 3 ? 'text-white' : 'text-white/60'
                    }`}>
                      {standing.position}
                    </span>
                  </div>
                </td>
                <td className="px-8 py-6">
                  <div className="flex items-center gap-4">
                    <div className="font-black text-white group-hover:text-red-500 transition-colors uppercase tracking-tight text-xl leading-none italic">
                      {standing.Constructor.name}
                    </div>
                  </div>
                </td>
                <td className="px-8 py-6 text-white/40 font-black uppercase tracking-[0.2em] text-[10px] italic">
                  {standing.Constructor.nationality}
                </td>
                <td className="px-8 py-6">
                  <span className="bg-white/5 text-white font-black px-4 py-2 rounded-2xl border border-white/10 italic text-lg shadow-lg">
                    {standing.points}
                  </span>
                </td>
                <td className="px-8 py-6">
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

