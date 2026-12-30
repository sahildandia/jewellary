import { useState } from 'react';
import { Link, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Boxes,
  ExternalLink,
  FolderKanban,
  Gem,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareHeart,
  Settings2,
  ShoppingCart,
  Tag,
  Users,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';

const ADMIN_NAV = [
  { label: 'Overview', to: '/admin', icon: LayoutDashboard, exact: true },
  { label: 'Products', to: '/admin/products', icon: Gem },
  { label: 'Categories', to: '/admin/categories', icon: FolderKanban },
  { label: 'Inventory', to: '/admin/inventory', icon: Boxes },
  { label: 'Orders', to: '/admin/orders', icon: ShoppingCart },
  { label: 'Customers', to: '/admin/customers', icon: Users },
  { label: 'Coupons', to: '/admin/coupons', icon: Tag },
  { label: 'Reviews', to: '/admin/reviews', icon: MessageSquareHeart },
  { label: 'Content & Banners', to: '/admin/content', icon: Settings2 },
  { label: 'Sales Reports', to: '/admin/reports', icon: BarChart3 },
];

export function AdminLayout() {
  const { user, profile, isAdmin, loading, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen bg-obsidian text-gold-light flex items-center justify-center font-serif text-2xl">
        Loading Samruddhi Admin...
      </div>
    );
  }

  if (!user || !isAdmin) {
    return <Navigate to="/admin/login" replace />;
  }

  const handleSignOut = async () => {
    await signOut();
    toast.info('Signed out of admin panel');
    navigate('/admin/login');
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-obsidian text-ivory/85 border-r border-gold/25">
      <div className="p-5 border-b border-ivory/10 flex items-center justify-between">
        <Link to="/admin" className="flex items-center gap-3">
          <img
            src="/images/samruddhi-logo.jpg"
            alt="Samruddhi"
            className="w-10 h-10 rounded-full ring-2 ring-gold/70 object-cover"
          />
          <div>
            <p className="font-serif text-lg tracking-wider text-ivory leading-none">SAMRUDDHI</p>
            <p className="text-[9px] uppercase tracking-[0.25em] text-gold mt-1">Admin Atelier</p>
          </div>
        </Link>
        <button type="button" onClick={() => setSidebarOpen(false)} className="lg:hidden text-ivory/70">
          <X size={18} />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {ADMIN_NAV.map(({ label, to, icon: Icon, exact }) => {
          const active = exact ? location.pathname === to : location.pathname.startsWith(to);
          return (
            <Link
              key={to}
              to={to}
              onClick={() => setSidebarOpen(false)}
              className={`flex items-center gap-3 px-4 py-2.5 text-xs uppercase tracking-[0.14em] rounded-sm transition-colors ${
                active
                  ? 'bg-maroon text-gold-light border border-gold/30 font-semibold'
                  : 'text-ivory/70 hover:bg-white/5 hover:text-ivory'
              }`}
            >
              <Icon size={15} className={active ? 'text-gold' : ''} />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-ivory/10 space-y-2.5">
        <Link
          to="/"
          target="_blank"
          className="flex items-center justify-between px-3 py-2 text-xs text-gold-light bg-white/5 hover:bg-white/10 rounded-sm"
        >
          <span>View Storefront</span>
          <ExternalLink size={13} />
        </Link>
        <div className="px-3 py-2 text-xs">
          <p className="text-ivory font-medium truncate">{profile?.full_name || 'Administrator'}</p>
          <p className="text-ivory/50 truncate text-[11px]">{user.email}</p>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          className="w-full flex items-center gap-2 px-3 py-2 text-xs uppercase tracking-wider text-rose-300 hover:bg-white/5 rounded-sm"
        >
          <LogOut size={14} /> Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F7F4EE] overflow-x-clip">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="absolute inset-0 bg-obsidian/65" onClick={() => setSidebarOpen(false)} />
          <aside className="relative w-64 h-full shadow-2xl">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-xs border-b border-sand px-4 sm:px-8 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 -ml-2"
              aria-label="Open sidebar"
            >
              <Menu size={20} />
            </button>
            <span className="text-[11px] sm:text-xs uppercase tracking-[0.14em] sm:tracking-[0.2em] text-gold-dark font-semibold truncate">
              <span className="sm:hidden">Samruddhi Admin</span>
              <span className="hidden sm:inline">Samruddhi Management Console</span>
            </span>
          </div>
          <Link
            to="/"
            className="text-xs uppercase tracking-wider text-maroon hover:underline inline-flex items-center gap-1.5"
          >
            Storefront <ExternalLink size={12} />
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
