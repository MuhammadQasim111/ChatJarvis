
import React, { useState, useEffect } from 'react';
import { SystemStatus } from '../types';

const SystemStatusPanel: React.FC = () => {
  const [status, setStatus] = useState<SystemStatus>({
    cpu: 12, memory: 45, network: 'ENCRYPTED', location: 'Malibu, CA'
  });

  useEffect(() => {
    const interval = setInterval(() => {
      setStatus(prev => ({
        ...prev,
        cpu: Math.floor(Math.random() * 20) + 5,
        memory: 40 + Math.floor(Math.random() * 10)
      }));
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="bg-slate-900/80 border border-blue-500/30 rounded-lg p-4 font-orbitron text-[10px] space-y-3 uppercase tracking-wider shadow-lg">
      <div className="flex justify-between items-center border-b border-blue-500/20 pb-2">
        <span className="text-blue-400">Core Processor</span>
        <span className="text-blue-100">{status.cpu}%</span>
      </div>
      <div className="w-full bg-blue-900/30 h-1.5 rounded-full overflow-hidden">
        <div className="bg-blue-400 h-full transition-all duration-1000" style={{ width: `${status.cpu}%` }}></div>
      </div>
      <div className="flex justify-between items-center border-b border-blue-500/20 pb-2 pt-1">
        <span className="text-blue-400">Memory Load</span>
        <span className="text-blue-100">{status.memory}%</span>
      </div>
      <div className="w-full bg-blue-900/30 h-1.5 rounded-full overflow-hidden">
        <div className="bg-blue-400 h-full transition-all duration-1000" style={{ width: `${status.memory}%` }}></div>
      </div>
      <div className="grid grid-cols-2 gap-2 text-[8px] pt-1">
        <div className="bg-blue-900/20 p-2 rounded border border-blue-500/10">
          <p className="text-blue-500">Network</p>
          <p className="text-blue-200 font-bold">{status.network}</p>
        </div>
        <div className="bg-blue-900/20 p-2 rounded border border-blue-500/10">
          <p className="text-blue-500">Location</p>
          <p className="text-blue-200 font-bold">{status.location}</p>
        </div>
      </div>
    </div>
  );
};

export default SystemStatusPanel;
