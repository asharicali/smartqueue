
import React, { useState, useEffect, useCallback } from 'react';
import { Ticket, TicketStatus, ViewMode } from './types';
import TabletView from './components/TabletView';
import MonitorView from './components/MonitorView';
import StaffView from './components/StaffView';
import { announceTicket } from './services/geminiService';
import { Monitor, Tablet, Briefcase } from 'lucide-react';

const STORAGE_KEY = 'smart_queue_data';
const SETTINGS_KEY = 'smart_queue_settings';

const App: React.FC = () => {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [viewMode, setViewMode] = useState<ViewMode>('STAFF');
  const [lastIssuedId, setLastIssuedId] = useState<string | null>(null);
  const [isCalling, setIsCalling] = useState(false);
  const [maxQueueNumber, setMaxQueueNumber] = useState<number>(100);
  const [stationsCount, setStationsCount] = useState<number>(4); // Default 4 stations

  // Load data and settings on mount
  useEffect(() => {
    const savedTickets = localStorage.getItem(STORAGE_KEY);
    const savedSettings = localStorage.getItem(SETTINGS_KEY);
    
    if (savedTickets) {
      try {
        setTickets(JSON.parse(savedTickets));
      } catch (e) {
        console.error("Failed to parse queue data", e);
      }
    }

    if (savedSettings) {
      try {
        const settings = JSON.parse(savedSettings);
        if (settings.maxQueueNumber) setMaxQueueNumber(settings.maxQueueNumber);
        if (settings.stationsCount) setStationsCount(settings.stationsCount);
      } catch (e) {
        console.error("Failed to parse settings", e);
      }
    }
  }, []);

  // Persist tickets
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tickets));
  }, [tickets]);

  // Persist settings
  useEffect(() => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ maxQueueNumber, stationsCount }));
  }, [maxQueueNumber, stationsCount]);

  const handleIssueTicket = useCallback(() => {
    setTickets(prev => {
      const lastNum = prev.length > 0 
        ? Math.max(...prev.map(t => t.number))
        : 0;
      
      const nextNum = lastNum >= maxQueueNumber ? 1 : lastNum + 1;
      
      const newTicket: Ticket = {
        id: Math.random().toString(36).substr(2, 9),
        number: nextNum,
        timestamp: Date.now(),
        status: TicketStatus.WAITING
      };
      setLastIssuedId(newTicket.id);
      return [...prev, newTicket];
    });
  }, [maxQueueNumber]);

  const handleCallNext = async (stationNumber: number) => {
    const waiting = tickets
      .filter(t => t.status === TicketStatus.WAITING)
      .sort((a, b) => a.number - b.number);
    
    if (waiting.length === 0) return;

    setIsCalling(true);
    const nextTicket = waiting[0];

    // Mark current serving at THIS station as completed
    const updatedTickets = tickets.map(t => {
      if (t.status === TicketStatus.SERVING && t.station === stationNumber) {
        return { ...t, status: TicketStatus.COMPLETED };
      }
      if (t.id === nextTicket.id) {
        return { ...t, status: TicketStatus.SERVING, station: stationNumber };
      }
      return t;
    });

    setTickets(updatedTickets);

    // AI Announcement with Station
    await announceTicket(nextTicket.number, stationNumber);
    setIsCalling(false);
  };

  const handleRecall = async (stationNumber: number) => {
    const serving = tickets.find(t => t.status === TicketStatus.SERVING && t.station === stationNumber);
    if (!serving || isCalling) return;

    setIsCalling(true);
    await announceTicket(serving.number, stationNumber);
    setIsCalling(false);
  };

  const handleCompleteTicket = (id: string) => {
    setTickets(prev => prev.map(t => 
      t.id === id ? { ...t, status: TicketStatus.COMPLETED } : t
    ));
  };

  const handleReset = useCallback(() => {
    setTickets([]);
    setLastIssuedId(null);
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  const lastIssuedTicket = tickets.find(t => t.id === lastIssuedId) || null;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <nav className="bg-white border-b border-blue-100 px-6 py-2 flex items-center justify-between sticky top-0 z-50 shadow-sm">
        <div className="flex items-center gap-2">
           <div className="w-8 h-8 bg-blue-600 rounded flex items-center justify-center text-white font-black text-xs">S</div>
           <span className="font-bold text-blue-900 tracking-tight hidden sm:inline">SmartQueue</span>
        </div>
        <div className="flex bg-slate-100 p-1 rounded-xl">
          <button onClick={() => setViewMode('TABLET')} className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${viewMode === 'TABLET' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-500 hover:text-blue-600'}`}>
            <Tablet className="w-4 h-4" />
            <span className="hidden md:inline">Tablet</span>
          </button>
          <button onClick={() => setViewMode('MONITOR')} className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${viewMode === 'MONITOR' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-500 hover:text-blue-600'}`}>
            <Monitor className="w-4 h-4" />
            <span className="hidden md:inline">Monitor</span>
          </button>
          <button onClick={() => setViewMode('STAFF')} className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${viewMode === 'STAFF' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-500 hover:text-blue-600'}`}>
            <Briefcase className="w-4 h-4" />
            <span className="hidden md:inline">Staff</span>
          </button>
        </div>
        <div className="hidden lg:flex items-center gap-2 text-xs font-bold text-slate-400">
          <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></div>
          GEMINI AI LIVE
        </div>
      </nav>

      <main className="flex-1 overflow-auto">
        {viewMode === 'TABLET' && (
          <TabletView 
            onIssueTicket={handleIssueTicket} 
            lastIssuedTicket={lastIssuedTicket} 
          />
        )}
        {viewMode === 'MONITOR' && (
          <div className="h-[calc(100vh-60px)]">
            <MonitorView tickets={tickets} stationsCount={stationsCount} />
          </div>
        )}
        {viewMode === 'STAFF' && (
          <StaffView 
            tickets={tickets} 
            onCallNext={handleCallNext} 
            onRecall={handleRecall}
            onComplete={handleCompleteTicket}
            onReset={handleReset}
            isCalling={isCalling}
            maxQueueNumber={maxQueueNumber}
            setMaxQueueNumber={setMaxQueueNumber}
            stationsCount={stationsCount}
            setStationsCount={setStationsCount}
          />
        )}
      </main>
      
      <footer className="md:hidden bg-blue-900 text-white p-2 text-center text-[10px] font-bold uppercase tracking-widest">
        Active View: {viewMode}
      </footer>
    </div>
  );
};

export default App;
