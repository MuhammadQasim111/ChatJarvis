
import React from 'react';

interface ArcReactorProps {
  isActive?: boolean;
}

const ArcReactor: React.FC<ArcReactorProps> = ({ isActive = false }) => {
  return (
    <div className="relative flex items-center justify-center w-32 h-32">
      <div className={`absolute w-full h-full rounded-full border-4 border-blue-500/30 ${isActive ? 'animate-spin' : ''}`} style={{ animationDuration: '10s' }}></div>
      <div className={`absolute w-3/4 h-3/4 rounded-full border-2 border-blue-400/50 ${isActive ? 'animate-spin' : ''}`} style={{ animationDuration: '5s', animationDirection: 'reverse' }}></div>
      <div className={`w-1/2 h-1/2 rounded-full bg-blue-500/20 flex items-center justify-center ${isActive ? 'animate-pulse' : ''}`}>
        <div className="w-8 h-8 rounded-full bg-blue-100 glow-blue"></div>
      </div>
      {[...Array(10)].map((_, i) => (
        <div 
          key={i}
          className="absolute w-1 h-4 bg-blue-400/80 rounded-full"
          style={{ transform: `rotate(${i * 36}deg) translateY(-48px)` }}
        />
      ))}
    </div>
  );
};

export default ArcReactor;
