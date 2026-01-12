import React, { useState, useEffect, useMemo } from 'react';
import './App.css';

function App() {
  const [items, setItems] = useState([]);
  const [fields, setFields] = useState([
    { id: 'summary', label: 'Machine Summary' },
    { id: 'location', label: 'Location' },
    { id: 'lab', label: 'Lab Number' },
    { id: 'platform', label: 'Platform' },
    { id: 'status', label: 'Status' }
  ]);
  const [formData, setFormData] = useState({});
  const [editingId, setEditingId] = useState(null);
  const [view, setView] = useState('dashboard'); // Default view

  // Search & Sort States
  const [searchFilters, setSearchFilters] = useState({ global: '', lab: '', platform: '', status: '' });
  const [sortConfig, setSortConfig] = useState({ key: 'summary', direction: 'asc' });

  // 1. Load Data from Python Server
  const loadData = async () => {
    try {
      const res = await fetch('/api/data');
      const data = await res.json();
      if (data.items) setItems(data.items);
      if (data.fields) setFields(data.fields);
    } catch (e) {
      console.error("Load error", e);
    }
  };

  useEffect(() => { loadData(); }, []);

  // 2. Save Data to Python Server
  const saveData = async (newItems, newFields) => {
    const payload = { items: newItems || items, fields: newFields || fields };
    await fetch('/api/data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    loadData();
  };

  // 3. Sorting Logic
  const requestSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  // 4. Filtering & Sorting Engine
  const processedItems = useMemo(() => {
    let filtered = [...items];
    if (searchFilters.global) {
      filtered = filtered.filter(item =>
        Object.values(item).some(val => val && val.toString().toLowerCase().includes(searchFilters.global.toLowerCase()))
      );
    }
    if (searchFilters.lab) filtered = filtered.filter(item => item.lab === searchFilters.lab);
    if (searchFilters.platform) filtered = filtered.filter(item => item.platform === searchFilters.platform);
    if (searchFilters.status) filtered = filtered.filter(item => item.status === searchFilters.status);

    filtered.sort((a, b) => {
      const aVal = (a[sortConfig.key] || "").toString().toLowerCase();
      const bVal = (b[sortConfig.key] || "").toString().toLowerCase();
      if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });
    return filtered;
  }, [items, searchFilters, sortConfig]);

  // 5. Dashboard Calculations
  const stats = {
    total: items.length,
    active: items.filter(i => i.status === 'Active').length,
    issues: items.filter(i => i.status === 'Down' || i.status === 'Maintenance').length,
    byLab: items.reduce((acc, item) => {
      acc[item.lab] = (acc[item.lab] || 0) + 1;
      return acc;
    }, {})
  };

  const handleAddData = (e) => {
    e.preventDefault();
    let newList;
    if (editingId) {
      newList = items.map(i => i.id === editingId ? { ...formData, id: editingId } : i);
      setEditingId(null);
    } else {
      newList = [...items, { ...formData, id: Date.now() }];
    }
    setFormData({});
    saveData(newList, fields);
  };

  const addDynamicField = () => {
    const label = prompt("Enter New Field Name:");
    if (label) {
      const id = label.toLowerCase().replace(/\s/g, '_');
      const updatedFields = [...fields, { id, label }];
      setFields(updatedFields);
      saveData(items, updatedFields);
    }
  };

  const uniqueLabs = [...new Set(items.map(i => i.lab))].filter(Boolean);
  const uniquePlatforms = [...new Set(items.map(i => i.platform))].filter(Boolean);

  return (
    <div className="app-container">
      {/* SIDEBAR */}
      <nav className="sidebar no-print">
        <div className="nav-logo">LAB MANAGER</div>
        <button className={view === 'dashboard' ? 'active' : ''} onClick={() => setView('dashboard')}>📊 Dashboard</button>
        <button className={view === 'inventory' ? 'active' : ''} onClick={() => setView('inventory')}>📋 Inventory</button>
        <button className={view === 'settings' ? 'active' : ''} onClick={() => setView('settings')}>⚙️ Settings</button>
        <div style={{marginTop:'auto'}}>
          <button onClick={() => window.print()}>⎙ Print Report</button>
        </div>
      </nav>

      <main className="content">

        {/* VIEW 1: DASHBOARD */}
        {view === 'dashboard' && (
          <div className="dashboard-view">
            <h2>Summary Dashboard</h2>
            <div className="stat-grid">
              <div className="card"><h3>Total Assets</h3><p className="big-num">{stats.total}</p></div>
              <div className="card green"><h3>Active</h3><p className="big-num">{stats.active}</p></div>
              <div className="card red"><h3>Issues</h3><p className="big-num">{stats.issues}</p></div>
            </div>

            <div className="chart-box">
              <h3>Machine Distribution by Lab</h3>
              {Object.entries(stats.byLab).length === 0 && <p>No data to display charts.</p>}
              {Object.entries(stats.byLab).map(([lab, count]) => (
                <div key={lab} className="bar-row">
                  <span style={{width:'100px'}}>{lab}</span>
                  <div className="bar-container">
                    <div className="bar" style={{ width: `${(count/stats.total)*100}%` }}></div>
                  </div>
                  <span style={{width:'30px', fontWeight:'bold'}}>{count}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* VIEW 2: INVENTORY */}
        {view === 'inventory' && (
          <div className="inventory-view">
            <h2>Inventory Management</h2>

            {/* SEARCH FILTERS */}
            <div className="advanced-search no-print">
              <input placeholder="Global Search..." className="search-input" value={searchFilters.global} onChange={e => setSearchFilters({...searchFilters, global: e.target.value})} />
              <select value={searchFilters.lab} onChange={e => setSearchFilters({...searchFilters, lab: e.target.value})}>
                <option value="">All Labs</option>
                {uniqueLabs.map(l => <option key={l} value={l}>{l}</option>)}
              </select>
              <select value={searchFilters.platform} onChange={e => setSearchFilters({...searchFilters, platform: e.target.value})}>
                <option value="">All Platforms</option>
                {uniquePlatforms.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
              <select value={searchFilters.status} onChange={e => setSearchFilters({...searchFilters, status: e.target.value})}>
                <option value="">All Statuses</option>
                <option value="Active">Active</option>
                <option value="Maintenance">Maintenance</option>
                <option value="Down">Down</option>
              </select>
              <button className="btn-clear" onClick={() => setSearchFilters({global:'', lab:'', platform:'', status:''})}>Reset</button>
            </div>

            {/* FORM */}
            <section className="form-container no-print">
              <form onSubmit={handleAddData}>
                <div className="dynamic-grid">
                  {fields.map(f => (
                    <div key={f.id} className="input-group">
                      <label>{f.label}</label>
                      {f.id === 'status' ? (
                        <select value={formData[f.id] || ''} onChange={e => setFormData({...formData, [f.id]: e.target.value})} required>
                          <option value="">Select Status</option>
                          <option value="Active">Active</option>
                          <option value="Maintenance">Maintenance</option>
                          <option value="Down">Down</option>
                        </select>
                      ) : (
                        <input value={formData[f.id] || ''} onChange={e => setFormData({...formData, [f.id]: e.target.value})} required />
                      )}
                    </div>
                  ))}
                </div>
                <button type="submit" className="btn-submit">{editingId ? 'Update Record' : 'Add Machine'}</button>
              </form>
            </section>

            {/* TABLE */}
            <table className="data-table">
              <thead>
                <tr>
                  {fields.map(f => (
                    <th key={f.id} onClick={() => requestSort(f.id)}>
                      {f.label} {sortConfig.key === f.id ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '↕'}
                    </th>
                  ))}
                  <th className="no-print">Actions</th>
                </tr>
              </thead>
              <tbody>
                {processedItems.map(item => (
                  <tr key={item.id}>
                    {fields.map(f => (
                      <td key={f.id}>
                        {f.id === 'status' ? <span className={`status-pill ${item[f.id]}`}>{item[f.id]}</span> : item[f.id]}
                      </td>
                    ))}
                    <td className="no-print">
                      <button className="btn-edit" onClick={() => {setEditingId(item.id); setFormData(item); window.scrollTo(0,0);}}>Edit</button>
                      <button className="btn-delete" onClick={() => {if(window.confirm('Delete?')) saveData(items.filter(i => i.id !== item.id))}}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* VIEW 3: SETTINGS */}
        {view === 'settings' && (
          <div className="settings-view">
            <h2>Settings & Customization</h2>
            <div className="card" style={{borderLeft:'6px solid #3498db'}}>
              <h3>Manage Dynamic Fields</h3>
              <p>Add new data categories to your hardware inventory.</p>
              <div style={{display:'flex', gap:'10px', flexWrap:'wrap', margin:'20px 0'}}>
                {fields.map(f => (
                  <div key={f.id} className="status-pill Active" style={{background:'#34495e'}}>
                    {f.label}
                  </div>
                ))}
              </div>
              <button className="btn-submit" onClick={addDynamicField}>+ Add New Field Category</button>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}

export default App;