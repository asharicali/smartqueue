
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Ticket, TicketStatus, ViewMode } from './types';
import TabletView from './components/TabletView';
import MonitorView from './components/MonitorView';
import StaffView from './components/StaffView';
import { announceTicket } from './services/geminiService';
import { Monitor, Tablet, Briefcase, Globe, Cloud, CloudOff, RefreshCw } from 'lucide-react';

const STORAGE_KEY = 'smart_queue_data';
const SETTINGS_KEY = 'smart_queue_settings';
const SYNC_CHANNEL = 'smart_queue_local_sync';

// Public endpoint for cross-device sync
// We use a deterministic mapping from syncCode to a JSONBlob ID or just store the blob ID
const CLOUD_SYNC_URL = 'https://jsonblob.com/api/jsonBlob';

const App: React.FC = () => {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [viewMode, setViewMode] = useState<ViewMode>('STAFF');
  const [lastIssuedId, setLastIssuedId] = useState<string | null>(null);
  const [isCalling, setIsCalling] = useState(false);
  const [maxQueueNumber, setMaxQueueNumber] = useState<number>(100);
  const [stationsCount, setStationsCount] = useState<number>(4);
  const [syncCode, setSyncCode] = useState<string>(''); // This will be our Blob ID for this session
  const [isCloudSynced, setIsCloudSynced] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [lastSyncTime, setLastSyncTime] = useState<number>(0);

  const broadcastChannel = useRef<BroadcastChannel | null>(null);
  const isInitialMount = useRef(true);
  const lastStateHash = useRef<string>('');

  // Helper to generate a hash of the current state to avoid redundant pushes/pulls
  const getStateHash = (t: Ticket[], s: any) => JSON.stringify({ t, s });

  // 1. URL Routing Logic
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.replace('#/', '');
      const validModes: ViewMode[] = ['STAFF', 'MONITOR', 'TABLET'];
      if (validModes.includes(hash.toUpperCase() as ViewMode)) {
        setViewMode(hash.toUpperCase() as ViewMode);
      } else {
        window.location.hash = '#/staff';
      }
    };

    window.addEventListener('hashchange', handleHashChange);
    handleHashChange();

    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // 2. Local Sync (Same Computer/Browser)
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
      console.error("Cloud push failed", e);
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
        
        // Only update if the incoming state is different from current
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
      console.error("Cloud fetch failed", e);
      setIsOnline(false);
    }
  };

  // Polling for cloud updates
  useEffect(() => {
    if (!syncCode) return;
    
    const interval = setInterval(() => {
      fetchFromCloud(syncCode);
    }, 3000); // Poll every 3 seconds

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
    setSyncCode(initialSettings.syncCode);
    
    lastStateHash.current = getStateHash(initialTickets, initialSettings);
    isInitialMount.current = false;

    // If there's a sync code, fetch immediately
    if (initialSettings.syncCode) {
      fetchFromCloud(initialSettings.syncCode);
    }
  }, []);

  // Persist and Sync Local/Cloud
  useEffect(() => {
    if (isInitialMount.current) return;
    
    const currentSettings = { maxQueueNumber, stationsCount, syncCode };
    const currentHash = getStateHash(tickets, currentSettings);
    
    if (currentHash !== lastStateHash.current) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tickets));
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(currentSettings));
      
      syncLocal({ tickets, settings: currentSettings });
      
      // If we made a local change, push it to cloud immediately
      if (syncCode) {
        pushToCloud(tickets, currentSettings);
      }
      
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
    const waiting = tickets
      .filter(t => t.status === TicketStatus.WAITING)
      .sort((a, b) => a.number - b.number);
    
    if (waiting.length === 0) return;

    setIsCalling(true);
    const nextTicket = waiting[0];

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

  // Function to create a new Cloud Session
  const createCloudSession = async () => {
    try {
      const response = await fetch(CLOUD_SYNC_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          tickets, 
          settings: { maxQueueNumber, stationsCount, syncCode: '' }, 
          lastUpdated: Date.now() 
        })
      });
      if (response.ok) {
        const location = response.headers.get('Location');
        if (location) {
          const blobId = location.split('/').pop() || '';
          setSyncCode(blobId);
          alert(`Cloud sync activated! Use code: ${blobId} on other devices.`);
        }
      }
    } catch (e) {
      alert("Failed to create cloud session. Check your internet connection.");
    }
  };

  const joinCloudSession = (code: string) => {
    if (!code) return;
    setSyncCode(code);
    fetchFromCloud(code);
  };

  const lastIssuedTicket = tickets.find(t => t.id === lastIssuedId) || null;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <nav className="bg-white border-b border-blue-100 px-6 py-2 flex items-center justify-between sticky top-0 z-50 shadow-sm">
        <div className="flex items-center gap-3">
           <div className="w-9 h-9 bg-blue-600 rounded-xl flex items-center justify-center text-white font-black text-sm shadow-lg shadow-blue-200">SQ</div>
           <div className="flex flex-col">
             <span className="font-black text-blue-900 leading-none text-sm uppercase tracking-tighter">SmartQueue Pro</span>
             <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">Unified Sync Engine</span>
           </div>
        </div>
        
        <div className="hidden md:flex bg-slate-100 p-1 rounded-2xl">
          <a href="#/tablet" className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${viewMode === 'TABLET' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400 hover:text-blue-600'}`}>
            <Tablet className="w-3.5 h-3.5" /> Tablet
          </a>
          <a href="#/monitor" className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${viewMode === 'MONITOR' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400 hover:text-blue-600'}`}>
            <Monitor className="w-3.5 h-3.5" /> Monitor
          </a>
          <a href="#/staff" className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${viewMode === 'STAFF' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400 hover:text-blue-600'}`}>
            <Briefcase className="w-3.5 h-3.5" /> Staff
          </a>
        </div>

        <div className="flex items-center gap-4">
          {syncCode ? (
            <div className={`flex items-center gap-2 px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-widest border transition-all ${isOnline ? 'bg-blue-50 border-blue-100 text-blue-600' : 'bg-red-50 border-red-100 text-red-600'}`}>
              {isOnline ? (
                <div className="flex items-center gap-2">
                  <Cloud className={`w-3.5 h-3.5 ${isCloudSynced ? 'animate-bounce' : ''}`} />
                  <span className="hidden sm:inline">Room:</span> {syncCode}
                  {isCloudSynced && <RefreshCw className="w-3 h-3 animate-spin ml-1" />}
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <CloudOff className="w-3.5 h-3.5" />
                  Offline
                </div>
              )}
            </div>
          ) : (
            <button 
              onClick={createCloudSession}
              className="px-4 py-2 bg-slate-900 text-white rounded-full text-[10px] font-black uppercase tracking-widest hover:bg-blue-600 transition-all shadow-md active:scale-95"
            >
              Go Online
            </button>
          )}
        </div>
      </nav>

      <main className="flex-1 overflow-auto bg-[#f8fafc]">
        {viewMode === 'TABLET' && (
          <TabletView onIssueTicket={handleIssueTicket} lastIssuedTicket={lastIssuedTicket} />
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
