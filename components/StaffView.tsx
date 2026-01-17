
import React, { useState } from 'react';
import { Ticket, TicketStatus } from '../types';
import { Users, Bell, RotateCcw, CheckCircle2, Volume2, Settings, X, Save, Briefcase } from 'lucide-react';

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
}

const StaffView: React.FC<StaffViewProps> = ({ 
  tickets, 
  onCallNext, 
  onRecall, 
  onComplete, 
  onReset, 
  isCalling,
  maxQueueNumber,
  setMaxQueueNumber,
  stationsCount,
  setStationsCount
}) => {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [tempMax, setTempMax] = useState(maxQueueNumber);
  const [tempStations, setTempStations] = useState(stationsCount);

  const waiting = tickets.filter(t => t.status === TicketStatus.WAITING);
  
  const handleSaveSettings = () => {
    setMaxQueueNumber(tempMax);
    setStationsCount(tempStations);
    setIsSettingsOpen(false);
  };

  const stations = Array.from({ length: stationsCount }, (_, i) => i + 1);

  return (
    <div className="max-w-7xl mx-auto p-6 md:p-10 relative">
      {/* Settings Modal */}
      {isSettingsOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white w-full max-w-md rounded-[2.5rem] shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-8 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-xl font-black text-blue-900 flex items-center gap-2 uppercase tracking-tight">
                <Settings className="w-5 h-5" /> Queue Config
              </h3>
              <button onClick={() => setIsSettingsOpen(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                <X className="w-6 h-6 text-slate-400" />
              </button>
            </div>
            <div className="p-8 space-y-6">
              <div>
                <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-3">
                  Max Ticket Number
                </label>
                <input 
                  type="number" 
                  min="1" 
                  max="999"
                  value={tempMax}
                  onChange={(e) => setTempMax(parseInt(e.target.value) || 1)}
                  className="w-full bg-slate-50 border-2 border-slate-200 rounded-2xl px-6 py-3 text-xl font-black text-blue-900 focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-3">
                  Active Stations (1-10)
                </label>
                <input 
                  type="number" 
                  min="1" 
                  max="10"
                  value={tempStations}
                  onChange={(e) => setTempStations(Math.min(10, Math.max(1, parseInt(e.target.value) || 1)))}
                  className="w-full bg-slate-50 border-2 border-slate-200 rounded-2xl px-6 py-3 text-xl font-black text-blue-900 focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>
            <div className="p-8 bg-slate-50 border-t border-slate-100">
              <button 
                onClick={handleSaveSettings}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white py-4 rounded-2xl font-black flex items-center justify-center gap-2 transition-all shadow-lg active:scale-95"
              >
                <Save className="w-5 h-5" /> SAVE CHANGES
              </button>
            </div>
          </div>
        </div>
      )}

      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-10">
        <div>
          <h1 className="text-3xl font-black text-blue-900 tracking-tight">Staff Terminal</h1>
          <p className="text-slate-500 font-medium">{stationsCount} Active Service Counters</p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setIsSettingsOpen(true)} className="flex items-center gap-2 px-4 py-2 text-slate-600 hover:bg-white border border-slate-200 rounded-xl transition-all font-bold text-xs uppercase tracking-widest shadow-sm">
            <Settings className="w-4 h-4" /> Settings
          </button>
          <button onClick={() => confirm('Reset entire queue?') && onReset()} className="flex items-center gap-2 px-4 py-2 text-red-600 bg-white hover:bg-red-50 rounded-xl transition-all font-bold text-xs uppercase tracking-widest border border-red-100 shadow-sm">
            <RotateCcw className="w-4 h-4" /> Reset
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Waiting List Sidebar */}
        <div className="lg:col-span-1 bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden flex flex-col h-[700px]">
          <div className="p-6 border-b bg-slate-50/50 flex justify-between items-center">
            <h2 className="font-black text-blue-900 text-xs uppercase tracking-widest">Waiting ({waiting.length})</h2>
          </div>
          <div className="overflow-y-auto flex-1 divide-y divide-slate-100">
            {waiting.map((ticket) => (
              <div key={ticket.id} className="p-4 flex items-center gap-4">
                <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center font-black text-blue-600 border border-blue-100">
                  {ticket.number}
                </div>
                <div className="text-[10px] font-bold text-slate-400">
                  {new Date(ticket.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            ))}
            {waiting.length === 0 && (
              <div className="p-12 text-center text-slate-300 uppercase text-[10px] font-black tracking-widest">Empty</div>
            )}
          </div>
        </div>

        {/* Stations Grid */}
        <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-6">
          {stations.map(stationNum => {
            const ticketServing = tickets.find(t => t.status === TicketStatus.SERVING && t.station === stationNum);
            return (
              <div key={stationNum} className={`bg-white rounded-3xl p-6 border-2 transition-all ${ticketServing ? 'border-blue-600 shadow-xl' : 'border-slate-100 shadow-sm opacity-60'}`}>
                <div className="flex items-center justify-between mb-6">
                  <span className="bg-blue-900 text-white px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest">
                    Station {stationNum}
                  </span>
                  {ticketServing && (
                    <span className="flex items-center gap-1 text-[10px] font-black text-green-600 uppercase">
                      <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></div>
                      Active
                    </span>
                  )}
                </div>

                {ticketServing ? (
                  <div className="space-y-6">
                    <div className="text-center py-4 bg-blue-50 rounded-2xl border border-blue-100">
                      <p className="text-[10px] font-black text-blue-800 uppercase tracking-widest mb-1">Serving Ticket</p>
                      <p className="text-5xl font-black text-blue-900">#{ticketServing.number}</p>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <button 
                        onClick={() => onRecall(stationNum)}
                        disabled={isCalling}
                        className="flex items-center justify-center gap-2 py-3 bg-white border-2 border-blue-600 text-blue-600 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-blue-50 transition-colors disabled:opacity-50"
                      >
                        <Volume2 className="w-4 h-4" /> Recall
                      </button>
                      <button 
                        onClick={() => onComplete(ticketServing.id)}
                        className="flex items-center justify-center gap-2 py-3 bg-blue-600 text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-blue-700 transition-colors shadow-lg"
                      >
                        Finish
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-12 border-2 border-dashed border-slate-100 rounded-2xl">
                    <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-6 italic">Station Available</p>
                    <button
                      onClick={() => onCallNext(stationNum)}
                      disabled={isCalling || waiting.length === 0}
                      className="w-2/3 flex items-center justify-center gap-2 py-4 bg-blue-600 text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-blue-700 transition-all shadow-lg active:scale-95 disabled:bg-slate-100 disabled:text-slate-400 disabled:shadow-none"
                    >
                      <Bell className="w-4 h-4" /> Call Next
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default StaffView;
