import { useState } from 'react';
import { Trophy, Users, Flag, Home } from 'lucide-react';
import { F1_SEASON } from './api/f1';
import { Navbar } from './components/Navbar';
import { Dashboard } from './components/Dashboard';
import { DriverStandingsTable } from './components/DriverStandings';
import { ConstructorStandingsTable } from './components/ConstructorStandings';
import { RaceCenter } from './components/RaceCenter';
import { motion, AnimatePresence } from 'framer-motion';

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return (
          <motion.div
            key="dashboard"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          >
            <Dashboard onNavigate={setActiveTab} />
          </motion.div>
        );
      case 'drivers':
        return (
          <motion.div
            key="drivers"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-8"
          >
            <div className="flex items-center gap-6">
              <div className="rounded-2xl bg-red-600 p-4 shadow-xl shadow-red-600/30">
                <Users size={28} className="text-white" />
              </div>
              <div>
                <h2 className="text-5xl font-black uppercase tracking-tighter text-white italic leading-none">
                  Driver <span className="text-red-600">Standings</span>
                </h2>
                <p className="mt-2 text-xs font-bold uppercase tracking-[0.3em] text-gray-500">
                  {F1_SEASON} World Championship
                </p>
              </div>
            </div>
            <DriverStandingsTable />
          </motion.div>
        );
      case 'constructors':
        return (
          <motion.div
            key="constructors"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-8"
          >
            <div className="flex items-center gap-6">
              <div className="rounded-2xl bg-red-600 p-4 shadow-xl shadow-red-600/30">
                <Trophy size={28} className="text-white" />
              </div>
              <div>
                <h2 className="text-5xl font-black uppercase tracking-tighter text-white italic leading-none">
                  Team <span className="text-red-600">Standings</span>
                </h2>
                <p className="mt-2 text-xs font-bold uppercase tracking-[0.3em] text-gray-500">
                  Constructor Championship
                </p>
              </div>
            </div>
            <div className="relative mb-8 h-80 overflow-hidden rounded-[2.5rem] group glass">
              <img
                src="./images/f1-garage.jpg"
                alt="F1 Garage"
                className="h-full w-full object-cover transition-transform duration-1000 group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
              <div className="absolute bottom-8 left-8">
                <p className="max-w-md text-lg font-medium text-gray-200 leading-relaxed italic">
                  "The pinnacle of engineering, where milliseconds define the difference between victory and defeat."
                </p>
              </div>
            </div>
            <ConstructorStandingsTable />
          </motion.div>
        );
      case 'race':
        return (
          <motion.div
            key="race"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          >
            <RaceCenter />
          </motion.div>
        );
      default:
        return <Dashboard onNavigate={setActiveTab} />;
    }
  };

  return (
    <div className="min-h-screen bg-black font-sans text-white selection:bg-red-600 selection:text-white">
      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} />

      <main className="mx-auto max-w-7xl px-4 pt-32 pb-20 sm:px-6 lg:px-8">
        <AnimatePresence mode="wait">
          {renderContent()}
        </AnimatePresence>
      </main>

      <footer className="border-t border-white/5 bg-zinc-950/50 backdrop-blur-md py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-16 md:grid-cols-3">
            <div className="space-y-6">
              <div className="flex items-center gap-2">
                <div className="rounded-lg bg-red-600 px-3 py-1 font-black tracking-tighter text-white italic shadow-lg shadow-red-600/20">
                  F1 HUB
                </div>
              </div>
              <p className="max-w-xs text-sm text-gray-400 leading-relaxed">
                Alles zur Formel 1 Saison {F1_SEASON} in einem Hub: Echtzeit-Tabellen, technischer Kalender und Deep-Race-Insights.
              </p>
            </div>
            <div>
              <h4 className="mb-8 text-xs font-black uppercase tracking-[0.3em] text-white">
                Quick Links
              </h4>
              <ul className="space-y-4">
                {['Dashboard', 'Drivers', 'Constructors', 'Race'].map((link) => (
                  <li key={link}>
                    <button
                      onClick={() => setActiveTab(link.toLowerCase())}
                      className="text-sm font-bold text-gray-500 transition-colors hover:text-red-500 uppercase tracking-widest"
                    >
                      {link}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            <div className="space-y-8">
              <h4 className="text-xs font-black uppercase tracking-[0.3em] text-white">
                Philosophy
              </h4>
              <p className="text-base text-gray-400 italic font-medium leading-relaxed">
                "I have no idols. I admire work, dedication and competence."<br />
                <span className="mt-2 block font-black uppercase tracking-widest text-white not-italic text-xs">Ayrton Senna</span>
              </p>
              <div className="flex gap-4">
                <div className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-2xl border border-white/10 bg-zinc-900 transition-all hover:border-red-600/50 hover:bg-zinc-800">
                  <Home size={20} className="text-gray-400" />
                </div>
              </div>
            </div>
          </div>
          <div className="mt-16 flex flex-col items-center justify-between gap-6 border-t border-white/5 pt-10 md:flex-row">
            <p className="text-[10px] uppercase font-black tracking-[0.3em] text-gray-600">
              © 2026 F1 HUB PROJECT. NOT AFFILIATED WITH THE FORMULA 1 COMPANIES.
            </p>
            <div className="flex items-center gap-4 text-[10px] uppercase font-black tracking-[0.2em] text-gray-600">
              DATA PROVIDED BY
              <a href="https://api.jolpi.ca/" className="text-red-500 hover:text-red-400 underline transition-colors">
                JOLPICA
              </a>
              &
              <a href="https://openf1.org/docs/" className="text-red-500 hover:text-red-400 underline transition-colors">
                OPENF1
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
