import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import { db } from "../services/firebase";
import { useAuth } from "../context/AuthContext";
import { seedSampleData } from "../utils/seedData";

const INITIAL_LOCATION = {
  city: "",
  area: "",
  state: "",
  description: "",
  isActive: true,
};

export default function AdminDashboard() {
  const { currentUser, userData, logout } = useAuth();
  const navigate = useNavigate();
  const { tab } = useParams();
  const activeTab = tab || "overview";

  const [locations, setLocations] = useState([]);
  const [properties, setProperties] = useState([]);
  const [users, setUsers] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusMessage, setStatusMessage] = useState("");
  const [seeding, setSeeding] = useState(false);

  // Create location form
  const [newLocation, setNewLocation] = useState(INITIAL_LOCATION);
  const [savingLocation, setSavingLocation] = useState(false);

  // Edit location modal
  const [editingLocation, setEditingLocation] = useState(null);

  async function loadAdminData() {
    try {
      const [locSnap, propSnap, userSnap, enqSnap] = await Promise.all([
        getDocs(collection(db, "locations")),
        getDocs(collection(db, "properties")),
        getDocs(collection(db, "users")),
        getDocs(collection(db, "enquiries")),
      ]);

      setLocations(locSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setProperties(propSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setUsers(userSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setEnquiries(enqSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
    } catch (error) {
      console.error("Admin Dashboard Load Error:", error);
      setStatusMessage("Unable to load admin data: " + error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAdminData();
  }, []);

  async function handleAddLocation(e) {
    e.preventDefault();
    setSavingLocation(true);
    setStatusMessage("");

    try {
      await addDoc(collection(db, "locations"), {
        city: newLocation.city.trim(),
        area: newLocation.area.trim(),
        state: newLocation.state.trim(),
        description: newLocation.description.trim(),
        isActive: newLocation.isActive,
        createdAt: serverTimestamp(),
      });

      setNewLocation(INITIAL_LOCATION);
      setStatusMessage("Location added successfully!");
      await loadAdminData();
    } catch (error) {
      setStatusMessage("Unable to add location: " + error.message);
    } finally {
      setSavingLocation(false);
    }
  }

  async function handleUpdateLocation(e) {
    e.preventDefault();
    if (!editingLocation) return;

    try {
      await updateDoc(doc(db, "locations", editingLocation.id), {
        city: editingLocation.city.trim(),
        area: editingLocation.area.trim(),
        state: editingLocation.state.trim(),
        description: editingLocation.description.trim(),
        isActive: editingLocation.isActive !== false,
      });

      setEditingLocation(null);
      setStatusMessage("Location updated successfully!");
      await loadAdminData();
    } catch (error) {
      setStatusMessage("Unable to update location: " + error.message);
    }
  }

  async function handleDeleteLocation(locationId) {
    if (!window.confirm("Are you sure you want to delete this location?")) {
      return;
    }

    try {
      await deleteDoc(doc(db, "locations", locationId));
      setStatusMessage("Location deleted successfully!");
      await loadAdminData();
    } catch (error) {
      setStatusMessage("Unable to delete location: " + error.message);
    }
  }

  async function handleTogglePropertyStatus(property) {
    const nextStatus = property.status === "Active" ? "Inactive" : "Active";
    try {
      await updateDoc(doc(db, "properties", property.id), {
        status: nextStatus,
      });
      setStatusMessage(`Property marked as ${nextStatus}.`);
      await loadAdminData();
    } catch (error) {
      setStatusMessage("Unable to update property: " + error.message);
    }
  }

  async function handleDeleteProperty(propertyId) {
    if (!window.confirm("Delete this property listing permanently?")) return;
    try {
      await deleteDoc(doc(db, "properties", propertyId));
      setStatusMessage("Property deleted.");
      await loadAdminData();
    } catch (error) {
      setStatusMessage("Unable to delete property: " + error.message);
    }
  }

  async function handleSeedData() {
    setSeeding(true);
    setStatusMessage("");
    try {
      const result = await seedSampleData(currentUser?.uid);
      setStatusMessage(
        `Sample data seeded! Added ${result.locationsAdded} location(s) and ${result.propertiesAdded} property listing(s).`
      );
      await loadAdminData();
    } catch (error) {
      setStatusMessage("Unable to seed sample data: " + error.message);
    } finally {
      setSeeding(false);
    }
  }

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  return (
    <div className="sd-body">
      <aside className="sd-sidebar">
        <h2 className="sd-logo">
          RentMate<span>.</span>
        </h2>

        <p className="sd-menu-title">ADMIN MENU</p>

        <nav className="sd-navigation">
          <Link
            to="/admin-dashboard"
            className={activeTab === "overview" ? "active" : ""}
          >
            🛡️ Dashboard
          </Link>
          <Link
            to="/admin-dashboard/locations"
            className={activeTab === "locations" ? "active" : ""}
          >
            📍 Manage Locations
          </Link>
          <Link
            to="/admin-dashboard/properties"
            className={activeTab === "properties" ? "active" : ""}
          >
            🏢 All Properties
          </Link>
          <Link
            to="/admin-dashboard/users"
            className={activeTab === "users" ? "active" : ""}
          >
            👥 Users
          </Link>
          <Link
            to="/admin-dashboard/enquiries"
            className={activeTab === "enquiries" ? "active" : ""}
          >
            📩 Enquiries
          </Link>
        </nav>

        <div className="sd-sidebar-bottom">
          <Link to="/">🌐 Visit Website</Link>
          <button type="button" onClick={handleLogout}>
            ↪ Logout
          </button>
        </div>
      </aside>

      <main className="sd-main">
        <header className="sd-topbar">
          <div>
            <h3>Admin Dashboard</h3>
            <p>Manage locations, properties, and platform data.</p>
          </div>

          <div className="sd-user">
            <div className="sd-avatar">
              {(userData?.fullName || "A").charAt(0).toUpperCase()}
            </div>
            <span>{userData?.fullName || "Admin"}</span>
          </div>
        </header>

        {statusMessage && (
          <div className="rm-alert rm-alert-info" style={{ marginTop: "20px" }}>
            <span>{statusMessage}</span>
            <button
              type="button"
              className="rm-alert-close"
              onClick={() => setStatusMessage("")}
            >
              &times;
            </button>
          </div>
        )}

        {activeTab === "overview" && (
          <section id="overview" className="sd-section">
            <div className="sd-welcome">
              <div>
                <p className="sd-orange">ADMIN CONTROL PANEL</p>
                <h1>Hello, {userData?.fullName || "Admin"}!</h1>
                <p>
                  Create, update, and manage locations &amp; listings across
                  RentMate.
                </p>
              </div>

              <button
                type="button"
                className="sd-primary-btn"
                onClick={handleSeedData}
                disabled={seeding}
              >
                {seeding ? "Seeding Data..." : "🌱 Seed Sample Data"}
              </button>
            </div>

            <div className="sd-stats rm-stats-4">
              <div className="sd-stat-card">
                <span>📍</span>
                <h2>{locations.length}</h2>
                <p>Total Locations</p>
              </div>

              <div className="sd-stat-card">
                <span>🏢</span>
                <h2>{properties.length}</h2>
                <p>Total Properties</p>
              </div>

              <div className="sd-stat-card">
                <span>👥</span>
                <h2>{users.length}</h2>
                <p>Registered Users</p>
              </div>

              <div className="sd-stat-card">
                <span>📩</span>
                <h2>{enquiries.length}</h2>
                <p>Total Enquiries</p>
              </div>
            </div>
          </section>
        )}

        {/* MANAGE LOCATIONS (CRUD) */}
        {activeTab === "locations" && (
          <section id="locations" className="sd-section">
          <h2>Manage Locations 📍</h2>
          <p>Add, update, or remove supported cities and student localities.</p>

          <form
            id="propertyForm"
            className="sd-profile-card"
            onSubmit={handleAddLocation}
          >
            <h3>Add New Location</h3>

            <label>City</label>
            <input
              type="text"
              placeholder="Example: Pune"
              value={newLocation.city}
              onChange={(e) =>
                setNewLocation({ ...newLocation, city: e.target.value })
              }
              required
            />

            <label>Area / Locality</label>
            <input
              type="text"
              placeholder="Example: Kothrud"
              value={newLocation.area}
              onChange={(e) =>
                setNewLocation({ ...newLocation, area: e.target.value })
              }
              required
            />

            <label>State</label>
            <input
              type="text"
              placeholder="Example: Maharashtra"
              value={newLocation.state}
              onChange={(e) =>
                setNewLocation({ ...newLocation, state: e.target.value })
              }
              required
            />

            <label>Description</label>
            <textarea
              placeholder="Nearby colleges, transit, or student highlights..."
              value={newLocation.description}
              onChange={(e) =>
                setNewLocation({ ...newLocation, description: e.target.value })
              }
            />

            <div className="rm-checkbox-row">
              <input
                type="checkbox"
                id="locActive"
                checked={newLocation.isActive}
                onChange={(e) =>
                  setNewLocation({ ...newLocation, isActive: e.target.checked })
                }
              />
              <label htmlFor="locActive" style={{ marginTop: 0 }}>
                Active Location (visible in search &amp; property forms)
              </label>
            </div>

            <button
              type="submit"
              className="sd-primary-btn"
              disabled={savingLocation}
            >
              {savingLocation ? "Adding Location..." : "+ Add Location"}
            </button>
          </form>

          {loading ? (
            <div className="sd-empty">Loading locations...</div>
          ) : locations.length === 0 ? (
            <div className="sd-empty">
              No locations added yet. Add one above or click "Seed Sample Data".
            </div>
          ) : (
            <div className="rm-dashboard-list">
              {locations.map((loc) => (
                <div key={loc.id} className="rm-list-card">
                  <div className="rm-card-header-row">
                    <h3>
                      {loc.area ? `${loc.area}, ${loc.city}` : loc.city}
                    </h3>
                    <span
                      className={`rm-status-pill ${
                        loc.isActive !== false
                          ? "rm-status-active"
                          : "rm-status-inactive"
                      }`}
                    >
                      {loc.isActive !== false ? "Active" : "Inactive"}
                    </span>
                  </div>
                  <p>
                    <strong>State:</strong> {loc.state || "N/A"}
                  </p>
                  {loc.description && <p>{loc.description}</p>}

                  <div className="rm-card-btn-row">
                    <button
                      type="button"
                      className="sd-primary-btn"
                      onClick={() => setEditingLocation({ ...loc })}
                    >
                      Edit Location
                    </button>
                    <button
                      type="button"
                      className="rm-danger-btn"
                      onClick={() => handleDeleteLocation(loc.id)}
                    >
                      Delete Location
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
          </section>
        )}

        {/* ALL PROPERTIES */}
        {activeTab === "properties" && (
          <section id="properties" className="sd-section">
          <h2>All Properties 🏢</h2>
          <p>Review, activate/deactivate, or remove property listings.</p>

          {properties.length === 0 ? (
            <div className="sd-empty">No properties found in Firestore.</div>
          ) : (
            <div className="rm-dashboard-list">
              {properties.map((property) => (
                <div key={property.id} className="rm-list-card">
                  <div className="rm-card-header-row">
                    <h3>{property.title}</h3>
                    <span
                      className={`rm-status-pill rm-status-${(property.status || "active").toLowerCase()}`}
                    >
                      {property.status || "Active"}
                    </span>
                  </div>
                  <p>
                    {property.type} | {property.city} | ₹{property.rent}/month |{" "}
                    {property.rooms} rooms
                  </p>
                  <div className="rm-card-btn-row">
                    <button
                      type="button"
                      className="rm-secondary-btn"
                      onClick={() => handleTogglePropertyStatus(property)}
                    >
                      {property.status === "Active"
                        ? "Deactivate"
                        : "Activate"}
                    </button>
                    <button
                      type="button"
                      className="rm-danger-btn"
                      onClick={() => handleDeleteProperty(property.id)}
                    >
                      Delete Property
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
          </section>
        )}

        {/* USERS */}
        {activeTab === "users" && (
          <section id="users" className="sd-section">
          <h2>Registered Users 👥</h2>
          {users.length === 0 ? (
            <div className="sd-empty">No users found.</div>
          ) : (
            <div className="sd-profile-card rm-table-wrap">
              <table className="rm-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Role</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td>{u.fullName}</td>
                      <td>{u.email}</td>
                      <td>{u.phone || "-"}</td>
                      <td>
                        <span className="rm-badge">{u.role}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          </section>
        )}

        {/* ENQUIRIES */}
        {activeTab === "enquiries" && (
          <section id="enquiries" className="sd-section">
          <h2>All Enquiries 📩</h2>
          {enquiries.length === 0 ? (
            <div className="sd-empty">No enquiries yet.</div>
          ) : (
            <div className="rm-dashboard-list">
              {enquiries.map((enq) => (
                <div key={enq.id} className="rm-list-card">
                  <div className="rm-card-header-row">
                    <h3>{enq.propertyTitle}</h3>
                    <span
                      className={`rm-status-pill rm-status-${(enq.status || "pending").toLowerCase()}`}
                    >
                      {enq.status || "Pending"}
                    </span>
                  </div>
                  <p>
                    <strong>From:</strong> {enq.studentName} ({enq.studentEmail}
                    )
                  </p>
                  <p>{enq.message}</p>
                </div>
              ))}
            </div>
          )}
          </section>
        )}

        <footer className="sd-footer">
          <h3>RentMate.</h3>
          <p>Find Your Space. Make It Your Home.</p>
          <p>© 2026 RentMate. All Rights Reserved.</p>
        </footer>
      </main>

      {editingLocation && (
        <div className="edit-modal">
          <div className="edit-modal-content">
            <div className="edit-modal-header">
              <h2>Edit Location</h2>
              <button
                type="button"
                id="closeEditModal"
                onClick={() => setEditingLocation(null)}
              >
                &times;
              </button>
            </div>

            <form id="editPropertyForm" onSubmit={handleUpdateLocation}>
              <label>City</label>
              <input
                type="text"
                value={editingLocation.city || ""}
                onChange={(e) =>
                  setEditingLocation({
                    ...editingLocation,
                    city: e.target.value,
                  })
                }
                required
              />

              <label>Area / Locality</label>
              <input
                type="text"
                value={editingLocation.area || ""}
                onChange={(e) =>
                  setEditingLocation({
                    ...editingLocation,
                    area: e.target.value,
                  })
                }
                required
              />

              <label>State</label>
              <input
                type="text"
                value={editingLocation.state || ""}
                onChange={(e) =>
                  setEditingLocation({
                    ...editingLocation,
                    state: e.target.value,
                  })
                }
                required
              />

              <label>Description</label>
              <textarea
                value={editingLocation.description || ""}
                onChange={(e) =>
                  setEditingLocation({
                    ...editingLocation,
                    description: e.target.value,
                  })
                }
              />

              <div className="rm-checkbox-row">
                <input
                  type="checkbox"
                  id="editLocActive"
                  checked={editingLocation.isActive !== false}
                  onChange={(e) =>
                    setEditingLocation({
                      ...editingLocation,
                      isActive: e.target.checked,
                    })
                  }
                />
                <label htmlFor="editLocActive" style={{ marginTop: 0 }}>
                  Active Location
                </label>
              </div>

              <div className="edit-form-buttons">
                <button type="submit" id="saveEditBtn">
                  Save Changes
                </button>
                <button
                  type="button"
                  id="cancelEditBtn"
                  onClick={() => setEditingLocation(null)}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
