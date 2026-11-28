import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../services/firebase";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";

export default function Home() {
  const [properties, setProperties] = useState([]);
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchCity, setSearchCity] = useState("");
  const [searchType, setSearchType] = useState("");
  const [appliedCity, setAppliedCity] = useState("");
  const [appliedType, setAppliedType] = useState("");

  useEffect(() => {
    async function loadHomeData() {
      try {
        const [propSnap, locSnap] = await Promise.all([
          getDocs(collection(db, "properties")),
          getDocs(collection(db, "locations")),
        ]);

        const activeProps = propSnap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter((p) => p.status === "Active");
        setProperties(activeProps);

        const activeLocs = locSnap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter((l) => l.isActive !== false);
        setLocations(activeLocs);
      } catch (error) {
        console.error("Failed to load home data:", error);
      } finally {
        setLoading(false);
      }
    }

    loadHomeData();
  }, []);

  const uniqueCities = Array.from(
    new Set(locations.map((l) => l.city).filter(Boolean))
  );

  function handleSearch(e) {
    e.preventDefault();
    setAppliedCity(searchCity.trim().toLowerCase());
    setAppliedType(searchType);
    const el = document.getElementById("properties");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  }

  function handleReset() {
    setSearchCity("");
    setSearchType("");
    setAppliedCity("");
    setAppliedType("");
  }

  const filteredProperties = properties.filter((property) => {
    const matchesCity =
      !appliedCity ||
      (property.city || "").toLowerCase().includes(appliedCity) ||
      (property.address || "").toLowerCase().includes(appliedCity);
    const matchesType = !appliedType || property.type === appliedType;
    return matchesCity && matchesType;
  });

  return (
    <>
      <Navbar />

      <main>
        <section className="hero">
          <div className="hero-content">
            <p className="subtitle">YOUR NEXT HOME STARTS HERE</p>

            <h1>
              Find Your Perfect <span>Space.</span>
            </h1>

            <p>
              Discover affordable PGs, hostels and rental rooms that match your
              lifestyle and budget.
            </p>

            <form className="search-box" onSubmit={handleSearch}>
              <input
                type="text"
                list="home-city-list"
                placeholder="Enter city or location"
                value={searchCity}
                onChange={(e) => setSearchCity(e.target.value)}
              />
              <datalist id="home-city-list">
                {uniqueCities.map((city) => (
                  <option key={city} value={city} />
                ))}
              </datalist>

              <select
                value={searchType}
                onChange={(e) => setSearchType(e.target.value)}
              >
                <option value="">Property Type</option>
                <option value="PG">PG</option>
                <option value="Hostel">Hostel</option>
                <option value="Room">Rental Room</option>
                <option value="Flat">Flat</option>
              </select>

              <button type="submit">Search</button>
            </form>
          </div>
        </section>

        <section className="features" id="about">
          <h2>Why Choose RentMate?</h2>

          <div className="feature-container">
            <div className="feature-card">
              <h3>Affordable Housing</h3>
              <p>Find accommodation within your budget.</p>
            </div>

            <div className="feature-card">
              <h3>Easy Search</h3>
              <p>Search properties according to your needs.</p>
            </div>

            <div className="feature-card">
              <h3>Trusted Listings</h3>
              <p>Explore verified accommodation listings.</p>
            </div>
          </div>
        </section>

        <section id="properties" className="properties-section">
          <h2>Explore Properties</h2>
          <p>Find a comfortable place to call home.</p>

          {(appliedCity || appliedType) && (
            <div className="rm-filter-bar">
              <span>
                Showing {filteredProperties.length} result(s)
                {appliedCity ? ` for "${appliedCity}"` : ""}
                {appliedType ? ` (${appliedType})` : ""}
              </span>
              <button
                type="button"
                className="rm-secondary-btn"
                onClick={handleReset}
              >
                Clear Filter
              </button>
            </div>
          )}

          {loading ? (
            <div className="sd-empty">Loading properties...</div>
          ) : filteredProperties.length === 0 ? (
            <div className="sd-empty">
              <h3>No Properties Found</h3>
              <p>
                {properties.length === 0
                  ? "No properties have been listed yet. Owners or Admins can add listings from their dashboard."
                  : "Try clearing your search filters to see all available listings."}
              </p>
            </div>
          ) : (
            <div className="rm-property-grid">
              {filteredProperties.map((property) => (
                <div key={property.id} className="rm-property-card">
                  {property.imageURLs && property.imageURLs.length > 0 ? (
                    <img
                      src={property.imageURLs[0]}
                      alt={property.title}
                      className="rm-card-cover"
                    />
                  ) : (
                    <div className="rm-card-placeholder">No Image</div>
                  )}

                  <div className="rm-card-body">
                    <div className="rm-card-badges">
                      <span className="rm-badge">{property.type}</span>
                      <span className="rm-badge rm-badge-light">
                        {property.gender}
                      </span>
                    </div>

                    <h3>{property.title}</h3>
                    <p className="rm-card-city">
                      📍 {property.city} &bull; {property.furnishing}
                    </p>
                    <p className="rm-card-rent">
                      ₹{property.rent} <span>/ month</span>
                    </p>
                    <p className="rm-card-desc">{property.description}</p>

                    <div className="rm-card-actions">
                      <Link
                        to={`/property/${property.id}`}
                        className="sd-primary-btn rm-btn-sm"
                      >
                        View Details
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      <Footer />
    </>
  );
}
