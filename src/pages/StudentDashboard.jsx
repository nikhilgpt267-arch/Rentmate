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
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "../services/firebase";
import { useAuth } from "../context/AuthContext";
import ImageViewerModal from "../components/ImageViewerModal";

export default function StudentDashboard() {
  const { currentUser, userData, logout, refreshUserData } = useAuth();
  const navigate = useNavigate();
  const { tab } = useParams();
  const activeTab = tab || "overview";

  const [allProperties, setAllProperties] = useState([]);
  const [locations, setLocations] = useState([]);
  const [favouriteIDs, setFavouriteIDs] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusMessage, setStatusMessage] = useState("");

  // Search filters
  const [searchLocation, setSearchLocation] = useState("");
  const [propertyType, setPropertyType] = useState("");
  const [budget, setBudget] = useState("");
  const [appliedFilters, setAppliedFilters] = useState({
    location: "",
    type: "",
    budget: "",
  });

  // Image viewer state
  const [viewerImages, setViewerImages] = useState([]);
  const [viewerIndex, setViewerIndex] = useState(0);

  // Enquiry modal state
  const [enquiryTarget, setEnquiryTarget] = useState(null);
  const [enquiryMessage, setEnquiryMessage] = useState("");
  const [sendingEnquiry, setSendingEnquiry] = useState(false);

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

  async function loadDashboardData() {
    if (!currentUser) return;
    try {
      const [propSnap, locSnap, favSnap, enqSnap] = await Promise.all([
        getDocs(collection(db, "properties")),
        getDocs(collection(db, "locations")),
        getDocs(collection(db, "users", currentUser.uid, "favourites")),
        getDocs(
          query(
            collection(db, "enquiries"),
            where("studentID", "==", currentUser.uid)
          )
        ),
      ]);

      setAllProperties(
        propSnap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter((p) => p.status === "Active")
      );
      setLocations(
        locSnap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter((l) => l.isActive !== false)
      );
      setFavouriteIDs(favSnap.docs.map((d) => d.id));
      setEnquiries(enqSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
    } catch (error) {
      console.error("Student Dashboard Load Error:", error);
      setStatusMessage("Unable to load dashboard data.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboardData();
  }, [currentUser]);

  async function handleToggleFavourite(property) {
    try {
      const favRef = doc(
        db,
        "users",
        currentUser.uid,
        "favourites",
        property.id
      );

      if (favouriteIDs.includes(property.id)) {
        await deleteDoc(favRef);
        setFavouriteIDs((prev) => prev.filter((id) => id !== property.id));
        setStatusMessage("Property removed from favourites!");
      } else {
        await setDoc(favRef, {
          propertyID: property.id,
          createdAt: serverTimestamp(),
        });
        setFavouriteIDs((prev) => [...prev, property.id]);
        setStatusMessage("Property added to favourites!");
      }
    } catch (error) {
      setStatusMessage("Unable to update favourites: " + error.message);
    }
  }

  async function handleSendEnquiry(e) {
    e.preventDefault();
    if (!enquiryTarget || !enquiryMessage.trim()) return;
    setSendingEnquiry(true);

    try {
      const newEnquiry = {
        propertyID: enquiryTarget.id,
        propertyTitle: enquiryTarget.title,
        ownerID: enquiryTarget.ownerID,
        studentID: currentUser.uid,
        studentName: userData.fullName,
        studentEmail: userData.email,
        studentPhone: userData.phone || "",
        message: enquiryMessage.trim(),
        status: "Pending",
        createdAt: serverTimestamp(),
      };

      const docRef = await addDoc(collection(db, "enquiries"), newEnquiry);
      setEnquiries((prev) => [{ id: docRef.id, ...newEnquiry }, ...prev]);
      setEnquiryTarget(null);
      setEnquiryMessage("");
      setStatusMessage("Your enquiry has been sent successfully!");
    } catch (error) {
      setStatusMessage("Unable to send enquiry: " + error.message);
    } finally {
      setSendingEnquiry(false);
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

  function handleSearch(e) {
    e.preventDefault();
    setAppliedFilters({
      location: searchLocation.trim().toLowerCase(),
      type: propertyType,
      budget,
    });
  }

  const uniqueCities = Array.from(
    new Set(locations.map((l) => l.city).filter(Boolean))
  );

  const filteredProperties = allProperties.filter((property) => {
    const matchesLocation =
      !appliedFilters.location ||
      (property.city || "").toLowerCase().includes(appliedFilters.location) ||
      (property.address || "").toLowerCase().includes(appliedFilters.location);

    const matchesType =
      !appliedFilters.type || property.type === appliedFilters.type;

    const maxBudget = Number(appliedFilters.budget);
    const matchesBudget =
      !maxBudget || Number(property.rent) <= maxBudget;

    return matchesLocation && matchesType && matchesBudget;
  });

  const favouriteProperties = allProperties.filter((p) =>
    favouriteIDs.includes(p.id)
  );

  return (
    <div className="sd-body">
      <aside className="sd-sidebar">
        <h2 className="sd-logo">
          RentMate<span>.</span>
        </h2>

        <p className="sd-menu-title">MENU</p>

        <nav className="sd-navigation">
          <Link
            to="/student-dashboard"
            className={activeTab === "overview" ? "active" : ""}
          >
            🏠 Dashboard
          </Link>
          <Link
            to="/student-dashboard/properties"
            className={activeTab === "properties" ? "active" : ""}
          >
            🏢 Explore Properties
          </Link>
          <Link
            to="/student-dashboard/favourites"
            className={activeTab === "favourites" ? "active" : ""}
          >
            ❤️ My Favourites
          </Link>
          <Link
            to="/student-dashboard/enquiries"
            className={activeTab === "enquiries" ? "active" : ""}
          >
            📩 My Enquiries
          </Link>
          <Link
            to="/student-dashboard/profile"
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
            <h3>Student Dashboard</h3>
            <p>Find your perfect space with RentMate.</p>
          </div>

          <div className="sd-user">
            <div className="sd-avatar">
              {(userData?.fullName || "S").charAt(0).toUpperCase()}
            </div>
            <span>{userData?.fullName || "Student"}</span>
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
                <p className="sd-orange">WELCOME TO RENTMATE</p>
                <h1>Hello, {userData?.fullName || "Student"}!</h1>
                <p>Ready to find a place that feels like home?</p>
              </div>

              <Link to="/student-dashboard/properties" className="sd-primary-btn">
                Explore Properties
              </Link>
            </div>

            <div className="sd-stats">
              <div className="sd-stat-card">
                <span>🏢</span>
                <h2>{allProperties.length}</h2>
                <p>Available Properties</p>
              </div>

              <div className="sd-stat-card">
                <span>❤️</span>
                <h2>{favouriteIDs.length}</h2>
                <p>My Favourites</p>
              </div>

              <div className="sd-stat-card">
                <span>📩</span>
                <h2>{enquiries.length}</h2>
                <p>My Enquiries</p>
              </div>
            </div>
          </section>
        )}

        {activeTab === "properties" && (
          <section id="properties" className="sd-section">
          <div className="sd-section-heading">
            <div>
              <h2>Explore Properties</h2>
              <p>Find accommodation according to your needs.</p>
            </div>
          </div>

          <form className="sd-search-box" onSubmit={handleSearch}>
            <input
              type="text"
              list="student-city-list"
              placeholder="Enter city or location"
              value={searchLocation}
              onChange={(e) => setSearchLocation(e.target.value)}
            />
            <datalist id="student-city-list">
              {uniqueCities.map((city) => (
                <option key={city} value={city} />
              ))}
            </datalist>

            <select
              value={propertyType}
              onChange={(e) => setPropertyType(e.target.value)}
            >
              <option value="">All Property Types</option>
              <option value="PG">PG</option>
              <option value="Hostel">Hostel</option>
              <option value="Room">Rental Room</option>
              <option value="Flat">Flat</option>
            </select>

            <select value={budget} onChange={(e) => setBudget(e.target.value)}>
              <option value="">Any Budget</option>
              <option value="5000">Below ₹5,000</option>
              <option value="10000">Below ₹10,000</option>
              <option value="15000">Below ₹15,000</option>
              <option value="20000">Below ₹20,000</option>
            </select>

            <button type="submit" className="sd-primary-btn">
              Search
            </button>
          </form>

          {loading ? (
            <div className="sd-empty">Loading properties...</div>
          ) : filteredProperties.length === 0 ? (
            <div className="sd-empty">
              <h3>No Properties Available Yet</h3>
              <p>New accommodation listings will appear here.</p>
            </div>
          ) : (
            <div className="rm-dashboard-list">
              {filteredProperties.map((property) => (
                <div key={property.id} className="rm-list-card">
                  <h3>{property.title}</h3>

                  {property.imageURLs && property.imageURLs.length > 0 && (
                    <div className="rm-thumb-row">
                      {property.imageURLs.map((url, idx) => (
                        <img
                          key={url + idx}
                          src={url}
                          alt={property.title}
                          className="property-thumbnail rm-thumb"
                          onClick={() => {
                            setViewerImages(property.imageURLs);
                            setViewerIndex(idx);
                          }}
                        />
                      ))}
                    </div>
                  )}

                  <p>
                    <strong>Type:</strong> {property.type} |{" "}
                    <strong>City:</strong> {property.city} |{" "}
                    <strong>Monthly Rent:</strong> ₹{property.rent} |{" "}
                    <strong>Available Rooms:</strong> {property.rooms}
                  </p>
                  <p>
                    <strong>Gender Preference:</strong> {property.gender} |{" "}
                    <strong>Furnishing:</strong> {property.furnishing}
                  </p>
                  <p>
                    <strong>Address:</strong> {property.address}
                  </p>
                  <p>
                    <strong>Description:</strong> {property.description}
                  </p>

                  <div className="rm-card-btn-row">
                    <button
                      type="button"
                      className="sd-primary-btn"
                      onClick={() => handleToggleFavourite(property)}
                    >
                      {favouriteIDs.includes(property.id)
                        ? "❤️ Remove Favourite"
                        : "🤍 Add to Favourites"}
                    </button>

                    <button
                      type="button"
                      className="rm-accent-btn"
                      onClick={() => setEnquiryTarget(property)}
                    >
                      📩 Enquire Now
                    </button>

                    <Link
                      to={`/property/${property.id}`}
                      className="rm-secondary-btn"
                    >
                      View Page
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
          </section>
        )}

        {activeTab === "favourites" && (
          <section id="favourites" className="sd-section">
          <h2>My Favourites ❤️</h2>
          <p>Properties you save will appear here.</p>

          {favouriteProperties.length === 0 ? (
            <div className="sd-empty">No favourite properties yet.</div>
          ) : (
            <div className="rm-dashboard-list">
              {favouriteProperties.map((property) => (
                <div key={property.id} className="rm-list-card">
                  <h3>{property.title}</h3>
                  <p>
                    {property.city} | ₹{property.rent}/month | {property.type}
                  </p>
                  {property.imageURLs?.[0] && (
                    <img
                      src={property.imageURLs[0]}
                      alt={property.title}
                      className="rm-thumb"
                      style={{ marginTop: "10px" }}
                    />
                  )}
                  <div className="rm-card-btn-row">
                    <button
                      type="button"
                      className="sd-primary-btn"
                      onClick={() => handleToggleFavourite(property)}
                    >
                      ❤️ Remove Favourite
                    </button>
                    <Link
                      to={`/property/${property.id}`}
                      className="rm-secondary-btn"
                    >
                      View Details
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
          </section>
        )}

        {activeTab === "enquiries" && (
          <section id="enquiries" className="sd-section">
          <h2>My Enquiries 📩</h2>
          <p>Track your property enquiries here.</p>

          {enquiries.length === 0 ? (
            <div className="sd-empty">
              You haven't made any enquiries yet.
            </div>
          ) : (
            <div className="rm-dashboard-list">
              {enquiries.map((enquiry) => (
                <div key={enquiry.id} className="rm-list-card">
                  <h3>{enquiry.propertyTitle}</h3>
                  <p>
                    <strong>Message:</strong> {enquiry.message}
                  </p>
                  <p>
                    <strong>Status:</strong>{" "}
                    <span className={`rm-status-pill rm-status-${(enquiry.status || "pending").toLowerCase()}`}>
                      {enquiry.status || "Pending"}
                    </span>
                  </p>
                </div>
              ))}
            </div>
          )}
          </section>
        )}

        {activeTab === "profile" && (
          <section id="profile" className="sd-section">
          <h2>My Profile 👤</h2>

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
                  <strong>Account Type:</strong> Student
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

      {enquiryTarget && (
        <div className="enquiry-modal">
          <div className="enquiry-modal-content">
            <h2>Send Property Enquiry 📩</h2>
            <form onSubmit={handleSendEnquiry}>
              <label>Property</label>
              <input type="text" value={enquiryTarget.title} readOnly />

              <label>Your Message</label>
              <textarea
                placeholder="I am interested in this property. Please contact me."
                maxLength={1000}
                value={enquiryMessage}
                onChange={(e) => setEnquiryMessage(e.target.value)}
                required
              />

              <div className="enquiry-buttons">
                <button
                  type="submit"
                  id="sendEnquiryBtn"
                  disabled={sendingEnquiry}
                >
                  {sendingEnquiry ? "Sending..." : "Send Enquiry"}
                </button>
                <button
                  type="button"
                  id="cancelEnquiryBtn"
                  onClick={() => setEnquiryTarget(null)}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ImageViewerModal
        images={viewerImages}
        currentIndex={viewerIndex}
        onClose={() => setViewerImages([])}
        onPrev={() =>
          setViewerIndex(
            (prev) => (prev - 1 + viewerImages.length) % viewerImages.length
          )
        }
        onNext={() =>
          setViewerIndex((prev) => (prev + 1) % viewerImages.length)
        }
      />
    </div>
  );
}
