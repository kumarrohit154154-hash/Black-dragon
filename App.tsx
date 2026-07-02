import React from "react";
import UserPanel from "./components/UserPanel";
import { Flame } from "lucide-react";

export default function App() {
  return (
    <div id="app-root" className="min-h-screen bg-black text-gray-100 flex flex-col font-sans">
      
      {/* Upper Navigation/Header Bar */}
      <div className="bg-stone-950/70 backdrop-blur-md border-b border-stone-900 sticky top-0 z-50">
        <div className="max-w-md mx-auto w-full px-4 py-3 flex justify-between items-center">
          <div className="flex items-center space-x-1.5 selection:bg-amber-500">
            <Flame className="w-4 h-4 text-amber-500 animate-pulse" />
            <span className="text-[11px] font-black tracking-widest uppercase text-stone-300">
              WinGo Premium Signal Client
            </span>
          </div>
          
          <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider bg-emerald-950/40 px-2.5 py-0.5 rounded-full border border-emerald-500/10">
            Secure Matcher Active
          </span>
        </div>
      </div>

      {/* Main Container Viewport */}
      <main className="flex-grow">
        <div id="user-view" className="animate-fadeIn">
          <UserPanel />
        </div>
      </main>

      {/* Persistent Fine Footer */}
      <footer className="w-full text-center py-4 text-[10px] text-stone-600 border-t border-stone-900 mt-12 bg-stone-950/20 font-mono">
        <div>Predictor Protocol © 2026. Premium Security Audit Passed.</div>
      </footer>
    </div>
  );
}

