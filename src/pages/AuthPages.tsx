import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import { usePageMeta } from '../hooks/usePageMeta';

function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-[80vh] grid grid-cols-1 lg:grid-cols-2 bg-ivory">
      <div className="hidden lg:block relative bg-obsidian overflow-hidden">
        <img
          src="/images/hero-bridal.jpg"
          alt="Samruddhi Bridal Jewellery"
          className="w-full h-full object-cover opacity-75"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-obsidian/90 via-obsidian/40 to-transparent" />
        <div className="absolute bottom-14 left-12 right-12 text-ivory">
          <img
            src="/images/samruddhi-logo.jpg"
            alt="Samruddhi"
            className="w-16 h-16 rounded-full ring-2 ring-gold mb-6"
          />
          <h2 className="font-serif text-4xl leading-snug mb-3">
            Elegance That Lasts Forever
          </h2>
          <p className="text-sm text-ivory/75 max-w-md leading-relaxed">
            Sign in to access your saved wishlist, heirloom order history, insured tracking, and private showroom invitations.
          </p>
        </div>
      </div>

      <div className="flex items-center justify-center px-6 py-16">
        <div className="w-full max-w-md bg-white border border-sand p-8 sm:p-10 shadow-sm">
          <p className="text-[11px] uppercase tracking-[0.28em] text-gold-dark mb-2">
            Samruddhi Account
          </p>
          <h1 className="font-serif text-4xl text-obsidian mb-2">{title}</h1>
          <p className="text-sm text-taupe mb-8">{subtitle}</p>
          {children}
        </div>
      </div>
    </div>
  );
}

export function LoginPage() {
  usePageMeta({ title: 'Sign In' });
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const redirect = params.get('redirect') || '/account';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const { error, isAdmin } = await signIn(email, password);
    setSubmitting(false);
    if (error) {
      toast.error(error);
      return;
    }
    toast.success('Welcome back to Samruddhi!');
    navigate(isAdmin && redirect === '/account' ? '/admin' : redirect);
  };

  return (
    <AuthShell title="Welcome Back" subtitle="Sign in with your registered email and password.">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-[11px] uppercase tracking-[0.16em] text-charcoal mb-1.5">
            Email Address
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full border border-sand px-4 py-3 text-sm bg-ivory/40 focus:border-gold focus:outline-none"
          />
        </div>
        <div>
          <div className="flex justify-between mb-1.5">
            <label className="text-[11px] uppercase tracking-[0.16em] text-charcoal">
              Password
            </label>
            <Link to="/forgot-password" className="text-xs text-maroon hover:underline">
              Forgot Password?
            </Link>
          </div>
          <div className="relative">
            <input
              type={showPass ? 'text' : 'password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full border border-sand px-4 py-3 pr-10 text-sm bg-ivory/40 focus:border-gold focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPass((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-taupe"
            >
              {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="w-full bg-obsidian hover:bg-maroon text-ivory py-3.5 text-xs uppercase tracking-[0.22em] font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
        >
          {submitting ? 'Signing In...' : 'Sign In'} <ArrowRight size={14} />
        </button>
      </form>
      <p className="text-xs text-taupe text-center mt-6">
        New to Samruddhi?{' '}
        <Link to="/register" className="text-maroon font-semibold hover:underline">
          Create an account
        </Link>
      </p>
    </AuthShell>
  );
}

export function RegisterPage() {
  usePageMeta({ title: 'Create Account' });
  const { signUp } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      toast.error('Password must be at least 6 characters.');
      return;
    }
    setSubmitting(true);
    const { error } = await signUp(email, password, fullName.trim(), phone.trim());
    setSubmitting(false);
    if (error) {
      toast.error(error);
      return;
    }
    toast.success('Account created! Welcome to the Samruddhi family.');
    navigate('/account');
  };

  return (
    <AuthShell title="Create Account" subtitle="Join the Samruddhi Family Showroom privilege circle.">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-[11px] uppercase tracking-[0.16em] text-charcoal mb-1.5">
            Full Name
          </label>
          <input
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Your full name"
            className="w-full border border-sand px-4 py-3 text-sm bg-ivory/40 focus:border-gold focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-[11px] uppercase tracking-[0.16em] text-charcoal mb-1.5">
            Mobile Number
          </label>
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="10-digit mobile"
            className="w-full border border-sand px-4 py-3 text-sm bg-ivory/40 focus:border-gold focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-[11px] uppercase tracking-[0.16em] text-charcoal mb-1.5">
            Email Address
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full border border-sand px-4 py-3 text-sm bg-ivory/40 focus:border-gold focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-[11px] uppercase tracking-[0.16em] text-charcoal mb-1.5">
            Password
          </label>
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimum 6 characters"
            className="w-full border border-sand px-4 py-3 text-sm bg-ivory/40 focus:border-gold focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="w-full bg-obsidian hover:bg-maroon text-ivory py-3.5 text-xs uppercase tracking-[0.22em] font-semibold transition-colors disabled:opacity-60"
        >
          {submitting ? 'Creating Account...' : 'Create Account'}
        </button>
      </form>
      <p className="text-xs text-taupe text-center mt-6">
        Already have an account?{' '}
        <Link to="/login" className="text-maroon font-semibold hover:underline">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}

export function ForgotPasswordPage() {
  usePageMeta({ title: 'Reset Password' });
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await resetPassword(email);
    setLoading(false);
    if (error) toast.error(error);
    else {
      setSent(true);
      toast.success('Password reset link sent to your email.');
    }
  };

  return (
    <AuthShell title="Forgot Password" subtitle="We will send a secure password reset link to your email.">
      {sent ? (
        <div className="bg-emerald-50 border border-emerald-200 p-5 text-sm text-emerald-800 space-y-3">
          <p className="font-medium">Reset link dispatched!</p>
          <p className="text-xs">Please check your inbox ({email}) and follow the link to create a new password.</p>
          <Link to="/login" className="inline-block text-xs font-semibold text-maroon underline">
            Return to Sign In
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Registered email address"
            className="w-full border border-sand px-4 py-3 text-sm bg-ivory/40 focus:border-gold focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-obsidian hover:bg-maroon text-ivory py-3.5 text-xs uppercase tracking-[0.22em] font-semibold"
          >
            {loading ? 'Sending...' : 'Send Reset Link'}
          </button>
          <Link to="/login" className="block text-center text-xs text-taupe hover:text-maroon">
            Back to Sign In
          </Link>
        </form>
      )}
    </AuthShell>
  );
}

export function ResetPasswordPage() {
  usePageMeta({ title: 'Set New Password' });
  const { updatePassword } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) return toast.error('Password must be at least 6 characters.');
    setLoading(true);
    const { error } = await updatePassword(password);
    setLoading(false);
    if (error) toast.error(error);
    else {
      toast.success('Password updated successfully!');
      navigate('/account');
    }
  };

  return (
    <AuthShell title="New Password" subtitle="Choose a strong new password for your account.">
      <form onSubmit={handleSubmit} className="space-y-4">
        <input
          type="password"
          required
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="New password (min 6 characters)"
          className="w-full border border-sand px-4 py-3 text-sm bg-ivory/40 focus:border-gold focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-obsidian hover:bg-maroon text-ivory py-3.5 text-xs uppercase tracking-[0.22em] font-semibold"
        >
          {loading ? 'Updating...' : 'Update Password'}
        </button>
      </form>
    </AuthShell>
  );
}
