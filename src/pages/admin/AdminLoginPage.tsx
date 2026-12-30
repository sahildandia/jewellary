import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { usePageMeta } from '../../hooks/usePageMeta';

export function AdminLoginPage() {
  usePageMeta({ title: 'Admin Portal Login' });
  const { signIn, isAdmin, user } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user && isAdmin) {
      navigate('/admin', { replace: true });
    }
  }, [user, isAdmin, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error, isAdmin: adminCheck } = await signIn(email, password);
    setLoading(false);
    if (error) {
      toast.error(error);
      return;
    }
    if (!adminCheck) {
      toast.error('Access denied. This account does not have administrator privileges.');
      return;
    }
    toast.success('Signed in to Samruddhi Admin Atelier');
    navigate('/admin');
  };

  return (
    <div className="min-h-screen bg-obsidian flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-ivory border border-gold/40 p-8 sm:p-10 shadow-2xl">
        <div className="text-center mb-8">
          <img
            src="/images/samruddhi-logo.jpg"
            alt="Samruddhi"
            className="w-16 h-16 rounded-full ring-2 ring-gold mx-auto mb-4"
          />
          <p className="text-[10px] uppercase tracking-[0.28em] text-gold-dark mb-1">
            Restricted Console
          </p>
          <h1 className="font-serif text-3xl text-obsidian">Admin Portal</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] uppercase tracking-wider text-charcoal mb-1.5">
              Admin Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@samruddhijewellers.com"
              className="w-full border border-sand px-4 py-3 text-sm bg-white focus:border-gold focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-wider text-charcoal mb-1.5">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter admin password"
              className="w-full border border-sand px-4 py-3 text-sm bg-white focus:border-gold focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-maroon hover:bg-obsidian text-ivory py-3.5 text-xs uppercase tracking-[0.22em] font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
          >
            <Lock size={14} /> {loading ? 'Verifying...' : 'Sign In to Dashboard'}
          </button>
        </form>

        <Link
          to="/"
          className="mt-6 flex items-center justify-center gap-1.5 text-xs text-taupe hover:text-maroon"
        >
          <ArrowLeft size={13} /> Return to Storefront
        </Link>
      </div>
    </div>
  );
}
