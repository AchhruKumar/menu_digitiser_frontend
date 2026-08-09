import React, { useState, useEffect, useRef } from 'react';
import {
  Upload, Sparkles, Moon, Sun, Trash2, Edit3, Save,
  ExternalLink, Download, FileJson, FileSpreadsheet, Plus,
  ChevronRight, ChevronDown, Check, Info, ZoomIn, ZoomOut,
  RefreshCw, Settings, Eye, ArrowLeft, ArrowUp, ArrowDown, HelpCircle, AlertTriangle, Menu, X
} from 'lucide-react';
import confetti from 'canvas-confetti';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5001/api';
const ASSET_BASE = API_BASE.replace('/api', '');

export const getCurrencySymbol = (currencyCode = 'INR') => {
  if (!currencyCode) return '₹';
  const code = String(currencyCode).toUpperCase();
  const knownSymbols = {
    INR: '₹',
    USD: '$',
    EUR: '€',
    GBP: '£',
    AED: 'AED',
    CAD: 'C$',
    AUD: 'A$',
    JPY: '¥',
    CNY: '¥',
    SAR: '﷼',
    SGD: 'S$',
    NZD: '$',
    BRL: 'R$',
    RUB: '₽',
    KRW: '₩',
    MXN: '$',
    ZAR: 'R'
  };
  if (knownSymbols[code]) return knownSymbols[code];
  try {
    const formatter = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: code,
      currencyDisplay: 'narrowSymbol'
    });
    const parts = formatter.formatToParts(1);
    const currencyPart = parts.find(p => p.type === 'currency');
    return currencyPart ? currencyPart.value : code;
  } catch (e) {
    return code;
  }
};

export default function App() {
  // Theme State
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'light');

  // App Navigation & Loading
  const [currentView, setCurrentView] = useState('dashboard'); // dashboard, editor
  const [isDigitizing, setIsDigitizing] = useState(false);
  const [digitizingStatus, setDigitizingStatus] = useState('Extracting content...');

  // Data State
  const [menus, setMenus] = useState([]);
  const [activeMenu, setActiveMenu] = useState(null);
  const [editorTab, setEditorTab] = useState(window.innerWidth <= 768 ? 'preview' : 'edit'); // edit, customer-view

  // Mobile Hamburger Menu state & click outside handler
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const mobileMenuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(event.target)) {
        setMobileMenuOpen(false);
      }
    };
    if (mobileMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [mobileMenuOpen]);

  // Settings & Fallbacks
  const [geminiKey, setGeminiKey] = useState(localStorage.getItem('gemini_key') || '');
  const [showSettings, setShowSettings] = useState(false);
  const [rateLimitModal, setRateLimitModal] = useState(null);

  // Toast Notification
  const [toast, setToast] = useState(null);

  // Editor Utilities
  const [zoom, setZoom] = useState(1);
  const [isDraggingImage, setIsDraggingImage] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const imageRef = useRef(null);

  // Modal for modifying item options/modifiers
  const [modifierItem, setModifierItem] = useState(null);
  const [showExportModal, setShowExportModal] = useState(false);

  // Search/Filters for customer view
  const [customerSearch, setCustomerSearch] = useState('');
  const [customerDietFilter, setCustomerDietFilter] = useState('');

  // Toast Helper
  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  // Initialize Theme
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  // Fetch all menus
  const fetchMenus = async () => {
    try {
      const res = await fetch(`${API_BASE}/menus`);
      if (res.ok) {
        const data = await res.json();
        setMenus(data);
      }
    } catch (err) {
      console.error('Error fetching menus:', err);
      showToast('Could not connect to backend server. Make sure the backend is running.', 'error');
    }
  };

  useEffect(() => {
    fetchMenus();

    // Deep-linking query parameter routing for QR scans
    const params = new URLSearchParams(window.location.search);
    const menuIdParam = params.get('menuId');
    if (menuIdParam) {
      const menuId = parseInt(menuIdParam);
      if (!isNaN(menuId)) {
        openMenu(menuId, 'preview');
      }
    }
  }, []);

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  // Drag & drop file handlers
  const handleDragOver = (e) => {
    e.preventDefault();
    e.currentTarget.classList.add('dragging');
  };

  const handleDragLeave = (e) => {
    e.currentTarget.classList.remove('dragging');
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    e.currentTarget.classList.remove('dragging');
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      await uploadMenuImage(files[0]);
    }
  };

  const handleFileChange = async (e) => {
    const files = e.target.files;
    if (files.length > 0) {
      await uploadMenuImage(files[0]);
    }
  };

  const uploadMenuImage = async (file) => {
    const formData = new FormData();
    formData.append('menuImage', file);

    setIsDigitizing(true);
    setDigitizingStatus('Extracting content with Gemini...');

    // Progress simulations for nicer UI UX
    const steps = [
      'Reading details from image...',
      'Recognizing menu categories...',
      'Extracting dishes and pricing structures...',
      'Detecting item customization modifiers...',
      'Saving structural entries in  database...',
      'Completing transaction...'
    ];

    let stepIndex = 0;
    const progressInterval = setInterval(() => {
      if (stepIndex < steps.length) {
        setDigitizingStatus(steps[stepIndex]);
        stepIndex++;
      }
    }, 1800);

    try {
      const headers = {};
      if (geminiKey) {
        headers['x-gemini-key'] = geminiKey;
      }

      const response = await fetch(`${API_BASE}/digitize`, {
        method: 'POST',
        headers: headers,
        body: formData
      });

      clearInterval(progressInterval);

      if (response.ok) {
        const fullMenu = await response.json();
        setActiveMenu(fullMenu);
        setCurrentView('editor');
        const isMobile = window.innerWidth <= 768;
        setEditorTab(isMobile ? 'preview' : 'edit');
        fetchMenus();

        // Success celebration
        confetti({
          particleCount: 150,
          spread: 70,
          origin: { y: 0.6 }
        });
        showToast('Menu digitized successfully!');
      } else {
        const errData = await response.json();
        const errMsg = errData.error || 'Failed to digitize menu.';
        if (errMsg.includes('Quota') || errMsg.includes('Rate Limit') || errMsg.includes('429') || errMsg.includes('RESOURCE_EXHAUSTED')) {
          setRateLimitModal(errMsg);
        } else {
          showToast(errMsg, 'error');
        }
      }
    } catch (err) {
      clearInterval(progressInterval);
      console.error(err);
      showToast('Network error while digitizing menu.', 'error');
    } finally {
      setIsDigitizing(false);
    }
  };

  // Open existing menu
  const openMenu = async (menuId, targetTab = 'edit') => {
    try {
      const res = await fetch(`${API_BASE}/menus/${menuId}`);
      if (res.ok) {
        const data = await res.json();
        setActiveMenu(data);
        setCurrentView('editor');
        const isMobile = window.innerWidth <= 768;
        setEditorTab((isMobile && targetTab === 'edit') ? 'preview' : targetTab);
      } else {
        showToast('Failed to load menu details.', 'error');
      }
    } catch (err) {
      console.error(err);
      showToast('Error connecting to server.', 'error');
    }
  };

  // Delete menu
  const handleDeleteMenu = async (e, menuId) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this menu? This will permanently remove all items from the database.')) {
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/menus/${menuId}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        showToast('Menu deleted successfully.');
        fetchMenus();
      } else {
        showToast('Failed to delete menu.', 'error');
      }
    } catch (err) {
      console.error(err);
      showToast('Error deleting menu.', 'error');
    }
  };

  // Save changes from editor to Postgres DB
  const handleSaveMenu = async () => {
    if (!activeMenu) return;
    try {
      const res = await fetch(`${API_BASE}/menus/${activeMenu.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(activeMenu)
      });
      if (res.ok) {
        const updated = await res.json();
        setActiveMenu(updated);
        showToast('All changes has been saved successfully!');
      } else {
        showToast('Failed to save menu changes.', 'error');
      }
    } catch (err) {
      console.error(err);
      showToast('Error saving changes.', 'error');
    }
  };

  // Editor Actions on Active Menu
  const handleMenuMetaChange = (field, val) => {
    setActiveMenu(prev => ({ ...prev, [field]: val }));
  };

  const handleCategoryNameChange = (catId, newName) => {
    setActiveMenu(prev => {
      const updatedCategories = prev.categories.map(c =>
        c.id === catId ? { ...c, name: newName } : c
      );
      return { ...prev, categories: updatedCategories };
    });
  };

  const handleItemFieldChange = (catId, itemId, field, value) => {
    setActiveMenu(prev => {
      const updatedCategories = prev.categories.map(c => {
        if (c.id !== catId) return c;
        const updatedItems = c.items.map(item =>
          item.id === itemId ? { ...item, [field]: field === 'price' ? parseFloat(value) || 0 : value } : item
        );
        return { ...c, items: updatedItems };
      });
      return { ...prev, categories: updatedCategories };
    });
  };

  const toggleItemDietaryTag = (catId, itemId, tag) => {
    setActiveMenu(prev => {
      const updatedCategories = prev.categories.map(c => {
        if (c.id !== catId) return c;
        const updatedItems = c.items.map(item => {
          if (item.id !== itemId) return item;
          const exists = item.dietary_tags.includes(tag);
          const newTags = exists
            ? item.dietary_tags.filter(t => t !== tag)
            : [...item.dietary_tags, tag];
          return { ...item, dietary_tags: newTags };
        });
        return { ...c, items: updatedItems };
      });
      return { ...prev, categories: updatedCategories };
    });
  };

  // Add items and categories
  const addCategory = () => {
    const newId = -Date.now(); // Temp negative ID for new items
    const newCategory = {
      id: newId,
      menu_id: activeMenu.id,
      name: 'New Category',
      display_order: activeMenu.categories.length,
      items: []
    };
    setActiveMenu(prev => ({
      ...prev,
      categories: [...prev.categories, newCategory]
    }));
  };

  const deleteCategory = (catId) => {
    if (!confirm('Are you sure you want to delete this category and all its items?')) return;
    setActiveMenu(prev => ({
      ...prev,
      categories: prev.categories.filter(c => c.id !== catId)
    }));
  };

  const addItem = (catId) => {
    const newId = -Date.now();
    const newItem = {
      id: newId,
      category_id: catId,
      name: 'New Dish',
      description: '',
      price: 0.00,
      dietary_tags: [],
      options: [],
      display_order: 0
    };
    setActiveMenu(prev => {
      const updatedCategories = prev.categories.map(c => {
        if (c.id !== catId) return c;
        return { ...c, items: [...c.items, newItem] };
      });
      return { ...prev, categories: updatedCategories };
    });
  };

  const deleteItem = (catId, itemId) => {
    const cat = activeMenu?.categories?.find(c => c.id === catId);
    const item = cat?.items?.find(i => i.id === itemId);
    const itemName = item?.name ? `"${item.name}"` : 'this item';

    if (!confirm(`Are you sure you want to delete ${itemName}?`)) {
      return;
    }

    setActiveMenu(prev => {
      const updatedCategories = prev.categories.map(c => {
        if (c.id !== catId) return c;
        return { ...c, items: c.items.filter(i => i.id !== itemId) };
      });
      return { ...prev, categories: updatedCategories };
    });
  };

  // Reordering helpers (simple up/down buttons)
  const moveCategory = (index, direction) => {
    const newIndex = index + direction;
    if (newIndex < 0 || newIndex >= activeMenu.categories.length) return;
    setActiveMenu(prev => {
      const categories = [...prev.categories];
      const temp = categories[index];
      categories[index] = categories[newIndex];
      categories[newIndex] = temp;
      return { ...prev, categories };
    });
  };

  const moveItem = (catId, index, direction) => {
    setActiveMenu(prev => {
      const updatedCategories = prev.categories.map(c => {
        if (c.id !== catId) return c;
        const items = [...c.items];
        const newIndex = index + direction;
        if (newIndex < 0 || newIndex >= items.length) return items;
        const temp = items[index];
        items[index] = items[newIndex];
        items[newIndex] = temp;
        return { ...c, items };
      });
      return { ...prev, categories: updatedCategories };
    });
  };

  // Settings state
  const [settingsTab, setSettingsTab] = useState('key'); // 'key' | 'quota'
  const [tempGeminiKey, setTempGeminiKey] = useState('');
  const [showKeyPassword, setShowKeyPassword] = useState(false);
  const [savingKey, setSavingKey] = useState(false);
  const [quotaInfo, setQuotaInfo] = useState(null);
  const [quotaLoading, setQuotaLoading] = useState(false);

  // Save changes to local Gemini API key config
  const saveSettings = async (key) => {
    setSavingKey(true);
    try {
      // 1. Save to browser localStorage
      setGeminiKey(key);
      localStorage.setItem('gemini_key', key);

      // 2. If key provided, also push to backend .env
      if (key && key.trim()) {
        const res = await fetch(`${API_BASE}/settings/gemini-key`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ apiKey: key.trim() })
        });
        const data = await res.json();
        if (!res.ok) {
          showToast(data.error || 'Failed to save key to server.', 'error');
          setSavingKey(false);
          return;
        }
        showToast('Gemini API key saved to browser & server!');
      } else {
        showToast('Settings saved (key cleared from browser).');
      }

      setShowSettings(false);
    } catch (err) {
      console.error(err);
      showToast('Could not connect to backend to save key.', 'error');
    } finally {
      setSavingKey(false);
    }
  };

  const fetchQuotaInfo = async () => {
    setQuotaLoading(true);
    try {
      const headers = {};
      const activeKey = geminiKey || tempGeminiKey;
      if (activeKey) headers['x-gemini-key'] = activeKey;
      const res = await fetch(`${API_BASE}/settings/quota`, { headers });
      if (res.ok) {
        const data = await res.json();
        setQuotaInfo(data);
      } else {
        showToast('Failed to fetch quota info.', 'error');
      }
    } catch (err) {
      showToast('Cannot connect to backend.', 'error');
    } finally {
      setQuotaLoading(false);
    }
  };

  // Image Zoom/Pan handlers
  const handleZoom = (factor) => {
    setZoom(z => Math.max(0.5, Math.min(3, z + factor)));
  };

  const handleImageMouseDown = (e) => {
    e.preventDefault();
    setIsDraggingImage(true);
    setDragStart({ x: e.clientX - dragOffset.x, y: e.clientY - dragOffset.y });
  };

  const handleImageMouseMove = (e) => {
    if (!isDraggingImage) return;
    setDragOffset({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y
    });
  };

  const handleImageMouseUp = () => {
    setIsDraggingImage(false);
  };

  // --- Modifiers drawer/modal handlers ---
  const openModifiersModal = (item, catId) => {
    setModifierItem({ ...item, categoryId: catId });
  };

  const saveItemModifiers = (updatedItem) => {
    setActiveMenu(prev => {
      const updatedCategories = prev.categories.map(c => {
        if (c.id !== updatedItem.categoryId) return c;
        return {
          ...c,
          items: c.items.map(i => i.id === updatedItem.id ? updatedItem : i)
        };
      });
      return { ...prev, categories: updatedCategories };
    });
    setModifierItem(null);
    showToast('Item custom modifiers updated.');
  };

  return (
    <div className="app-container">
      {/* Header */}
      <header className="app-header">
        <div className="logo-container" onClick={() => setCurrentView('dashboard')}>
          <Sparkles className="logo-icon" size={28} />
          <span>Menu Digitiser</span>
        </div>
        <div className="header-actions">
          <button className="btn btn-secondary btn-icon" onClick={toggleTheme}>
            {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
          </button>
          <button className="btn btn-secondary" onClick={() => setShowSettings(true)}>
            <Settings size={16} />
            <span></span>
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      {currentView === 'dashboard' ? (
        <main className="dashboard">
          <div className="dashboard-hero">
            <h1>Turn Menus Into Digital Catalogs</h1>
            <p>Simply upload a printed menu photo. Our Gemini AI accurately extracts and organizes menu items, allowing you to edit, customize, and export them in seconds.</p>

            {/* Upload Zone */}
            <div

              className="upload-zone"
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => document.getElementById('menu-input').click()}
            >
              <Upload className="upload-icon" size={48} />
              <p>Drag & drop menu image here, or browse files</p>
              <span>Supports PNG, JPG, JPEG, WEBP (up to 10MB)</span>
              <input
                type="file"
                id="menu-input"
                hidden
                accept="image/*"
                onChange={handleFileChange}
              />
            </div>
          </div>

          {/* Menus List */}
          <div className="menu-list-section">
            <div className="menu-grid-header">
              <h2>Digitized Catalogs</h2>
              <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                {menus.length} {menus.length === 1 ? 'Menu' : 'Menus'} saved
              </span>
            </div>

            {menus.length === 0 ? (
              <div className="glass-card empty-state">
                <Info size={40} className="text-muted" />
                <h3>No digital menus yet</h3>
                <p>Upload a paper menu photo above to start digitizing catalog databases.</p>
              </div>
            ) : (
              <div className="menu-grid">
                {menus.map((m) => (
                  <div key={m.id} className="glass-card menu-card" onClick={() => openMenu(m.id)}>
                    <div
                      className="menu-card-img"
                      style={{ backgroundImage: `url(${m.cover_image ? `${ASSET_BASE}${m.cover_image}` : 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500'})` }}
                    >
                      <span className="menu-card-overlay">{m.currency || 'INR'}</span>
                    </div>
                    <div className="menu-card-content">
                      <h3 className="menu-card-title">{m.name}</h3>
                      <p className="menu-card-desc">{m.description || 'No description provided.'}</p>
                      <div className="menu-card-footer">
                        <span>{m.category_count || 0} Categories</span>
                        <span>{m.item_count || 0} Items</span>
                        <button
                          className="btn btn-secondary btn-icon"
                          style={{ color: 'var(--accent)', borderColor: 'transparent', padding: '4px' }}
                          onClick={(e) => handleDeleteMenu(e, m.id)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </main>
      ) : (
        /* WORKSPACE VIEW (EDITOR / SPLIT PANEL) */
        <main className="workspace">
          {/* Desktop Header */}
          <div className="workspace-header desktop-only">
            <div className="workspace-title-group">
              <button className="btn btn-secondary" onClick={() => { setCurrentView('dashboard'); fetchMenus(); }}>
                <ArrowLeft size={16} />
                <span>Dashboard</span>
              </button>
              <h2 style={{ fontFamily: 'Outfit', fontWeight: 700, fontSize: '1.25rem' }}>{activeMenu?.name}</h2>
            </div>

            <div className="workspace-tabs">
              <button
                className={`tab-btn ${editorTab === 'edit' ? 'active' : ''}`}
                onClick={() => setEditorTab('edit')}
              >
                <Edit3 size={14} style={{ marginRight: '6px', verticalAlign: 'middle' }} />
                Editor
              </button>
              <button
                className={`tab-btn ${editorTab === 'preview' ? 'active' : ''}`}
                onClick={() => setEditorTab('preview')}
              >
                <Eye size={14} style={{ marginRight: '6px', verticalAlign: 'middle' }} />
                Mobile View
              </button>
            </div>

            <div className="workspace-actions">
              <button className="btn btn-secondary" onClick={() => setShowExportModal(true)}>
                <Download size={16} />
                <span>Export</span>
              </button>
              <button className="btn btn-primary" onClick={handleSaveMenu}>
                <Save size={16} />
                <span>Save Changes</span>
              </button>
            </div>
          </div>

          {/* Mobile Header & Navigation */}
          <div className="workspace-header mobile-only">
            <div className="workspace-title-group">
              <button className="btn btn-secondary" onClick={() => { setCurrentView('dashboard'); fetchMenus(); }}>
                <ArrowLeft size={16} />
                <span>Dashboard</span>
              </button>
            </div>

            <div className="mobile-hamburger-wrapper" ref={mobileMenuRef}>
              <button
                className="btn btn-secondary btn-icon hamburger-btn"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                aria-label="Toggle Menu"
              >
                {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
              </button>

              {mobileMenuOpen && (
                <div className="mobile-dropdown-menu">
                  {editorTab === 'edit' ? (
                    <button
                      className="mobile-dropdown-item"
                      onClick={() => {
                        setEditorTab('preview');
                        setMobileMenuOpen(false);
                      }}
                    >
                      <Eye size={18} />
                      <span>Detail</span>
                    </button>
                  ) : (
                    <button
                      className="mobile-dropdown-item"
                      onClick={() => {
                        setEditorTab('edit');
                        setMobileMenuOpen(false);
                      }}
                    >
                      <Edit3 size={18} />
                      <span>Editor</span>
                    </button>
                  )}

                  <button
                    className="mobile-dropdown-item"
                    onClick={() => {
                      setShowExportModal(true);
                      setMobileMenuOpen(false);
                    }}
                  >
                    <Download size={18} />
                    <span>Export</span>
                  </button>

                  <button
                    className="mobile-dropdown-item primary-item"
                    onClick={() => {
                      handleSaveMenu();
                      setMobileMenuOpen(false);
                    }}
                  >
                    <Save size={18} />
                    <span>Save Changes</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="workspace-body">
            {editorTab === 'edit' ? (
              <>
                {/* Left: Original Image Viewer */}
                <div className="image-viewer-panel">
                  <div
                    className="image-container"
                    onMouseMove={handleImageMouseMove}
                    onMouseUp={handleImageMouseUp}
                    onMouseLeave={handleImageMouseUp}
                  >
                    {activeMenu?.cover_image ? (
                      <img
                        ref={imageRef}
                        src={`${ASSET_BASE}${activeMenu.cover_image}`}
                        alt="Original Menu"
                        style={{
                          transform: `scale(${zoom}) translate(${dragOffset.x / zoom}px, ${dragOffset.y / zoom}px)`,
                          cursor: isDraggingImage ? 'grabbing' : 'grab'
                        }}
                        onMouseDown={handleImageMouseDown}
                        draggable="false"
                      />
                    ) : (
                      <div style={{ color: 'var(--text-muted)', textAlign: 'center' }}>
                        <Info size={48} style={{ marginBottom: '1rem' }} />
                        <p>No original menu image uploaded</p>
                      </div>
                    )}
                  </div>
                  <div className="zoom-controls">
                    <button className="zoom-btn" onClick={() => handleZoom(0.1)} title="Zoom In"><ZoomIn size={18} /></button>
                    <button className="zoom-btn" onClick={() => handleZoom(-0.1)} title="Zoom Out"><ZoomOut size={18} /></button>
                    <button className="zoom-btn" onClick={() => { setZoom(1); setDragOffset({ x: 0, y: 0 }); }} title="Reset"><RefreshCw size={18} /></button>
                  </div>
                </div>

                {/* Right: Editable Form */}
                <div className="editor-panel">
                  {activeMenu?.is_demo_mode && (
                    <div style={{ background: 'var(--primary-light)', border: '1px solid var(--primary)', borderRadius: '12px', padding: '0.85rem 1.25rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '0.875rem' }}>
                        <Sparkles size={20} style={{ color: 'var(--primary)', flexShrink: 0 }} />
                        <span><strong>Demo Mode Active:</strong> Showing sample menu data. Enter your free Gemini API key to extract real menus with AI.</span>
                      </div>
                      <button className="btn btn-primary" style={{ padding: '0.4rem 0.85rem', fontSize: '0.8rem' }} onClick={() => setShowSettings(true)}>
                        <Settings size={14} /> Add API Key
                      </button>
                    </div>
                  )}

                  <div className="glass-card" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
                    <div className="menu-meta-fields">
                      <div className="form-group">
                        <label>Menu Name</label>
                        <input
                          type="text"
                          className="form-control"
                          value={activeMenu?.name || ''}
                          onChange={(e) => handleMenuMetaChange('name', e.target.value)}
                        />
                      </div>
                      <div className="form-group">
                        <label>Currency</label>
                        <select
                          className="form-control"
                          value={activeMenu?.currency || 'INR'}
                          onChange={(e) => handleMenuMetaChange('currency', e.target.value)}
                        >
                          <option value="INR">INR (₹)</option>
                          <option value="USD">USD ($)</option>
                          <option value="EUR">EUR (€)</option>
                          <option value="GBP">GBP (£)</option>
                          <option value="AED">AED (د.إ)</option>
                          <option value="CAD">CAD (C$)</option>
                          <option value="AUD">AUD (A$)</option>
                          <option value="JPY">JPY (¥)</option>
                          <option value="CNY">CNY (¥)</option>
                          <option value="SAR">SAR (﷼)</option>
                          <option value="SGD">SGD (S$)</option>
                        </select>
                      </div>
                    </div>
                    <div className="form-group">
                      <label>Description</label>
                      <textarea
                        className="form-control"
                        rows="2"
                        value={activeMenu?.description || ''}
                        onChange={(e) => handleMenuMetaChange('description', e.target.value)}
                      />
                    </div>
                  </div>

                  {/* Categories Area */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                    <h3 style={{ fontFamily: 'Outfit', fontWeight: 700 }}>Menu Sections</h3>
                    <button className="btn btn-secondary btn-primary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }} onClick={addCategory}>
                      <Plus size={14} />
                      Add Category
                    </button>
                  </div>

                  {activeMenu?.categories?.map((cat, cIdx) => (
                    <div key={cat.id} className="category-section">
                      <div className="category-header">
                        <div className="category-title-edit">
                          <span className="category-drag-handle">☰</span>
                          <input
                            type="text"
                            className="category-input"
                            value={cat.name}
                            onChange={(e) => handleCategoryNameChange(cat.id, e.target.value)}
                          />
                        </div>
                        <div className="category-actions">
                          <button className="btn btn-secondary btn-icon" onClick={() => moveCategory(cIdx, -1)} disabled={cIdx === 0}>
                            <ArrowUp size={14} />
                          </button>
                          <button className="btn btn-secondary btn-icon" onClick={() => moveCategory(cIdx, 1)} disabled={cIdx === activeMenu.categories.length - 1}>
                            <ArrowDown size={14} />
                          </button>
                          <button className="btn btn-secondary btn-icon" style={{ color: 'var(--accent)' }} onClick={() => deleteCategory(cat.id)}>
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>

                      <div className="category-content">
                        {cat.items?.map((item, iIdx) => (
                          <div key={item.id} className="item-card">
                            <div className="item-left">
                              <input
                                type="text"
                                className="item-name-input"
                                value={item.name}
                                onChange={(e) => handleItemFieldChange(cat.id, item.id, 'name', e.target.value)}
                              />
                              <textarea
                                className="item-desc-input"
                                value={item.description || ''}
                                placeholder="Description"
                                onChange={(e) => handleItemFieldChange(cat.id, item.id, 'description', e.target.value)}
                              />

                              {/* Dietary Badges */}
                              <div className="item-tags-row">
                                {['Vegetarian', 'Vegan', 'Gluten-Free', 'Spicy', 'Nuts', 'Dairy-Free'].map(tag => {
                                  const isActive = item.dietary_tags?.includes(tag);
                                  return (
                                    <span
                                      key={tag}
                                      className={`tag-badge ${isActive ? 'active' : ''}`}
                                      style={{ cursor: 'pointer' }}
                                      onClick={() => toggleItemDietaryTag(cat.id, item.id, tag)}
                                    >
                                      {tag}
                                    </span>
                                  );
                                })}
                              </div>

                              {/* Modifier Info */}
                              {item.options && item.options.length > 0 && (
                                <div className="item-modifiers-preview">
                                  <span>Modifiers: {item.options.map(o => `${o.name} (${o.choices?.length} options)`).join(', ')}</span>
                                </div>
                              )}
                            </div>

                            <div className="item-price-wrapper">
                              <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', fontWeight: 600 }}>{getCurrencySymbol(activeMenu?.currency)}</span>
                              <input
                                type="number"
                                step="0.01"
                                className="item-price-input"
                                value={item.price}
                                onChange={(e) => handleItemFieldChange(cat.id, item.id, 'price', e.target.value)}
                              />
                            </div>

                            <div className="item-actions">
                              {/* <button
                                className="btn btn-secondary btn-icon"
                                title="Modifiers & Choices"
                                onClick={() => openModifiersModal(item, cat.id)}
                              >
                                <Settings size={14} />
                              </button>
                              <button className="btn btn-secondary btn-icon" onClick={() => moveItem(cat.id, iIdx, -1)} disabled={iIdx === 0}>
                                <ArrowUp size={12} />
                              </button>
                              <button className="btn btn-secondary btn-icon" onClick={() => moveItem(cat.id, iIdx, 1)} disabled={iIdx === cat.items.length - 1}>
                                <ArrowDown size={12} />
                              </button> */}
                              <button className="btn btn-secondary btn-icon" style={{ color: 'var(--accent)' }} onClick={() => deleteItem(cat.id, item.id)}>
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>
                        ))}

                        <button
                          className="btn btn-secondary"
                          style={{ width: '100%', marginTop: '0.5rem', borderStyle: 'dashed' }}
                          onClick={() => addItem(cat.id)}
                        >
                          <Plus size={16} />
                          Add Dish
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              /* Left/Right combined in a phone simulator view for Customer Preview */
              <div className="customer-preview-panel">
                <div className="phone-shell">
                  <div className="phone-speaker"></div>
                  <div className="phone-content">
                    <div className="customer-header">
                      <h3>{activeMenu?.name}</h3>
                      <p>{activeMenu?.description || 'Digital Menu catalog'}</p>
                    </div>

                    <div className="customer-search">
                      <input
                        type="text"
                        placeholder="Search dishes..."
                        className="form-control"
                        style={{ padding: '0.5rem 0.75rem', borderRadius: '20px', fontSize: '0.85rem' }}
                        value={customerSearch}
                        onChange={(e) => setCustomerSearch(e.target.value)}
                      />
                    </div>

                    {/* Dietary Filters */}
                    <div className="dietary-filters">
                      <span
                        className={`filter-badge ${customerDietFilter === '' ? 'active' : ''}`}
                        onClick={() => setCustomerDietFilter('')}
                      >
                        All
                      </span>
                      {['Vegetarian', 'Vegan', 'Gluten-Free', 'Spicy', 'Nuts', 'Dairy-Free'].map(tag => (
                        <span
                          key={tag}
                          className={`filter-badge ${customerDietFilter === tag ? 'active' : ''}`}
                          onClick={() => setCustomerDietFilter(tag)}
                        >
                          {tag}
                        </span>
                      ))}
                    </div>

                    {/* Menu items render list */}
                    {activeMenu?.categories?.map(cat => {
                      // Filter items
                      const filteredItems = (cat.items || []).filter(item => {
                        const matchesSearch = item.name.toLowerCase().includes(customerSearch.toLowerCase()) ||
                          (item.description || '').toLowerCase().includes(customerSearch.toLowerCase());
                        const matchesDiet = customerDietFilter === '' || item.dietary_tags?.includes(customerDietFilter);
                        return matchesSearch && matchesDiet;
                      });

                      if (filteredItems.length === 0) return null;

                      return (
                        <div key={cat.id}>
                          <h4 className="customer-category-title">{cat.name}</h4>
                          {filteredItems.map(item => (
                            <div key={item.id} className="customer-item-card">
                              <div className="customer-item-top">
                                <h5 className="customer-item-name">{item.name}</h5>
                                <span className="customer-item-price">
                                  {getCurrencySymbol(activeMenu?.currency)}{typeof item.price === 'number' ? item.price.toFixed(2) : parseFloat(item.price || 0).toFixed(2)}
                                </span>
                              </div>
                              <p className="customer-item-desc">{item.description}</p>

                              {/* Dietary Badges */}
                              <div style={{ display: 'flex', gap: '0.25rem', flexWrap: 'wrap', marginBottom: '0.4rem' }}>
                                {item.dietary_tags?.map(t => (
                                  <span key={t} className="tag-badge" style={{ fontSize: '0.6rem', padding: '0.1rem 0.35rem' }}>
                                    {t}
                                  </span>
                                ))}
                              </div>

                              {/* Modifier groups */}
                              {item.options?.map(opt => (
                                <div key={opt.id} style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginTop: '0.25rem', background: 'var(--bg-tertiary)', padding: '0.35rem', borderRadius: '6px' }}>
                                  <strong>{opt.name} ({opt.required ? 'Required' : 'Optional'}):</strong>
                                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.15rem' }}>
                                    {opt.choices?.map(c => (
                                      <span key={c.id}>
                                        {c.name} {c.price_adjustment > 0 ? `(+${getCurrencySymbol(activeMenu?.currency)}${parseFloat(c.price_adjustment).toFixed(2)})` : ''}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              ))}
                            </div>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* QR Code and Live view info on the side */}
                {/* <div className="customer-qr-sidebar">
                  <div className="glass-card" style={{ padding: '1.5rem', textAlign: 'center' }}>
                    <h3 style={{ fontFamily: 'Outfit', fontWeight: 700, marginBottom: '0.5rem' }}>Share QR Menu</h3>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>Customers can scan this QR code on their phone to access your interactive digital catalog.</p>

                    <div className="qr-container">
                      <div className="qr-code-box">
                        <img
                          src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(`${window.location.origin}/?menuId=${activeMenu?.id}`)}`}
                          alt="QR Code"
                        />
                      </div>
                      <a
                        className="btn btn-secondary"
                        href={`https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(`${window.location.origin}/?menuId=${activeMenu?.id}`)}`}
                        target="_blank"
                        rel="noreferrer"
                        download="qr_code.png"
                      >
                        <Download size={14} />
                        Download QR
                      </a>
                    </div>
                  </div>
                </div> */}
              </div>
            )}
          </div>
        </main>
      )}

      {/* Loading Overlay */}
      {isDigitizing && (
        <div className="loading-overlay">
          <div className="loader-spinner"></div>
          <div className="loading-text">Digitizing Menu</div>
          <div className="loading-subtext">{digitizingStatus}</div>
        </div>
      )}

      {/* Rate Limit Exceeded Modal */}
      {rateLimitModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '480px' }}>
            <div className="modal-header">
              <h3 style={{ color: 'var(--accent)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <AlertTriangle size={22} />
                Gemini API Quota Limit
              </h3>
            </div>
            <div className="modal-body" style={{ gap: '1rem' }}>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-primary)', lineHeight: '1.5' }}>
                {rateLimitModal}
              </p>
              <div style={{ background: 'var(--primary-light)', padding: '0.75rem 1rem', borderRadius: '10px', fontSize: '0.825rem', color: 'var(--primary)', lineHeight: '1.4' }}>
                💡 <strong>Tip:</strong> Google's free tier resets per-minute rate limits every <strong>60 seconds</strong>. You can wait 1 minute, or paste a new free API key in Settings.
              </div>
            </div>
            <div className="modal-footer" style={{ justifyContent: 'space-between' }}>
              <button className="btn btn-secondary" onClick={() => setRateLimitModal(null)}>Close</button>
              <button className="btn btn-primary" onClick={() => { setRateLimitModal(null); setShowSettings(true); }}>
                <Settings size={16} /> Open Settings
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Settings Modal */}
      {showSettings && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '520px' }}>
            <div className="modal-header">
              <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Settings size={20} /> Configuration Settings
              </h3>
            </div>

            {/* Settings Tabs */}
            <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', padding: '0 1.5rem' }}>
              {[{ id: 'key', label: '🔑 API Key' }, { id: 'quota', label: '📊 Quota Status' }].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => {
                    setSettingsTab(tab.id);
                    if (tab.id === 'quota') fetchQuotaInfo();
                  }}
                  style={{
                    padding: '0.65rem 1rem',
                    border: 'none',
                    background: 'none',
                    fontSize: '0.85rem',
                    fontWeight: settingsTab === tab.id ? 700 : 500,
                    color: settingsTab === tab.id ? 'var(--primary)' : 'var(--text-secondary)',
                    borderBottom: settingsTab === tab.id ? '2px solid var(--primary)' : '2px solid transparent',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    marginBottom: '-1px'
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="modal-body" style={{ padding: '1.5rem' }}>
              {settingsTab === 'key' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div style={{ background: 'var(--primary-light)', padding: '0.75rem 1rem', borderRadius: '10px', fontSize: '0.825rem', color: 'var(--primary)', lineHeight: '1.5' }}>
                    💡 Your key will be saved to both your <strong>browser (localStorage)</strong> and the <strong>backend server (.env file)</strong>. The server key is used when no browser key is set.
                  </div>

                  <div className="form-group">
                    <label style={{ fontWeight: 600 }}>Gemini API Key</label>
                    <div style={{ position: 'relative' }}>
                      <input
                        id="gemini-api-key-input"
                        type={showKeyPassword ? 'text' : 'password'}
                        placeholder="AIzaSy..."
                        className="form-control"
                        style={{ paddingRight: '3rem' }}
                        value={geminiKey}
                        onChange={(e) => setGeminiKey(e.target.value)}
                      />
                      <button
                        onClick={() => setShowKeyPassword(p => !p)}
                        style={{
                          position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)',
                          background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', fontSize: '0.8rem', padding: '0.2rem'
                        }}
                        title={showKeyPassword ? 'Hide' : 'Show'}
                      >
                        {showKeyPassword ? '🙈' : '👁️'}
                      </button>
                    </div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      Get a free key at <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" style={{ color: 'var(--primary)' }}>aistudio.google.com</a>
                    </span>
                  </div>

                  {geminiKey && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', color: 'var(--success)' }}>
                      <Check size={14} /> Key entered — will be saved to browser & backend server
                    </div>
                  )}
                </div>
              )}

              {settingsTab === 'quota' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Check your Gemini API key validity and session usage.</span>
                    <button
                      className="btn btn-secondary"
                      style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem' }}
                      onClick={fetchQuotaInfo}
                      disabled={quotaLoading}
                    >
                      {quotaLoading ? <RefreshCw size={14} style={{ animation: 'spin 1s linear infinite' }} /> : <RefreshCw size={14} />}
                      {quotaLoading ? 'Checking...' : 'Refresh'}
                    </button>
                  </div>

                  {quotaLoading && (
                    <div style={{ textAlign: 'center', padding: '2rem 0', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                      <div className="loader-spinner" style={{ width: '32px', height: '32px', margin: '0 auto 0.75rem' }}></div>
                      Validating API key & checking quota...
                    </div>
                  )}

                  {!quotaLoading && quotaInfo && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>

                      {/* Clean API Key Status Bar */}
                      <div style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        padding: '0.75rem 1rem', background: 'var(--bg-secondary)',
                        borderRadius: '10px', border: '1px solid var(--border)'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem' }}>
                          <span style={{ fontWeight: 600 }}>🔑 API Key:</span>
                          <code style={{ fontSize: '0.8rem', background: 'var(--bg-tertiary)', padding: '0.15rem 0.4rem', borderRadius: '4px' }}>
                            {quotaInfo.maskedKey || 'No Key'}
                          </code>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            ({quotaInfo.keySource === 'browser' ? 'Browser' : quotaInfo.keySource === 'server' ? 'Server .env' : 'None'})
                          </span>
                        </div>
                        <span style={{
                          fontSize: '0.75rem', fontWeight: 600, padding: '0.25rem 0.65rem', borderRadius: '12px',
                          background: quotaInfo.quotaStatus === 'ok' ? 'rgba(34,197,94,0.15)' : quotaInfo.quotaStatus === 'rate_limited' ? 'rgba(245,158,11,0.15)' : 'rgba(239,68,68,0.15)',
                          color: quotaInfo.quotaStatus === 'ok' ? 'var(--success)' : quotaInfo.quotaStatus === 'rate_limited' ? '#f59e0b' : 'var(--accent)'
                        }}>
                          {quotaInfo.quotaStatus === 'ok' ? '✅ Ready' : quotaInfo.quotaStatus === 'rate_limited' ? '⚠️ Rate Limited' : '❌ Error'}
                        </span>
                      </div>

                      {/* Simple Pending Quota Stat Cards */}
                      {quotaInfo.quota && (
                        <div>
                          <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>Pending Quota</div>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                            {/* Per Minute */}
                            <div style={{ padding: '0.85rem 1rem', background: 'var(--bg-secondary)', borderRadius: '10px', border: '1px solid var(--border)' }}>
                              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 500 }}>Pending Per Minute (RPM)</div>
                              <div style={{ fontSize: '1.5rem', fontWeight: 800, margin: '0.15rem 0', fontFamily: 'Outfit', color: quotaInfo.quota.rpmPending > 0 ? 'var(--success)' : 'var(--accent)' }}>
                                {quotaInfo.quota.rpmPending} <span style={{ fontSize: '0.85rem', fontWeight: 400, color: 'var(--text-muted)' }}>/ {quotaInfo.quota.rpmLimit}</span>
                              </div>
                              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Resets every 60s</div>
                            </div>

                            {/* Per Day */}
                            <div style={{ padding: '0.85rem 1rem', background: 'var(--bg-secondary)', borderRadius: '10px', border: '1px solid var(--border)' }}>
                              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 500 }}>Pending Per Day (RPD)</div>
                              <div style={{ fontSize: '1.5rem', fontWeight: 800, margin: '0.15rem 0', fontFamily: 'Outfit', color: quotaInfo.quota.rpdPending > 0 ? 'var(--success)' : 'var(--accent)' }}>
                                {quotaInfo.quota.rpdPending} <span style={{ fontSize: '0.85rem', fontWeight: 400, color: 'var(--text-muted)' }}>/ {quotaInfo.quota.rpdLimit}</span>
                              </div>
                              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Resets daily (UTC)</div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Minimal Session Usage Summary */}
                      <div style={{
                        padding: '0.75rem 1rem', background: 'var(--bg-secondary)',
                        borderRadius: '10px', border: '1px solid var(--border)',
                        display: 'flex', justifyContent: 'space-around', alignItems: 'center', textAlign: 'center'
                      }}>
                        <div>
                          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 500 }}>Total Calls</div>
                          <div style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--primary)', fontFamily: 'Outfit' }}>{quotaInfo.usage.totalCalls}</div>
                        </div>
                        <div style={{ width: '1px', height: '24px', background: 'var(--border)' }}></div>
                        <div>
                          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 500 }}>Successful</div>
                          <div style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--success)', fontFamily: 'Outfit' }}>{quotaInfo.usage.successCalls}</div>
                        </div>
                        <div style={{ width: '1px', height: '24px', background: 'var(--border)' }}></div>
                        <div>
                          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 500 }}>Failed</div>
                          <div style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--accent)', fontFamily: 'Outfit' }}>{quotaInfo.usage.failedCalls}</div>
                        </div>
                      </div>

                    </div>
                  )}

                  {!quotaLoading && !quotaInfo && (
                    <div style={{ textAlign: 'center', padding: '2rem 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                      Click <strong>Refresh</strong> to check your quota status.
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => { setShowSettings(false); setSettingsTab('key'); setQuotaInfo(null); }}>Close</button>
              {settingsTab === 'key' && (
                <button
                  className="btn btn-primary"
                  onClick={() => saveSettings(geminiKey)}
                  disabled={savingKey}
                  style={{ minWidth: '120px' }}
                >
                  {savingKey ? <><RefreshCw size={14} style={{ animation: 'spin 1s linear infinite' }} /> Saving...</> : <><Save size={14} /> Save Key</>}
                </button>
              )}
            </div>
          </div>
        </div>
      )}


      {/* Modifiers / Choice options Config Modal */}
      {modifierItem && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '600px' }}>
            <div className="modal-header">
              <h3>Modifiers: {modifierItem.name}</h3>
            </div>
            <div className="modal-body" style={{ maxHeight: '420px', overflowY: 'auto' }}>
              <button
                className="btn btn-secondary btn-primary"
                style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem', marginBottom: '1rem' }}
                onClick={() => {
                  const newOption = {
                    id: -Date.now(),
                    name: 'New Option Group',
                    type: 'single',
                    required: false,
                    choices: []
                  };
                  setModifierItem(prev => ({ ...prev, options: [...(prev.options || []), newOption] }));
                }}
              >
                <Plus size={14} /> Add Option Group
              </button>

              {modifierItem.options?.map((opt, oIdx) => (
                <div key={opt.id} className="modifier-group">
                  <div className="modifier-group-header">
                    <input
                      type="text"
                      className="form-control"
                      style={{ fontWeight: 600, padding: '0.3rem 0.5rem', width: '200px' }}
                      value={opt.name}
                      onChange={(e) => {
                        const updatedOpts = modifierItem.options.map(o => o.id === opt.id ? { ...o, name: e.target.value } : o);
                        setModifierItem(prev => ({ ...prev, options: updatedOpts }));
                      }}
                    />

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <select
                        className="form-control"
                        style={{ padding: '0.2rem 0.4rem', fontSize: '0.8rem' }}
                        value={opt.type}
                        onChange={(e) => {
                          const updatedOpts = modifierItem.options.map(o => o.id === opt.id ? { ...o, type: e.target.value } : o);
                          setModifierItem(prev => ({ ...prev, options: updatedOpts }));
                        }}
                      >
                        <option value="single">Single Choice</option>
                        <option value="multiple">Multi-select</option>
                      </select>

                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.75rem', fontWeight: 600 }}>
                        <input
                          type="checkbox"
                          checked={opt.required}
                          onChange={(e) => {
                            const updatedOpts = modifierItem.options.map(o => o.id === opt.id ? { ...o, required: e.target.checked } : o);
                            setModifierItem(prev => ({ ...prev, options: updatedOpts }));
                          }}
                        />
                        Required
                      </label>

                      <button
                        className="btn btn-secondary btn-icon"
                        style={{ color: 'var(--accent)', border: 'none', padding: '4px' }}
                        onClick={() => {
                          const updatedOpts = modifierItem.options.filter(o => o.id !== opt.id);
                          setModifierItem(prev => ({ ...prev, options: updatedOpts }));
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {/* Choice items list */}
                  <div className="choices-list">
                    {opt.choices?.map((choice, cIdx) => (
                      <div key={choice.id} className="choice-row">
                        <input
                          type="text"
                          placeholder="Choice name (e.g. Regular)"
                          className="form-control"
                          style={{ padding: '0.25rem 0.5rem', fontSize: '0.85rem' }}
                          value={choice.name}
                          onChange={(e) => {
                            const updatedChoices = opt.choices.map(c => c.id === choice.id ? { ...c, name: e.target.value } : c);
                            const updatedOpts = modifierItem.options.map(o => o.id === opt.id ? { ...o, choices: updatedChoices } : o);
                            setModifierItem(prev => ({ ...prev, options: updatedOpts }));
                          }}
                        />
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>+{getCurrencySymbol(activeMenu?.currency)}</span>
                          <input
                            type="number"
                            step="0.01"
                            placeholder="Price adjustment"
                            className="form-control"
                            style={{ padding: '0.25rem 0.5rem', fontSize: '0.85rem', width: '80px', textAlign: 'right' }}
                            value={choice.price_adjustment}
                            onChange={(e) => {
                              const val = parseFloat(e.target.value) || 0;
                              const updatedChoices = opt.choices.map(c => c.id === choice.id ? { ...c, price_adjustment: val } : c);
                              const updatedOpts = modifierItem.options.map(o => o.id === opt.id ? { ...o, choices: updatedChoices } : o);
                              setModifierItem(prev => ({ ...prev, options: updatedOpts }));
                            }}
                          />
                        </div>
                        <button
                          className="btn btn-secondary btn-icon"
                          style={{ color: 'var(--text-muted)', border: 'none', padding: '2px' }}
                          onClick={() => {
                            const updatedChoices = opt.choices.filter(c => c.id !== choice.id);
                            const updatedOpts = modifierItem.options.map(o => o.id === opt.id ? { ...o, choices: updatedChoices } : o);
                            setModifierItem(prev => ({ ...prev, options: updatedOpts }));
                          }}
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    ))}

                    <button
                      className="btn btn-secondary"
                      style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', alignSelf: 'flex-start', borderStyle: 'dashed' }}
                      onClick={() => {
                        const newChoice = { id: -Date.now(), name: '', price_adjustment: 0 };
                        const updatedChoices = [...(opt.choices || []), newChoice];
                        const updatedOpts = modifierItem.options.map(o => o.id === opt.id ? { ...o, choices: updatedChoices } : o);
                        setModifierItem(prev => ({ ...prev, options: updatedOpts }));
                      }}
                    >
                      <Plus size={12} /> Add Choice Choice
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModifierItem(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={() => saveItemModifiers(modifierItem)}>Save Modifiers</button>
            </div>
          </div>
        </div>
      )}

      {/* Export Options Modal */}
      {showExportModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Export Menu Catalog</h3>
            </div>
            <div className="modal-body" style={{ gap: '1.25rem' }}>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                Choose your preferred export options. You can download the catalog data in import-ready CSV or JSON formats.
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <a
                  className="btn btn-secondary"
                  style={{ justifyContent: 'flex-start', padding: '0.75rem 1rem' }}
                  href={`${API_BASE}/export/${activeMenu?.id}/csv`}
                  download
                  onClick={() => setShowExportModal(false)}
                >
                  <FileSpreadsheet size={18} style={{ color: 'var(--success)', marginRight: '8px' }} />
                  <div>
                    <strong style={{ display: 'block', fontSize: '0.9rem', textAlign: 'left' }}>Export as CSV</strong>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Best for POS imports (Shopify, Toast, Clover)</span>
                  </div>
                </a>

                <a
                  className="btn btn-secondary"
                  style={{ justifyContent: 'flex-start', padding: '0.75rem 1rem' }}
                  href={`${API_BASE}/menus/${activeMenu?.id}`}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => setShowExportModal(false)}
                >
                  <FileJson size={18} style={{ color: 'var(--primary)', marginRight: '8px' }} />
                  <div>
                    <strong style={{ display: 'block', fontSize: '0.9rem', textAlign: 'left' }}>Export as JSON</strong>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Raw structured data for developers</span>
                  </div>
                </a>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" style={{ width: '100%' }} onClick={() => setShowExportModal(false)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* Toast alert overlay */}
      {toast && (
        <div className="toast" style={{ borderLeftColor: toast.type === 'error' ? 'var(--accent)' : 'var(--success)' }}>
          <Info size={16} style={{ color: toast.type === 'error' ? 'var(--accent)' : 'var(--success)' }} />
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
