
import React, { useState, useRef, useEffect } from 'react';
import { Message } from './types';
import { INITIAL_GREETING } from './constants';
import { chatWithJarvisStream } from './services/geminiService';
import ArcReactor from './components/ArcReactor';
import SystemStatusPanel from './components/SystemStatusPanel';

interface GroundingLink {
  uri: string;
  title: string;
}

interface ExtendedMessage extends Message {
  groundingLinks?: GroundingLink[];
}

const App: React.FC = () => {
  const [messages, setMessages] = useState<ExtendedMessage[]>([
    { role: 'assistant', content: INITIAL_GREETING, timestamp: Date.now() }
  ]);
  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [isAutonomous, setIsAutonomous] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isThinking]);

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isThinking) return;

    const userMessage: Message = { role: 'user', content: input, timestamp: Date.now() };
    const userQuery = input;
    
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsThinking(true);

    const jarvisPlaceholder: ExtendedMessage = { 
      role: 'assistant', 
      content: '', 
      timestamp: Date.now(),
      groundingLinks: []
    };
    
    setMessages(prev => [...prev, jarvisPlaceholder]);

    try {
      const history = messages
        .filter(m => m.role !== 'system')
        .map(m => ({ role: m.role as 'user' | 'assistant', content: m.content }));
      
      let fullResponse = '';
      const linksSet = new Set<string>();
      const groundingLinks: GroundingLink[] = [];

      const stream = chatWithJarvisStream(userQuery, history, isAutonomous);
      
      for await (const result of stream) {
        if (isThinking) setIsThinking(false);
        
        if (result.text) {
          fullResponse += result.text;
        }

        // Handle grounding chunks (Google Search URLs)
        if (result.groundingChunks) {
          result.groundingChunks.forEach((chunk: any) => {
            if (chunk.web?.uri && !linksSet.has(chunk.web.uri)) {
              linksSet.add(chunk.web.uri);
              groundingLinks.push({
                uri: chunk.web.uri,
                title: chunk.web.title || 'Source'
              });
            }
          });
        }

        setMessages(prev => {
          const newMessages = [...prev];
          const lastIndex = newMessages.length - 1;
          newMessages[lastIndex] = { 
            ...newMessages[lastIndex], 
            content: fullResponse,
            groundingLinks: groundingLinks.length > 0 ? groundingLinks : newMessages[lastIndex].groundingLinks
          };
          return newMessages;
        });
      }
    } catch (error: any) {
      console.error("Critical Failure in Jarvis Uplink:", error);
      setIsThinking(false);
      setMessages(prev => {
        const newMessages = [...prev];
        const lastIndex = newMessages.length - 1;
        const errorMessage = error.message?.includes('401') 
          ? "Uplink Denied: API Credentials missing or invalid. Please check your environment configuration, Jarvis."
          : "Uplink Interrupted: I'm experiencing a protocol error with the Stark satellite array. Diagnostic logged to console.";
        
        newMessages[lastIndex] = { 
          ...newMessages[lastIndex], 
          content: errorMessage
        };
        return newMessages;
      });
    } finally {
      setIsThinking(false);
    }
  };

  return (
    <div className="flex h-screen bg-slate-950 text-slate-200 overflow-hidden relative font-inter">
      {/* HUD Background Effect */}
      <div className="absolute top-0 left-0 w-full h-full opacity-5 pointer-events-none overflow-hidden">
        <div className="absolute -top-[10%] -left-[10%] w-[40%] h-[40%] bg-blue-500 rounded-full blur-[150px]"></div>
        <div className="absolute -bottom-[10%] -right-[10%] w-[40%] h-[40%] bg-blue-900 rounded-full blur-[150px]"></div>
      </div>

      {/* Sidebar */}
      <aside className="w-80 border-r border-blue-500/20 bg-slate-900/40 p-6 flex flex-col space-y-8 z-10 backdrop-blur-xl hidden lg:flex shadow-2xl">
        <div className="flex flex-col items-center">
          <ArcReactor isActive={isThinking} />
          <h1 className="mt-4 text-xl font-orbitron font-bold text-blue-400 tracking-[0.2em]">J.A.R.V.I.S.</h1>
          <p className="text-[9px] text-blue-500/60 font-orbitron uppercase tracking-widest mt-1">Stark Industries Intelligence</p>
        </div>

        <SystemStatusPanel />

        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-blue-500/20 pb-1">
            <h3 className="font-orbitron text-[10px] text-blue-500 uppercase tracking-widest">Command Protocols</h3>
            <span className="text-[8px] text-blue-400 animate-pulse">Online</span>
          </div>
          
          <div 
            onClick={() => setIsAutonomous(!isAutonomous)}
            className={`group flex items-center justify-between p-3 rounded border transition-all cursor-pointer select-none
              ${isAutonomous ? 'bg-yellow-500/10 border-yellow-500/40 shadow-[0_0_10px_rgba(234,179,8,0.1)]' : 'bg-blue-500/5 border-blue-500/10 hover:border-blue-500/30'}`}
          >
            <div className="flex items-center space-x-3">
              <div className={`w-2 h-2 rounded-full transition-all ${isAutonomous ? 'bg-yellow-500 shadow-[0_0_8px_#eab308] animate-pulse' : 'bg-slate-700'}`}></div>
              <span className={`text-[11px] font-orbitron uppercase tracking-wider ${isAutonomous ? 'text-yellow-500' : 'text-slate-400'}`}>Autonomous Mode</span>
            </div>
            <div className={`w-8 h-4 rounded-full transition-colors relative ${isAutonomous ? 'bg-yellow-600/50' : 'bg-slate-800'}`}>
              <div className={`absolute top-0.5 w-3 h-3 rounded-full bg-white shadow-sm transition-all ${isAutonomous ? 'left-4.5' : 'left-0.5'}`}></div>
            </div>
          </div>

          <div className="p-3 bg-blue-500/5 rounded border border-blue-500/10 opacity-40 cursor-not-allowed flex items-center justify-between">
            <span className="text-[11px] font-orbitron uppercase tracking-wider text-slate-500">Global Grounding</span>
            <span className="text-[8px] border border-slate-700 px-1 rounded">Locked</span>
          </div>
        </div>

        <div className="mt-auto space-y-4">
          <div className="p-3 bg-blue-900/10 border border-blue-500/10 rounded">
            <p className="text-[8px] font-orbitron text-blue-500/60 uppercase mb-1">Encrypted Terminal</p>
            <p className="text-[10px] text-blue-300 font-mono break-all">STARK_OS_V2.5_NODE_77</p>
          </div>
          <button 
            onClick={() => setMessages([{ role: 'assistant', content: INITIAL_GREETING, timestamp: Date.now() }])} 
            className="w-full py-2 bg-red-950/20 border border-red-900/30 text-red-500 text-[10px] font-orbitron rounded hover:bg-red-900/40 transition-all uppercase tracking-widest"
          >
            Purge Memory
          </button>
        </div>
      </aside>

      {/* Main Terminal */}
      <main className="flex-1 flex flex-col relative z-10 bg-gradient-to-br from-transparent via-slate-950/40 to-slate-950/90">
        <header className="h-16 border-b border-blue-500/10 flex items-center justify-between px-8 backdrop-blur-md">
          <div className="flex items-center space-x-4">
            <div className="w-1.5 h-1.5 rounded-full bg-green-500 shadow-[0_0_8px_#22c55e] animate-pulse"></div>
            <span className="text-[10px] font-orbitron text-blue-400 tracking-[0.2em] uppercase">Uplink: STARK-7-G</span>
          </div>
          <div className="flex items-center space-x-8 text-[9px] font-orbitron text-blue-500/70 uppercase tracking-widest">
            <div className="flex items-center space-x-2">
              <span className="opacity-50">Signal:</span>
              <span className="text-blue-300">98.2 dBm</span>
            </div>
            <div className="flex items-center space-x-2">
              <span className="opacity-50">User:</span>
              <span className="text-blue-100 font-bold">T. STARK</span>
            </div>
          </div>
        </header>

        <div ref={scrollRef} className="flex-1 overflow-y-auto p-8 space-y-8 scroll-smooth custom-scrollbar">
          {messages.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2 duration-300`}>
              <div className="max-w-[85%] lg:max-w-[70%] space-y-2">
                <div className={`flex items-center space-x-3 mb-1 px-1 ${msg.role === 'user' ? 'flex-row-reverse space-x-reverse' : ''}`}>
                  <span className="text-[10px] font-orbitron font-bold uppercase tracking-[0.15em] text-blue-400">
                    {msg.role === 'user' ? 'T. Stark' : 'J.A.R.V.I.S.'}
                  </span>
                  <span className="text-[8px] font-mono text-slate-600">
                    {new Date(msg.timestamp).toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </span>
                </div>
                
                <div className={`
                  p-5 rounded-2xl border text-[14px] leading-relaxed whitespace-pre-wrap transition-all duration-300 shadow-xl
                  ${msg.role === 'user' 
                    ? 'bg-blue-600/10 border-blue-500/30 text-blue-50 rounded-tr-none' 
                    : 'bg-slate-900/80 border-slate-800 text-slate-200 rounded-tl-none glow-blue shadow-blue-900/20'
                  }
                  ${msg.content === '' && msg.role === 'assistant' ? 'italic text-blue-400/50' : ''}
                `}>
                  {msg.content === '' && msg.role === 'assistant' ? (
                    <div className="flex items-center space-x-2">
                      <div className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                      <div className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                      <div className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce"></div>
                      <span className="ml-2 font-orbitron text-[10px] tracking-widest uppercase">Initializing Uplink...</span>
                    </div>
                  ) : msg.content}

                  {/* Grounding Sources UI */}
                  {msg.groundingLinks && msg.groundingLinks.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-blue-500/20">
                      <p className="text-[9px] font-orbitron text-blue-500 uppercase tracking-widest mb-2 flex items-center">
                        <svg className="w-3 h-3 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                        Satellite Sources
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {msg.groundingLinks.map((link, idx) => (
                          <a 
                            key={idx} 
                            href={link.uri} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-[10px] bg-blue-500/10 border border-blue-500/20 px-2 py-1 rounded hover:bg-blue-500/20 hover:border-blue-500/40 transition-colors text-blue-400 flex items-center"
                          >
                            <span className="truncate max-w-[150px]">{link.title}</span>
                            <svg className="w-2 h-2 ml-1" fill="currentColor" viewBox="0 0 24 24"><path d="M12 21l-12-18h24z"/></svg>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
          {isThinking && !messages[messages.length-1].content && (
            <div className="flex justify-start animate-pulse">
              <div className="bg-slate-900/40 border border-blue-500/10 p-4 rounded-lg rounded-tl-none">
                <div className="flex space-x-2 items-center">
                  <div className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-ping"></div>
                  <span className="text-[10px] font-orbitron text-blue-500/80 uppercase tracking-widest">Decrypting Stream...</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Input Terminal Area */}
        <div className="p-8 pt-2 bg-gradient-to-t from-slate-950 to-transparent">
          <form onSubmit={handleSend} className="max-w-4xl mx-auto relative">
            <div className="absolute -top-6 left-2 flex items-center space-x-2">
              <span className="text-[8px] font-orbitron text-blue-600 uppercase tracking-widest">Input Buffer</span>
              <div className="h-[1px] w-12 bg-blue-900"></div>
            </div>
            <input 
              type="text" 
              value={input} 
              onChange={(e) => setInput(e.target.value)} 
              placeholder="Awaiting command, Jarvis..." 
              className="w-full bg-slate-900/60 border border-blue-500/20 rounded-xl py-4 px-6 pr-16 focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20 transition-all font-inter text-slate-100 placeholder:text-slate-700 shadow-inner" 
            />
            <button 
              type="submit" 
              disabled={!input.trim() || isThinking} 
              className={`absolute right-3 top-3 p-2.5 rounded-lg transition-all
                ${!input.trim() || isThinking 
                  ? 'bg-slate-800 text-slate-600 cursor-not-allowed' 
                  : 'bg-blue-600 hover:bg-blue-500 text-slate-950 shadow-[0_0_15px_rgba(37,99,235,0.4)]'}`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 10l7-7m0 0l7 7m-7-7v18" />
              </svg>
            </button>
          </form>
          <div className="mt-4 flex justify-center space-x-12 text-[9px] font-orbitron text-blue-900 uppercase tracking-[0.3em]">
            <div className="flex items-center space-x-2">
              <div className="w-1 h-1 bg-blue-900 rounded-full"></div>
              <span>Secured Channel 256-Bit</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className={`w-1 h-1 rounded-full ${isAutonomous ? 'bg-yellow-600' : 'bg-blue-900'}`}></div>
              <span className={isAutonomous ? 'text-yellow-900' : ''}>{isAutonomous ? "Planning Mode" : "Direct Mode"}</span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;
