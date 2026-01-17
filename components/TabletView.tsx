
import React, { useState } from 'react';
import { Ticket } from '../types';

interface TabletViewProps {
  onIssueTicket: () => void;
  lastIssuedTicket: Ticket | null;
}

const TabletView: React.FC<TabletViewProps> = ({ onIssueTicket, lastIssuedTicket }) => {
  const [isPrinting, setIsPrinting] = useState(false);

  const handleGetTicket = () => {
    setIsPrinting(true);
    onIssueTicket();
    setTimeout(() => {
      setIsPrinting(false);
    }, 3000);
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[80vh] p-6 text-center">
      <div className="bg-white rounded-3xl shadow-2xl p-12 max-w-md w-full border-4 border-blue-50">
        <h1 className="text-4xl font-extrabold text-blue-900 mb-4 tracking-tight">Welcome</h1>
        <p className="text-slate-500 mb-8 text-lg font-medium">Please tap below to get your queue number</p>
        
        <button
          onClick={handleGetTicket}
          disabled={isPrinting}
          className={`w-full py-10 rounded-2xl text-3xl font-black transition-all transform active:scale-95 ${
            isPrinting 
              ? 'bg-slate-100 text-slate-400 cursor-not-allowed border-slate-200 border-2' 
              : 'bg-blue-600 hover:bg-blue-700 text-white shadow-xl hover:shadow-2xl shadow-blue-200 border-b-8 border-blue-800 active:border-b-0'
          }`}
        >
          {isPrinting ? (
            <div className="flex items-center justify-center gap-3">
              <div className="animate-spin rounded-full h-8 w-8 border-b-4 border-slate-400"></div>
              <span>Processing...</span>
            </div>
          ) : (
            'GET TICKET'
          )}
        </button>

        {lastIssuedTicket && !isPrinting && (
          <div className="mt-12 p-8 bg-blue-50 rounded-2xl border-2 border-dashed border-blue-200 animate-pulse">
            <p className="text-blue-800 uppercase tracking-widest text-sm font-bold mb-2">Your Number is</p>
            <h2 className="text-8xl font-black text-blue-800">#{lastIssuedTicket.number}</h2>
            <p className="text-slate-400 mt-4 text-xs font-bold italic">Thank you for your patience</p>
          </div>
        )}
      </div>

      <div className="mt-8 text-blue-900/50 flex items-center gap-2">
        <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></div>
        <span className="text-sm font-bold uppercase tracking-tighter text-blue-700">System Live</span>
      </div>
    </div>
  );
};

export default TabletView;
