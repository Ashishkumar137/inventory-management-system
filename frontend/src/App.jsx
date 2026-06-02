import { useState, useEffect } from 'react';
import Dashboard from './components/Dashboard';
import ProductList from './components/ProductList';
import CustomerList from './components/CustomerList';
import OrderList from './components/OrderList';
import { useToast } from './hooks';

// ─── Toast Renderer ───────────────────────────────────────────────────────────
function ToastContainer({ toasts, removeToast }) {
  return (
    <div className="toast-container">
      {toasts.map(t => (
        <div key={t.id} className={`toast toast-${t.type}`}>
          <div className="toast-icon">{t.type === 'success' ? '✅' : '❌'}</div>
          <div className="toast-body">
            <div className="toast-title">{t.title}</div>
            {t.message && <div className="toast-msg">{t.message}</div>}
          </div>
          <button className="toast-close" onClick={() => removeToast(t.id)}>✕</button>
        </div>
      ))}
    </div>
  );
}

// ─── Navigation Config ────────────────────────────────────────────────────────
const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard',  icon: '📊' },
  { id: 'products',  label: 'Products',   icon: '📦' },
  { id: 'customers', label: 'Customers',  icon: '👥' },
  { id: 'orders',    label: 'Orders',     icon: '🛒' },
];

const PAGE_TITLES = {
  dashboard: 'Dashboard',
  products:  'Product Management',
  customers: 'Customer Management',
  orders:    'Order Management',
};

// ─── App Root ─────────────────────────────────────────────────────────────────
export default function App() {
  const [activePage, setActivePage] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { toasts, toast, removeToast } = useToast();

  // ── Dark/Light Mode ──
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem('ordernest-theme');
    return saved ? saved === 'dark' : false; // Default: light
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', darkMode ? 'dark' : 'light');
    localStorage.setItem('ordernest-theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard': return <Dashboard toast={toast} navigate={navigate} />;
      case 'products':  return <ProductList toast={toast} />;
      case 'customers': return <CustomerList toast={toast} />;
      case 'orders':    return <OrderList toast={toast} />;
      default:          return <Dashboard toast={toast} navigate={navigate} />;
    }
  };

  function navigate(page) {
    setActivePage(page);
    setSidebarOpen(false);
  }

  return (
    <div className="app-layout">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 99, backdropFilter: 'blur(2px)' }}
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ── Sidebar ── */}
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-logo">
          <div className="logo-mark" onClick={() => navigate('dashboard')}>
            <div className="logo-icon">
              <img src="/logo.png?v=5" alt="OrderNest" style={{ width: 46, height: 46, borderRadius: 10, objectFit: 'contain' }} />
            </div>
            <div>
              <div className="logo-text">OrderNest</div>
              <div className="logo-sub">Inventory & Orders</div>
            </div>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section-label">Navigation</div>
          {NAV_ITEMS.map(item => (
            <button
              key={item.id}
              id={`nav-${item.id}`}
              className={`nav-item ${activePage === item.id ? 'active' : ''}`}
              onClick={() => navigate(item.id)}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div style={{ marginBottom: 4, fontWeight: 600, color: 'var(--text-secondary)', fontSize: 12 }}>
            OrderNest v1.0.0
          </div>
          <div>Inventory & Order Management</div>
        </div>
      </aside>

      {/* ── Main Content ── */}
      <div className="main-content">
        <header className="top-bar">
          <div className="flex items-center gap-3">
            {/* Mobile hamburger */}
            <button
              className="btn btn-ghost btn-icon"
              style={{ display: 'none' }}
              onClick={() => setSidebarOpen(true)}
              id="mobile-menu-btn"
            >
              ☰
            </button>
            <span className="top-bar-title">{PAGE_TITLES[activePage]}</span>
          </div>
          <div className="top-bar-right">
            {/* ── Theme Toggle ── */}
            <button
              className="theme-toggle"
              onClick={() => setDarkMode(d => !d)}
              title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              id="theme-toggle-btn"
            >
              <span className={`theme-toggle-icon ${darkMode ? 'dark' : 'light'}`}>
                {darkMode ? '🌙' : '☀️'}
              </span>
            </button>
            <div className="status-dot" title="System Online" />
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>System Online</span>
          </div>
        </header>

        <main className="page-content">
          {renderPage()}
        </main>
      </div>

      <ToastContainer toasts={toasts} removeToast={removeToast} />
    </div>
  );
}
