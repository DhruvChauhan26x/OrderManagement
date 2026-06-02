import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Dashboard from './components/Dashboard';
import ProductManager from './components/ProductManager';
import CustomerManager from './components/CustomerManager';
import OrderManager from './components/OrderManager';
import { 
  LayoutDashboard, 
  Package, 
  Users, 
  ShoppingCart, 
  Info, 
  CheckCircle2, 
  AlertTriangle, 
  X, 
  User, 
  Store, 
  LogIn, 
  LogOut, 
  ChevronRight,
  RefreshCw,
  ShieldAlert,
  ArrowRight,
  ArrowLeft
} from 'lucide-react';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export default function App() {
  const [userRole, setUserRole] = useState(null); // null, 'admin', or 'customer'
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [view, setView] = useState('dashboard');
  const [toast, setToast] = useState(null);

  // Customer selection list
  const [customers, setCustomers] = useState([]);
  const [loadingCustomers, setLoadingCustomers] = useState(false);

  // New Profile Form
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');

  const showToast = (message, type = 'info') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((prev) => (prev && prev.message === message ? null : prev));
    }, 4000);
  };

  const handleDismissToast = () => {
    setToast(null);
  };

  const fetchCustomers = async () => {
    setLoadingCustomers(true);
    try {
      const response = await axios.get(`${API_BASE_URL}/customers`);
      setCustomers(response.data);
    } catch (error) {
      showToast('Error loading customer list.', 'danger');
    } finally {
      setLoadingCustomers(false);
    }
  };

  // Fetch customers whenever role is customer
  useEffect(() => {
    if (userRole === 'customer') {
      fetchCustomers();
      if (!selectedCustomer) {
        setView('select_profile');
      } else {
        setView('storefront');
      }
    }
  }, [userRole, selectedCustomer]);

  const handleSelectCustomer = (customer) => {
    setSelectedCustomer(customer);
    setView('storefront');
    showToast(`Logged in as "${customer.name}". Ready to shop!`, 'success');
  };

  const handleRegisterCustomer = async (e) => {
    e.preventDefault();
    if (!newName.trim() || !newEmail.trim()) {
      showToast('Full name and email are required.', 'warning');
      return;
    }
    try {
      const response = await axios.post(`${API_BASE_URL}/customers`, {
        name: newName.trim(),
        email: newEmail.trim(),
        phone: newPhone.trim() || null
      });
      showToast(`Welcome! Profile created for "${newName.trim()}".`, 'success');
      setSelectedCustomer(response.data);
      setView('storefront');
      // Reset form
      setNewName('');
      setNewEmail('');
      setNewPhone('');
    } catch (error) {
      showToast(error.response?.data?.detail || 'Registration failed.', 'danger');
    }
  };

  const handleSwitchPortal = () => {
    setUserRole(null);
    setSelectedCustomer(null);
  };

  return (
    <div className="app-container">
      {/* 1. CENTRAL PORTAL GATE (Shown when no role is active) */}
      {userRole === null ? (
        <div style={{
          width: '100%',
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '2rem',
          background: 'radial-gradient(circle at 50% 50%, rgba(99, 102, 241, 0.15) 0%, transparent 60%)'
        }}>
          <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
            <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: '3rem', fontWeight: 800, background: 'linear-gradient(135deg, var(--color-primary), var(--color-secondary))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', marginBottom: '0.5rem' }}>
              🛒 Stop-to-Shop Portal
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem' }}>
              Choose your workspace interface to manage inventory or place orders.
            </p>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '2.5rem',
            width: '100%',
            maxWidth: '900px'
          }}>
            {/* Vendor / Admin Card */}
            <div className="glass-card" style={{
              display: 'flex',
              flexDirection: 'column',
              padding: '2.5rem',
              alignItems: 'center',
              textAlign: 'center',
              cursor: 'pointer',
              transition: 'var(--transition-smooth)'
            }} onClick={() => { setUserRole('admin'); setView('dashboard'); }}>
              <div style={{ width: '70px', height: '70px', borderRadius: '20px', background: 'rgba(99, 102, 241, 0.15)', display: 'flex', alignItems: 'center', justifyItems: 'center', justifyContent: 'center', color: 'var(--color-primary)', marginBottom: '1.5rem' }}>
                <ShieldAlert size={36} />
              </div>
              <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.65rem', marginBottom: '0.75rem', color: 'var(--text-main)' }}>Vendor / Admin</h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', lineHeight: 1.6, flexGrow: 1, marginBottom: '2rem' }}>
                Full administrative dashboard. Manage the product catalog, check live dashboard metrics, review customer database entries, and audit the orders archive.
              </p>
              <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
                Enter Admin Portal <ArrowRight size={16} />
              </button>
            </div>

            {/* Customer Storefront Card */}
            <div className="glass-card" style={{
              display: 'flex',
              flexDirection: 'column',
              padding: '2.5rem',
              alignItems: 'center',
              textAlign: 'center',
              cursor: 'pointer',
              transition: 'var(--transition-smooth)'
            }} onClick={() => { setUserRole('customer'); setSelectedCustomer(null); setView('select_profile'); }}>
              <div style={{ width: '70px', height: '70px', borderRadius: '20px', background: 'rgba(14, 165, 233, 0.15)', display: 'flex', alignItems: 'center', justifyItems: 'center', justifyContent: 'center', color: 'var(--color-secondary)', marginBottom: '1.5rem' }}>
                <Store size={36} />
              </div>
              <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.65rem', marginBottom: '0.75rem', color: 'var(--text-main)' }}>Customer Storefront</h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', lineHeight: 1.6, flexGrow: 1, marginBottom: '2rem' }}>
                Client shopping experience. Register your customer profile, browse available products read-only, make instant 1-click purchases, and track your purchase history.
              </p>
              <button className="btn btn-secondary" style={{ width: '100%', justifyContent: 'center', borderColor: 'var(--color-secondary)', color: 'var(--color-secondary)', background: 'rgba(14, 165, 233, 0.04)' }}>
                Enter Storefront <ArrowRight size={16} />
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* 2. ACTIVE PORTAL CONTAINER (Shown when a role is selected) */
        <>
          {/* Sidebar Navigation */}
          <aside className="sidebar">
            <div className="brand-section" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.25rem', marginBottom: '2.5rem' }}>
              <div className="brand-logo">
                🛒 Stop-to-Shop
              </div>
              <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', letterSpacing: '1px', textTransform: 'uppercase', fontWeight: 700 }}>
                {userRole === 'admin' ? 'Vendor Admin' : 'Customer Shop'}
              </span>
            </div>

            {/* Selected Customer Active Status Card */}
            {userRole === 'customer' && selectedCustomer && (
              <div style={{ background: 'rgba(99, 102, 241, 0.08)', border: '1px solid var(--border-card-active)', borderRadius: '16px', padding: '1rem', marginBottom: '2rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.7rem', textTransform: 'uppercase', color: 'var(--color-primary)', fontWeight: 700, letterSpacing: '0.5px' }}>Active Profile</span>
                <div style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: '0.95rem' }}>{selectedCustomer.name}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', wordBreak: 'break-all' }}>{selectedCustomer.email}</div>
                <button 
                  className="btn btn-secondary" 
                  style={{ padding: '0.4rem', fontSize: '0.75rem', marginTop: '0.5rem', width: '100%', justifyContent: 'center', borderRadius: '8px' }}
                  onClick={() => { setSelectedCustomer(null); setView('select_profile'); }}
                >
                  <LogOut size={12} /> Switch Profile
                </button>
              </div>
            )}

            <nav className="nav-links" style={{ flexGrow: 1 }}>
              {userRole === 'admin' ? (
                <>
                  <button
                    className={`nav-btn ${view === 'dashboard' ? 'active' : ''}`}
                    onClick={() => setView('dashboard')}
                  >
                    <LayoutDashboard size={20} />
                    <span>Dashboard</span>
                  </button>

                  <button
                    className={`nav-btn ${view === 'products' ? 'active' : ''}`}
                    onClick={() => setView('products')}
                  >
                    <Package size={20} />
                    <span>Product Catalog</span>
                  </button>

                  <button
                    className={`nav-btn ${view === 'customers' ? 'active' : ''}`}
                    onClick={() => setView('customers')}
                  >
                    <Users size={20} />
                    <span>Customer Database</span>
                  </button>

                  <button
                    className={`nav-btn ${view === 'orders' ? 'active' : ''}`}
                    onClick={() => setView('orders')}
                  >
                    <ShoppingCart size={20} />
                    <span>Orders Archive</span>
                  </button>
                </>
              ) : (
                selectedCustomer && (
                  <>
                    <button
                      className={`nav-btn ${view === 'storefront' ? 'active' : ''}`}
                      onClick={() => setView('storefront')}
                    >
                      <Store size={20} />
                      <span>Browse Store</span>
                    </button>

                    <button
                      className={`nav-btn ${view === 'my_orders' ? 'active' : ''}`}
                      onClick={() => setView('my_orders')}
                    >
                      <ShoppingCart size={20} />
                      <span>My Orders</span>
                    </button>
                  </>
                )
              )}
            </nav>

            {/* Bottom Switched Workspace Mode Trigger */}
            <button 
              className="btn btn-secondary" 
              style={{ width: '100%', justifyContent: 'center', gap: '0.5rem', marginTop: '2rem', padding: '0.75rem' }}
              onClick={handleSwitchPortal}
            >
              <ArrowLeft size={16} /> Switch Mode
            </button>
          </aside>

          {/* Main Viewport */}
          <main className="main-content">
            {/* Render Admin Views */}
            {userRole === 'admin' && (
              <>
                {view === 'dashboard' && <Dashboard setView={setView} showToast={showToast} />}
                {view === 'products' && <ProductManager showToast={showToast} isCustomerMode={false} />}
                {view === 'customers' && <CustomerManager showToast={showToast} />}
                {view === 'orders' && <OrderManager showToast={showToast} isCustomerMode={false} />}
              </>
            )}

            {/* Render Customer Views */}
            {userRole === 'customer' && (
              <>
                {/* Selection & Registration View */}
                {view === 'select_profile' && (
                  <div style={{ maxWidth: '900px', margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '2rem', padding: '2rem 0' }}>
                    
                    {/* Select profile card */}
                    <div className="glass-card" style={{ display: 'flex', flexDirection: 'column' }}>
                      <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.5rem', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <LogIn size={22} color="var(--color-primary)" />
                        Choose Profile
                      </h2>
                      <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
                        Select your existing registered customer profile to start placing orders.
                      </p>

                      {loadingCustomers ? (
                        <div style={{ display: 'flex', flexGrow: 1, justifyContent: 'center', alignItems: 'center' }}>
                          <RefreshCw className="animate-spin" size={24} color="var(--color-primary)" />
                        </div>
                      ) : customers.length === 0 ? (
                        <div style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', color: 'var(--text-dim)', textAlign: 'center', padding: '2rem 1rem' }}>
                          <Users size={36} style={{ marginBottom: '0.5rem' }} />
                          <span>No customer profiles registered.</span>
                          <span style={{ fontSize: '0.8rem', marginTop: '0.25rem' }}>Please register a new profile on the right.</span>
                        </div>
                      ) : (
                        <div style={{ maxHeight: '350px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.75rem', paddingRight: '0.25rem' }}>
                          {customers.map((c) => (
                            <div 
                              key={c.id} 
                              className="profile-select-row"
                              style={{
                                background: 'rgba(255,255,255,0.03)',
                                border: '1px solid var(--border-card)',
                                borderRadius: '12px',
                                padding: '0.85rem 1.1rem',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                cursor: 'pointer',
                                transition: 'var(--transition-smooth)'
                              }}
                              onClick={() => handleSelectCustomer(c)}
                            >
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
                                <span style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: '0.95rem' }}>{c.name}</span>
                                <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>{c.email}</span>
                              </div>
                              <ChevronRight size={16} color="var(--text-dim)" />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Create profile card */}
                    <div className="glass-card">
                      <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.5rem', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <Users size={22} color="var(--color-secondary)" />
                        Register Profile
                      </h2>
                      <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
                        Create a new customer profile. Only customers are registered in our system databases.
                      </p>

                      <form onSubmit={handleRegisterCustomer}>
                        <div className="form-group">
                          <label className="form-label">Full Name</label>
                          <input 
                            type="text" 
                            className="form-input" 
                            placeholder="e.g. John Doe"
                            value={newName}
                            onChange={(e) => setNewName(e.target.value)}
                            required
                      />
                        </div>

                        <div className="form-group">
                          <label className="form-label">Email Address</label>
                          <input 
                            type="email" 
                            className="form-input" 
                            placeholder="john.doe@example.com"
                            value={newEmail}
                            onChange={(e) => setNewEmail(e.target.value)}
                            required
                          />
                        </div>

                        <div className="form-group">
                          <label className="form-label">Phone Number (Optional)</label>
                          <input 
                            type="text" 
                            className="form-input" 
                            placeholder="e.g. +1 555-0199"
                            value={newPhone}
                            onChange={(e) => setNewPhone(e.target.value)}
                          />
                        </div>

                        <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: '1rem', padding: '0.85rem' }}>
                          Register and Start Shopping
                        </button>
                      </form>
                    </div>

                  </div>
                )}

                {/* Shopping & Store View */}
                {selectedCustomer && (
                  <>
                    {view === 'storefront' && (
                      <ProductManager 
                        showToast={showToast} 
                        isCustomerMode={true} 
                        activeCustomer={selectedCustomer} 
                      />
                    )}
                    {view === 'my_orders' && (
                      <OrderManager 
                        showToast={showToast} 
                        isCustomerMode={true} 
                        activeCustomerId={selectedCustomer.id} 
                      />
                    )}
                  </>
                )}
              </>
            )}
          </main>
        </>
      )}

      {/* Global Slide-in Toast System */}
      {toast && (
        <div className={`toast ${toast.type}`}>
          {toast.type === 'success' && <CheckCircle2 size={18} color="var(--color-success)" />}
          {toast.type === 'danger' && <AlertTriangle size={18} color="var(--color-danger)" />}
          {toast.type === 'warning' && <AlertTriangle size={18} color="var(--color-warning)" />}
          {toast.type === 'info' && <Info size={18} color="var(--color-secondary)" />}
          
          <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>{toast.message}</span>
          
          <button
            onClick={handleDismissToast}
            style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', marginLeft: '0.5rem' }}
          >
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
