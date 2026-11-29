import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "../services/firebase";
import { uploadMultipleImages } from "../services/cloudinary";
import { useAuth } from "../context/AuthContext";

const INITIAL_FORM = {
  title: "",
  type: "",
  city: "",
  address: "",
  rent: "",
  rooms: "",
  gender: "",
  furnishing: "",
  description: "",
};

export default function OwnerDashboard() {
  const { currentUser, userData, logout, refreshUserData } = useAuth();
  const navigate = useNavigate();
  const { tab } = useParams();
  const activeTab = tab || "overview";

  const [properties, setProperties] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusMessage, setStatusMessage] = useState("");

  // Add Property form state
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [previewURLs, setPreviewURLs] = useState([]);
  const [uploading, setUploading] = useState(false);

  // Edit Property modal state
  const [editingProperty, setEditingProperty] = useState(null);
  const [editFiles, setEditFiles] = useState([]);
  const [editPreviewURLs, setEditPreviewURLs] = useState([]);
  const [savingEdit, setSavingEdit] = useState(false);

  // Profile edit state
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileNameInput, setProfileNameInput] = useState("");
  const [profilePhoneInput, setProfilePhoneInput] = useState("");

  useEffect(() => {
    if (userData) {
      setProfileNameInput(userData.fullName || "");
      setProfilePhoneInput(userData.phone || "");
    }
  }, [userData]);

  async function loadOwnerData() {
    if (!currentUser) return;
    try {
      // Load properties owned by this user
      let propDocs = [];
      try {
        const propSnap = await getDocs(
          query(
            collection(db, "properties"),
            where("ownerID", "==", currentUser.uid)
          )
        );
        propDocs = propSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
      } catch (e) {
        console.warn("Could not load properties:", e.code, e.message);
      }

      // Load enquiries for this owner
      let enqDocs = [];
      try {
        const enqSnap = await getDocs(
          query(
            collection(db, "enquiries"),
            where("ownerID", "==", currentUser.uid)
          )
        );
        enqDocs = enqSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
      } catch (e) {
        console.warn("Could not load enquiries:", e.code, e.message);
      }

      // Load locations (public read)
      let locDocs = [];
      try {
        const locSnap = await getDocs(collection(db, "locations"));
        locDocs = locSnap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter((l) => l.isActive !== false);
      } catch (e) {
        console.warn("Could not load locations:", e.code, e.message);
      }

      setProperties(propDocs);
      setEnquiries(enqDocs);
      setLocations(locDocs);
    } catch (error) {
      console.error("Owner Dashboard Load Error:", error.code, error.message);
      setStatusMessage("Error: " + (error.code || error.message));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOwnerData();
  }, [currentUser]);

  function validateImages(files) {
    if (files.length > 5) {
      setStatusMessage("You can upload a maximum of 5 photographs.");
      return false;
    }
    for (const file of files) {
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        setStatusMessage("Only JPG, PNG and WEBP images are allowed.");
        return false;
      }
      if (file.size > 5 * 1024 * 1024) {
        setStatusMessage("Each image must be smaller than 5 MB.");
        return false;
      }
    }
    return true;
  }

  function handleFileChange(e) {
    const files = Array.from(e.target.files);
    if (!validateImages(files)) {
      e.target.value = "";
      setSelectedFiles([]);
      setPreviewURLs([]);
      return;
    }
    setSelectedFiles(files);
    setPreviewURLs(files.map((f) => URL.createObjectURL(f)));
  }

  function handleEditFileChange(e) {
    const files = Array.from(e.target.files);
    if (!validateImages(files)) {
      e.target.value = "";
      setEditFiles([]);
      setEditPreviewURLs([]);
      return;
    }
    setEditFiles(files);
    setEditPreviewURLs(files.map((f) => URL.createObjectURL(f)));
  }

  async function handleAddProperty(e) {
    e.preventDefault();
    if (!currentUser) return;
    setUploading(true);
    setStatusMessage("");

    try {
      let imageURLs = [];
      if (selectedFiles.length > 0) {
        imageURLs = await uploadMultipleImages(selectedFiles);
      }

      const propertyData = {
        title: formData.title.trim(),
        type: formData.type,
        city: formData.city.trim(),
        address: formData.address.trim(),
        rent: Number(formData.rent),
        rooms: Number(formData.rooms),
        gender: formData.gender,
        furnishing: formData.furnishing,
        description: formData.description.trim(),
        imageURLs,
        ownerID: currentUser.uid,
        status: "Active",
        createdAt: serverTimestamp(),
      };

      await addDoc(collection(db, "properties"), propertyData);
      setFormData(INITIAL_FORM);
      setSelectedFiles([]);
      setPreviewURLs([]);
      setStatusMessage("Property added successfully!");
      await loadOwnerData();
    } catch (error) {
      console.error("Add Property Error:", error);
      setStatusMessage("Unable to add property: " + error.message);
    } finally {
      setUploading(false);
    }
  }

  function openEditModal(property) {
    setEditingProperty({ ...property });
    setEditFiles([]);
    setEditPreviewURLs([]);
  }

  async function handleSaveEdit(e) {
    e.preventDefault();
    if (!editingProperty) return;
    setSavingEdit(true);

    try {
      let updatedImageURLs = editingProperty.imageURLs || [];
      if (editFiles.length > 0) {
        updatedImageURLs = await uploadMultipleImages(editFiles);
      }

      const updatedData = {
        title: editingProperty.title.trim(),
        type: editingProperty.type,
        city: editingProperty.city.trim(),
        address: editingProperty.address.trim(),
        rent: Number(editingProperty.rent),
        rooms: Number(editingProperty.rooms),
        gender: editingProperty.gender,
        furnishing: editingProperty.furnishing,
        description: editingProperty.description.trim(),
        status: editingProperty.status || "Active",
        imageURLs: updatedImageURLs,
      };

      await updateDoc(doc(db, "properties", editingProperty.id), updatedData);
      setEditingProperty(null);
      setStatusMessage("Property updated successfully!");
      await loadOwnerData();
    } catch (error) {
      setStatusMessage("Unable to update property: " + error.message);
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleDeleteProperty(propertyId) {
    if (!window.confirm("Are you sure you want to delete this property?")) {
      return;
    }
    try {
      await deleteDoc(doc(db, "properties", propertyId));
      setStatusMessage("Property deleted successfully!");
      await loadOwnerData();
    } catch (error) {
      setStatusMessage("Unable to delete property: " + error.message);
    }
  }

  async function handleEnquiryStatusChange(enquiryId, newStatus) {
    try {
      await updateDoc(doc(db, "enquiries", enquiryId), { status: newStatus });
      setEnquiries((prev) =>
        prev.map((enq) =>
          enq.id === enquiryId ? { ...enq, status: newStatus } : enq
        )
      );
      setStatusMessage(`Enquiry marked as ${newStatus}.`);
    } catch (error) {
      setStatusMessage("Unable to update enquiry status: " + error.message);
    }
  }

  async function handleSaveProfile(e) {
    e.preventDefault();
    try {
      await updateDoc(doc(db, "users", currentUser.uid), {
        fullName: profileNameInput.trim(),
        phone: profilePhoneInput.trim(),
      });
      await refreshUserData();
      setEditingProfile(false);
      setStatusMessage("Profile updated successfully!");
    } catch (error) {
      setStatusMessage("Unable to update profile: " + error.message);
    }
  }

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  const activeCount = properties.filter((p) => p.status === "Active").length;
  const uniqueCities = Array.from(
    new Set(locations.map((l) => l.city).filter(Boolean))
  );

  return (
    <div className="sd-body">
      <aside className="sd-sidebar">
        <h2 className="sd-logo">
          RentMate<span>.</span>
        </h2>

        <p className="sd-menu-title">OWNER MENU</p>

        <nav className="sd-navigation">
          <Link
            to="/owner-dashboard"
            className={activeTab === "overview" ? "active" : ""}
          >
            🏠 Dashboard
          </Link>
          <Link
            to="/owner-dashboard/add-property"
            className={activeTab === "add-property" ? "active" : ""}
          >
            ➕ Add Property
          </Link>
          <Link
            to="/owner-dashboard/manage-properties"
            className={activeTab === "manage-properties" ? "active" : ""}
          >
            🏢 Manage Properties
          </Link>
          <Link
            to="/owner-dashboard/enquiries"
            className={activeTab === "enquiries" ? "active" : ""}
          >
            📩 Student Enquiries
          </Link>
          <Link
            to="/owner-dashboard/profile"
            className={activeTab === "profile" ? "active" : ""}
          >
            👤 My Profile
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
            <h3>Owner Dashboard</h3>
            <p>Manage your rental properties with RentMate.</p>
          </div>

          <div className="sd-user">
            <div className="sd-avatar">
              {(userData?.fullName || "O").charAt(0).toUpperCase()}
            </div>
            <span>{userData?.fullName || "Property Owner"}</span>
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
                <p className="sd-orange">OWNER CONTROL PANEL</p>
                <h1>Hello, {userData?.fullName || "Owner"}!</h1>
                <p>Manage your properties and connect with students.</p>
              </div>

              <Link to="/owner-dashboard/add-property" className="sd-primary-btn">
                + Add New Property
              </Link>
            </div>

            <div className="sd-stats">
              <div className="sd-stat-card">
                <span>🏢</span>
                <h2>{properties.length}</h2>
                <p>Total Properties</p>
              </div>

              <div className="sd-stat-card">
                <span>📩</span>
                <h2>{enquiries.length}</h2>
                <p>Total Enquiries</p>
              </div>

              <div className="sd-stat-card">
                <span>✅</span>
                <h2>{activeCount}</h2>
                <p>Active Listings</p>
              </div>
            </div>
          </section>
        )}

        {activeTab === "add-property" && (
          <section id="addProperty" className="sd-section">
          <h2>Add New Property</h2>
          <p>Enter your accommodation details below.</p>

          <form
            id="propertyForm"
            className="sd-profile-card"
            onSubmit={handleAddProperty}
          >
            <label>Property Title</label>
            <input
              type="text"
              placeholder="Example: Premium Boys PG"
              value={formData.title}
              onChange={(e) =>
                setFormData({ ...formData, title: e.target.value })
              }
              required
            />

            <label>Property Type</label>
            <select
              value={formData.type}
              onChange={(e) =>
                setFormData({ ...formData, type: e.target.value })
              }
              required
            >
              <option value="">Select Property Type</option>
              <option value="PG">PG</option>
              <option value="Hostel">Hostel</option>
              <option value="Room">Rental Room</option>
              <option value="Flat">Flat</option>
            </select>

            <label>City / Location</label>
            <input
              type="text"
              list="owner-city-list"
              placeholder="Select or enter city"
              value={formData.city}
              onChange={(e) =>
                setFormData({ ...formData, city: e.target.value })
              }
              required
            />
            <datalist id="owner-city-list">
              {uniqueCities.map((city) => (
                <option key={city} value={city} />
              ))}
            </datalist>

            <label>Full Address</label>
            <textarea
              placeholder="Enter complete property address"
              value={formData.address}
              onChange={(e) =>
                setFormData({ ...formData, address: e.target.value })
              }
              required
            />

            <label>Monthly Rent (₹)</label>
            <input
              type="number"
              placeholder="Enter monthly rent"
              min="1"
              value={formData.rent}
              onChange={(e) =>
                setFormData({ ...formData, rent: e.target.value })
              }
              required
            />

            <label>Available Rooms</label>
            <input
              type="number"
              placeholder="Enter available rooms"
              min="1"
              value={formData.rooms}
              onChange={(e) =>
                setFormData({ ...formData, rooms: e.target.value })
              }
              required
            />

            <label>Gender Preference</label>
            <select
              value={formData.gender}
              onChange={(e) =>
                setFormData({ ...formData, gender: e.target.value })
              }
              required
            >
              <option value="">Select Preference</option>
              <option value="Boys">Boys</option>
              <option value="Girls">Girls</option>
              <option value="Any">Any</option>
            </select>

            <label>Furnishing</label>
            <select
              value={formData.furnishing}
              onChange={(e) =>
                setFormData({ ...formData, furnishing: e.target.value })
              }
              required
            >
              <option value="">Select Furnishing</option>
              <option value="Furnished">Furnished</option>
              <option value="Semi-Furnished">Semi-Furnished</option>
              <option value="Unfurnished">Unfurnished</option>
            </select>

            <label>Property Description</label>
            <textarea
              placeholder="Describe your property..."
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              required
            />

            <label>Property Photographs</label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={handleFileChange}
            />
            <p className="form-hint">
              You can upload multiple property photographs. Maximum 5 images.
            </p>

            {previewURLs.length > 0 && (
              <div className="image-preview">
                {previewURLs.map((src, i) => (
                  <img key={src + i} src={src} alt="Property preview" />
                ))}
              </div>
            )}

            <button
              type="submit"
              className="sd-primary-btn"
              disabled={uploading}
            >
              {uploading ? "Uploading Property..." : "Add Property"}
            </button>
          </form>
          </section>
        )}

        {activeTab === "manage-properties" && (
          <section id="manageProperties" className="sd-section">
          <h2>Manage My Properties</h2>
          <p>View and manage your accommodation listings.</p>

          {loading ? (
            <div className="sd-empty">Loading properties...</div>
          ) : properties.length === 0 ? (
            <div className="sd-empty">
              You have not added any properties yet.
            </div>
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

                  {property.imageURLs && property.imageURLs.length > 0 && (
                    <div className="rm-thumb-row">
                      {property.imageURLs.map((url, idx) => (
                        <img
                          key={url + idx}
                          src={url}
                          alt={property.title}
                          className="rm-thumb-sm"
                        />
                      ))}
                    </div>
                  )}

                  <p>
                    Type: {property.type} | City: {property.city} | Rent: ₹
                    {property.rent} | Rooms: {property.rooms}
                  </p>
                  <p>{property.description}</p>

                  <div className="rm-card-btn-row">
                    <button
                      type="button"
                      className="sd-primary-btn"
                      onClick={() => openEditModal(property)}
                    >
                      Edit Property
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

        {activeTab === "enquiries" && (
          <section id="enquiries" className="sd-section">
          <h2>Student Enquiries 📩</h2>
          <p>Check enquiries received from students.</p>

          {enquiries.length === 0 ? (
            <div className="sd-empty">No enquiries received yet.</div>
          ) : (
            <div className="rm-dashboard-list">
              {enquiries.map((enquiry) => (
                <div key={enquiry.id} className="rm-list-card">
                  <div className="rm-card-header-row">
                    <h3>{enquiry.propertyTitle}</h3>
                    <span
                      className={`rm-status-pill rm-status-${(enquiry.status || "pending").toLowerCase()}`}
                    >
                      {enquiry.status || "Pending"}
                    </span>
                  </div>
                  <p>
                    <strong>Student:</strong> {enquiry.studentName} (
                    {enquiry.studentEmail}
                    {enquiry.studentPhone ? ` | ${enquiry.studentPhone}` : ""})
                  </p>
                  <p>
                    <strong>Message:</strong> {enquiry.message}
                  </p>

                  <div className="rm-card-btn-row">
                    <button
                      type="button"
                      className="rm-secondary-btn"
                      onClick={() =>
                        handleEnquiryStatusChange(enquiry.id, "Contacted")
                      }
                    >
                      Mark Contacted
                    </button>
                    <button
                      type="button"
                      className="sd-primary-btn"
                      onClick={() =>
                        handleEnquiryStatusChange(enquiry.id, "Approved")
                      }
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      className="rm-danger-btn"
                      onClick={() =>
                        handleEnquiryStatusChange(enquiry.id, "Rejected")
                      }
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
          </section>
        )}

        {activeTab === "profile" && (
          <section id="ownerProfile" className="sd-section">
          <h2>My Profile</h2>

          <div className="sd-profile-card">
            {editingProfile ? (
              <form onSubmit={handleSaveProfile} className="rm-inline-form">
                <label>Full Name</label>
                <input
                  type="text"
                  value={profileNameInput}
                  onChange={(e) => setProfileNameInput(e.target.value)}
                  required
                />
                <label>Phone</label>
                <input
                  type="tel"
                  pattern="[0-9]{10}"
                  value={profilePhoneInput}
                  onChange={(e) => setProfilePhoneInput(e.target.value)}
                  required
                />
                <div className="rm-card-btn-row">
                  <button type="submit" className="sd-primary-btn">
                    Save Profile
                  </button>
                  <button
                    type="button"
                    className="rm-secondary-btn"
                    onClick={() => setEditingProfile(false)}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <>
                <p>
                  <strong>Full Name:</strong> {userData?.fullName}
                </p>
                <p>
                  <strong>Email:</strong> {userData?.email}
                </p>
                <p>
                  <strong>Phone:</strong> {userData?.phone || "Not provided"}
                </p>
                <p>
                  <strong>Account Type:</strong> Property Owner
                </p>
                <button
                  type="button"
                  className="sd-primary-btn"
                  style={{ marginTop: "15px" }}
                  onClick={() => setEditingProfile(true)}
                >
                  Edit Profile
                </button>
              </>
            )}
          </div>
          </section>
        )}

        <footer className="sd-footer">
          <h3>RentMate.</h3>
          <p>Find Your Space. Make It Your Home.</p>
          <p>© 2026 RentMate. All Rights Reserved.</p>
        </footer>
      </main>

      {editingProperty && (
        <div className="edit-modal">
          <div className="edit-modal-content">
            <div className="edit-modal-header">
              <h2>Edit Property</h2>
              <button
                type="button"
                id="closeEditModal"
                onClick={() => setEditingProperty(null)}
              >
                &times;
              </button>
            </div>

            <form id="editPropertyForm" onSubmit={handleSaveEdit}>
              <label>Property Title</label>
              <input
                type="text"
                value={editingProperty.title}
                onChange={(e) =>
                  setEditingProperty({
                    ...editingProperty,
                    title: e.target.value,
                  })
                }
                required
              />

              <label>Property Type</label>
              <select
                value={editingProperty.type}
                onChange={(e) =>
                  setEditingProperty({
                    ...editingProperty,
                    type: e.target.value,
                  })
                }
                required
              >
                <option value="PG">PG</option>
                <option value="Hostel">Hostel</option>
                <option value="Room">Rental Room</option>
                <option value="Flat">Flat</option>
              </select>

              <label>Status</label>
              <select
                value={editingProperty.status || "Active"}
                onChange={(e) =>
                  setEditingProperty({
                    ...editingProperty,
                    status: e.target.value,
                  })
                }
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>

              <label>City</label>
              <input
                type="text"
                value={editingProperty.city}
                onChange={(e) =>
                  setEditingProperty({
                    ...editingProperty,
                    city: e.target.value,
                  })
                }
                required
              />

              <label>Full Address</label>
              <textarea
                value={editingProperty.address}
                onChange={(e) =>
                  setEditingProperty({
                    ...editingProperty,
                    address: e.target.value,
                  })
                }
                required
              />

              <label>Monthly Rent (₹)</label>
              <input
                type="number"
                min="1"
                value={editingProperty.rent}
                onChange={(e) =>
                  setEditingProperty({
                    ...editingProperty,
                    rent: e.target.value,
                  })
                }
                required
              />

              <label>Available Rooms</label>
              <input
                type="number"
                min="1"
                value={editingProperty.rooms}
                onChange={(e) =>
                  setEditingProperty({
                    ...editingProperty,
                    rooms: e.target.value,
                  })
                }
                required
              />

              <label>Gender Preference</label>
              <select
                value={editingProperty.gender}
                onChange={(e) =>
                  setEditingProperty({
                    ...editingProperty,
                    gender: e.target.value,
                  })
                }
                required
              >
                <option value="Boys">Boys</option>
                <option value="Girls">Girls</option>
                <option value="Any">Any</option>
              </select>

              <label>Furnishing</label>
              <select
                value={editingProperty.furnishing}
                onChange={(e) =>
                  setEditingProperty({
                    ...editingProperty,
                    furnishing: e.target.value,
                  })
                }
                required
              >
                <option value="Furnished">Furnished</option>
                <option value="Semi-Furnished">Semi-Furnished</option>
                <option value="Unfurnished">Unfurnished</option>
              </select>

              <label>Property Description</label>
              <textarea
                value={editingProperty.description}
                onChange={(e) =>
                  setEditingProperty({
                    ...editingProperty,
                    description: e.target.value,
                  })
                }
                required
              />

              <label>Existing Photographs</label>
              <div className="edit-image-preview">
                {(editingProperty.imageURLs || []).map((url, idx) => (
                  <img
                    key={url + idx}
                    src={url}
                    alt="Existing property photograph"
                  />
                ))}
              </div>

              <label>Upload New Photographs</label>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={handleEditFileChange}
              />
              <p className="form-hint">
                Uploading new photographs will replace the existing ones. Leave
                empty to keep existing photographs.
              </p>

              {editPreviewURLs.length > 0 && (
                <div className="edit-image-preview">
                  {editPreviewURLs.map((src, i) => (
                    <img key={src + i} src={src} alt="New preview" />
                  ))}
                </div>
              )}

              <div className="edit-form-buttons">
                <button type="submit" id="saveEditBtn" disabled={savingEdit}>
                  {savingEdit ? "Saving Changes..." : "Save Changes"}
                </button>
                <button
                  type="button"
                  id="cancelEditBtn"
                  onClick={() => setEditingProperty(null)}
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
