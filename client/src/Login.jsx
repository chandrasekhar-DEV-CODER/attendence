import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Fingerprint, Lock, User, ArrowRight } from 'lucide-react';

const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const res = await axios.post('http://localhost:3001/api/login', { username, password });
      localStorage.setItem('token', res.data.token);
      setTimeout(() => navigate('/'), 600); // Small delay for smooth animation
    } catch (err) {
      setError('Authentication failed. Verify credentials.');
      setIsLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-space-900 overflow-hidden">
      {/* Background Orbs */}
      <div className="absolute top-1/4 -left-1/4 w-96 h-96 bg-neon-indigo/20 rounded-full blur-[120px] pointer-events-none animate-pulse-slow"></div>
      <div className="absolute -bottom-1/4 -right-1/4 w-[500px] h-[500px] bg-neon-cyan/10 rounded-full blur-[150px] pointer-events-none animate-pulse-slow" style={{ animationDelay: '2s' }}></div>

      <div className="w-full max-w-md px-6 relative z-10 animate-float">
        <div className="glass-panel-heavy p-8 sm:p-10 rounded-3xl relative overflow-hidden group">
          
          {/* Animated top gradient border */}
          <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-neon-cyan to-transparent opacity-50 group-hover:opacity-100 transition-opacity duration-500"></div>

          <div className="flex flex-col items-center mb-10">
            <div className="relative mb-6">
              <div className="absolute inset-0 bg-neon-cyan/20 blur-xl rounded-full"></div>
              <div className="p-4 bg-space-800 border border-white/10 rounded-2xl relative z-10">
                <Fingerprint className="w-10 h-10 text-neon-cyan" strokeWidth={1.5} />
              </div>
            </div>
            <h2 className="text-3xl font-bold text-white tracking-tight mb-2">FaceTrack <span className="text-gradient">Pro</span></h2>
            <p className="text-space-400 text-sm font-medium">Secure Admin Authentication</p>
          </div>
          
          {error && (
            <div className="bg-neon-rose/10 border border-neon-rose/20 text-neon-rose text-sm p-4 rounded-xl mb-6 text-center animate-pulse">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-5">
            <div className="group/input relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-space-400 group-focus-within/input:text-neon-cyan transition-colors">
                <User className="w-5 h-5" />
              </div>
              <input
                type="text"
                className="w-full bg-space-900/50 border border-space-700 rounded-xl pl-12 pr-4 py-4 text-white focus:outline-none focus:border-neon-cyan/50 focus:ring-1 focus:ring-neon-cyan/50 transition-all placeholder-space-500"
                placeholder="Username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>

            <div className="group/input relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-space-400 group-focus-within/input:text-neon-cyan transition-colors">
                <Lock className="w-5 h-5" />
              </div>
              <input
                type="password"
                className="w-full bg-space-900/50 border border-space-700 rounded-xl pl-12 pr-4 py-4 text-white focus:outline-none focus:border-neon-cyan/50 focus:ring-1 focus:ring-neon-cyan/50 transition-all placeholder-space-500"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="group/btn relative w-full flex items-center justify-center gap-2 bg-space-800 border border-space-700 hover:border-neon-cyan/50 text-white font-semibold py-4 rounded-xl transition-all duration-300 overflow-hidden mt-8"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-neon-cyan/10 to-neon-indigo/10 translate-y-[100%] group-hover/btn:translate-y-0 transition-transform duration-300"></div>
              <span className="relative z-10 flex items-center gap-2">
                {isLoading ? 'Authenticating...' : 'Initialize Session'} 
                <ArrowRight className={`w-4 h-4 transition-transform duration-300 ${isLoading ? 'translate-x-4 opacity-0' : 'group-hover/btn:translate-x-1'}`} />
              </span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Login;
