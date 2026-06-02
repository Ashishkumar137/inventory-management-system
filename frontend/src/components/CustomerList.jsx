import { useState } from 'react';
import { api } from '../api';
import { useFetch } from '../hooks';

function CustomerModal({ onClose, onSaved, toast }) {
  const [form, setForm] = useState({ name: '', email: '', phone: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  function validate() {
    const e = {};
    if (!form.name.trim()) e.name = 'Full name is required.';
    if (!form.email.trim()) {
      e.email = 'Email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      e.email = 'Enter a valid email address.';
    }
    if (!form.phone.trim()) e.phone = 'Phone number is required.';
    return e;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setLoading(true);
    try {
      await api.createCustomer({ name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim() });
      toast.success('Customer Added', `${form.name} has been registered.`);
      onSaved();
    } catch (err) {
      toast.error('Error', err.message);
    } finally {
      setLoading(false);
    }
  }

  const f = (field) => (e) => {
    setForm(p => ({ ...p, [field]: e.target.value }));
    setErrors(p => ({ ...p, [field]: undefined }));
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h2 className="modal-title">👤 Add Customer</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Full Name <span className="required">*</span></label>
            <input className="form-input" value={form.name} onChange={f('name')} placeholder="e.g. Rahul Sharma" />
            {errors.name && <p className="form-error">⚠ {errors.name}</p>}
          </div>
          <div className="form-group">
            <label className="form-label">Email Address <span className="required">*</span></label>
            <input className="form-input" type="email" value={form.email} onChange={f('email')} placeholder="rahul@example.com" />
            {errors.email && <p className="form-error">⚠ {errors.email}</p>}
            <p className="form-hint">Must be unique. Used as customer identifier.</p>
          </div>
          <div className="form-group">
            <label className="form-label">Phone Number <span className="required">*</span></label>
            <input className="form-input" value={form.phone} onChange={f('phone')} placeholder="+91 98765 43210" />
            {errors.phone && <p className="form-error">⚠ {errors.phone}</p>}
          </div>
          <div className="form-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? '⏳ Saving...' : '👤 Add Customer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function CustomerList({ toast }) {
  const { data: customers, loading, error, reload } = useFetch(api.getCustomers);
  const [showModal, setShowModal] = useState(false);

  async function handleDelete(customer) {
    if (!window.confirm(`Delete customer "${customer.name}"? This will also affect their orders.`)) return;
    try {
      await api.deleteCustomer(customer.id);
      toast.success('Customer Deleted', `"${customer.name}" removed.`);
      reload();
    } catch (err) {
      toast.error('Delete Failed', err.message);
    }
  }

  if (loading) return <div className="spinner-container"><div className="spinner" /></div>;
  if (error) return <div className="empty-state"><div className="empty-icon">❌</div><div className="empty-title">Failed to load customers</div><p className="empty-text">{error}</p></div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Customers</h1>
          <p className="page-subtitle">Manage your customer directory</p>
        </div>
        <button id="add-customer-btn" className="btn btn-primary" onClick={() => setShowModal(true)}>
          👤 Add Customer
        </button>
      </div>

      <div className="table-container">
        <div className="table-header">
          <div>
            <div className="table-title">Customer Directory</div>
            <div className="table-meta">{customers?.length || 0} customers registered</div>
          </div>
        </div>

        {!customers?.length ? (
          <div className="empty-state">
            <div className="empty-icon">👥</div>
            <div className="empty-title">No customers yet</div>
            <p className="empty-text">Click "Add Customer" to register your first customer.</p>
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Customer</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {customers.map(c => (
                <tr key={c.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{
                        width: 34, height: 34, borderRadius: '50%',
                        background: 'linear-gradient(135deg, var(--accent), var(--accent-dark))',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 13, fontWeight: 700, color: 'white', flexShrink: 0,
                      }}>
                        {c.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div style={{ fontWeight: 600 }}>{c.name}</div>
                        <div className="text-muted" style={{ fontSize: 12 }}>ID: #{c.id}</div>
                      </div>
                    </div>
                  </td>
                  <td><span className="text-accent">{c.email}</span></td>
                  <td className="text-mono">{c.phone}</td>
                  <td>
                    <button className="btn btn-danger btn-sm" onClick={() => handleDelete(c)}>🗑️ Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showModal && (
        <CustomerModal
          onClose={() => setShowModal(false)}
          onSaved={() => { setShowModal(false); reload(); }}
          toast={toast}
        />
      )}
    </div>
  );
}
