import { useState } from 'react';
import { api } from '../api';
import { useFetch } from '../hooks';

// ─── Add/Edit Product Modal ───────────────────────────────────────────────────
function ProductModal({ product, onClose, onSaved, toast }) {
  const isEdit = !!product;
  const [form, setForm] = useState({
    name: product?.name || '',
    sku: product?.sku || '',
    price: product?.price ?? '',
    quantity_in_stock: product?.quantity_in_stock ?? '',
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  function validate() {
    const e = {};
    if (!form.name.trim()) e.name = 'Product name is required.';
    if (!form.sku.trim()) e.sku = 'SKU is required.';
    if (form.price === '' || isNaN(form.price) || Number(form.price) < 0) e.price = 'Price must be a non-negative number.';
    if (form.quantity_in_stock === '' || isNaN(form.quantity_in_stock) || Number(form.quantity_in_stock) < 0)
      e.quantity_in_stock = 'Quantity must be a non-negative integer.';
    return e;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setLoading(true);
    try {
      const payload = {
        name: form.name.trim(),
        sku: form.sku.trim(),
        price: parseFloat(form.price),
        quantity_in_stock: parseInt(form.quantity_in_stock),
      };
      if (isEdit) {
        await api.updateProduct(product.id, payload);
        toast.success('Product Updated', `${payload.name} has been updated.`);
      } else {
        await api.createProduct(payload);
        toast.success('Product Created', `${payload.name} added to inventory.`);
      }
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
          <h2 className="modal-title">{isEdit ? '✏️ Edit Product' : '➕ Add Product'}</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Product Name <span className="required">*</span></label>
            <input className="form-input" value={form.name} onChange={f('name')} placeholder="e.g. Wireless Keyboard" />
            {errors.name && <p className="form-error">⚠ {errors.name}</p>}
          </div>
          <div className="form-group">
            <label className="form-label">SKU / Code <span className="required">*</span></label>
            <input className="form-input text-mono" value={form.sku} onChange={f('sku')} placeholder="e.g. WKB-001" />
            {errors.sku && <p className="form-error">⚠ {errors.sku}</p>}
            <p className="form-hint">Must be unique across all products.</p>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Price (₹) <span className="required">*</span></label>
              <input className="form-input" type="number" min="0" step="0.01" value={form.price} onChange={f('price')} placeholder="0.00" />
              {errors.price && <p className="form-error">⚠ {errors.price}</p>}
            </div>
            <div className="form-group">
              <label className="form-label">Stock Quantity <span className="required">*</span></label>
              <input className="form-input" type="number" min="0" step="1" value={form.quantity_in_stock} onChange={f('quantity_in_stock')} placeholder="0" />
              {errors.quantity_in_stock && <p className="form-error">⚠ {errors.quantity_in_stock}</p>}
            </div>
          </div>
          <div className="form-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? '⏳ Saving...' : isEdit ? '💾 Update Product' : '➕ Add Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Main Products List ───────────────────────────────────────────────────────
export default function ProductList({ toast }) {
  const { data: products, loading, error, reload } = useFetch(api.getProducts);
  const [modal, setModal] = useState(null); // null | 'add' | product object

  async function handleDelete(product) {
    if (!window.confirm(`Delete product "${product.name}"? This cannot be undone.`)) return;
    try {
      await api.deleteProduct(product.id);
      toast.success('Product Deleted', `"${product.name}" removed from inventory.`);
      reload();
    } catch (err) {
      toast.error('Delete Failed', err.message);
    }
  }

  function closeModal() { setModal(null); }
  function afterSave() { closeModal(); reload(); }

  if (loading) return <div className="spinner-container"><div className="spinner" /></div>;
  if (error) return <div className="empty-state"><div className="empty-icon">❌</div><div className="empty-title">Failed to load products</div><p className="empty-text">{error}</p></div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Products</h1>
          <p className="page-subtitle">Manage your product catalog and inventory levels</p>
        </div>
        <button id="add-product-btn" className="btn btn-primary" onClick={() => setModal('add')}>
          ➕ Add Product
        </button>
      </div>

      <div className="table-container">
        <div className="table-header">
          <div>
            <div className="table-title">Product Inventory</div>
            <div className="table-meta">{products?.length || 0} products total</div>
          </div>
        </div>

        {!products?.length ? (
          <div className="empty-state">
            <div className="empty-icon">📦</div>
            <div className="empty-title">No products yet</div>
            <p className="empty-text">Click "Add Product" to get started.</p>
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th>SKU</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map(p => (
                <tr key={p.id}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{p.name}</div>
                    <div className="text-muted" style={{ fontSize: 12 }}>ID: #{p.id}</div>
                  </td>
                  <td><span className="text-mono text-accent">{p.sku}</span></td>
                  <td><span style={{ fontWeight: 600 }}>₹{p.price.toFixed(2)}</span></td>
                  <td>
                    <span style={{ fontWeight: 600, color: p.quantity_in_stock <= 5 ? 'var(--warning)' : 'var(--text-primary)' }}>
                      {p.quantity_in_stock}
                    </span>
                    <span className="text-muted" style={{ fontSize: 12 }}> units</span>
                  </td>
                  <td>
                    {p.quantity_in_stock === 0
                      ? <span className="badge badge-danger">Out of Stock</span>
                      : p.quantity_in_stock <= 5
                        ? <span className="badge badge-warning">Low Stock</span>
                        : <span className="badge badge-success">In Stock</span>
                    }
                  </td>
                  <td>
                    <div className="flex gap-2">
                      <button className="btn btn-secondary btn-sm" onClick={() => setModal(p)}>✏️ Edit</button>
                      <button className="btn btn-danger btn-sm" onClick={() => handleDelete(p)}>🗑️ Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {modal && (
        <ProductModal
          product={modal === 'add' ? null : modal}
          onClose={closeModal}
          onSaved={afterSave}
          toast={toast}
        />
      )}
    </div>
  );
}
