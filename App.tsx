
import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import { 
  Shield, Upload, History, Info, AlertTriangle, CheckCircle, 
  Activity, Play, Pause, Trash2, Languages, Microscope, 
  Zap, Database, FileText, Download, Fingerprint, Volume2,
  Waves, AlertCircle, ShieldAlert, BadgeCheck, Search,
  LogIn, UserPlus, LogOut, LayoutDashboard, Key, Settings,
  BarChart3, User as UserIcon, Copy, RefreshCw, Mic, Square, Circle
} from 'lucide-react';
import { analyzeAudio } from './services/geminiService';
import { ForensicResult, HistoryItem, DetectionResult, User, UserStats } from './types';

const ANALYSIS_STAGES = [
  "Initializing Forensic Command...",
  "Extracting Spectral Heatmap...",
  "Auditing Room Impulse Response...",
  "Scrutinizing Biometric Markers...",
  "Evaluating Dialect Authenticity...",
  "Compiling Comprehensive Report..."
];

const getScoreColor = (score: number) => {
  if (score >= 0.8) return 'text-emerald-400';
  if (score >= 0.5) return 'text-yellow-400';
  return 'text-red-400';
};

const App: React.FC = () => {
  // Auth State
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('vv_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [authView, setAuthView] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');

  // App State
  const [activeTab, setActiveTab] = useState<'workstation' | 'dashboard' | 'keys'>('workstation');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisStage, setAnalysisStage] = useState(0);
  const [currentResult, setCurrentResult] = useState<ForensicResult | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>(() => {
    const saved = localStorage.getItem('vv_history');
    return saved ? JSON.parse(saved) : [];
  });
  const [error, setError] = useState<string | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Recording State
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerIntervalRef = useRef<number | null>(null);

  // Persistence
  useEffect(() => {
    localStorage.setItem('vv_history', JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    if (user) {
      localStorage.setItem('vv_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('vv_user');
    }
  }, [user]);

  // Derived Stats
  const userStats = useMemo<UserStats>(() => {
    if (!user) return { totalScans: 0, aiDetected: 0, humanVerified: 0, avgConfidence: 0 };
    const userHistory = history.filter(h => h.userId === user.id);
    const ai = userHistory.filter(h => h.result === DetectionResult.AI_GENERATED).length;
    const human = userHistory.filter(h => h.result === DetectionResult.HUMAN).length;
    const totalConf = userHistory.reduce((acc, curr) => acc + curr.confidence_score, 0);
    return {
      totalScans: userHistory.length,
      aiDetected: ai,
      humanVerified: human,
      avgConfidence: userHistory.length > 0 ? totalConf / userHistory.length : 0
    };
  }, [history, user]);

  // Auth Handlers
  const handleAuth = (e: React.FormEvent) => {
    e.preventDefault();
    if (authView === 'register') {
      const newUser: User = {
        id: Math.random().toString(36).substr(2, 9),
        email,
        name,
        apiKey: `vv_live_${Math.random().toString(36).substr(2, 24)}`,
        joinedAt: Date.now()
      };
      setUser(newUser);
    } else {
      const dummyUser: User = {
        id: 'u123',
        email,
        name: email.split('@')[0],
        apiKey: 'vv_live_abc123xyz789',
        joinedAt: Date.now()
      };
      setUser(dummyUser);
    }
  };

  const logout = () => {
    setUser(null);
    setCurrentResult(null);
    setActiveTab('workstation');
  };

  // Analysis Logic
  useEffect(() => {
    let interval: number;
    if (isAnalyzing) {
      setAnalysisStage(0);
      interval = window.setInterval(() => {
        setAnalysisStage(prev => (prev < ANALYSIS_STAGES.length - 1 ? prev + 1 : prev));
      }, 1200);
    }
    return () => clearInterval(interval);
  }, [isAnalyzing]);

  const processFile = async (file: File) => {
    if (!user) return;
    setError(null);
    setCurrentResult(null);
    setIsAnalyzing(true);
    
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    const url = URL.createObjectURL(file);
    setAudioUrl(url);

    try {
      const result = await analyzeAudio(file);
      const forensicWithUser = { ...result, userId: user.id };
      setCurrentResult(forensicWithUser);
      
      const historyItem: HistoryItem = {
        ...forensicWithUser,
        id: Math.random().toString(36).substr(2, 9)
      };
      setHistory(prev => [historyItem, ...prev].slice(0, 50));
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred in the command engine.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleFileUpload = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) processFile(file);
  }, [user, audioUrl]);

  // Recording Logic
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const file = new File([audioBlob], `live_capture_${Date.now()}.webm`, { type: 'audio/webm' });
        processFile(file);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);
      timerIntervalRef.current = window.setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    } catch (err) {
      setError("Microphone access denied or hardware error. Check your system permissions.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    }
  };

  const togglePlayback = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-[#05080f] flex items-center justify-center p-6 selection:bg-indigo-500 selection:text-white">
        <div className="max-w-md w-full space-y-8 animate-in fade-in zoom-in-95 duration-700">
          <div className="text-center space-y-4">
            <div className="inline-flex p-4 bg-indigo-600/20 rounded-3xl border border-indigo-500/30 shadow-[0_0_40px_rgba(79,70,229,0.15)] mb-4">
              <Shield className="w-12 h-12 text-indigo-400" />
            </div>
            <h1 className="text-4xl font-black tracking-tighter text-white">VOXVERITAS</h1>
            <p className="text-xs font-mono uppercase text-slate-500 tracking-[0.3em]">Authorized Access Required</p>
          </div>
          <div className="bg-slate-900/50 backdrop-blur-2xl border border-white/5 rounded-[2.5rem] p-10 shadow-2xl">
            <form onSubmit={handleAuth} className="space-y-6">
              {authView === 'register' && (
                <div className="space-y-2">
                  <label className="text-[10px] font-mono font-black uppercase text-slate-500 ml-1">Full Name</label>
                  <div className="relative">
                    <UserIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600" />
                    <input type="text" required value={name} onChange={e => setName(e.target.value)} className="w-full bg-black/40 border border-white/5 rounded-2xl py-4 pl-12 pr-4 text-sm font-medium focus:ring-2 focus:ring-indigo-500/50 outline-none transition-all" placeholder="Special Agent Name" />
                  </div>
                </div>
              )}
              <div className="space-y-2">
                <label className="text-[10px] font-mono font-black uppercase text-slate-500 ml-1">Work Email</label>
                <div className="relative">
                  <Fingerprint className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600" />
                  <input type="email" required value={email} onChange={e => setEmail(e.target.value)} className="w-full bg-black/40 border border-white/5 rounded-2xl py-4 pl-12 pr-4 text-sm font-medium focus:ring-2 focus:ring-indigo-500/50 outline-none transition-all" placeholder="agent@voxveritas.lab" />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-mono font-black uppercase text-slate-500 ml-1">Biometric Key</label>
                <input type="password" required value={password} onChange={e => setPassword(e.target.value)} className="w-full bg-black/40 border border-white/5 rounded-2xl py-4 px-4 text-sm font-medium focus:ring-2 focus:ring-indigo-500/50 outline-none transition-all" placeholder="••••••••" />
              </div>
              <button className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-black py-4 rounded-2xl shadow-xl shadow-indigo-500/20 transition-all active:scale-95 flex items-center justify-center gap-3">
                {authView === 'login' ? <LogIn className="w-5 h-5" /> : <UserPlus className="w-5 h-5" />}
                {authView === 'login' ? 'INITIALIZE SESSION' : 'REGISTER CREDS'}
              </button>
            </form>
            <div className="mt-8 text-center">
              <button onClick={() => setAuthView(authView === 'login' ? 'register' : 'login')} className="text-[10px] font-mono font-black uppercase text-indigo-400 hover:text-indigo-300 transition-colors">
                {authView === 'login' ? "New operative? Request Access" : "Existing Operative? Sign In"}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#05080f] text-slate-200 flex flex-col lg:flex-row overflow-hidden selection:bg-indigo-500 selection:text-white">
      {/* Sidebar Navigation */}
      <aside className="w-full lg:w-20 xl:w-72 bg-black/40 border-r border-indigo-500/10 backdrop-blur-3xl z-50 flex flex-col">
        <div className="p-6 border-b border-white/5 hidden xl:block">
          <div className="flex items-center gap-4">
            <div className="bg-indigo-600 p-2 rounded-xl shadow-lg shadow-indigo-500/20">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-sm font-black tracking-widest text-white uppercase italic">VoxVeritas</h1>
          </div>
        </div>
        <nav className="flex-1 p-4 lg:p-2 xl:p-4 space-y-2 flex flex-col items-center xl:items-stretch overflow-y-auto custom-scrollbar">
          {[
            { id: 'workstation', icon: Microscope, label: 'Workstation' },
            { id: 'dashboard', icon: LayoutDashboard, label: 'Audit Trail' },
            { id: 'keys', icon: Key, label: 'API Management' }
          ].map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id as any)} className={`flex items-center gap-4 p-4 rounded-2xl transition-all group w-full ${activeTab === tab.id ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' : 'text-slate-500 hover:bg-white/5 hover:text-slate-200'}`}>
              <tab.icon className={`w-5 h-5 ${activeTab === tab.id ? 'scale-110' : 'group-hover:scale-110'} transition-transform`} />
              <span className="text-xs font-black uppercase tracking-widest hidden xl:block">{tab.label}</span>
            </button>
          ))}
          <div className="mt-auto pt-8 border-t border-white/5 w-full">
            <button onClick={logout} className="flex items-center gap-4 p-4 rounded-2xl transition-all group w-full text-red-400/60 hover:bg-red-500/10 hover:text-red-400">
              <LogOut className="w-5 h-5 group-hover:rotate-12 transition-transform" />
              <span className="text-xs font-black uppercase tracking-widest hidden xl:block">Terminate</span>
            </button>
          </div>
        </nav>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-screen overflow-y-auto relative custom-scrollbar">
        <header className="h-18 min-h-[72px] bg-black/20 border-b border-white/5 flex items-center justify-between px-8 sticky top-0 z-40 backdrop-blur-md">
          <div className="flex items-center gap-6">
            <h2 className="text-xs font-mono font-black uppercase tracking-[0.4em] text-slate-500">
              SESSION: <span className="text-indigo-400">ACTIVE</span> / ID: <span className="text-white/80">{user.id.toUpperCase()}</span>
            </h2>
          </div>
          <div className="flex items-center gap-8">
            <div className="hidden sm:flex items-center gap-3">
              <div className="text-right">
                <div className="text-[10px] font-black text-white leading-none mb-1">{user.name}</div>
                <div className="text-[8px] font-mono text-slate-500 uppercase">OPERATIVE STATUS: LVL 4</div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-slate-800 border border-white/10 flex items-center justify-center font-black text-indigo-400 text-xs">
                {user.name.charAt(0).toUpperCase()}
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-8">
          {activeTab === 'workstation' && (
            <div className="max-w-7xl mx-auto space-y-10 animate-in slide-in-from-right-4 duration-500">
              <section className="bg-slate-900/40 rounded-[2.5rem] border border-white/5 p-12 relative overflow-hidden shadow-2xl backdrop-blur-sm">
                <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-600/5 rounded-full blur-[100px] -mr-40 -mt-40"></div>
                <div className="relative z-10 space-y-10">
                  <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                    <div className="space-y-3">
                      <h2 className="text-5xl font-black text-white tracking-tighter italic uppercase leading-none">Evidence Feed</h2>
                      <p className="text-slate-400 text-base max-w-xl leading-relaxed mt-2">
                        Submit digital records or capture <span className="text-indigo-400 font-black">Live Intelligence</span> for real-time forensic verification.
                      </p>
                    </div>
                    
                    {/* Recording Controls HUD */}
                    <div className={`p-4 rounded-[2rem] border transition-all duration-500 flex items-center gap-6 ${isRecording ? 'bg-red-500/10 border-red-500/30' : 'bg-white/5 border-white/5'}`}>
                      {isRecording && (
                        <div className="flex items-center gap-3 px-3">
                          <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse shadow-[0_0_10px_rgba(239,68,68,0.5)]"></div>
                          <span className="text-xs font-mono font-black text-red-500">{formatTime(recordingTime)}</span>
                        </div>
                      )}
                      <button 
                        onClick={isRecording ? stopRecording : startRecording}
                        className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-all shadow-xl active:scale-90 ${isRecording ? 'bg-red-500 hover:bg-red-600 text-white' : 'bg-indigo-600 hover:bg-indigo-500 text-white'}`}
                      >
                        {isRecording ? <Square className="w-6 h-6 fill-current" /> : <Mic className="w-6 h-6" />}
                      </button>
                      {!isRecording && (
                         <div className="pr-4 hidden sm:block">
                            <div className="text-[9px] font-mono font-black text-slate-500 uppercase tracking-widest">Live Capture</div>
                            <div className="text-[11px] font-bold text-slate-300">Ready for Signal</div>
                         </div>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                     <label className={`group relative flex flex-col items-center justify-center w-full h-72 border-2 border-dashed rounded-[2rem] cursor-pointer transition-all duration-500 overflow-hidden ${isAnalyzing || isRecording ? 'border-slate-900 bg-black/10 cursor-not-allowed' : 'border-slate-800 hover:border-indigo-500/50 hover:bg-indigo-500/[0.02]'}`}>
                        <div className="flex flex-col items-center justify-center space-y-6">
                           <div className={`p-6 rounded-[2rem] transition-all duration-700 ${isAnalyzing || isRecording ? 'bg-slate-900' : 'bg-slate-800/80 group-hover:bg-indigo-600 group-hover:scale-105 shadow-2xl'}`}>
                              <Upload className={`w-10 h-10 ${isAnalyzing || isRecording ? 'text-slate-700' : 'text-indigo-400 group-hover:text-white'}`} />
                           </div>
                           <div className="text-center">
                              <p className="text-lg font-black text-slate-300 group-hover:text-white transition-colors uppercase italic tracking-wide">Upload Evidence</p>
                              <p className="text-[9px] text-slate-500 font-mono mt-2 tracking-[0.3em] uppercase opacity-60">PCM / WAV / FLAC / MP3</p>
                           </div>
                        </div>
                        <input type="file" className="hidden" accept="audio/*" onChange={handleFileUpload} disabled={isAnalyzing || isRecording} />
                     </label>

                     <div className={`relative flex flex-col items-center justify-center w-full h-72 border-2 rounded-[2rem] transition-all duration-500 ${isRecording ? 'border-red-500/40 bg-red-500/[0.03]' : 'border-slate-800 bg-white/[0.01]'}`}>
                        <div className="flex flex-col items-center justify-center space-y-6">
                           <div className={`p-6 rounded-[2rem] transition-all duration-700 ${isRecording ? 'bg-red-500 animate-pulse scale-110 shadow-[0_0_40px_rgba(239,68,68,0.3)]' : 'bg-slate-800/80 shadow-2xl'}`}>
                              <Mic className={`w-10 h-10 ${isRecording ? 'text-white' : 'text-indigo-400'}`} />
                           </div>
                           <div className="text-center">
                              <p className={`text-lg font-black transition-colors uppercase italic ${isRecording ? 'text-red-500' : 'text-slate-300'}`}>
                                {isRecording ? 'Recording Intelligence...' : 'Live On-Spot Recording'}
                              </p>
                              <p className="text-[9px] text-slate-500 font-mono mt-2 tracking-[0.3em] uppercase opacity-60">
                                {isRecording ? 'Extracting biometric markers' : 'Capture live speech for immediate audit'}
                              </p>
                           </div>
                        </div>
                     </div>
                  </div>
                </div>
              </section>

              {/* Forensic Result HUD */}
              {(isAnalyzing || currentResult || error) && (
                <div className="animate-in slide-in-from-bottom-8 duration-700">
                  {isAnalyzing ? (
                    <div className="bg-slate-900/60 rounded-[2.5rem] border border-white/5 p-24 flex flex-col items-center justify-center text-center space-y-12">
                      <div className="relative">
                        <div className="w-40 h-40 border-4 border-indigo-500/5 border-t-indigo-500 rounded-full animate-spin shadow-[0_0_30px_rgba(79,70,229,0.2)]"></div>
                        <div className="absolute inset-0 flex items-center justify-center">
                          <Search className="w-14 h-14 text-indigo-400 animate-pulse" />
                        </div>
                      </div>
                      <div className="space-y-6 max-w-sm">
                        <h3 className="text-3xl font-black text-white tracking-tighter uppercase italic">{ANALYSIS_STAGES[analysisStage]}</h3>
                        <div className="flex gap-2 justify-center">
                          {ANALYSIS_STAGES.map((_, i) => (
                            <div key={i} className={`h-2 rounded-full transition-all duration-500 ${i <= analysisStage ? 'w-12 bg-indigo-500 shadow-[0_0_10px_rgba(79,70,229,0.5)]' : 'w-4 bg-slate-800'}`}></div>
                          ))}
                        </div>
                      </div>
                    </div>
                  ) : error ? (
                    <div className="bg-red-500/[0.03] border border-red-500/20 p-10 rounded-[2.5rem] flex items-start gap-10 shadow-2xl">
                      <div className="p-6 bg-red-500/10 rounded-2xl border border-red-500/20">
                        <AlertCircle className="w-12 h-12 text-red-500" />
                      </div>
                      <div>
                        <h3 className="text-2xl font-black text-red-500 uppercase tracking-tighter mb-3">Forensic Exception</h3>
                        <p className="text-red-200/50 text-base leading-relaxed font-medium">{error}</p>
                      </div>
                    </div>
                  ) : currentResult && (
                    <div className="space-y-10">
                      <div className="bg-slate-900 rounded-[3rem] border border-white/5 p-16 shadow-2xl overflow-hidden relative">
                        <div className={`absolute top-0 right-0 p-16 opacity-[0.03] rotate-12 transition-colors duration-1000 ${currentResult.result === DetectionResult.AI_GENERATED ? 'text-red-500' : 'text-emerald-500'}`}>
                          {currentResult.result === DetectionResult.AI_GENERATED ? <ShieldAlert size={400} /> : <BadgeCheck size={400} />}
                        </div>
                        <div className="relative z-10 flex flex-col xl:flex-row gap-16 justify-between items-start xl:items-center">
                          <div className="flex items-center gap-12">
                            <div className={`p-12 rounded-[3rem] transition-all duration-1000 ${currentResult.result === DetectionResult.AI_GENERATED ? 'bg-red-500 shadow-[0_0_60px_rgba(239,68,68,0.3)]' : 'bg-emerald-500 shadow-[0_0_60px_rgba(16,185,129,0.3)]'} text-white`}>
                              {currentResult.result === DetectionResult.AI_GENERATED ? <ShieldAlert className="w-24 h-24" /> : <BadgeCheck className="w-24 h-24" />}
                            </div>
                            <div>
                              <div className="text-[10px] font-mono uppercase tracking-[0.6em] text-slate-500 font-black mb-4">Master Verdict</div>
                              <h3 className="text-8xl font-black tracking-tighter text-white uppercase italic leading-none">
                                {currentResult.result.split('_')[0]}<span className={currentResult.result === DetectionResult.AI_GENERATED ? 'text-red-500' : 'text-emerald-500'}>{currentResult.result.split('_')[1] ? ` ${currentResult.result.split('_')[1]}` : ''}</span>
                              </h3>
                            </div>
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-8 w-full xl:w-auto">
                            {[
                              { label: 'Confidence', value: `${(currentResult.confidence_score * 100).toFixed(1)}%`, val: currentResult.confidence_score },
                              { label: 'Liveness', value: `${(currentResult.liveness_audit.score * 100).toFixed(0)}%`, val: currentResult.liveness_audit.score },
                              { label: 'Integrity', value: `${(currentResult.tamper_detection.integrity_score * 100).toFixed(0)}%`, val: currentResult.tamper_detection.integrity_score }
                            ].map((s, idx) => (
                              <div key={idx} className="bg-white/[0.02] backdrop-blur-3xl p-8 rounded-[2rem] border border-white/5 min-w-[140px] group transition-all hover:bg-white/5">
                                <div className="text-[10px] font-mono uppercase text-slate-500 mb-3 font-black tracking-widest">{s.label}</div>
                                <div className={`text-4xl font-black ${getScoreColor(s.val)} tracking-tighter transition-all group-hover:scale-105`}>{s.value}</div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                        <div className="bg-slate-900 rounded-[2.5rem] border border-white/5 p-10 space-y-10 shadow-xl relative overflow-hidden">
                          <div className="absolute top-0 right-0 w-40 h-40 bg-indigo-500/5 blur-[50px] -mr-20 -mt-20"></div>
                          <div className="flex items-center justify-between relative z-10">
                            <h4 className="text-xs font-black font-mono uppercase tracking-[0.3em] text-indigo-400">Signal Intelligence</h4>
                            <Waves className="w-5 h-5 text-indigo-500/40" />
                          </div>
                          <div className="bg-black/40 rounded-[2rem] p-10 border border-white/5 relative z-10 group">
                            <div className="flex items-center gap-10 mb-10">
                              <button onClick={togglePlayback} className="w-20 h-20 bg-indigo-600 rounded-[1.5rem] flex items-center justify-center hover:bg-indigo-500 transition-all shadow-2xl active:scale-95">
                                {isPlaying ? <Pause className="w-10 h-10 text-white" /> : <Play className="w-10 h-10 text-white ml-2" />}
                              </button>
                              <div className="flex-1 min-w-0">
                                <div className="text-xl font-black text-slate-100 truncate mb-2">{currentResult.fileName}</div>
                                <span className="text-xs text-indigo-400 font-mono font-black tracking-[0.2em] uppercase bg-indigo-500/10 px-4 py-1.5 rounded-full border border-indigo-500/20">{currentResult.language_detected}</span>
                              </div>
                            </div>
                            <div className="h-20 flex items-end justify-between gap-1.5 px-2">
                              {[...Array(40)].map((_, i) => (
                                <div 
                                  key={i} 
                                  className={`w-full rounded-full transition-all duration-300 ${isPlaying ? 'bg-indigo-500/80 shadow-[0_0_15px_rgba(79,70,229,0.3)]' : 'bg-slate-800'}`} 
                                  style={{ 
                                    height: isPlaying ? `${Math.max(15, Math.random() * 100)}%` : '10%', 
                                    transitionDelay: isPlaying ? `${i * 20}ms` : '0ms' 
                                  }}
                                ></div>
                              ))}
                            </div>
                          </div>
                        </div>
                        <div className="bg-slate-900 rounded-[2.5rem] border border-white/5 p-10 space-y-8 shadow-xl flex flex-col">
                          <div className="flex items-center justify-between">
                            <h4 className="text-xs font-black font-mono uppercase tracking-[0.3em] text-indigo-400">Forensic Justification</h4>
                            <FileText className="w-5 h-5 text-slate-600" />
                          </div>
                          <div className="flex-1 bg-black/40 rounded-[2rem] p-8 border border-white/5 font-mono text-xs leading-loose text-slate-400 overflow-y-auto max-h-[350px] shadow-inner custom-scrollbar">
                            <div className="text-indigo-400 mb-6 font-black border-b border-white/5 pb-4 uppercase tracking-[0.3em]">Deep Technical Briefing:</div>
                            <div className="space-y-8">
                               <div>
                                  <span className="text-white font-black block mb-2 uppercase tracking-tighter">Dialect Authenticity:</span>
                                  {currentResult.dialect_analysis.linguistic_notes}
                               </div>
                               <div>
                                  <span className="text-white font-black block mb-2 uppercase tracking-tighter">Forensic Conclusion:</span>
                                  {currentResult.technical_reasoning}
                               </div>
                               <div className="pt-4 border-t border-white/5 grid grid-cols-2 gap-4">
                                  <div>
                                     <span className="block text-[10px] text-slate-500 uppercase font-black tracking-widest">Biological Markers</span>
                                     <span className={`text-xs font-black ${currentResult.biological_markers === 'Present' ? 'text-emerald-400' : 'text-red-400'}`}>{currentResult.biological_markers.toUpperCase()}</span>
                                  </div>
                                  <div>
                                     <span className="block text-[10px] text-slate-500 uppercase font-black tracking-widest">RIR Verdict</span>
                                     <span className="text-xs font-black text-slate-300">{currentResult.liveness_audit.status.toUpperCase()}</span>
                                  </div>
                               </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {activeTab === 'dashboard' && (
             <div className="max-w-7xl mx-auto space-y-10 animate-in slide-in-from-right-4 duration-500">
               <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                 {[
                   { label: 'Total Audits', value: userStats.totalScans, icon: Search },
                   { label: 'AI Detected', value: userStats.aiDetected, icon: AlertTriangle, color: 'text-red-500' },
                   { label: 'Human Verified', value: userStats.humanVerified, icon: CheckCircle, color: 'text-emerald-500' },
                   { label: 'Avg Confidence', value: `${(userStats.avgConfidence * 100).toFixed(1)}%`, icon: BarChart3 }
                 ].map((stat, i) => (
                   <div key={i} className="bg-slate-900/60 p-8 rounded-[2rem] border border-white/5 space-y-4 backdrop-blur-md shadow-xl">
                     <div className="flex items-center justify-between">
                       <div className="p-3 bg-white/5 rounded-xl">
                         <stat.icon className={`w-5 h-5 ${stat.color || 'text-indigo-400'}`} />
                       </div>
                     </div>
                     <div>
                       <div className="text-[10px] font-mono font-black uppercase tracking-widest text-slate-500">{stat.label}</div>
                       <div className="text-3xl font-black text-white mt-1">{stat.value}</div>
                     </div>
                   </div>
                 ))}
               </div>
               <section className="bg-slate-900/40 rounded-[2.5rem] border border-white/5 overflow-hidden shadow-2xl">
                 <div className="p-10 border-b border-white/5 flex items-center justify-between">
                   <h3 className="text-2xl font-black text-white tracking-tighter uppercase italic">Forensic Audit Trail</h3>
                   {history.length > 0 && (
                     <button onClick={() => setHistory([])} className="p-3 text-red-400/60 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-all">
                       <Trash2 className="w-5 h-5" />
                     </button>
                   )}
                 </div>
                 <div className="overflow-x-auto">
                   <table className="w-full text-left">
                     <thead className="bg-black/20 text-[10px] font-mono font-black uppercase text-slate-500 tracking-widest">
                       <tr>
                         <th className="px-10 py-6">Evidence Source</th>
                         <th className="px-10 py-6">Forensic Verdict</th>
                         <th className="px-10 py-6">Linguistic Layer</th>
                         <th className="px-10 py-6">Confidence</th>
                         <th className="px-10 py-6">Log Timestamp</th>
                       </tr>
                     </thead>
                     <tbody className="divide-y divide-white/5">
                       {history.filter(h => h.userId === user.id).map(item => (
                         <tr key={item.id} className="hover:bg-white/[0.02] transition-colors cursor-pointer group" onClick={() => { setActiveTab('workstation'); setCurrentResult(item); }}>
                           <td className="px-10 py-6 font-black text-slate-200 text-xs group-hover:text-indigo-400 transition-colors">{item.fileName}</td>
                           <td className="px-10 py-6">
                             <span className={`text-[9px] font-mono font-black uppercase px-3 py-1 rounded-full border ${item.result === DetectionResult.AI_GENERATED ? 'bg-red-500/10 text-red-400 border-red-500/20' : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'}`}>
                               {item.result.replace('_', ' ')}
                             </span>
                           </td>
                           <td className="px-10 py-6 text-[10px] font-mono uppercase text-slate-400 font-bold">{item.language_detected}</td>
                           <td className={`px-10 py-6 font-black text-xs ${getScoreColor(item.confidence_score)}`}>{(item.confidence_score * 100).toFixed(1)}%</td>
                           <td className="px-10 py-6 text-[10px] font-mono text-slate-500 font-bold">{new Date(item.timestamp).toLocaleDateString()} {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
                         </tr>
                       ))}
                       {history.filter(h => h.userId === user.id).length === 0 && (
                         <tr>
                           <td colSpan={5} className="px-10 py-24 text-center">
                             <div className="flex flex-col items-center">
                               <Database className="w-16 h-16 text-slate-800 mb-6 opacity-30" />
                               <div className="text-xs font-mono font-black uppercase text-slate-700 tracking-widest">No Intelligence Logs Recovered</div>
                             </div>
                           </td>
                         </tr>
                       )}
                     </tbody>
                   </table>
                 </div>
               </section>
             </div>
          )}

          {activeTab === 'keys' && (
             <div className="max-w-4xl mx-auto space-y-10 animate-in slide-in-from-right-4 duration-500">
               <section className="bg-slate-900/60 rounded-[2.5rem] border border-white/5 p-12 space-y-10 backdrop-blur-md shadow-2xl relative overflow-hidden">
                 <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/5 blur-[80px] -mr-32 -mt-32"></div>
                 <div className="flex items-center gap-6 relative z-10">
                   <div className="p-4 bg-indigo-600/20 rounded-2xl border border-indigo-500/20 shadow-lg">
                     <Key className="w-8 h-8 text-indigo-400" />
                   </div>
                   <div>
                     <h2 className="text-3xl font-black text-white tracking-tighter italic uppercase leading-none">Intelligence Portal</h2>
                     <p className="text-xs font-mono uppercase text-slate-500 tracking-widest mt-2">External Integration Credentials</p>
                   </div>
                 </div>
                 <div className="space-y-8 relative z-10">
                   <div className="p-10 bg-black/40 rounded-[2rem] border border-white/5 space-y-6 group">
                     <div className="flex items-center justify-between">
                       <div className="text-[10px] font-mono font-black uppercase tracking-widest text-slate-400">Master Production Key</div>
                       <span className="text-[9px] font-mono font-bold uppercase text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20">Active Session</span>
                     </div>
                     <div className="flex gap-4">
                       <div className="flex-1 bg-slate-900 border border-white/5 rounded-2xl p-4 font-mono text-xs text-indigo-400 flex items-center justify-between overflow-hidden group-hover:border-indigo-500/30 transition-colors">
                         <span className="truncate mr-4 tracking-wider">{user.apiKey}</span>
                         <button onClick={() => { navigator.clipboard.writeText(user.apiKey); }} className="p-2 hover:bg-white/5 rounded-lg transition-colors flex-shrink-0">
                           <Copy className="w-4 h-4 text-slate-500 hover:text-indigo-400" />
                         </button>
                       </div>
                       <button className="p-4 bg-indigo-600 hover:bg-indigo-500 rounded-2xl shadow-xl shadow-indigo-500/20 transition-all active:scale-95 group">
                         <RefreshCw className="w-5 h-5 text-white group-hover:rotate-180 transition-transform duration-1000" />
                       </button>
                     </div>
                     <p className="text-[10px] text-slate-500 leading-relaxed font-bold font-mono tracking-tight uppercase opacity-60">
                       Integrate the VoxVeritas engine into your proprietary stack using our REST endpoint. Secure this key as you would physical evidence.
                     </p>
                   </div>
                 </div>
               </section>
             </div>
          )}
        </main>

        <footer className="p-8 border-t border-white/5 bg-black/40 backdrop-blur-2xl mt-auto">
          <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="flex items-center gap-4 opacity-30 group grayscale hover:grayscale-0 transition-all duration-700">
               <Shield className="w-6 h-6 text-indigo-500" />
               <span className="font-black text-sm tracking-tighter uppercase text-white">VoxVeritas Command v3.6.1</span>
            </div>
            <div className="flex gap-8 text-[10px] font-mono font-black text-slate-700 uppercase tracking-widest">
               <span className="flex items-center gap-2"><div className="w-1.5 h-1.5 bg-emerald-500 rounded-full shadow-[0_0_8px_rgba(16,185,129,0.5)]"></div> ENGINE STATUS: NOMINAL</span>
               <span>SECURITY: TLS 1.3 / AES-256</span>
               <span className="opacity-40 tracking-normal">© 2026 VOXVERITAS TECHNOLOGIES</span>
            </div>
          </div>
        </footer>
      </div>

      {audioUrl && <audio ref={audioRef} src={audioUrl} onEnded={() => setIsPlaying(false)} className="hidden" />}
      
      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 5px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: rgba(0, 0, 0, 0.2); }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(79, 70, 229, 0.15); border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(79, 70, 229, 0.3); }
        @keyframes pulse-red {
          0% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.4); }
          70% { box-shadow: 0 0 0 15px rgba(239, 68, 68, 0); }
          100% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0); }
        }
      `}</style>
    </div>
  );
};

export default App;
