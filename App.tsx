
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Ticket, TicketStatus, ViewMode } from './types';
import TabletView from './components/TabletView';
import MonitorView from './components/MonitorView';
import StaffView from './components/StaffView';
import { announceTicket } from './services/geminiService';
import { Monitor, Tablet, Briefcase, Globe, Cloud, CloudOff, RefreshCw, Link2, LogIn, X } from 'lucide-react';

const STORAGE_KEY = 'smart_queue_data';
const SETTINGS_KEY = 'smart_queue_settings';
const SYNC_CHANNEL = 'smart_queue_local_sync';

// Public endpoint for cross-device sync
const CLOUD_SYNC_URL = 'https://jsonblob.com/api/jsonBlob';

const App: React.FC = () => {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [viewMode, setViewMode] = useState<ViewMode>('STAFF');
  const [lastIssuedId, setLastIssuedId] = useState<string | null>(null);
  const [isCalling, setIsCalling] = useState(false);
  const [maxQueueNumber, setMaxQueueNumber] = useState<number>(100);
  const [stationsCount, setStationsCount] = useState<number>(4);
  const [syncCode, setSyncCode] = useState<string>(''); 
  const [isCloudSynced, setIsCloudSynced] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [lastSyncTime, setLastSyncTime] = useState<number>(0);
  const [showJoinPrompt, setShowJoinPrompt] = useState(false);

  const broadcastChannel = useRef<BroadcastChannel | null>(null);
  const isInitialMount = useRef(true);
  const lastStateHash = useRef<string>('');

  const getStateHash = (t: Ticket[], s: any) => JSON.stringify({ t, s });

  // 1. URL Routing & Auto-Join Logic
  useEffect(() => {
    const handleHashChange = () => {
      const parts = window.location.hash.replace('#/', '').split('/');
      const mode = parts[0]?.toUpperCase() as ViewMode;
      const room = parts[1];

      const validModes: ViewMode[] = ['STAFF', 'MONITOR', 'TABLET'];
      if (validModes.includes(mode)) {
        setViewMode(mode);
      } else {
        window.location.hash = '#/staff';
      }

      // If a room code is in the URL, auto-join it
      if (room && room !== syncCode) {
        setSyncCode(room);
        fetchFromCloud(room);
      }
    };

    window.addEventListener('hashchange', handleHashChange);
    handleHashChange();

    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [syncCode]);

  // 2. Local Sync (BroadcastChannel)
  useEffect(() => {
    broadcastChannel.current = new BroadcastChannel(SYNC_CHANNEL);
    broadcastChannel.current.onmessage = (event) => {
      if (event.data.type === 'UPDATE_ALL') {
        const { tickets: newTickets, settings } = event.data.payload;
        setTickets(newTickets);
        setMaxQueueNumber(settings.maxQueueNumber);
        setStationsCount(settings.stationsCount);
        setSyncCode(settings.syncCode);
      }
    };
    return () => broadcastChannel.current?.close();
  }, []);

  const syncLocal = (data: { tickets: Ticket[], settings: any }) => {
    broadcastChannel.current?.postMessage({ type: 'UPDATE_ALL', payload: data });
  };

  // 3. Cloud Sync Logic
  const pushToCloud = async (currentTickets: Ticket[], currentSettings: any) => {
    if (!currentSettings.syncCode) return;
    try {
      const response = await fetch(`${CLOUD_SYNC_URL}/${currentSettings.syncCode}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tickets: currentTickets, settings: currentSettings, lastUpdated: Date.now() })
      });
      if (response.ok) {
        setIsCloudSynced(true);
        setLastSyncTime(Date.now());
        setTimeout(() => setIsCloudSynced(false), 2000);
      }
    } catch (e) {
      setIsOnline(false);
    }
  };

  const fetchFromCloud = async (id: string) => {
    if (!id) return;
    try {
      const response = await fetch(`${CLOUD_SYNC_URL}/${id}`);
      if (response.ok) {
        const data = await response.json();
        const incomingHash = getStateHash(data.tickets, data.settings);
        if (incomingHash !== lastStateHash.current) {
          setTickets(data.tickets);
          setMaxQueueNumber(data.settings.maxQueueNumber);
          setStationsCount(data.settings.stationsCount);
          lastStateHash.current = incomingHash;
          setLastSyncTime(data.lastUpdated || Date.now());
        }
        setIsOnline(true);
      }
    } catch (e) {
      setIsOnline(false);
    }
  };

  useEffect(() => {
    if (!syncCode) return;
    const interval = setInterval(() => fetchFromCloud(syncCode), 3000);
    return () => clearInterval(interval);
  }, [syncCode]);

  // Initial Load
  useEffect(() => {
    const savedTickets = localStorage.getItem(STORAGE_KEY);
    const savedSettings = localStorage.getItem(SETTINGS_KEY);
    
    let initialTickets = [];
    let initialSettings = { maxQueueNumber: 100, stationsCount: 4, syncCode: '' };

    if (savedTickets) initialTickets = JSON.parse(savedTickets);
    if (savedSettings) initialSettings = { ...initialSettings, ...JSON.parse(savedSettings) };

    setTickets(initialTickets);
    setMaxQueueNumber(initialSettings.maxQueueNumber);
    setStationsCount(initialSettings.stationsCount);
    
    // Room logic: URL room priority > Saved room
    const urlParts = window.location.hash.replace('#/', '').split('/');
    const urlRoom = urlParts[1];
    const finalRoom = urlRoom || initialSettings.syncCode;
    
    setSyncCode(finalRoom);
    lastStateHash.current = getStateHash(initialTickets, initialSettings);
    isInitialMount.current = false;

    if (finalRoom) fetchFromCloud(finalRoom);
  }, []);

  // Sync state changes
  useEffect(() => {
    if (isInitialMount.current) return;
    const currentSettings = { maxQueueNumber, stationsCount, syncCode };
    const currentHash = getStateHash(tickets, currentSettings);
    
    if (currentHash !== lastStateHash.current) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tickets));
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(currentSettings));
      syncLocal({ tickets, settings: currentSettings });
      if (syncCode) pushToCloud(tickets, currentSettings);
      lastStateHash.current = currentHash;
    }
  }, [tickets, maxQueueNumber, stationsCount, syncCode]);

  // Actions
  const handleIssueTicket = useCallback(() => {
    setTickets(prev => {
      const lastNum = prev.length > 0 ? Math.max(...prev.map(t => t.number)) : 0;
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
    const waiting = tickets.filter(t => t.status === TicketStatus.WAITING).sort((a, b) => a.number - b.number);
    if (waiting.length === 0) return;
    setIsCalling(true);
    const nextTicket = waiting[0];
    const updatedTickets = tickets.map(t => {
      if (t.status === TicketStatus.SERVING && t.station === stationNumber) return { ...t, status: TicketStatus.COMPLETED };
      if (t.id === nextTicket.id) return { ...t, status: TicketStatus.SERVING, station: stationNumber };
      return t;
    });
    setTickets(updatedTickets);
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
    setTickets(prev => prev.map(t => t.id === id ? { ...t, status: TicketStatus.COMPLETED } : t));
  };

  const handleReset = useCallback(() => {
    if (confirm('Are you sure you want to reset the entire queue?')) {
      setTickets([]);
      setLastIssuedId(null);
      localStorage.removeItem(STORAGE_KEY);
    }
  }, []);

  const createCloudSession = async () => {
    try {
      const response = await fetch(CLOUD_SYNC_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tickets, settings: { maxQueueNumber, stationsCount, syncCode: '' }, lastUpdated: Date.now() })
      });
      if (response.ok) {
        const location = response.headers.get('Location');
        if (location) {
          const blobId = location.split('/').pop() || '';
          setSyncCode(blobId);
          window.location.hash = `#/${viewMode.toLowerCase()}/${blobId}`;
        }
      }
    } catch (e) {
      alert("Failed to create cloud session.");
    }
  };

  const joinCloudSession = (code: string) => {
    if (!code) return;
    const cleanCode = code.trim();
    setSyncCode(cleanCode);
    window.location.hash = `#/${viewMode.toLowerCase()}/${cleanCode}`;
    fetchFromCloud(cleanCode);
    setShowJoinPrompt(false);
  };

  const lastIssuedTicket = tickets.find(t => t.id === lastIssuedId) || null;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <nav className="bg-white border-b border-blue-100 px-6 py-2 flex items-center justify-between sticky top-0 z-50 shadow-sm">
        <div className="flex items-center gap-3">
           <div className="w-9 h-9 bg-blue-600 rounded-xl flex items-center justify-center text-white font-black text-sm shadow-lg shadow-blue-200">SQ</div>
           <div className="flex flex-col">
             <span className="font-black text-blue-900 leading-none text-sm uppercase tracking-tighter">SmartQueue Pro</span>
             <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">Global Cloud Sync</span>
           </div>
        </div>
        
        <div className="hidden md:flex bg-slate-100 p-1 rounded-2xl">
          <a href={`#/tablet${syncCode ? '/' + syncCode : ''}`} className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${viewMode === 'TABLET' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400 hover:text-blue-600'}`}>
            <Tablet className="w-3.5 h-3.5" /> Tablet
          </a>
          <a href={`#/monitor${syncCode ? '/' + syncCode : ''}`} className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${viewMode === 'MONITOR' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400 hover:text-blue-600'}`}>
            <Monitor className="w-3.5 h-3.5" /> Monitor
          </a>
          <a href={`#/staff${syncCode ? '/' + syncCode : ''}`} className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${viewMode === 'STAFF' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400 hover:text-blue-600'}`}>
            <Briefcase className="w-3.5 h-3.5" /> Staff
          </a>
        </div>

        <div className="flex items-center gap-4">
          {!syncCode && viewMode !== 'STAFF' && (
            <button onClick={() => setShowJoinPrompt(true)} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-full text-[10px] font-black uppercase tracking-widest hover:bg-blue-700 transition-all shadow-md active:scale-95">
              <LogIn className="w-3.5 h-3.5" /> Connect to Room
            </button>
          )}
          {syncCode ? (
            <div className={`flex items-center gap-2 px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-widest border transition-all ${isOnline ? 'bg-blue-50 border-blue-100 text-blue-600' : 'bg-red-50 border-red-100 text-red-600'}`}>
              <Cloud className={`w-3.5 h-3.5 ${isCloudSynced ? 'animate-bounce' : ''}`} />
              <span className="hidden sm:inline">Room:</span> {syncCode}
            </div>
          ) : viewMode === 'STAFF' && (
            <button onClick={createCloudSession} className="px-4 py-2 bg-slate-900 text-white rounded-full text-[10px] font-black uppercase tracking-widest hover:bg-blue-600 transition-all shadow-md active:scale-95">Go Online</button>
          )}
        </div>
      </nav>

      {/* Join Prompt Modal for Tablet/Monitor */}
      {showJoinPrompt && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-slate-900/80 backdrop-blur-md">
          <div className="bg-white w-full max-w-sm rounded-[2.5rem] p-8 shadow-2xl animate-in zoom-in duration-200">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-black text-blue-900 uppercase">Connect Device</h3>
              <button onClick={() => setShowJoinPrompt(false)} className="p-2 hover:bg-slate-100 rounded-full"><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <p className="text-xs text-slate-500 font-medium mb-6">Enter the Cloud Sync ID from your Staff Terminal to sync this device.</p>
            <div className="space-y-4">
              <input 
                type="text" 
                placeholder="Enter Room ID" 
                className="w-full bg-slate-50 border-2 border-slate-200 rounded-2xl px-6 py-4 text-center font-black text-blue-900 uppercase focus:border-blue-500 outline-none"
                onKeyDown={(e) => e.key === 'Enter' && joinCloudSession((e.target as HTMLInputElement).value)}
              />
              <button 
                onClick={(e) => {
                  const input = (e.currentTarget.previousSibling as HTMLInputElement);
                  joinCloudSession(input.value);
                }}
                className="w-full bg-blue-600 text-white py-4 rounded-2xl font-black uppercase text-xs tracking-widest shadow-lg shadow-blue-100 active:scale-95"
              >
                Sync Now
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="flex-1 overflow-auto bg-[#f8fafc]">
        {viewMode === 'TABLET' && <TabletView onIssueTicket={handleIssueTicket} lastIssuedTicket={lastIssuedTicket} />}
        {viewMode === 'MONITOR' && <div className="h-[calc(100vh-60px)]"><MonitorView tickets={tickets} stationsCount={stationsCount} /></div>}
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
            syncCode={syncCode}
            setSyncCode={setSyncCode}
            onCreateCloudSession={createCloudSession}
            onJoinCloudSession={joinCloudSession}
          />
        )}
      </main>
    </div>
  );
};

export default App;
