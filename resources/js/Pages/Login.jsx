import { useForm } from '@inertiajs/react';
import { useState } from 'react';
import { Eye, EyeOff, Moon, Sun } from 'lucide-react';

export function Logo({ storeName }) {
  return (
    <span style={{display:'flex',alignItems:'center',gap:10}}>
      <span className="logo-tile"><span className="logo-dot" /></span>
      <span>
        <span className="wordmark">Kasir<span className="in">in</span></span>
        {storeName ? <span className="store-line">{storeName}</span> : null}
      </span>
    </span>
  );
}
export function useTheme() {
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme === 'dark');
  const toggle = () => {
    const next = !dark; setDark(next);
    document.documentElement.dataset.theme = next ? 'dark' : 'light';
    try { localStorage.setItem('kasirin-theme', next ? 'dark' : 'light'); } catch(e) {}
  };
  return [dark, toggle];
}
export const rp = (n) => 'Rp' + Number(n || 0).toLocaleString('id-ID');

export default function Login({ storeName, errors }) {
  const [dark, toggleTheme] = useTheme();
  const [show, setShow] = useState(false);
  const form = useForm({ username: '', password: '' });
  const submit = (e) => { e.preventDefault(); form.post('/login'); };
  return (
    <div className="login-wrap">
      <div className="login-card">
        <div className="login-form">
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start'}}>
            <Logo storeName={storeName} />
            <button type="button" className="icon-circle" onClick={toggleTheme} aria-label="Toggle dark mode">
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
          <h1 className="page-title" style={{marginTop:32}}>Welcome back</h1>
          <p className="subtitle">Sign in with your username to open the register.</p>
          <form onSubmit={submit} style={{marginTop:24,display:'grid',gap:16}}>
            <div>
              <label className="field" htmlFor="username">Username</label>
              <input id="username" className="input" autoComplete="username" value={form.data.username}
                onChange={(e)=>form.setData('username',e.target.value)} placeholder="admin" />
            </div>
            <div>
              <label className="field" htmlFor="password">Password</label>
              <div style={{position:'relative'}}>
                <input id="password" className="input" type={show?'text':'password'} autoComplete="current-password"
                  value={form.data.password} onChange={(e)=>form.setData('password',e.target.value)}
                  placeholder="Your password" style={{paddingRight:44}} />
                <button type="button" onClick={()=>setShow(!show)} aria-label={show?'Hide password':'Show password'}
                  style={{position:'absolute',right:6,top:'50%',transform:'translateY(-50%)',background:'none',border:0,display:'grid',placeItems:'center',width:36,height:36,color:'var(--dim)'}}>
                  {show ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
            {errors?.username ? <p className="error-text" role="alert">{errors.username}</p> : null}
            <button className="btn-primary" style={{width:'100%',padding:'12px 16px'}} disabled={form.processing}>
              {form.processing ? 'Signing in...' : 'Sign in'}
            </button>
          </form>
        </div>
        <div className="login-brand">
          <div className="wordmark" style={{fontSize:28}}>Kasir<span style={{color:'#2f5205'}}>in</span></div>
          <p style={{fontSize:20,fontWeight:700,margin:0,lineHeight:1.4}}>Checkout, stock, and store reports in one place.</p>
          <div className="login-preview" aria-hidden="true">
            <div style={{display:'flex',justifyContent:'space-between',fontSize:12,fontWeight:700}}>
              <span>Daily Transactions</span><span className="live-chip"><span className="live-dot" />Live</span>
            </div>
            <svg viewBox="0 0 400 120" style={{width:'100%',marginTop:8}}>
              <defs><linearGradient id="lg" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#7cb518" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#7cb518" stopOpacity="0.05" />
              </linearGradient></defs>
              <path d="M0,90 C60,70 90,40 140,55 C190,70 220,30 280,42 C330,52 360,25 400,32 L400,120 L0,120 Z" fill="url(#lg)" />
              <path d="M0,90 C60,70 90,40 140,55 C190,70 220,30 280,42 C330,52 360,25 400,32" fill="none" stroke="#4d7a0e" strokeWidth="2.5" strokeDasharray="6 4" strokeLinecap="round" />
            </svg>
            <div style={{display:'flex',gap:8,marginTop:8}}>
              <span className="count-pill" style={{background:'var(--accent)',color:'var(--on-accent)'}}>QRIS</span>
              <span className="count-pill" style={{background:'var(--yellow)',color:'#16220f'}}>Cash</span>
              <span className="count-pill">Debit</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
