import { useEffect, useState } from "react";
import axios from "axios";
import { API_BASE_URL } from "@/config";
import { useAuth } from "@/AuthContext/AuthContext";

const input = "border border-gray-300 rounded-lg px-3 py-2 text-sm w-full";
const btn = "px-3 py-2 text-sm rounded-lg font-medium";

export default function UsersShops() {
  const [shops, setShops] = useState([]);
  const [users, setUsers] = useState([]);
  const { user: me } = useAuth();
  const isDev = me?.role === "developer";
  const [msg, setMsg] = useState(null);
  const [editShop, setEditShop] = useState(null); // { _id, name, address }
  const [editing, setEditing] = useState(null); // { _id, username, email }

  const [shopForm, setShopForm] = useState({ name: "", address: "" });
  const [userForm, setUserForm] = useState({ username: "", email: "", password: "", role: "user", shopId: "" });

  const flash = (ok, text) => { setMsg({ ok, text }); setTimeout(() => setMsg(null), 4000); };
  const err = (e) => flash(false, e.response?.data?.message || e.message);

  const load = async () => {
    try {
      const [s, u] = await Promise.all([axios.get(`${API_BASE_URL}/shops`), axios.get(`${API_BASE_URL}/auth/user`)]);
      setShops(s.data || []);
      setUsers(u.data || []);
    } catch (e) { err(e); }
  };
  useEffect(() => { load(); }, []);

  const addShop = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_BASE_URL}/shops`, shopForm);
      setShopForm({ name: "", address: "" });
      flash(true, "Shop created");
      window.dispatchEvent(new Event("shops:changed"));
      load();
    } catch (e2) { err(e2); }
  };

  const addUser = async (e) => {
    e.preventDefault();
    try {
      const isAllUser = userForm.role === "user-all";
      const body = {
        ...userForm,
        role: isAllUser ? "user" : userForm.role,
        allShops: isAllUser ? true : undefined,
        shopId: userForm.role === "user" ? userForm.shopId : undefined,
      };
      await axios.post(`${API_BASE_URL}/auth/signup`, body);
      setUserForm({ username: "", email: "", password: "", role: "user", shopId: "" });
      flash(true, "User created");
      load();
    } catch (e2) { err(e2); }
  };

  const resetPassword = async (u) => {
    const pw = window.prompt(`New password for ${u.username} (minimum 6 characters):`);
    if (!pw) return;
    try {
      const { data } = await axios.put(`${API_BASE_URL}/auth/users/${u._id}/password`, { newPassword: pw });
      flash(true, data.message);
    } catch (e) { err(e); }
  };

  const copyChart = async (toId, fromId) => {
    if (!fromId) return;
    if (!window.confirm("Copy the Chart of Accounts? (Codes that already exist will be skipped)")) return;
    try {
      const { data } = await axios.post(`${API_BASE_URL}/shops/${toId}/copy-chart`, { fromShopId: fromId });
      flash(true, data.message);
    } catch (e) { err(e); }
  };

  const fixDatabase = async () => {
    try {
      const { data } = await axios.post(`${API_BASE_URL}/shops/fix-indexes`);
      flash(true, data.message);
    } catch (e) { err(e); }
  };

  const changeShop = async (u, shopId) => {
    try {
      // "ALL" = user can work in every shop (switch / All Shops); otherwise locked to that one shop
      const body = shopId === "ALL" ? { allShops: true } : { allShops: false, shopId };
      await axios.put(`${API_BASE_URL}/auth/users/${u._id}`, body); flash(true, "Shop changed"); load();
    }
    catch (e) { err(e); }
  };

  const saveShop = async () => {
    try {
      await axios.put(`${API_BASE_URL}/shops/${editShop._id}`, { name: editShop.name, address: editShop.address });
      setEditShop(null);
      flash(true, "Shop updated");
      window.dispatchEvent(new Event("shops:changed"));
      load();
    } catch (e) { err(e); }
  };

  const deleteShop = async (s) => {
    if (!window.confirm(`Delete ${s.name}? This cannot be undone.`)) return;
    try {
      const { data } = await axios.delete(`${API_BASE_URL}/shops/${s._id}`);
      flash(true, data.message);
      window.dispatchEvent(new Event("shops:changed"));
      load();
    } catch (e) { err(e); }
  };

  const saveEdit = async () => {
    try {
      await axios.put(`${API_BASE_URL}/auth/users/${editing._id}`, { username: editing.username, email: editing.email });
      setEditing(null);
      flash(true, "User updated");
      load();
    } catch (e) { err(e); }
  };

  const deleteUser = async (u) => {
    if (!window.confirm(`Delete ${u.username}? This cannot be undone.`)) return;
    try {
      const { data } = await axios.delete(`${API_BASE_URL}/auth/users/${u._id}`);
      flash(true, data.message);
      load();
    } catch (e) { err(e); }
  };

  const toggleActive = async (u) => {
    try { await axios.put(`${API_BASE_URL}/auth/users/${u._id}`, { isActive: u.isActive === false }); load(); }
    catch (e) { err(e); }
  };

  return (
    <div className="space-y-6">
      {msg && (
        <div className={`px-4 py-2 rounded-lg text-sm ${msg.ok ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}>{msg.text}</div>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        {/* ---- Shops ---- */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="text-lg font-bold mb-3">Shops</h2>
          <form onSubmit={addShop} className="flex gap-2 mb-4">
            <input className={input} placeholder="Shop name" value={shopForm.name} onChange={(e) => setShopForm({ ...shopForm, name: e.target.value })} required />
            <input className={input} placeholder="Address (optional)" value={shopForm.address} onChange={(e) => setShopForm({ ...shopForm, address: e.target.value })} />
            <button className={`${btn} bg-blue-600 text-white whitespace-nowrap`}>Add Shop</button>
          </form>
          <button onClick={fixDatabase} className={`${btn} bg-gray-800 text-white mb-3`}>Fix Database (run once for new shops)</button>
          <ul className="divide-y divide-gray-100">
            {shops.map((s) => (
              <li key={s._id} className="py-2 flex justify-between items-center gap-2 text-sm">
                <span className="font-medium">{s.name}{s.address ? <span className="text-xs text-gray-500 font-normal"> · {s.address}</span> : null}</span>
                <span className="flex items-center gap-2">
                <select
                  className="border border-gray-300 rounded-lg px-2 py-1 text-xs"
                  value=""
                  onChange={(e) => copyChart(s._id, e.target.value)}
                  title="Copy Chart of Accounts from another shop"
                >
                  <option value="">Chart copy from…</option>
                  {shops.filter((x) => x._id !== s._id).map((x) => <option key={x._id} value={x._id}>{x.name}</option>)}
                </select>
                <button onClick={() => setEditShop({ _id: s._id, name: s.name, address: s.address || "" })} className={`${btn} border border-blue-300 text-blue-700 hover:bg-blue-50 !py-1 !text-xs`}>Edit</button>
                <button onClick={() => deleteShop(s)} className={`${btn} border border-red-300 text-red-700 hover:bg-red-50 !py-1 !text-xs`}>Delete</button>
                </span>
              </li>
            ))}
            {shops.length === 0 && <li className="py-2 text-sm text-gray-500">No shops yet. Create a shop first.</li>}
          </ul>
        </div>

        {/* ---- New user ---- */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="text-lg font-bold mb-3">New User</h2>
          <form onSubmit={addUser} className="grid grid-cols-2 gap-2">
            <input className={input} placeholder="Username" value={userForm.username} onChange={(e) => setUserForm({ ...userForm, username: e.target.value })} required />
            <input className={input} placeholder="Email" type="email" value={userForm.email} onChange={(e) => setUserForm({ ...userForm, email: e.target.value })} required />
            <input className={input} placeholder="Password (min 6)" type="password" value={userForm.password} onChange={(e) => setUserForm({ ...userForm, password: e.target.value })} required />
            <select className={input} value={userForm.role} onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}>
              <option value="user">User (one shop)</option>
              <option value="user-all">User (all shops)</option>
              {isDev && <option value="admin">Admin (all shops)</option>}
            </select>
            {userForm.role === "user" && (
              <select className={`${input} col-span-2`} value={userForm.shopId} onChange={(e) => setUserForm({ ...userForm, shopId: e.target.value })} required>
                <option value="">— Select shop —</option>
                {shops.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
              </select>
            )}
            <button className={`${btn} bg-blue-600 text-white col-span-2`}>Create User</button>
          </form>
        </div>
      </div>

      {/* ---- Users ---- */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 overflow-x-auto">
        <h2 className="text-lg font-bold mb-3">Users</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-gray-600 border-b">
              <th className="py-2 pr-3">Username</th><th className="pr-3">Role</th><th className="pr-3">Shop</th><th className="pr-3">Status</th><th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u._id} className="border-b border-gray-100">
                <td className="py-2 pr-3 font-medium">{u.username}<div className="text-xs text-gray-500">{u.email}</div></td>
                <td className="pr-3">{u.role === "user" ? "user" : ""}</td>
                <td className="pr-3">
                  {u.role === "user" ? (
                    <select className="border border-gray-300 rounded px-2 py-1" value={u.allShops ? "ALL" : u.shopId?._id || ""} onChange={(e) => changeShop(u, e.target.value)}>
                      {!u.shopId && !u.allShops && <option value="">—</option>}
                      <option value="ALL">All shops</option>
                      {shops.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
                    </select>
                  ) : <span className="text-gray-500">All shops</span>}
                </td>
                <td className="pr-3">
                  <span className={u.isActive === false ? "text-red-600" : "text-green-600"}>{u.isActive === false ? "Disabled" : "Active"}</span>
                </td>
                <td className="space-x-2 whitespace-nowrap">
                  <button onClick={() => resetPassword(u)} className={`${btn} border border-gray-300 hover:bg-gray-100`}>Change Password</button>
                  <button onClick={() => toggleActive(u)} className={`${btn} border border-gray-300 hover:bg-gray-100`}>{u.isActive === false ? "Enable" : "Disable"}</button>
                  {isDev && (
                    <>
                      <button onClick={() => setEditing({ _id: u._id, username: u.username, email: u.email })} className={`${btn} border border-blue-300 text-blue-700 hover:bg-blue-50`}>Edit</button>
                      <button onClick={() => deleteUser(u)} disabled={String(u._id) === String(me?.userId)} className={`${btn} border border-red-300 text-red-700 hover:bg-red-50 disabled:opacity-40`}>Delete</button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editShop && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-5 w-full max-w-sm space-y-3">
            <h3 className="text-lg font-bold">Edit Shop</h3>
            <input className={input} placeholder="Shop name" value={editShop.name} onChange={(e) => setEditShop({ ...editShop, name: e.target.value })} />
            <input className={input} placeholder="Address (optional)" value={editShop.address} onChange={(e) => setEditShop({ ...editShop, address: e.target.value })} />
            <div className="flex justify-end gap-2">
              <button onClick={() => setEditShop(null)} className={`${btn} border border-gray-300`}>Cancel</button>
              <button onClick={saveShop} className={`${btn} bg-blue-600 text-white`}>Save</button>
            </div>
          </div>
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-5 w-full max-w-sm space-y-3">
            <h3 className="text-lg font-bold">Edit User</h3>
            <input className={input} placeholder="Username" value={editing.username} onChange={(e) => setEditing({ ...editing, username: e.target.value })} />
            <input className={input} placeholder="Email" type="email" value={editing.email} onChange={(e) => setEditing({ ...editing, email: e.target.value })} />
            <div className="flex justify-end gap-2">
              <button onClick={() => setEditing(null)} className={`${btn} border border-gray-300`}>Cancel</button>
              <button onClick={saveEdit} className={`${btn} bg-blue-600 text-white`}>Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}