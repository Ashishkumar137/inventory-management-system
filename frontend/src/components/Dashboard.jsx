import { useEffect, useState } from 'react';
import { api } from '../api';

export default function Dashboard({ toast, navigate }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getStats()
      .then(setStats)
      .catch(e => toast.error('Failed to load stats', e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="spinner-container">
      <div className="spinner" />
    </div>
  );

  if (!stats) return null;

  const statCards = [
    {
      icon: '📦',
      value: stats.total_products,
      label: 'Total Products',
      page: 'products',
      style: { '--stat-bg': 'rgba(249,115,22,0.1)', '--stat-border': 'rgba(249,115,22,0.35)' },
    },
    {
      icon: '👥',
      value: stats.total_customers,
      label: 'Total Customers',
      page: 'customers',
      style: { '--stat-bg': 'rgba(37,99,235,0.08)', '--stat-border': 'rgba(37,99,235,0.3)' },
    },
    {
      icon: '🛒',
      value: stats.total_orders,
      label: 'Total Orders',
      page: 'orders',
      style: { '--stat-bg': 'rgba(22,163,74,0.08)', '--stat-border': 'rgba(22,163,74,0.3)' },
    },
    {
      icon: '⚠️',
      value: stats.low_stock_products?.length || 0,
      label: 'Low Stock Alerts',
      page: 'products',
      style: { '--stat-bg': 'rgba(217,119,6,0.1)', '--stat-border': 'rgba(217,119,6,0.35)' },
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Real-time overview of your inventory & orders</p>
        </div>
      </div>

      <div className="stats-grid">
        {statCards.map((s) => (
          <div className="stat-card" key={s.label} style={s.style} onClick={() => navigate(s.page)}>
            <div className="stat-icon">{s.icon}</div>
            <div className="stat-info">
              <div className="stat-value">{s.value}</div>
              <div className="stat-label">{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Low Stock Section */}
      <div className="table-container">
        <div className="table-header">
          <div>
            <div className="table-title">⚠️ Low Stock Products</div>
            <div className="table-meta">Products with 5 or fewer units remaining</div>
          </div>
          <span className="badge badge-warning">{stats.low_stock_products?.length || 0} items</span>
        </div>

        {stats.low_stock_products?.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">✅</div>
            <div className="empty-title">All products are well stocked!</div>
            <p className="empty-text">No products with low inventory at the moment.</p>
          </div>
        ) : (
          <div style={{ padding: '20px' }}>
            <div className="low-stock-grid">
              {stats.low_stock_products.map((p) => (
                <div className="low-stock-card" key={p.id}>
                  <div className="low-stock-name">{p.name}</div>
                  <div className="low-stock-sku text-mono">{p.sku}</div>
                  <div className="low-stock-qty">{p.quantity_in_stock}</div>
                  <div className="low-stock-qty-label">units left</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
