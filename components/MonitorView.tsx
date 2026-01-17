
import React, { useState, useRef, useEffect } from 'react';
import { Ticket, TicketStatus } from '../types';
import { Play, SkipForward, Plus, List, Trash2, Video, Briefcase, LayoutGrid, X } from 'lucide-react';

interface MonitorViewProps {
  tickets: Ticket[];
  stationsCount: number;
}

interface VideoTrack {
  id: string;
  name: string;
  url: string;
}

let globalPlaylist: VideoTrack[] = [];
let globalCurrentIndex = 0;

const MonitorView: React.FC<MonitorViewProps> = ({ tickets, stationsCount }) => {
  const [playlist, setPlaylist] = useState<VideoTrack[]>(globalPlaylist);
  const [currentVideoIndex, setCurrentVideoIndex] = useState(globalCurrentIndex);
  const [showPlaylistManager, setShowPlaylistManager] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeTickets = tickets
    .filter(t => t.status === TicketStatus.SERVING)
    .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));

  const latestServing = activeTickets[0];

  const waiting = tickets
    .filter(t => t.status === TicketStatus.WAITING)
    .sort((a, b) => a.number - b.number)
    .slice(0, 10);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      // Fix: Explicitly type 'file' as File to resolve 'unknown' type errors during mapping
      const newTracks: VideoTrack[] = Array.from(files).map((file: File) => ({
        id: Math.random().toString(36).substr(2, 9),
        name: file.name,
        url: URL.createObjectURL(file)
      }));
      const updated = [...playlist, ...newTracks];
      setPlaylist(updated);
      globalPlaylist = updated;
    }
  };

  const handleVideoEnded = () => {
    if (playlist.length > 0) {
      const nextIdx = (currentVideoIndex + 1) % playlist.length;
      setCurrentVideoIndex(nextIdx);
      globalCurrentIndex = nextIdx;
    }
  };

  useEffect(() => {
    if (videoRef.current && playlist[currentVideoIndex]) {
      if (videoRef.current.src !== playlist[currentVideoIndex].url) {
        videoRef.current.load();
        videoRef.current.play().catch(e => console.log("Auto-play blocked", e));
      }
    }
  }, [currentVideoIndex, playlist]);

  return (
    <div className="flex flex-col h-full bg-slate-900 text-white overflow-hidden p-6 gap-6 font-sans">
      <header className="flex justify-between items-center bg-blue-900/20 p-4 rounded-2xl border border-blue-700/30 shadow-xl backdrop-blur-sm">
        <div className="flex items-center gap-4">
          <div className="bg-blue-600 p-2 rounded-lg shadow-lg">
            <Video className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tighter uppercase">Smart<span className="text-blue-400">Queue</span></h1>
          </div>
        </div>
        <div className="flex items-center gap-6">
          <button onClick={() => setShowPlaylistManager(true)} className="flex items-center gap-2 px-4 py-2 bg-blue-800/40 hover:bg-blue-700 rounded-xl transition-all text-xs font-bold border border-blue-600/30">
            <List className="w-4 h-4" /> Manage Media
          </button>
          <div className="text-right border-l border-blue-700/50 pl-6">
             <p className="text-xl font-mono text-blue-400">{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-12 gap-6 flex-1 min-h-0">
        <div className="col-span-12 lg:col-span-8 flex flex-col gap-6 min-h-0">
          <div className="relative flex-1 bg-black/60 rounded-3xl overflow-hidden shadow-2xl border border-blue-900/30">
            {playlist.length > 0 ? (
              <video ref={videoRef} src={playlist[currentVideoIndex]?.url} onEnded={handleVideoEnded} className="w-full h-full object-contain" autoPlay muted controls={false} />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center gap-4 opacity-40">
                <Video className="w-16 h-16 text-blue-400" />
                <p className="text-xs font-black uppercase tracking-widest">Signage Ready</p>
              </div>
            )}
          </div>

          {/* Large "Now Serving" Area */}
          <div className="bg-blue-600 rounded-3xl p-8 flex items-center justify-between shadow-2xl animate-pulse-subtle border-t-4 border-blue-500">
            <div>
              <span className="text-blue-100/60 font-black uppercase tracking-[0.4em] text-[10px] mb-2 block">LATEST CALL</span>
              <h2 className="text-9xl font-black tracking-tighter leading-none text-white drop-shadow-2xl">
                {latestServing ? `#${latestServing.number}` : '----'}
              </h2>
            </div>
            <div className="text-right">
              <p className="text-blue-100/60 font-black text-xs mb-3 uppercase tracking-widest">PROCEED TO</p>
              <div className="px-8 py-4 bg-white rounded-3xl shadow-inner inline-block">
                <p className="text-4xl font-black italic text-blue-900 tracking-tight">STATION {latestServing?.station || '--'}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar: Active Counters & Waiting */}
        <div className="col-span-12 lg:col-span-4 flex flex-col gap-6 min-h-0">
          {/* Active Grid */}
          <div className="bg-slate-800/50 rounded-3xl border border-blue-900/20 p-6 shadow-inner backdrop-blur-sm">
             <h3 className="text-xs font-black text-blue-400 uppercase tracking-[0.2em] flex items-center gap-2 mb-6">
               <LayoutGrid className="w-4 h-4" /> Active Counters
             </h3>
             <div className="grid grid-cols-2 gap-4">
               {Array.from({ length: stationsCount }, (_, i) => i + 1).map(stationNum => {
                 const ticket = tickets.find(t => t.status === TicketStatus.SERVING && t.station === stationNum);
                 return (
                   <div key={stationNum} className={`p-4 rounded-2xl border flex flex-col items-center transition-all ${ticket ? 'bg-blue-600 border-blue-400 shadow-lg' : 'bg-slate-900/40 border-slate-700/50 opacity-40'}`}>
                      <span className="text-[8px] font-black uppercase tracking-widest mb-1">STATION {stationNum}</span>
                      <span className="text-2xl font-black">{ticket ? `#${ticket.number}` : '--'}</span>
                   </div>
                 );
               })}
             </div>
          </div>

          {/* Waiting List */}
          <div className="flex-1 bg-slate-800/50 rounded-3xl border border-blue-900/20 p-6 flex flex-col min-h-0 shadow-inner overflow-hidden backdrop-blur-sm">
            <h3 className="text-xs font-black text-blue-400 uppercase tracking-[0.2em] mb-6">Queue Pipeline</h3>
            <div className="flex-1 overflow-y-auto custom-scrollbar pr-2">
               <div className="space-y-3">
                 {waiting.map((ticket) => (
                   <div key={ticket.id} className="flex items-center justify-between p-4 bg-slate-900/40 rounded-2xl border border-slate-700/30">
                     <span className="text-xl font-black">#{ticket.number}</span>
                     <span className="text-[10px] font-bold text-slate-500 uppercase">Awaiting</span>
                   </div>
                 ))}
                 {waiting.length === 0 && (
                   <div className="py-20 text-center opacity-20 uppercase font-black text-[10px] tracking-widest">Clear</div>
                 )}
               </div>
            </div>
          </div>
        </div>
      </div>

      {/* Media Manager */}
      {showPlaylistManager && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 backdrop-blur-md bg-black/70">
           <div className="bg-white w-full max-w-lg rounded-[2.5rem] p-8 text-slate-900 shadow-2xl">
              <div className="flex justify-between items-center mb-8">
                 <h2 className="text-2xl font-black text-blue-900 uppercase">Playlist</h2>
                 {/* Fixed: Added missing X icon import */}
                 <button onClick={() => setShowPlaylistManager(false)} className="p-2 hover:bg-slate-100 rounded-full"><X className="w-6 h-6" /></button>
              </div>
              <div className="space-y-4 mb-8 max-h-[400px] overflow-y-auto px-1">
                 {playlist.map((track, idx) => (
                   <div key={track.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                      <p className="text-sm font-bold truncate pr-4">{idx + 1}. {track.name}</p>
                      <button onClick={() => setPlaylist(playlist.filter(t => t.id !== track.id))} className="text-red-500"><Trash2 className="w-4 h-4" /></button>
                   </div>
                 ))}
              </div>
              <input type="file" ref={fileInputRef} onChange={handleFileUpload} multiple accept="video/*" className="hidden" />
              <button onClick={() => fileInputRef.current?.click()} className="w-full bg-blue-600 text-white py-4 rounded-2xl font-black uppercase text-xs tracking-widest shadow-lg">+ Add Media</button>
           </div>
        </div>
      )}

      <style>{`
        .animate-pulse-subtle { animation: pulse-subtle 3s infinite; }
        @keyframes pulse-subtle { 0%, 100% { opacity: 1; } 50% { opacity: 0.95; } }
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #2563eb; border-radius: 10px; }
      `}</style>
    </div>
  );
};

export default MonitorView;
