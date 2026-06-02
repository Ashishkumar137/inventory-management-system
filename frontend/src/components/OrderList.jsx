import { useState, useEffect } from 'react';
import { api } from '../api';
import { useFetch } from '../hooks';

// ─── Create Order Modal ───────────────────────────────────────────────────────
function OrderModal({ onClose, onSaved, toast }) {
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [customerId, setCustomerId] = useState('');
  const [items, setItems] = useState([{ product_id: '', quantity: 1 }]);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    Promise.all([api.getCustomers(), api.getProducts()])
      .then(([c, p]) => { setCustomers(c); setProducts(p.filter(x => x.quantity_in_stock > 0)); })
      .catch(() => toast.error('Error', 'Could not load customers/products.'));
  }, []);

  function addItem() {
    setItems(prev => [...prev, { product_id: '', quantity: 1 }]);
  }

  function removeItem(idx) {
    setItems(prev => prev.filter((_, i) => i !== idx));
  }

  function updateItem(idx, field, value) {
    setItems(prev => prev.map((item, i) => i === idx ? { ...item, [field]: value } : item));
    setErrors(prev => ({ ...prev, [`item_${idx}`]: undefined }));
  }

  function getProduct(id) {
    return products.find(p => p.id === parseInt(id));
  }

  function calcLineTotal(item) {
    const p = getProduct(item.product_id);
    if (!p || !item.quantity) return 0;
    return p.price * parseInt(item.quantity);
  }

  function calcTotal() {
    return items.reduce((sum, item) => sum + calcLineTotal(item), 0);
  }

  function validate() {
    const e = {};
    if (!customerId) e.customer = 'Please select a customer.';
    items.forEach((item, idx) => {
      if (!item.product_id) e[`item_${idx}`] = 'Select a product.';
      else if (!item.quantity || parseInt(item.quantity) < 1) e[`item_${idx}`] = 'Quantity must be at least 1.';
      else {
        const p = getProduct(item.product_id);
        if (p && parseInt(item.quantity) > p.quantity_in_stock)
          e[`item_${idx}`] = `Only ${p.quantity_in_stock} units available.`;
      }
    });
    return e;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setLoading(true);
    try {
      await api.createOrder({
        customer_id: parseInt(customerId),
        items: items.map(i => ({ product_id: parseInt(i.product_id), quantity: parseInt(i.quantity) })),
      });
      toast.success('Order Placed!', `Order created for total ₹${calcTotal().toFixed(2)}.`);
      onSaved();
    } catch (err) {
      toast.error('Order Failed', err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal modal-lg">
        <div className="modal-header">
          <h2 className="modal-title">🛒 Create New Order</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={handleSubmit}>
          {/* Customer Selection */}
          <div className="form-group">
            <label className="form-label">Customer <span className="required">*</span></label>
            <select className="form-select" value={customerId} onChange={e => { setCustomerId(e.target.value); setErrors(p => ({...p, customer: undefined})); }}>
              <option value="">— Select a customer —</option>
              {customers.map(c => (
                <option key={c.id} value={c.id}>{c.name} ({c.email})</option>
              ))}
            </select>
            {errors.customer && <p className="form-error">⚠ {errors.customer}</p>}
          </div>

          <hr className="divider" />

          {/* Order Items */}
          <div className="form-group">
            <div className="flex items-center justify-between mb-4">
              <label className="form-label" style={{ marginBottom: 0 }}>Order Items <span className="required">*</span></label>
              <button type="button" className="btn btn-secondary btn-sm" onClick={addItem}>+ Add Item</button>
            </div>

            <div className="order-items-list">
              {items.map((item, idx) => {
                const selectedProduct = getProduct(item.product_id);
                return (
                  <div key={idx}>
                    <div className="order-item-row">
                      <select
                        className="form-select"
                        value={item.product_id}
                        onChange={e => updateItem(idx, 'product_id', e.target.value)}
                        style={{ flex: 2 }}
                      >
                        <option value="">— Select product —</option>
                        {products.map(p => (
                          <option key={p.id} value={p.id}>
                            {p.name} (Stock: {p.quantity_in_stock}) — ₹{p.price.toFixed(2)}
                          </option>
                        ))}
                      </select>

                      <input
                        className="form-input"
                        type="number"
                        min="1"
                        max={selectedProduct?.quantity_in_stock || 999}
                        value={item.quantity}
                        onChange={e => updateItem(idx, 'quantity', e.target.value)}
                        placeholder="Qty"
                        style={{ flex: '0 0 80px' }}
                      />

                      <div className="order-item-price">
                        ₹{calcLineTotal(item).toFixed(2)}
                      </div>

                      {items.length > 1 && (
                        <button
                          type="button"
                          className="btn btn-danger btn-sm btn-icon"
                          onClick={() => removeItem(idx)}
                          title="Remove item"
                        >✕</button>
                      )}
                    </div>
                    {errors[`item_${idx}`] && <p className="form-error">⚠ {errors[`item_${idx}`]}</p>}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Order Total */}
          <div style={{
            background: 'rgba(99,102,241,0.08)',
            border: '1px solid rgba(99,102,241,0.2)',
            borderRadius: 'var(--radius-sm)',
            padding: '12px 16px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}>
            <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Estimated Total</span>
            <span style={{ fontSize: 20, fontWeight: 800, color: 'var(--accent-light)' }}>
              ₹{calcTotal().toFixed(2)}
            </span>
          </div>

          <div className="form-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? '⏳ Placing Order...' : '🛒 Place Order'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Order Detail Modal ───────────────────────────────────────────────────────
function OrderDetailModal({ order, onClose }) {
  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal modal-lg">
        <div className="modal-header">
          <h2 className="modal-title">📋 Order #{order.id} Details</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Order ID</div>
            <div className="detail-value text-mono">#{order.id}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Total Amount</div>
            <div className="detail-value text-accent">₹{order.total_amount.toFixed(2)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Customer</div>
            <div className="detail-value">{order.customer?.name || `#${order.customer_id}`}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Placed On</div>
            <div className="detail-value">{new Date(order.created_at).toLocaleString()}</div>
          </div>
          <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
            <div className="detail-label">Customer Email</div>
            <div className="detail-value text-accent">{order.customer?.email || '—'}</div>
          </div>
        </div>

        <div className="table-title" style={{ marginBottom: 12 }}>Order Items</div>
        <table>
          <thead>
            <tr>
              <th>Product</th>
              <th>SKU</th>
              <th>Qty</th>
              <th>Unit Price</th>
              <th>Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {order.items?.map(item => (
              <tr key={item.id}>
                <td style={{ fontWeight: 600 }}>{item.product?.name || `Product #${item.product_id}`}</td>
                <td><span className="text-mono text-accent">{item.product?.sku || '—'}</span></td>
                <td>{item.quantity}</td>
                <td>₹{item.price_at_purchase.toFixed(2)}</td>
                <td style={{ fontWeight: 600, color: 'var(--accent-light)' }}>
                  ₹{(item.price_at_purchase * item.quantity).toFixed(2)}
                </td>
              </tr>
            ))}
            <tr style={{ borderTop: '2px solid var(--border)' }}>
              <td colSpan={4} style={{ textAlign: 'right', fontWeight: 700, color: 'var(--text-secondary)' }}>Total</td>
              <td style={{ fontWeight: 800, fontSize: 16, color: 'var(--accent-light)' }}>
                ₹{order.total_amount.toFixed(2)}
              </td>
            </tr>
          </tbody>
        </table>

        <div className="form-actions">
          <button className="btn btn-primary" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}

// ─── Orders List ──────────────────────────────────────────────────────────────
export default function OrderList({ toast }) {
  const { data: orders, loading, error, reload } = useFetch(api.getOrders);
  const [showCreate, setShowCreate] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);

  async function handleDelete(order) {
    if (!window.confirm(`Cancel order #${order.id}? Stock will be restored.`)) return;
    try {
      await api.deleteOrder(order.id);
      toast.success('Order Cancelled', `Order #${order.id} cancelled. Stock restored.`);
      reload();
    } catch (err) {
      toast.error('Cancel Failed', err.message);
    }
  }

  if (loading) return <div className="spinner-container"><div className="spinner" /></div>;
  if (error) return <div className="empty-state"><div className="empty-icon">❌</div><div className="empty-title">Failed to load orders</div><p className="empty-text">{error}</p></div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Orders</h1>
          <p className="page-subtitle">Track and manage customer orders</p>
        </div>
        <button id="create-order-btn" className="btn btn-primary" onClick={() => setShowCreate(true)}>
          🛒 Create Order
        </button>
      </div>

      <div className="table-container">
        <div className="table-header">
          <div>
            <div className="table-title">Order History</div>
            <div className="table-meta">{orders?.length || 0} orders total</div>
          </div>
        </div>

        {!orders?.length ? (
          <div className="empty-state">
            <div className="empty-icon">🛒</div>
            <div className="empty-title">No orders yet</div>
            <p className="empty-text">Create your first order to get started.</p>
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Customer</th>
                <th>Items</th>
                <th>Total</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {orders.map(o => (
                <tr key={o.id}>
                  <td>
                    <span className="text-mono text-accent">#{o.id}</span>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{o.customer?.name || `Customer #${o.customer_id}`}</div>
                    <div className="text-muted" style={{ fontSize: 12 }}>{o.customer?.email}</div>
                  </td>
                  <td>
                    <span className="badge badge-info">{o.items?.length || 0} item{o.items?.length !== 1 ? 's' : ''}</span>
                  </td>
                  <td>
                    <span style={{ fontWeight: 700, color: 'var(--accent-light)' }}>₹{o.total_amount.toFixed(2)}</span>
                  </td>
                  <td>
                    <div style={{ fontSize: 12 }}>{new Date(o.created_at).toLocaleDateString()}</div>
                    <div className="text-muted" style={{ fontSize: 11 }}>{new Date(o.created_at).toLocaleTimeString()}</div>
                  </td>
                  <td>
                    <div className="flex gap-2">
                      <button className="btn btn-secondary btn-sm" onClick={() => setSelectedOrder(o)}>👁 Details</button>
                      <button className="btn btn-danger btn-sm" onClick={() => handleDelete(o)}>❌ Cancel</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showCreate && (
        <OrderModal
          onClose={() => setShowCreate(false)}
          onSaved={() => { setShowCreate(false); reload(); }}
          toast={toast}
        />
      )}

      {selectedOrder && (
        <OrderDetailModal
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
        />
      )}
    </div>
  );
}
