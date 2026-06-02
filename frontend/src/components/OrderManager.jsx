import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { ShoppingCart, Search, Plus, Trash2, X, RefreshCw, Eye, Calendar, DollarSign, User } from 'lucide-react';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export default function OrderManager({ showToast, isCustomerMode = false, activeCustomerId = null }) {
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [currentOrder, setCurrentOrder] = useState(null);

  // New Order Form States
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [orderItems, setOrderItems] = useState([{ product_id: '', quantity: 1 }]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [ordersRes, customersRes, productsRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/orders`),
        axios.get(`${API_BASE_URL}/customers`),
        axios.get(`${API_BASE_URL}/products`)
      ]);

      // Filter orders and customers if in customer mode
      if (isCustomerMode && activeCustomerId) {
        const myOrders = ordersRes.data.filter((o) => o.customer_id === activeCustomerId);
        setOrders(myOrders);
        const myCustomerRecord = customersRes.data.filter((c) => c.id === activeCustomerId);
        setCustomers(myCustomerRecord);
      } else {
        setOrders(ordersRes.data);
        setCustomers(customersRes.data);
      }
      
      setProducts(productsRes.data);
    } catch (error) {
      showToast('Error loading order data from server.', 'danger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [isCustomerMode, activeCustomerId]);

  const handleAddRow = () => {
    setOrderItems([...orderItems, { product_id: '', quantity: 1 }]);
  };

  const handleRemoveRow = (index) => {
    const updated = [...orderItems];
    updated.splice(index, 1);
    setOrderItems(updated);
  };

  const handleItemChange = (index, field, value) => {
    const updated = [...orderItems];
    if (field === 'quantity') {
      updated[index][field] = parseInt(value, 10) || 1;
    } else {
      updated[index][field] = value;
    }
    setOrderItems(updated);
  };

  const estimateTotal = () => {
    return orderItems.reduce((sum, item) => {
      const prod = products.find((p) => p.id === parseInt(item.product_id, 10));
      if (prod) {
        return sum + prod.price * item.quantity;
      }
      return sum;
    }, 0);
  };

  const handleCreateOrder = async (e) => {
    e.preventDefault();

    const targetCustomerId = isCustomerMode ? activeCustomerId : parseInt(selectedCustomerId, 10);
    if (!targetCustomerId) {
      showToast('Please select a customer.', 'warning');
      return;
    }

    // Filter out invalid items
    const validItems = orderItems.filter((item) => item.product_id !== '');
    if (validItems.length === 0) {
      showToast('Please add at least one product with valid selection.', 'warning');
      return;
    }

    // Client-side stock check for validation
    for (const item of validItems) {
      const prod = products.find((p) => p.id === parseInt(item.product_id, 10));
      if (prod) {
        if (prod.quantity < item.quantity) {
          showToast(`Insufficient stock for ${prod.name}. Available: ${prod.quantity}, Requested: ${item.quantity}`, 'danger');
          return;
        }
      }
    }

    try {
      await axios.post(`${API_BASE_URL}/orders`, {
        customer_id: targetCustomerId,
        items: validItems.map((item) => ({
          product_id: parseInt(item.product_id, 10),
          quantity: item.quantity
        }))
      });
      showToast('Order created successfully and stock updated.', 'success');
      setShowAddModal(false);
      resetForm();
      fetchData(); // reload
    } catch (error) {
      showToast(error.response?.data?.detail || 'Failed to submit order.', 'danger');
    }
  };

  const handleDeleteOrder = async (id) => {
    const confirmMsg = isCustomerMode 
      ? 'Are you sure you want to cancel this order? This will restock the items and remove this purchase.'
      : 'Cancel this order? Stock values will be returned to the products inventory.';
      
    if (!window.confirm(confirmMsg)) return;
    try {
      await axios.delete(`${API_BASE_URL}/orders/${id}`);
      showToast('Order cancelled, inventory restocked.', 'success');
      fetchData();
    } catch (error) {
      showToast('Failed to cancel order.', 'danger');
    }
  };

  const openAddModal = () => {
    resetForm();
    if (isCustomerMode && activeCustomerId) {
      setSelectedCustomerId(activeCustomerId.toString());
    }
    setShowAddModal(true);
  };

  const openDetailModal = (order) => {
    setCurrentOrder(order);
    setShowDetailModal(true);
  };

  const resetForm = () => {
    setSelectedCustomerId(isCustomerMode && activeCustomerId ? activeCustomerId.toString() : '');
    setOrderItems([{ product_id: '', quantity: 1 }]);
  };

  const formatDate = (dateString) => {
    const options = { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' };
    return new Date(dateString).toLocaleDateString(undefined, options);
  };

  const activeCustomerRecord = customers.find(c => c.id === activeCustomerId);

  return (
    <div>
      {/* Title & Action Bar */}
      <div className="action-bar">
        <h1 className="page-title">
          <ShoppingCart className="brand-icon-primary" style={{ color: 'var(--color-primary)' }} />
          {isCustomerMode ? 'My Order History' : 'Orders Dashboard'}
        </h1>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <button className="btn btn-secondary" onClick={fetchData} disabled={loading}>
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            Reload
          </button>
          <button className="btn btn-primary" onClick={openAddModal}>
            <Plus size={18} /> Place Order
          </button>
        </div>
      </div>

      {/* Orders Table */}
      <div className="glass-card">
        {loading ? (
          <div className="empty-state">
            <RefreshCw className="animate-spin empty-icon" size={40} />
            <p>Fetching orders archive...</p>
          </div>
        ) : orders.length === 0 ? (
          <div className="empty-state">
            <ShoppingCart className="empty-icon" size={48} />
            <h2>{isCustomerMode ? 'No Purchases Yet' : 'No Orders Yet'}</h2>
            <p style={{ marginTop: '0.5rem' }}>
              {isCustomerMode ? 'Browse the store to place your first order!' : 'Place your first order using the "Place Order" button.'}
            </p>
          </div>
        ) : (
          <div className="table-container">
            <table className="modern-table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  {!isCustomerMode && <th>Customer</th>}
                  <th>Date Placed</th>
                  <th>Items Count</th>
                  <th>Total Amount</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td><code>#ORD-{order.id.toString().padStart(4, '0')}</code></td>
                    {!isCustomerMode && <td style={{ fontWeight: 600 }}>{order.customer.name}</td>}
                    <td>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', color: 'var(--text-muted)' }}>
                        <Calendar size={14} />
                        {formatDate(order.created_at)}
                      </span>
                    </td>
                    <td>{order.items.reduce((sum, item) => sum + item.quantity, 0)} units</td>
                    <td style={{ fontWeight: 700, color: 'var(--color-secondary)' }}>
                      ${order.total_amount.toFixed(2)}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button className="btn-icon" onClick={() => openDetailModal(order)} title="View Invoice details">
                        <Eye size={16} />
                      </button>
                      <button className="btn-icon danger" onClick={() => handleDeleteOrder(order.id)} title="Cancel Order">
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Place Order Modal */}
      {showAddModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '650px' }}>
            <div className="modal-header">
              <h2 className="modal-title">Place New Order</h2>
              <button className="btn-icon" onClick={() => setShowAddModal(false)}><X size={20} /></button>
            </div>
            <form onSubmit={handleCreateOrder}>
              {isCustomerMode && activeCustomerRecord ? (
                <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-card)', borderRadius: '12px', padding: '0.85rem 1.1rem', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <User size={16} color="var(--color-primary)" />
                  <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Ordering as:</span>
                  <span style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: '0.9rem' }}>{activeCustomerRecord.name} ({activeCustomerRecord.email})</span>
                </div>
              ) : (
                <div className="form-group">
                  <label className="form-label">Select Customer</label>
                  <select
                    className="form-input"
                    value={selectedCustomerId}
                    onChange={(e) => setSelectedCustomerId(e.target.value)}
                  >
                    <option value="">-- Choose Customer --</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.email})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '1rem 0 0.5rem 0' }}>
                <label className="form-label" style={{ margin: 0 }}>Order Items</label>
                <button type="button" className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }} onClick={handleAddRow}>
                  <Plus size={14} /> Add Row
                </button>
              </div>

              <div className="order-items-list">
                {orderItems.map((item, index) => {
                  const currentSelectedProd = products.find((p) => p.id === parseInt(item.product_id, 10));

                  return (
                    <div className="order-builder-row" key={index}>
                      <select
                        className="form-input"
                        value={item.product_id}
                        onChange={(e) => handleItemChange(index, 'product_id', e.target.value)}
                      >
                        <option value="">-- Select Product --</option>
                        {products.map((p) => (
                          <option key={p.id} value={p.id} disabled={p.quantity <= 0}>
                            {p.name} (${p.price.toFixed(2)}) {p.quantity <= 0 ? '(Out of Stock)' : `[Stock: ${p.quantity}]`}
                          </option>
                        ))}
                      </select>

                      <input
                        type="number"
                        min="1"
                        max={currentSelectedProd ? currentSelectedProd.quantity : 9999}
                        className="form-input"
                        placeholder="Qty"
                        value={item.quantity}
                        onChange={(e) => handleItemChange(index, 'quantity', e.target.value)}
                      />

                      <button
                        type="button"
                        className="btn-icon danger"
                        disabled={orderItems.length === 1}
                        onClick={() => handleRemoveRow(index)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="total-summary">
                <span>Estimated Total:</span>
                <span style={{ color: 'var(--color-success)', fontSize: '1.5rem' }}>
                  ${estimateTotal().toFixed(2)}
                </span>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowAddModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Submit Order</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Invoice Details Modal */}
      {showDetailModal && currentOrder && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '600px' }}>
            <div className="modal-header">
              <h2 className="modal-title">Order Details</h2>
              <button className="btn-icon" onClick={() => setShowDetailModal(false)}><X size={20} /></button>
            </div>
            
            <div style={{ marginBottom: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Order ID:</span>
                <code>#ORD-{currentOrder.id.toString().padStart(4, '0')}</code>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Date:</span>
                <span>{formatDate(currentOrder.created_at)}</span>
              </div>
            </div>

            {/* Customer Details */}
            <div className="glass-card" style={{ padding: '1rem', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-card)', borderRadius: '12px', marginBottom: '1.5rem' }}>
              <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '1rem', marginBottom: '0.5rem', fontFamily: 'var(--font-heading)' }}>
                <User size={16} color="var(--color-primary)" />
                Customer Contact
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', fontSize: '0.9rem' }}>
                <span style={{ fontWeight: 600 }}>{currentOrder.customer.name}</span>
                <span style={{ color: 'var(--text-muted)' }}>{currentOrder.customer.email}</span>
                {currentOrder.customer.phone && <span style={{ color: 'var(--text-muted)' }}>{currentOrder.customer.phone}</span>}
              </div>
            </div>

            {/* Order Items Table */}
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1rem', marginBottom: '0.5rem' }}>Purchased Items</h3>
            <div className="table-container" style={{ marginBottom: '1.5rem' }}>
              <table className="modern-table" style={{ fontSize: '0.85rem' }}>
                <thead>
                  <tr>
                    <th>Product Name</th>
                    <th>Price</th>
                    <th>Qty</th>
                    <th style={{ textAlign: 'right' }}>Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {currentOrder.items.map((item) => (
                    <tr key={item.id}>
                      <td style={{ fontWeight: 600 }}>{item.product.name}</td>
                      <td>${item.unit_price.toFixed(2)}</td>
                      <td>{item.quantity}</td>
                      <td style={{ textAlign: 'right', fontWeight: 600 }}>
                        ${(item.unit_price * item.quantity).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="total-summary" style={{ margin: 0, paddingTop: '1rem' }}>
              <span>Grand Total:</span>
              <span style={{ color: 'var(--color-secondary)', fontSize: '1.5rem' }}>
                ${currentOrder.total_amount.toFixed(2)}
              </span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
              <button className="btn btn-secondary" onClick={() => setShowDetailModal(false)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
