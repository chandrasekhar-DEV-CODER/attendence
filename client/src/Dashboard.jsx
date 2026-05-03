import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Camera, Clock, Users, Play, Square, UserPlus, LogOut, Menu, X, Fingerprint, Activity } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const CV_API = 'http://localhost:5000';
const NODE_API = 'http://localhost:3001/api';

const Dashboard = () => {
  const [activeTab, setActiveTab] = useState('attendance');
  const [status, setStatus] = useState(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  
  // Enroll State
  const [studentId, setStudentId] = useState('');
  const [studentName, setStudentName] = useState('');
  
  // Attendance State
  const [duration, setDuration] = useState(60);
  const [logs, setLogs] = useState([]);
  
  const navigate = useNavigate();
  const token = localStorage.getItem('token');

  const fetchStatus = async () => {
    try {
      const res = await axios.get(`${CV_API}/status`);
      setStatus(res.data);
    } catch (err) {
      console.error("CV Service offline", err);
    }
  };

  const fetchLogs = async () => {
    try {
      const res = await axios.get(`${NODE_API}/logs`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setLogs(res.data);
    } catch (err) {
      console.error("Error fetching logs", err);
    }
  };

  useEffect(() => {
    fetchLogs();
    fetchStatus();
    const interval = setInterval(() => {
      fetchStatus();
      if (status?.mode === 'ATTENDANCE') {
        fetchLogs();
      }
    }, 2000);
    return () => clearInterval(interval);
  }, [status?.mode]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/login');
  };

  // CV Actions
  const startEnrollment = async () => {
    if (!studentId || !studentName) return alert("Please enter ID and Name");
    await axios.post(`${CV_API}/enroll/start`, { student_id: studentId, name: studentName });
    fetchStatus();
  };

  const captureFrame = async () => {
    await axios.post(`${CV_API}/enroll/capture`);
    fetchStatus();
  };

  const startAttendance = async () => {
    await axios.post(`${CV_API}/attendance/start`, { duration });
    fetchStatus();
  };

  const stopSystem = async () => {
    await axios.post(`${CV_API}/stop`);
    fetchStatus();
  };

  const NavContent = () => (
    <>
      <div className="flex-1 space-y-2">
        <button 
          onClick={() => { setActiveTab('attendance'); setIsMobileMenuOpen(false); }}
          className={`group w-full flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all duration-300 relative overflow-hidden ${activeTab === 'attendance' ? 'bg-neon-cyan/10 text-neon-cyan border border-neon-cyan/20 shadow-[0_0_15px_rgba(6,182,212,0.15)]' : 'text-space-400 hover:bg-space-800 hover:text-white'}`}
        >
          {activeTab === 'attendance' && <div className="absolute left-0 top-0 bottom-0 w-1 bg-neon-cyan rounded-r-full shadow-[0_0_10px_#06b6d4]"></div>}
          <Clock className={`w-5 h-5 ${activeTab === 'attendance' ? 'text-neon-cyan' : 'group-hover:text-neon-cyan transition-colors'}`} />
          <span className="font-medium tracking-wide">Tracking</span>
        </button>
        
        <button 
          onClick={() => { setActiveTab('enroll'); setIsMobileMenuOpen(false); }}
          className={`group w-full flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all duration-300 relative overflow-hidden ${activeTab === 'enroll' ? 'bg-neon-indigo/10 text-neon-indigo border border-neon-indigo/20 shadow-[0_0_15px_rgba(99,102,241,0.15)]' : 'text-space-400 hover:bg-space-800 hover:text-white'}`}
        >
          {activeTab === 'enroll' && <div className="absolute left-0 top-0 bottom-0 w-1 bg-neon-indigo rounded-r-full shadow-[0_0_10px_#6366f1]"></div>}
          <UserPlus className={`w-5 h-5 ${activeTab === 'enroll' ? 'text-neon-indigo' : 'group-hover:text-neon-indigo transition-colors'}`} />
          <span className="font-medium tracking-wide">Registry</span>
        </button>
      </div>

      <div className="pt-6 border-t border-white/5">
        <button onClick={handleLogout} className="group w-full flex items-center gap-3 px-4 py-3.5 rounded-xl text-space-400 hover:bg-neon-rose/10 hover:text-neon-rose hover:border hover:border-neon-rose/20 transition-all duration-300">
          <LogOut className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
          <span className="font-medium tracking-wide">Terminate</span>
        </button>
      </div>
    </>
  );

  return (
    <div className="flex flex-col lg:flex-row min-h-screen bg-space-900 overflow-hidden">
      
      {/* Mobile Header */}
      <div className="lg:hidden glass-panel border-b border-white/5 p-4 flex justify-between items-center z-50 relative">
        <h1 className="text-xl font-bold flex items-center gap-2">
          <Fingerprint className="w-6 h-6 text-neon-cyan" />
          <span className="text-gradient">FaceTrack</span>
        </h1>
        <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="p-2 text-space-400 hover:text-white transition-colors">
          {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <div className="lg:hidden absolute inset-0 top-[73px] bg-space-900/95 backdrop-blur-3xl z-40 p-6 flex flex-col border-t border-white/5 animate-in slide-in-from-top-2 duration-300">
          <NavContent />
        </div>
      )}

      {/* Desktop Sidebar */}
      <div className="hidden lg:flex w-72 glass-panel border-r border-white/5 flex-col relative z-20">
        <div className="p-8 border-b border-white/5">
          <div className="flex items-center gap-3 mb-2">
            <div className="relative">
              <div className="absolute inset-0 bg-neon-cyan/20 blur-lg rounded-full"></div>
              <div className="p-2 bg-space-800 border border-white/10 rounded-xl relative z-10">
                <Fingerprint className="w-8 h-8 text-neon-cyan" strokeWidth={1.5} />
              </div>
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-white leading-none">FaceTrack</h1>
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-neon-indigo">Pro Protocol</span>
            </div>
          </div>
        </div>
        <div className="flex-1 p-6 flex flex-col">
          <NavContent />
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto relative z-10">
        {/* Decorative background gradients */}
        <div className="fixed top-0 right-0 w-[800px] h-[800px] bg-neon-cyan/5 rounded-full blur-[150px] pointer-events-none"></div>
        <div className="fixed bottom-0 left-1/3 w-[600px] h-[600px] bg-neon-indigo/5 rounded-full blur-[120px] pointer-events-none"></div>

        {/* Global Status Bar */}
        <div className="glass-panel rounded-2xl p-4 sm:p-5 mb-6 lg:mb-8 flex flex-wrap gap-4 justify-between items-center border border-white/5">
          <div className="flex items-center gap-3">
            <Activity className={`w-5 h-5 ${status?.mode === 'IDLE' ? 'text-space-500' : 'text-neon-cyan animate-pulse'}`} />
            <div>
              <p className="text-[10px] font-bold text-space-400 uppercase tracking-widest mb-0.5">Core Status</p>
              <div className="flex items-center gap-2">
                <span className="relative flex h-2.5 w-2.5">
                  {status?.mode !== 'IDLE' && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-neon-cyan opacity-75"></span>}
                  <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${status?.mode === 'IDLE' ? 'bg-space-500' : status?.mode === 'ATTENDANCE' ? 'bg-neon-teal' : 'bg-neon-cyan'}`}></span>
                </span>
                <span className="text-sm font-semibold tracking-wide text-slate-200">{status?.mode || 'OFFLINE'}</span>
              </div>
            </div>
          </div>
          
          {status?.mode !== 'IDLE' && status?.mode && (
            <button onClick={stopSystem} className="group flex items-center gap-2 px-5 py-2.5 bg-neon-rose/10 text-neon-rose hover:bg-neon-rose hover:text-white rounded-xl transition-all duration-300 text-sm font-bold tracking-wide border border-neon-rose/20 hover:shadow-[0_0_20px_rgba(244,63,94,0.4)] active:scale-95">
              <Square className="w-4 h-4" fill="currentColor" /> TERMINATE
            </button>
          )}
        </div>

        {/* CSS Grid Layout */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 lg:gap-8">
          
          {/* Main Video Panel (Spans 2 columns on XL screens) */}
          <div className="xl:col-span-2 flex flex-col gap-6 lg:gap-8">
            <div className={`glass-panel-heavy rounded-3xl overflow-hidden flex flex-col border transition-colors duration-500 relative ${status?.mode === 'ATTENDANCE' ? 'border-neon-teal/30 shadow-[0_0_30px_rgba(20,184,166,0.1)]' : status?.mode === 'ENROLLING' ? 'border-neon-cyan/30 shadow-[0_0_30px_rgba(6,182,212,0.1)]' : 'border-white/5'}`}>
              
              <div className="bg-space-900/80 p-4 border-b border-white/5 flex justify-between items-center z-10 backdrop-blur-md">
                <div className="flex items-center gap-3">
                  <Camera className="w-5 h-5 text-space-400" />
                  <span className="text-sm font-bold tracking-widest uppercase text-slate-300">Optical Feed</span>
                </div>
                {status?.mode === 'ATTENDANCE' && (
                   <span className="px-3 py-1 bg-neon-teal/20 text-neon-teal text-xs font-bold rounded-lg border border-neon-teal/30 flex items-center gap-2 animate-pulse">
                     <div className="w-1.5 h-1.5 rounded-full bg-neon-teal"></div> LIVE SCAN
                   </span>
                )}
              </div>

              <div className="aspect-video bg-space-950 relative flex items-center justify-center overflow-hidden group">
                {/* Scanner line effect when active */}
                {status?.mode !== 'IDLE' && (
                  <div className="absolute inset-0 pointer-events-none z-20">
                    <div className="w-full h-1 bg-neon-cyan/50 shadow-[0_0_20px_#06b6d4] absolute top-0 animate-[float_4s_ease-in-out_infinite_alternate]"></div>
                    <div className="absolute inset-0 bg-gradient-to-b from-transparent via-neon-cyan/5 to-transparent opacity-50 mix-blend-overlay"></div>
                  </div>
                )}
                
                <img 
                  src={`${CV_API}/video_feed`} 
                  alt="Optical Feed" 
                  className="w-full h-full object-cover transition-opacity duration-700"
                  onError={(e) => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'flex'; }}
                />
                <div className="absolute inset-0 hidden flex-col items-center justify-center text-space-500 z-10 bg-space-900/50 backdrop-blur-sm">
                  <Camera className="w-12 h-12 mb-3 opacity-20" />
                  <p className="text-sm font-medium tracking-wide">FEED DISCONNECTED</p>
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Side Panel */}
          <div className="flex flex-col gap-6 lg:gap-8">
            
            {/* Enrollment Controls */}
            {activeTab === 'enroll' && (
              <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-white/5 relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-32 h-32 bg-neon-indigo/10 rounded-full blur-[50px] -mr-10 -mt-10 pointer-events-none"></div>
                
                <h3 className="text-xl font-bold mb-6 flex items-center gap-3 text-white">
                  <div className="p-2 bg-neon-indigo/20 rounded-lg"><UserPlus className="w-5 h-5 text-neon-indigo"/></div>
                  New Subject
                </h3>
                
                {status?.mode !== 'ENROLLING' ? (
                  <div className="space-y-5 relative z-10">
                    <div>
                      <label className="block text-[10px] font-bold text-space-400 uppercase tracking-widest mb-2">Subject ID</label>
                      <input type="text" value={studentId} onChange={(e)=>setStudentId(e.target.value)} className="w-full bg-space-900/50 border border-space-700 rounded-xl px-4 py-3.5 text-white focus:outline-none focus:border-neon-indigo/50 focus:ring-1 focus:ring-neon-indigo/50 transition-all placeholder-space-600 font-medium" placeholder="Ex: 23KD1A05M0" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-space-400 uppercase tracking-widest mb-2">Subject Name</label>
                      <input type="text" value={studentName} onChange={(e)=>setStudentName(e.target.value)} className="w-full bg-space-900/50 border border-space-700 rounded-xl px-4 py-3.5 text-white focus:outline-none focus:border-neon-indigo/50 focus:ring-1 focus:ring-neon-indigo/50 transition-all placeholder-space-600 font-medium" placeholder="Ex: Chandra Sekhar" />
                    </div>
                    <button onClick={startEnrollment} className="relative w-full bg-space-800 hover:bg-space-700 border border-space-600 hover:border-neon-indigo text-white font-bold py-4 rounded-xl transition-all duration-300 mt-6 shadow-lg overflow-hidden group/btn active:scale-95">
                      <div className="absolute inset-0 bg-gradient-to-r from-neon-indigo/20 to-neon-cyan/20 opacity-0 group-hover/btn:opacity-100 transition-opacity duration-300"></div>
                      <span className="relative z-10">Initialize Sequence</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-6 text-center relative z-10 animate-in fade-in zoom-in duration-300">
                    <div className="p-6 bg-space-900/80 rounded-2xl border border-neon-indigo/30 shadow-[0_0_30px_rgba(99,102,241,0.15)]">
                      <p className="text-space-300 text-sm font-medium mb-4">Target: <span className="text-white font-bold">{status.enroll_status}</span></p>
                      
                      <div className="flex justify-center gap-3 mb-6">
                        {[1,2,3].map(i => (
                          <div key={i} className={`w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold transition-all duration-500 ${status.samples_captured >= i ? 'bg-neon-indigo text-white shadow-[0_0_15px_#6366f1] scale-110' : 'bg-space-800 text-space-500 border border-space-700'}`}>
                            {i}
                          </div>
                        ))}
                      </div>
                      
                      <button onClick={captureFrame} className="w-full bg-gradient-to-r from-neon-indigo to-neon-cyan text-white font-bold py-4 rounded-xl shadow-[0_0_20px_rgba(6,182,212,0.3)] hover:shadow-[0_0_30px_rgba(6,182,212,0.5)] transition-all active:scale-95 hover:-translate-y-1">
                        Extract Biometrics
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Attendance Controls & Logs */}
            {activeTab === 'attendance' && (
              <div className="flex flex-col gap-6 lg:gap-8 h-full">
                
                {/* Controls */}
                <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-white/5 relative overflow-hidden group shrink-0">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-neon-teal/10 rounded-full blur-[50px] -mr-10 -mt-10 pointer-events-none"></div>
                  
                  <h3 className="text-xl font-bold mb-6 flex items-center gap-3 text-white">
                    <div className="p-2 bg-neon-teal/20 rounded-lg"><Clock className="w-5 h-5 text-neon-teal"/></div>
                    Parameters
                  </h3>
                  
                  {status?.mode !== 'ATTENDANCE' ? (
                    <div className="space-y-5 relative z-10">
                        <div>
                          <label className="block text-[10px] font-bold text-space-400 uppercase tracking-widest mb-2">Scan Duration (Seconds)</label>
                          <input type="number" value={duration} onChange={(e)=>setDuration(e.target.value)} className="w-full bg-space-900/50 border border-space-700 rounded-xl px-4 py-3.5 text-white focus:outline-none focus:border-neon-teal/50 focus:ring-1 focus:ring-neon-teal/50 transition-all font-bold text-lg" />
                        </div>
                        <button onClick={startAttendance} className="relative w-full bg-space-800 hover:bg-space-700 border border-space-600 hover:border-neon-teal text-white font-bold py-4 rounded-xl transition-all duration-300 mt-6 shadow-lg overflow-hidden group/btn flex items-center justify-center gap-2 active:scale-95">
                          <div className="absolute inset-0 bg-gradient-to-r from-neon-teal/20 to-neon-cyan/20 opacity-0 group-hover/btn:opacity-100 transition-opacity duration-300"></div>
                          <Play className="w-5 h-5 relative z-10 group-hover/btn:scale-110 transition-transform" fill="currentColor" /> 
                          <span className="relative z-10">Engage Protocol</span>
                        </button>
                    </div>
                  ) : (
                    <div className="p-8 bg-space-900/80 rounded-2xl border border-neon-teal/30 shadow-[0_0_30px_rgba(20,184,166,0.15)] text-center relative z-10 animate-in fade-in zoom-in duration-300">
                      <div className="relative w-20 h-20 mx-auto mb-6">
                        <div className="absolute inset-0 rounded-full border-2 border-neon-teal/20"></div>
                        <div className="absolute inset-0 rounded-full border-2 border-neon-teal border-t-transparent border-r-transparent animate-spin"></div>
                        <div className="absolute inset-0 flex items-center justify-center text-neon-teal">
                          <Fingerprint className="w-8 h-8 animate-pulse" />
                        </div>
                      </div>
                      <h4 className="text-white font-bold tracking-widest uppercase mb-2">Scanning Area</h4>
                      <p className="text-space-400 text-sm font-medium">Awaiting biometric match...</p>
                      
                      {status.last_matched && (
                        <div className="mt-6 p-4 bg-neon-teal/10 border border-neon-teal/30 rounded-xl">
                          <p className="text-[10px] uppercase tracking-widest text-neon-teal mb-1 font-bold">Latest Match</p>
                          <p className="text-white font-bold text-lg">{status.last_matched}</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Event Logs */}
                <div className="glass-panel rounded-3xl border border-white/5 flex-1 flex flex-col overflow-hidden min-h-[300px]">
                  <div className="p-5 sm:p-6 border-b border-white/5 bg-space-800/30 flex items-center justify-between">
                    <h3 className="font-bold flex items-center gap-3 text-white">
                      <div className="p-1.5 bg-space-700 rounded-md"><Users className="w-4 h-4 text-white"/></div>
                      Event Log
                    </h3>
                    <span className="px-2.5 py-1 bg-space-800 rounded-lg text-xs font-bold text-space-400">{logs.length} Entries</span>
                  </div>
                  
                  <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-2">
                    {logs.length > 0 ? logs.map((log, idx) => (
                      <div key={idx} className="group flex justify-between items-center p-4 bg-space-900/40 hover:bg-space-800/60 rounded-2xl transition-colors border border-transparent hover:border-white/5">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-full bg-space-800 flex items-center justify-center border border-white/5 group-hover:border-neon-teal/30 transition-colors">
                            <span className="text-white font-bold text-sm">{log.name.charAt(0)}</span>
                          </div>
                          <div>
                            <p className="font-bold text-white text-sm">{log.name}</p>
                            <p className="text-xs font-medium text-space-400 mt-0.5 tracking-wide">{new Date(log.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit', second:'2-digit'})}</p>
                          </div>
                        </div>
                        <span className="px-3 py-1.5 rounded-lg bg-neon-teal/10 text-neon-teal text-[10px] uppercase font-bold tracking-wider border border-neon-teal/20">
                          {log.status}
                        </span>
                      </div>
                    )) : (
                      <div className="h-full flex flex-col items-center justify-center text-space-500 opacity-50">
                        <Users className="w-12 h-12 mb-3" />
                        <p className="text-sm font-medium tracking-wide">NO EVENTS RECORDED</p>
                      </div>
                    )}
                  </div>
                </div>

              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
