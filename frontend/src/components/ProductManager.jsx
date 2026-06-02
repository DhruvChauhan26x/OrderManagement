import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Package, Search, Plus, Edit2, Trash2, X, RefreshCw, ShoppingCart } from 'lucide-react';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export default function ProductManager({ showToast, isCustomerMode = false, activeCustomer = null }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  
  // Admin modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [currentProduct, setCurrentProduct] = useState(null);

  // Customer modals & cart drawer
  const [showQuickOrderModal, setShowQuickOrderModal] = useState(false);
  const [selectedQuickProduct, setSelectedQuickProduct] = useState(null);
  const [quickOrderQuantity, setQuickOrderQuantity] = useState(1);
  const [showCartDrawer, setShowCartDrawer] = useState(false);

  // Cart Local Storage Persistence
  const [cart, setCart] = useState(() => {
    if (isCustomerMode && activeCustomer) {
      const saved = localStorage.getItem(`cart_${activeCustomer.id}`);
      return saved ? JSON.parse(saved) : [];
    }
    return [];
  });

  // Save cart to localstorage
  useEffect(() => {
    if (isCustomerMode && activeCustomer) {
      localStorage.setItem(`cart_${activeCustomer.id}`, JSON.stringify(cart));
    }
  }, [cart, isCustomerMode, activeCustomer]);

  // Form states
  const [formData, setFormData] = useState({ name: '', sku: '', price: '', quantity: '' });
  const [errors, setErrors] = useState({});

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API_BASE_URL}/products`);
      setProducts(response.data);
    } catch (error) {
      showToast('Error loading products list.', 'danger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const validate = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = 'Product name is required';
    if (!formData.sku.trim()) newErrors.sku = 'SKU is required';
    
    const parsedPrice = parseFloat(formData.price);
    if (isNaN(parsedPrice) || parsedPrice <= 0) {
      newErrors.price = 'Price must be a number greater than 0';
    }

    const parsedQty = parseInt(formData.quantity, 10);
    if (isNaN(parsedQty) || parsedQty < 0) {
      newErrors.quantity = 'Quantity must be a non-negative integer';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleAddProduct = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    try {
      await axios.post(`${API_BASE_URL}/products`, {
        name: formData.name,
        sku: formData.sku,
        price: parseFloat(formData.price),
        quantity: parseInt(formData.quantity, 10)
      });
      showToast(`Product "${formData.name}" added successfully.`, 'success');
      setShowAddModal(false);
      resetForm();
      fetchProducts();
    } catch (error) {
      const errorMsg = error.response?.data?.detail || 'Failed to create product.';
      showToast(errorMsg, 'danger');
    }
  };

  const handleEditProduct = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    try {
      await axios.put(`${API_BASE_URL}/products/${currentProduct.id}`, {
        name: formData.name,
        sku: formData.sku,
        price: parseFloat(formData.price),
        quantity: parseInt(formData.quantity, 10)
      });
      showToast(`Product "${formData.name}" updated successfully.`, 'success');
      setShowEditModal(false);
      resetForm();
      fetchProducts();
    } catch (error) {
      const errorMsg = error.response?.data?.detail || 'Failed to update product.';
      showToast(errorMsg, 'danger');
    }
  };

  const handleDeleteProduct = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete product "${name}"?`)) return;
    try {
      await axios.delete(`${API_BASE_URL}/products/${id}`);
      showToast(`Product "${name}" deleted.`, 'success');
      fetchProducts();
    } catch (error) {
      showToast(error.response?.data?.detail || 'Failed to delete product.', 'danger');
    }
  };

  // --- Cart System Operations ---
  const handleAddToCart = (product) => {
    setCart((prevCart) => {
      const existing = prevCart.find((item) => item.product_id === product.id);
      if (existing) {
        if (existing.quantity >= product.quantity) {
          showToast(`Limit reached. Only ${product.quantity} items available in stock.`, 'warning');
          return prevCart;
        }
        showToast(`Incremented "${product.name}" in cart.`, 'success');
        return prevCart.map((item) =>
          item.product_id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      } else {
        showToast(`Added "${product.name}" to cart.`, 'success');
        return [...prevCart, { 
          product_id: product.id, 
          name: product.name, 
          price: product.price, 
          quantity: 1, 
          maxStock: product.quantity,
          sku: product.sku
        }];
      }
    });
  };

  const handleUpdateCartQty = (productId, newQty) => {
    setCart((prevCart) =>
      prevCart.map((item) => {
        if (item.product_id === productId) {
          const boundedQty = Math.max(1, Math.min(item.maxStock, newQty));
          return { ...item, quantity: boundedQty };
        }
        return item;
      })
    );
  };

  const handleRemoveFromCart = (productId) => {
    setCart((prevCart) => prevCart.filter((item) => item.product_id !== productId));
    showToast('Product removed from cart.', 'info');
  };

  const handleCartCheckout = async () => {
    if (!activeCustomer) {
      showToast('No active customer profile selected.', 'danger');
      return;
    }
    if (cart.length === 0) {
      showToast('Your shopping cart is empty.', 'warning');
      return;
    }

    try {
      await axios.post(`${API_BASE_URL}/orders`, {
        customer_id: activeCustomer.id,
        items: cart.map((item) => ({
          product_id: item.product_id,
          quantity: item.quantity
        }))
      });
      showToast('Order placed successfully!', 'success');
      setCart([]);
      setShowCartDrawer(false);
      fetchProducts(); // reload catalog stock levels
    } catch (error) {
      showToast(error.response?.data?.detail || 'Checkout failed.', 'danger');
    }
  };

  const openAddModal = () => {
    resetForm();
    setShowAddModal(true);
  };

  const openEditModal = (product) => {
    setCurrentProduct(product);
    setFormData({
      name: product.name,
      sku: product.sku,
      price: product.price.toString(),
      quantity: product.quantity.toString()
    });
    setErrors({});
    setShowEditModal(true);
  };

  const openQuickOrderModal = (product) => {
    setSelectedQuickProduct(product);
    setQuickOrderQuantity(1);
    setShowQuickOrderModal(true);
  };

  const handlePlaceQuickOrder = async (e) => {
    e.preventDefault();
    if (!activeCustomer) {
      showToast('No active customer profile selected.', 'danger');
      return;
    }
    if (quickOrderQuantity > selectedQuickProduct.quantity) {
      showToast(`Only ${selectedQuickProduct.quantity} units available in stock.`, 'warning');
      return;
    }

    try {
      await axios.post(`${API_BASE_URL}/orders`, {
        customer_id: activeCustomer.id,
        items: [
          {
            product_id: selectedQuickProduct.id,
            quantity: quickOrderQuantity
          }
        ]
      });
      showToast(`Successfully ordered ${quickOrderQuantity}x "${selectedQuickProduct.name}"!`, 'success');
      setShowQuickOrderModal(false);
      fetchProducts(); // refresh stock counts
    } catch (error) {
      showToast(error.response?.data?.detail || 'Failed to place order.', 'danger');
    }
  };

  const resetForm = () => {
    setFormData({ name: '', sku: '', price: '', quantity: '' });
    setErrors({});
    setCurrentProduct(null);
  };

  const filteredProducts = products.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.sku.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      {/* Title & Action Bar */}
      <div className="action-bar">
        <h1 className="page-title">
          <Package className="brand-icon-primary" style={{ color: 'var(--color-primary)' }} />
          {isCustomerMode ? 'Storefront Catalog' : 'Product Catalog'}
        </h1>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <div className="search-wrapper">
            <Search className="search-icon" />
            <input
              type="text"
              className="search-input"
              placeholder="Search by name or SKU..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          {!isCustomerMode && (
            <button className="btn btn-primary" onClick={openAddModal}>
              <Plus size={18} /> Add Product
            </button>
          )}
        </div>
      </div>

      {/* Main Grid: Card layout for customer vs Table layout for admin */}
      {isCustomerMode ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '1.5rem', marginTop: '1rem' }}>
          {filteredProducts.map((product) => {
            const cartItem = cart.find((item) => item.product_id === product.id);
            const cartQty = cartItem ? cartItem.quantity : 0;
            const remainingStock = product.quantity - cartQty;

            return (
              <div key={product.id} className="glass-card" style={{ display: 'flex', flexDirection: 'column', padding: '1.5rem', height: '100%', position: 'relative', overflow: 'hidden', minHeight: '180px' }}>
                
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                  <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-main)', margin: 0, letterSpacing: '-0.3px' }}>{product.name}</h3>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)', fontWeight: 600 }}>SKU: <code>{product.sku}</code></span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', marginBottom: '1.5rem' }}>
                  <span style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--color-success)' }}>${product.price.toFixed(2)}</span>
                  <span className={`badge ${product.quantity === 0 ? 'badge-danger' : product.quantity < 10 ? 'badge-warning' : 'badge-success'}`}>
                    {product.quantity === 0 ? 'Out of Stock' : product.quantity < 10 ? `Only ${product.quantity} left` : 'In Stock'}
                  </span>
                </div>

                <div style={{ display: 'flex', gap: '0.5rem', marginTop: 'auto' }}>
                  <button
                    className="btn btn-secondary"
                    style={{ flex: 1, padding: '0.6rem 0.5rem', fontSize: '0.8rem', justifyContent: 'center', borderRadius: '10px', gap: '0.35rem' }}
                    disabled={product.quantity <= 0 || remainingStock <= 0}
                    onClick={() => handleAddToCart(product)}
                  >
                    Add to Cart {cartQty > 0 && `(${cartQty})`}
                  </button>
                  <button
                    className="btn btn-primary"
                    style={{ flex: 1, padding: '0.6rem 0.5rem', fontSize: '0.8rem', justifyContent: 'center', borderRadius: '10px' }}
                    disabled={product.quantity <= 0}
                    onClick={() => openQuickOrderModal(product)}
                  >
                    Buy Now
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Admin Table View */
        <div className="glass-card">
          {loading ? (
            <div className="empty-state">
              <RefreshCw className="animate-spin empty-icon" size={40} />
              <p>Loading catalog items...</p>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="empty-state">
              <Package className="empty-icon" size={48} />
              <h2>No Products Found</h2>
              <p style={{ marginTop: '0.5rem' }}>Try refining your search query or add a new product to start tracking stock.</p>
            </div>
          ) : (
            <div className="table-container">
              <table className="modern-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>SKU Code</th>
                    <th>Price</th>
                    <th>Quantity in Stock</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProducts.map((product) => (
                    <tr key={product.id}>
                      <td style={{ fontWeight: 600 }}>{product.name}</td>
                      <td><code>{product.sku}</code></td>
                      <td>${product.price.toFixed(2)}</td>
                      <td style={{ fontWeight: 700 }}>{product.quantity}</td>
                      <td>
                        <span className={`badge ${product.quantity === 0 ? 'badge-danger' : product.quantity < 10 ? 'badge-warning' : 'badge-success'}`}>
                          {product.quantity === 0 ? 'Out of Stock' : product.quantity < 10 ? 'Low Stock' : 'In Stock'}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button className="btn-icon" onClick={() => openEditModal(product)} title="Edit Details">
                          <Edit2 size={16} />
                        </button>
                        <button className="btn-icon danger" onClick={() => handleDeleteProduct(product.id, product.name)} title="Delete Product">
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
      )}

      {/* Add Product Modal (Admin only) */}
      {!isCustomerMode && showAddModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Create Product</h2>
              <button className="btn-icon" onClick={() => setShowAddModal(false)}><X size={20} /></button>
            </div>
            <form onSubmit={handleAddProduct}>
              <div className="form-group">
                <label className="form-label">Product Name</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. Wireless Mouse"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
                {errors.name && <span style={{ color: 'var(--color-danger)', fontSize: '0.8rem' }}>{errors.name}</span>}
              </div>

              <div className="form-group">
                <label className="form-label">SKU / Code</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. MOUSE-WL-01"
                  value={formData.sku}
                  onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                />
                {errors.sku && <span style={{ color: 'var(--color-danger)', fontSize: '0.8rem' }}>{errors.sku}</span>}
              </div>

              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Price ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-input"
                    placeholder="0.00"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  />
                  {errors.price && <span style={{ color: 'var(--color-danger)', fontSize: '0.8rem' }}>{errors.price}</span>}
                </div>

                <div className="form-group">
                  <label className="form-label">Quantity</label>
                  <input
                    type="number"
                    className="form-input"
                    placeholder="0"
                    value={formData.quantity}
                    onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                  />
                  {errors.quantity && <span style={{ color: 'var(--color-danger)', fontSize: '0.8rem' }}>{errors.quantity}</span>}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowAddModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Create Product</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Product Modal (Admin only) */}
      {!isCustomerMode && showEditModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Edit Product Details</h2>
              <button className="btn-icon" onClick={() => setShowEditModal(false)}><X size={20} /></button>
            </div>
            <form onSubmit={handleEditProduct}>
              <div className="form-group">
                <label className="form-label">Product Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
                {errors.name && <span style={{ color: 'var(--color-danger)', fontSize: '0.8rem' }}>{errors.name}</span>}
              </div>

              <div className="form-group">
                <label className="form-label">SKU / Code</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.sku}
                  onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                />
                {errors.sku && <span style={{ color: 'var(--color-danger)', fontSize: '0.8rem' }}>{errors.sku}</span>}
              </div>

              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Price ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-input"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  />
                  {errors.price && <span style={{ color: 'var(--color-danger)', fontSize: '0.8rem' }}>{errors.price}</span>}
                </div>

                <div className="form-group">
                  <label className="form-label">Quantity</label>
                  <input
                    type="number"
                    className="form-input"
                    value={formData.quantity}
                    onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                  />
                  {errors.quantity && <span style={{ color: 'var(--color-danger)', fontSize: '0.8rem' }}>{errors.quantity}</span>}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Buy Purchase Modal (Customer Storefront only) */}
      {isCustomerMode && showQuickOrderModal && selectedQuickProduct && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '450px' }}>
            <div className="modal-header">
              <h2 className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <ShoppingCart size={22} color="var(--color-success)" />
                Complete Purchase
              </h2>
              <button className="btn-icon" onClick={() => setShowQuickOrderModal(false)}><X size={20} /></button>
            </div>
            
            <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-card)', borderRadius: '12px', padding: '1rem', marginBottom: '1.25rem' }}>
              <div style={{ fontWeight: 700, fontSize: '1.1rem', color: 'var(--text-main)', marginBottom: '0.25rem' }}>{selectedQuickProduct.name}</div>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>SKU: <code>{selectedQuickProduct.sku}</code></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.75rem', alignItems: 'center' }}>
                <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Unit Price:</span>
                <span style={{ fontWeight: 700, color: 'var(--color-success)', fontSize: '1.1rem' }}>${selectedQuickProduct.price.toFixed(2)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.35rem', alignItems: 'center' }}>
                <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Available Stock:</span>
                <span style={{ fontWeight: 700, color: 'var(--color-secondary)' }}>{selectedQuickProduct.quantity} units</span>
              </div>
            </div>

            <form onSubmit={handlePlaceQuickOrder}>
              <div className="form-group">
                <label className="form-label">Purchase Quantity</label>
                <input
                  type="number"
                  min="1"
                  max={selectedQuickProduct.quantity}
                  className="form-input"
                  value={quickOrderQuantity}
                  onChange={(e) => setQuickOrderQuantity(Math.min(selectedQuickProduct.quantity, Math.max(1, parseInt(e.target.value, 10) || 1)))}
                />
              </div>

              <div className="total-summary" style={{ margin: '1rem 0 1.5rem 0', paddingTop: '0.75rem' }}>
                <span>Order Total:</span>
                <span style={{ color: 'var(--color-success)', fontSize: '1.4rem' }}>
                  ${(selectedQuickProduct.price * quickOrderQuantity).toFixed(2)}
                </span>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowQuickOrderModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Confirm & Order</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Floating Cart Button (Customer Storefront only) */}
      {isCustomerMode && (
        <button
          onClick={() => setShowCartDrawer(true)}
          style={{
            position: 'fixed',
            bottom: '2rem',
            right: '2rem',
            width: '65px',
            height: '65px',
            borderRadius: '50%',
            background: 'var(--color-primary)',
            boxShadow: 'var(--glow-shadow)',
            border: 'none',
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            zIndex: 900,
            transition: 'var(--transition-smooth)'
          }}
          className="floating-cart-btn"
        >
          <ShoppingCart size={28} />
          {cart.reduce((sum, item) => sum + item.quantity, 0) > 0 && (
            <span style={{
              position: 'absolute',
              top: '-5px',
              right: '-5px',
              background: 'var(--color-danger)',
              color: '#fff',
              borderRadius: '50%',
              width: '24px',
              height: '24px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '0.8rem',
              fontWeight: 800,
              border: '2px solid var(--bg-app)'
            }}>
              {cart.reduce((sum, item) => sum + item.quantity, 0)}
            </span>
          )}
        </button>
      )}

      {/* Cart Sliding Drawer (Customer Storefront only) */}
      {isCustomerMode && showCartDrawer && (
        <div className="modal-overlay" onClick={() => setShowCartDrawer(false)}>
          <div className="modal-content" style={{
            position: 'fixed',
            right: 0,
            top: 0,
            bottom: 0,
            width: '100%',
            maxWidth: '450px',
            height: '100vh',
            borderRadius: '20px 0 0 20px',
            animation: 'slideInRight 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
            display: 'flex',
            flexDirection: 'column',
            padding: '2rem',
            zIndex: 1000
          }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header" style={{ marginBottom: '1.5rem' }}>
              <h2 className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <ShoppingCart size={22} color="var(--color-primary)" />
                My Shopping Cart
              </h2>
              <button className="btn-icon" onClick={() => setShowCartDrawer(false)}><X size={20} /></button>
            </div>

            {cart.length === 0 ? (
              <div style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', color: 'var(--text-dim)', textAlign: 'center' }}>
                <ShoppingCart size={48} style={{ marginBottom: '1rem', color: 'var(--text-dim)' }} />
                <h3>Your Cart is Empty</h3>
                <p style={{ fontSize: '0.85rem', marginTop: '0.25rem' }}>Add some products from the catalog to start shopping!</p>
              </div>
            ) : (
              <>
                <div style={{ flexGrow: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1rem', paddingRight: '0.25rem' }}>
                  {cart.map((item) => (
                    <div key={item.product_id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-card)', borderRadius: '12px', padding: '0.85rem 1rem' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem', maxWidth: '60%' }}>
                        <span style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: '0.92rem' }}>{item.name}</span>
                        <span style={{ fontSize: '0.8rem', color: 'var(--color-success)' }}>${item.price.toFixed(2)} each</span>
                      </div>
                      
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <input
                          type="number"
                          min="1"
                          max={item.maxStock}
                          value={item.quantity}
                          style={{ width: '60px', padding: '0.35rem', textAlign: 'center' }}
                          className="form-input"
                          onChange={(e) => handleUpdateCartQty(item.product_id, parseInt(e.target.value, 10) || 1)}
                        />
                        <button className="btn-icon danger" onClick={() => handleRemoveFromCart(item.product_id)}>
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="total-summary" style={{ marginTop: '1.5rem', marginBottom: '1.5rem' }}>
                  <span>Estimated Total:</span>
                  <span style={{ color: 'var(--color-success)', fontSize: '1.6rem' }}>
                    ${cart.reduce((sum, item) => sum + item.price * item.quantity, 0).toFixed(2)}
                  </span>
                </div>

                <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '0.85rem' }} onClick={handleCartCheckout}>
                  Confirm Purchase & Place Order
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
