import { useState, useEffect } from "react";
import axios from "axios";
import "./App.css";

const API = "http://localhost:5000/api";

export default function App() {
  const [page, setPage] = useState("login");
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [user, setUser] = useState(null);
  const [items, setItems] = useState([]);
  const [msg, setMsg] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [editItem, setEditItem] = useState(null);

  const [loginData, setLoginData] = useState({ email: "", password: "" });
  const [regData, setRegData] = useState({ name: "", email: "", password: "" });
  const [itemForm, setItemForm] = useState({
    itemName: "", description: "", type: "Lost",
    location: "", contactInfo: ""
  });

  useEffect(() => {
    if (token) fetchDashboard(token);
  }, []);

  const showMsg = (m) => {
    setMsg(m);
    setTimeout(() => setMsg(""), 3000);
  };

  const headers = { Authorization: `Bearer ${token}` };

  // ── Fetch Dashboard ──
  const fetchDashboard = async (t) => {
    try {
      const res = await axios.get(`${API}/dashboard`, {
        headers: { Authorization: `Bearer ${t}` }
      });
      setUser(res.data.user);
      setPage("dashboard");
      fetchItems(t);
    } catch {
      localStorage.removeItem("token");
      setToken("");
      setPage("login");
    }
  };

  // ── Fetch All Items ──
  const fetchItems = async (t) => {
    try {
      const res = await axios.get(`${API}/items`, {
        headers: { Authorization: `Bearer ${t || token}` }
      });
      setItems(res.data);
    } catch (err) {
      showMsg(err.response?.data?.message || "Failed to fetch items");
    }
  };

  // ── Register ──
  const handleRegister = async () => {
    try {
      const res = await axios.post(`${API}/register`, regData);
      showMsg(res.data.message);
      setPage("login");
    } catch (err) {
      showMsg(err.response?.data?.message || "Register failed");
    }
  };

  // ── Login ──
  const handleLogin = async () => {
    try {
      const res = await axios.post(`${API}/login`, loginData);
      const t = res.data.token;
      localStorage.setItem("token", t);
      setToken(t);
      setUser(res.data.user);
      showMsg(res.data.message);
      fetchDashboard(t);
    } catch (err) {
      showMsg(err.response?.data?.message || "Login failed");
    }
  };

  // ── Add Item ──
  const handleAddItem = async () => {
    try {
      const res = await axios.post(`${API}/items`, itemForm, { headers });
      showMsg(res.data.message);
      setItemForm({ itemName: "", description: "", type: "Lost", location: "", contactInfo: "" });
      fetchItems();
    } catch (err) {
      showMsg(err.response?.data?.message || "Failed to add item");
    }
  };

  // ── Update Item ──
  const handleUpdate = async () => {
    try {
      const res = await axios.put(`${API}/items/${editItem._id}`, editItem, { headers });
      showMsg(res.data.message);
      setEditItem(null);
      fetchItems();
    } catch (err) {
      showMsg(err.response?.data?.message || "Update failed");
    }
  };

  // ── Delete Item ──
  const handleDelete = async (id) => {
    if (!window.confirm("Delete this item?")) return;
    try {
      const res = await axios.delete(`${API}/items/${id}`, { headers });
      showMsg(res.data.message);
      fetchItems();
    } catch (err) {
      showMsg(err.response?.data?.message || "Delete failed");
    }
  };

  // ── Search ──
  const handleSearch = async () => {
    try {
      if (!searchQuery.trim()) return fetchItems();
      const res = await axios.get(`${API}/items/search?name=${searchQuery}`, { headers });
      setItems(res.data);
    } catch (err) {
      showMsg("Search failed");
    }
  };

  // ── Logout ──
  const handleLogout = () => {
    localStorage.removeItem("token");
    setToken("");
    setUser(null);
    setItems([]);
    setPage("login");
    showMsg("Logged out!");
  };

  return (
    <div className="app">
      {/* ══ LOGIN ══ */}
      {page === "login" && (
        <div className="card">
          <h1 className="brand">🔍 Lost & Found</h1>
          {msg && <div className="msg">{msg}</div>}
          <div className="form">
            <h2>Login</h2>
            <input placeholder="Email"
              value={loginData.email}
              onChange={e => setLoginData({ ...loginData, email: e.target.value })} />
            <input type="password" placeholder="Password"
              value={loginData.password}
              onChange={e => setLoginData({ ...loginData, password: e.target.value })} />
            <button className="btn primary" onClick={handleLogin}>Login</button>
            <p className="switch">
              New user? <span onClick={() => setPage("register")}>Register here</span>
            </p>
          </div>
        </div>
      )}

      {/* ══ REGISTER ══ */}
      {page === "register" && (
        <div className="card">
          <h1 className="brand">🔍 Lost & Found</h1>
          {msg && <div className="msg">{msg}</div>}
          <div className="form">
            <h2>Register</h2>
            <input placeholder="Full Name"
              value={regData.name}
              onChange={e => setRegData({ ...regData, name: e.target.value })} />
            <input placeholder="Email"
              value={regData.email}
              onChange={e => setRegData({ ...regData, email: e.target.value })} />
            <input type="password" placeholder="Password"
              value={regData.password}
              onChange={e => setRegData({ ...regData, password: e.target.value })} />
            <button className="btn primary" onClick={handleRegister}>Register</button>
            <p className="switch">
              Already registered? <span onClick={() => setPage("login")}>Login here</span>
            </p>
          </div>
        </div>
      )}

      {/* ══ DASHBOARD ══ */}
      {page === "dashboard" && (
        <div className="dashboard-wrap">
          <div className="topbar">
            <h1 className="brand">🔍 Lost & Found</h1>
            <div className="topbar-right">
              {user && <span className="welcome">👋 {user.name}</span>}
              <button className="btn danger small" onClick={handleLogout}>Logout</button>
            </div>
          </div>

          {msg && <div className="msg center">{msg}</div>}

          <div className="dashboard-grid">
            {/* ── Add Item ── */}
            <div className="card-box">
              <h3>➕ Report Item</h3>
              <input placeholder="Item Name"
                value={itemForm.itemName}
                onChange={e => setItemForm({ ...itemForm, itemName: e.target.value })} />
              <input placeholder="Description"
                value={itemForm.description}
                onChange={e => setItemForm({ ...itemForm, description: e.target.value })} />
              <select value={itemForm.type}
                onChange={e => setItemForm({ ...itemForm, type: e.target.value })}>
                <option value="Lost">Lost</option>
                <option value="Found">Found</option>
              </select>
              <input placeholder="Location"
                value={itemForm.location}
                onChange={e => setItemForm({ ...itemForm, location: e.target.value })} />
              <input placeholder="Contact Info"
                value={itemForm.contactInfo}
                onChange={e => setItemForm({ ...itemForm, contactInfo: e.target.value })} />
              <button className="btn primary" onClick={handleAddItem}>Add Item</button>
            </div>

            {/* ── Items List ── */}
            <div className="card-box wide">
              <h3>📋 All Items</h3>

              {/* Search */}
              <div className="search-bar">
                <input placeholder="Search by name or type..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleSearch()} />
                <button className="btn secondary small" onClick={handleSearch}>Search</button>
                <button className="btn secondary small" onClick={() => { setSearchQuery(""); fetchItems(); }}>Clear</button>
              </div>

              {/* Items */}
              {items.length === 0 ? (
                <p className="no-items">No items found.</p>
              ) : (
                <div className="items-grid">
                  {items.map(item => (
                    <div key={item._id} className={`item-card ${item.type === 'Lost' ? 'lost' : 'found'}`}>
                      <div className="item-header">
                        <span className="item-name">{item.itemName}</span>
                        <span className={`badge ${item.type === 'Lost' ? 'badge-lost' : 'badge-found'}`}>
                          {item.type}
                        </span>
                      </div>
                      <p className="item-desc">{item.description}</p>
                      <div className="item-meta">
                        <span>📍 {item.location}</span>
                        <span>📞 {item.contactInfo}</span>
                        <span>📅 {new Date(item.date).toLocaleDateString()}</span>
                        {item.postedBy && <span>👤 {item.postedBy.name}</span>}
                      </div>
                      <div className="item-actions">
                        <button className="btn secondary small"
                          onClick={() => setEditItem(item)}>✏️ Edit</button>
                        <button className="btn danger small"
                          onClick={() => handleDelete(item._id)}>🗑️ Delete</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* ── Edit Modal ── */}
          {editItem && (
            <div className="modal-overlay" onClick={() => setEditItem(null)}>
              <div className="modal" onClick={e => e.stopPropagation()}>
                <h3>✏️ Edit Item</h3>
                <input placeholder="Item Name"
                  value={editItem.itemName}
                  onChange={e => setEditItem({ ...editItem, itemName: e.target.value })} />
                <input placeholder="Description"
                  value={editItem.description}
                  onChange={e => setEditItem({ ...editItem, description: e.target.value })} />
                <select value={editItem.type}
                  onChange={e => setEditItem({ ...editItem, type: e.target.value })}>
                  <option value="Lost">Lost</option>
                  <option value="Found">Found</option>
                </select>
                <input placeholder="Location"
                  value={editItem.location}
                  onChange={e => setEditItem({ ...editItem, location: e.target.value })} />
                <input placeholder="Contact Info"
                  value={editItem.contactInfo}
                  onChange={e => setEditItem({ ...editItem, contactInfo: e.target.value })} />
                <div className="modal-btns">
                  <button className="btn primary" onClick={handleUpdate}>Update</button>
                  <button className="btn secondary" onClick={() => setEditItem(null)}>Cancel</button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}