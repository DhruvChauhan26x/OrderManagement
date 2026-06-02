import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Package, Users, ShoppingCart, AlertTriangle, ArrowRight, RefreshCw } from 'lucide-react';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export default function Dashboard({ setView, showToast }) {
  const [stats, setStats] = useState({
    total_products: 0,
    total_customers: 0,
    total_orders: 0,
    low_stock_count: 0,
    low_stock_products: []
  });
  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API_BASE_URL}/dashboard/stats`);
      setStats(response.data);
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
      showToast('Failed to load dashboard statistics.', 'danger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  return (
    <div>
      <div className="action-bar">
        <h1 className="page-title">
          <Package className="brand-icon-primary" style={{ color: 'var(--color-primary)' }} />
          Dashboard Overview
        </h1>
        <button className="btn btn-secondary" onClick={fetchStats} disabled={loading}>
          <RefreshCw className={loading ? 'animate-spin' : ''} size={16} />
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {/* Stats Cards */}
      <div className="stats-grid">
        <div className="glass-card stat-card primary">
          <div className="stat-icon-wrapper">
            <Package size={24} />
          </div>
          <div className="stat-info">
            <span className="stat-label">Total Products</span>
            <span className="stat-value">{stats.total_products}</span>
          </div>
        </div>

        <div className="glass-card stat-card secondary">
          <div className="stat-icon-wrapper">
            <Users size={24} />
          </div>
          <div className="stat-info">
            <span className="stat-label">Active Customers</span>
            <span className="stat-value">{stats.total_customers}</span>
          </div>
        </div>

        <div className="glass-card stat-card success">
          <div className="stat-icon-wrapper">
            <ShoppingCart size={24} />
          </div>
          <div className="stat-info">
            <span className="stat-label">Total Orders</span>
            <span className="stat-value">{stats.total_orders}</span>
          </div>
        </div>

        <div className="glass-card stat-card warning">
          <div className="stat-icon-wrapper">
            <AlertTriangle size={24} />
          </div>
          <div className="stat-info">
            <span className="stat-label">Low Stock Alert</span>
            <span className="stat-value">{stats.low_stock_count}</span>
          </div>
        </div>
      </div>

      {/* Main Grid: Low stock & Quick Actions */}
      <div className="dashboard-layout">
        {/* Low Stock Alerts Table */}
        <div className="glass-card">
          <h2 className="modal-title" style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '1.25rem' }}>
            <AlertTriangle size={20} color="var(--color-warning)" />
            Critical Stock Inventory
          </h2>
          {stats.low_stock_products.length === 0 ? (
            <div className="empty-state" style={{ padding: '2rem 1rem' }}>
              <Package className="empty-icon" size={40} />
              <p>Excellent! All products are well stocked.</p>
            </div>
          ) : (
            <div className="table-container">
              <table className="modern-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>SKU</th>
                    <th>Price</th>
                    <th>Available Stock</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.low_stock_products.map((product) => (
                    <tr key={product.id}>
                      <td style={{ fontWeight: 600 }}>{product.name}</td>
                      <td><code>{product.sku}</code></td>
                      <td>${product.price.toFixed(2)}</td>
                      <td style={{ color: product.quantity === 0 ? 'var(--color-danger)' : 'var(--color-warning)', fontWeight: 700 }}>
                        {product.quantity}
                      </td>
                      <td>
                        <span className={`badge ${product.quantity === 0 ? 'badge-danger' : 'badge-warning'}`}>
                          {product.quantity === 0 ? 'Out of Stock' : 'Low Stock'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Quick Actions Panel */}
        <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <h2 className="modal-title" style={{ fontSize: '1.25rem' }}>Quick Actions</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '0.5rem' }}>
            Efficiently manage your shop inventory, orders, and customer databases.
          </p>

          <button className="btn btn-primary" style={{ justifyContent: 'space-between', width: '100%' }} onClick={() => setView('orders')}>
            <span>Create New Order</span>
            <ArrowRight size={18} />
          </button>

          <button className="btn btn-secondary" style={{ justifyContent: 'space-between', width: '100%' }} onClick={() => setView('products')}>
            <span>Restock Inventory</span>
            <ArrowRight size={18} />
          </button>

          <button className="btn btn-secondary" style={{ justifyContent: 'space-between', width: '100%' }} onClick={() => setView('customers')}>
            <span>Register New Customer</span>
            <ArrowRight size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
