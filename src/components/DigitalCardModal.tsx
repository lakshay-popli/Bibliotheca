import React, { useState } from 'react';
import type { User } from '../lib/types';
import { X, QrCode, ShieldCheck, Download, BookOpen, Check } from 'lucide-react';

interface DigitalCardModalProps {
  user: User;
  onClose: () => void;
}

export const DigitalCardModal: React.FC<DigitalCardModalProps> = ({ user, onClose }) => {
  const [downloaded, setDownloaded] = useState(false);

  const handleDownload = () => {
    setDownloaded(true);
    setTimeout(() => setDownloaded(false), 3000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-md rounded-3xl shadow-2xl overflow-hidden p-6 space-y-6 animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1.5 font-heading">
            <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-blue-400" /> Digital Library Pass
          </span>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Holographic Membership Card */}
        <div className="p-6 rounded-2xl holographic-pass text-white shadow-2xl relative space-y-6 border border-blue-500/40">
          
          <div className="flex items-center justify-between relative z-10">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center font-black shadow-md">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <span className="font-heading font-extrabold tracking-tight text-sm block leading-none text-white">Bibliotheca</span>
                <span className="text-[10px] text-blue-300 font-mono">Member ID Card</span>
              </div>
            </div>
            <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/40 uppercase tracking-wider">
              {user.status}
            </span>
          </div>

          <div className="flex items-center gap-4 relative z-10">
            <img
              src={user.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'}
              alt={user.name}
              className="w-14 h-14 rounded-full object-cover border-2 border-blue-400 shadow-lg ring-4 ring-blue-500/20"
            />
            <div>
              <h3 className="text-base font-extrabold font-heading text-white leading-tight">{user.name}</h3>
              <p className="text-xs text-blue-300 font-medium">{user.role} Passholder</p>
              <p className="text-[11px] text-slate-300 font-mono mt-0.5">{user.memberCode}</p>
            </div>
          </div>

          {/* Barcode & QR Display */}
          <div className="p-4 rounded-xl bg-white text-slate-950 flex flex-col items-center justify-center space-y-2 shadow-inner relative z-10">
            <div className="w-32 h-32 p-2 bg-slate-950 rounded-xl flex items-center justify-center shadow-md">
              <QrCode className="w-28 h-28 text-blue-400" />
            </div>
            {/* Visual Barcode strip simulation */}
            <div className="w-full flex justify-center items-center gap-0.5 h-8 pt-1">
              {Array.from({ length: 34 }).map((_, i) => (
                <div
                  key={i}
                  className={`h-full ${i % 3 === 0 ? 'w-1 bg-slate-950' : i % 5 === 0 ? 'w-1.5 bg-slate-950' : 'w-0.5 bg-slate-800'}`}
                />
              ))}
            </div>
            <p className="font-mono text-[10px] font-bold text-slate-700 tracking-widest uppercase">{user.memberCode}</p>
          </div>

          <div className="flex items-center justify-between text-[10px] text-slate-300 font-medium relative z-10">
            <span>Expires: Dec 2027</span>
            <span>Scan at Circulation Desk</span>
          </div>

          {/* Glow effect */}
          <div className="absolute -right-8 -top-8 w-40 h-40 bg-blue-600/20 rounded-full blur-2xl pointer-events-none" />
        </div>

        {/* Action Button */}
        <button
          onClick={handleDownload}
          className={`w-full py-3 font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md ${
            downloaded
              ? 'bg-emerald-600 text-white'
              : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-extrabold shadow-blue-600/20'
          }`}
        >
          {downloaded ? (
            <>
              <Check className="w-4 h-4" /> Pass Saved to Wallet!
            </>
          ) : (
            <>
              <Download className="w-4 h-4" /> Save Pass to Wallet / Device
            </>
          )}
        </button>

      </div>
    </div>
  );
};
