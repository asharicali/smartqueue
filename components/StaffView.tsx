
import React, { useState } from 'react';
import { Ticket, TicketStatus } from '../types';
import { Users, Bell, RotateCcw, CheckCircle2, Volume2, Settings, X, Save, Copy, ExternalLink, Globe, Monitor, Tablet, Cloud, Link2, LogIn, Plus, Briefcase } from 'lucide-react';

interface StaffViewProps {
  tickets: Ticket[];
  onCallNext: (station: number) => void;
  onRecall: (station: number) => void;
  onComplete: (id: string) => void;
  onReset: () => void;
  isCalling: boolean;
  maxQueueNumber: number;
  setMaxQueueNumber: (val: number) => void;
  stationsCount: number;
  setStationsCount: (val: number) => void;
  syncCode: string;
  setSyncCode: (val: string) => void;
  onCreateCloudSession: () => void;
  onJoinCloudSession: (code: string) => void;
}

const StaffView: React.FC<StaffViewProps> = ({ 
  tickets, onCallNext, onRecall, onComplete, onReset, isCalling,
  maxQueueNumber, setMaxQueueNumber, stationsCount, setStationsCount,
  syncCode, setSyncCode, onCreateCloudSession, onJoinCloudSession
}) => {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [tempMax, setTempMax] = useState(maxQueueNumber);
  const [tempStations, setTempStations] = useState(stationsCount);
  const [tempSync, setTempSync] = useState(syncCode);

  const waiting = tickets.filter(t => t.status === TicketStatus.WAITING);
  
  const handleSaveSettings = () => {
    setMaxQueueNumber(tempMax);
    setStationsCount(tempStations);
    if (tempSync !== syncCode && tempSync.length > 0) {
      onJoinCloudSession(tempSync);
    }
    setIsSettingsOpen(false);
  };

  const copyLink = (path: string) => {
    // Include syncCode in the URL if it exists
    const url = `${window.location.origin}${window.location.pathname}#/${path}${syncCode ? '/' + syncCode : ''}`;
    navigator.clipboard.writeText(url);
    alert(`Copied ${path} sync link! Open this on your other device for automatic syncing.`);
  };

  const stations = Array.from({ length: stationsCount }, (_, i) => i + 1);

  return (
    <div className="max-w-7xl mx-auto p-6 md:p-10 relative">
      {/* Settings & Deployment Modal */}
      {isSettingsOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white w-full max-w-xl rounded-[2.5rem] shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-8 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-xl font-black text-blue-900 flex items-center gap-2 uppercase tracking-tight">
                <Settings className="w-5 h-5" /> Console Settings
              </h3>
              <button onClick={() => setIsSettingsOpen(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                <X className="w-6 h-6 text-slate-400" />
              </button>
            </div>
            
            <div className="p-8 space-y-8 max-h-[70vh] overflow-y-auto custom-scrollbar">
              {/* Cloud Sync Section */}
              <section>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Cross-Device Synchronization</label>
                {!syncCode ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <button 
                      onClick={onCreateCloudSession}
                      className="flex flex-col items-center justify-center p-6 bg-blue-50 border-2 border-blue-200 rounded-3xl hover:bg-blue-100 transition-all group"
                    >
                      <Plus className="w-6 h-6 text-blue-600 mb-2 group-hover:scale-110 transition-transform" />
                      <span className="text-xs font-black text-blue-900 uppercase">Create Room</span>
                      <p className="text-[10px] text-blue-500 font-bold mt-1">Start fresh cloud session</p>
                    </button>
                    <div className="p-6 bg-slate-50 border-2 border-slate-200 rounded-3xl">
                      <div className="flex items-center gap-2 mb-3">
                        <LogIn className="w-4 h-4 text-slate-400" />
                        <span className="text-xs font-black text-slate-900 uppercase">Join Room</span>
                      </div>
                      <div className="flex gap-2">
                        <input 
                          type="text" 
                          placeholder="Room ID"
                          value={tempSync}
                          onChange={(e) => setTempSync(e.target.value.trim())}
                          className="flex-1 bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold uppercase"
                        />
                        <button 
                          onClick={() => onJoinCloudSession(tempSync)}
                          className="bg-slate-900 text-white px-4 py-2 rounded-xl text-[10px] font-black uppercase"
                        >
                          Join
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="bg-blue-600 rounded-3xl p-6 text-white shadow-lg shadow-blue-200">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[10px] font-black uppercase tracking-widest opacity-70">Active Room ID</span>
                      <Cloud className="w-4 h-4" />
                    </div>
                    <div className="flex items-center justify-between">
                      <p className="text-2xl font-black uppercase tracking-tighter">{syncCode}</p>
                      <button onClick={() => setSyncCode('')} className="text-[10px] font-black uppercase bg-white/20 px-3 py-1 rounded-lg hover:bg-white/30">Disconnect</button>
                    </div>
                  </div>
                )}
              </section>

              {/* Station Config */}
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Max Ticket #</label>
                  <input type="number" value={tempMax} onChange={(e) => setTempMax(parseInt(e.target.value) || 1)} className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-6 py-3 text-xl font-black text-blue-900 focus:border-blue-500 transition-colors outline-none" />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Active Stations</label>
                  <input type="number" min="1" max="10" value={tempStations} onChange={(e) => setTempStations(Math.min(10, Math.max(1, parseInt(e.target.value) || 1)))} className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-6 py-3 text-xl font-black text-blue-900 focus:border-blue-500 transition-colors outline-none" />
                </div>
              </div>

              {/* Deployment Section */}
              <section>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Device Deployment Links</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button onClick={() => copyLink('monitor')} className="flex items-center justify-between p-4 bg-slate-50 hover:bg-blue-50 rounded-2xl border border-slate-200 group transition-all">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center shadow-sm">
                        <Monitor className="w-4 h-4 text-slate-400 group-hover:text-blue-600" />
                      </div>
                      <span className="text-xs font-black text-slate-700 uppercase">Monitor URL</span>
                    </div>
                    <Copy className="w-4 h-4 text-slate-300 group-hover:text-blue-400" />
                  </button>
                  <button onClick={() => copyLink('tablet')} className="flex items-center justify-between p-4 bg-slate-50 hover:bg-blue-50 rounded-2xl border border-slate-200 group transition-all">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center shadow-sm">
                        <Tablet className="w-4 h-4 text-slate-400 group-hover:text-blue-600" />
                      </div>
                      <span className="text-xs font-black text-slate-700 uppercase">Tablet URL</span>
                    </div>
                    <Copy className="w-4 h-4 text-slate-300 group-hover:text-blue-400" />
                  </button>
                </div>
                {syncCode && <p className="mt-3 text-[9px] text-blue-500 font-bold uppercase tracking-widest text-center italic">Links above include your Room ID for auto-sync</p>}
              </section>
            </div>

            <div className="p-8 bg-slate-50 border-t border-slate-100">
              <button onClick={handleSaveSettings} className="w-full bg-blue-600 hover:bg-blue-700 text-white py-4 rounded-2xl font-black flex items-center justify-center gap-2 transition-all shadow-lg active:scale-95 uppercase text-xs tracking-widest">
                <Save className="w-4 h-4" /> Save & Apply
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main UI */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 bg-blue-600 rounded-2xl flex items-center justify-center shadow-2xl shadow-blue-200">
            <Briefcase className="w-7 h-7 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-black text-blue-900 tracking-tight leading-none mb-1 uppercase">Staff Terminal</h1>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{stationsCount} Active Counters</span>
              <span className="text-slate-300">•</span>
              <div className="flex items-center gap-1.5">
                <div className={`w-1.5 h-1.5 rounded-full ${syncCode ? 'bg-green-500 animate-pulse' : 'bg-slate-300'}`}></div>
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{syncCode ? `Cloud Connected (${syncCode})` : 'Local Mode'}</span>
              </div>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setIsSettingsOpen(true)} className="flex items-center gap-2 px-5 py-3 bg-white text-slate-600 hover:bg-slate-50 border border-slate-200 rounded-2xl transition-all font-black text-[10px] uppercase tracking-widest shadow-sm">
            <Settings className="w-4 h-4" /> Config Terminal
          </button>
          <button onClick={onReset} className="flex items-center gap-2 px-5 py-3 text-red-600 bg-white hover:bg-red-50 rounded-2xl transition-all font-black text-[10px] uppercase tracking-widest border border-red-100 shadow-sm">
            <RotateCcw className="w-4 h-4" /> Reset Queue
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 items-start">
        {/* Waiting List Sidebar */}
        <div className="lg:col-span-1 bg-white rounded-[2.5rem] shadow-sm border border-slate-200 overflow-hidden flex flex-col h-[700px] sticky top-24">
          <div className="p-6 border-b bg-slate-50/50 flex justify-between items-center">
            <h2 className="font-black text-blue-900 text-[10px] uppercase tracking-widest">Waiting Queue ({waiting.length})</h2>
            <div className="w-5 h-5 bg-blue-100 rounded-full flex items-center justify-center text-[9px] font-black text-blue-600">
              {waiting.length}
            </div>
          </div>
          <div className="overflow-y-auto flex-1 divide-y divide-slate-50 custom-scrollbar">
            {waiting.map((ticket) => (
              <div key={ticket.id} className="p-5 flex items-center justify-between group hover:bg-slate-50 transition-colors">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center font-black text-blue-600 border border-slate-100 shadow-sm group-hover:scale-105 transition-transform">
                    {ticket.number}
                  </div>
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Ticket ID</p>
                    <p className="text-xs font-bold text-slate-600">{new Date(ticket.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                  </div>
                </div>
                <div className="w-2 h-2 rounded-full bg-blue-400 opacity-0 group-hover:opacity-100 transition-opacity"></div>
              </div>
            ))}
            {waiting.length === 0 && (
              <div className="flex flex-col items-center justify-center py-32 text-slate-300 opacity-50">
                <Users className="w-12 h-12 mb-4" />
                <p className="text-[10px] font-black uppercase tracking-widest">No Waiting Clients</p>
              </div>
            )}
          </div>
        </div>

        {/* Stations Grid */}
        <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-6">
          {stations.map(stationNum => {
            const ticketServing = tickets.find(t => t.status === TicketStatus.SERVING && t.station === stationNum);
            return (
              <div key={stationNum} className={`bg-white rounded-[2.5rem] p-8 border-2 transition-all duration-300 ${ticketServing ? 'border-blue-600 shadow-xl shadow-blue-100 scale-[1.02]' : 'border-slate-100 shadow-sm opacity-60 hover:opacity-100'}`}>
                <div className="flex items-center justify-between mb-8">
                  <div className="flex items-center gap-3">
                    <div className={`w-3 h-3 rounded-full ${ticketServing ? 'bg-green-500 animate-pulse' : 'bg-slate-300'}`}></div>
                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Counter {stationNum}</span>
                  </div>
                  {ticketServing && (
                    <span className="px-3 py-1 bg-green-50 text-green-600 rounded-lg text-[9px] font-black uppercase tracking-widest">In Service</span>
                  )}
                </div>

                {ticketServing ? (
                  <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2">
                    <div className="text-center py-8 bg-blue-50 rounded-3xl border border-blue-100 relative overflow-hidden group">
                      <div className="absolute top-0 right-0 w-24 h-24 bg-blue-100/30 rounded-full -mr-12 -mt-12 group-hover:scale-125 transition-transform duration-500"></div>
                      <p className="text-[10px] font-black text-blue-800 uppercase tracking-widest mb-2 relative z-10">Currently Serving</p>
                      <p className="text-7xl font-black text-blue-900 tracking-tighter relative z-10">#{ticketServing.number}</p>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <button 
                        onClick={() => onRecall(stationNum)} 
                        disabled={isCalling} 
                        className="flex items-center justify-center gap-2 py-4 bg-white border-2 border-blue-600 text-blue-600 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-blue-50 transition-all active:scale-95 disabled:opacity-50"
                      >
                        <Volume2 className="w-4 h-4" /> Recall
                      </button>
                      <button 
                        onClick={() => onComplete(ticketServing.id)} 
                        className="flex items-center justify-center gap-2 py-4 bg-blue-600 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-blue-700 transition-all shadow-lg shadow-blue-100 active:scale-95"
                      >
                        <CheckCircle2 className="w-4 h-4" /> Complete
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-16 bg-slate-50/50 rounded-3xl border-2 border-dashed border-slate-100">
                    <button 
                      onClick={() => onCallNext(stationNum)} 
                      disabled={isCalling || waiting.length === 0} 
                      className="w-2/3 flex items-center justify-center gap-2 py-5 bg-slate-900 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-blue-600 transition-all shadow-lg active:scale-95 disabled:bg-slate-100 disabled:text-slate-400 disabled:shadow-none"
                    >
                      <Bell className="w-4 h-4" /> Next Client
                    </button>
                    {waiting.length === 0 && (
                      <p className="mt-4 text-[9px] font-bold text-slate-400 uppercase tracking-widest italic">Waiting list empty</p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
      `}</style>
    </div>
  );
};

export default StaffView;
