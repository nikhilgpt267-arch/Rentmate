import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { db } from "../services/firebase";
import { useAuth } from "../context/AuthContext";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import ImageViewerModal from "../components/ImageViewerModal";

export default function PropertyDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { currentUser, userData } = useAuth();

  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isFav, setIsFav] = useState(false);

  const [viewerImages, setViewerImages] = useState([]);
  const [viewerIndex, setViewerIndex] = useState(0);

  const [showEnquiry, setShowEnquiry] = useState(false);
  const [enquiryMessage, setEnquiryMessage] = useState("");
  const [sendingEnquiry, setSendingEnquiry] = useState(false);
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    async function loadProperty() {
      try {
        const snap = await getDoc(doc(db, "properties", id));
        if (snap.exists()) {
          setProperty({ id: snap.id, ...snap.data() });
        }
      } catch (error) {
        console.error("Failed to load property:", error);
      } finally {
        setLoading(false);
      }
    }
    loadProperty();
  }, [id]);

  useEffect(() => {
    async function checkFav() {
      if (!currentUser || userData?.role !== "student") return;
      try {
        const favSnap = await getDoc(
          doc(db, "users", currentUser.uid, "favourites", id)
        );
        setIsFav(favSnap.exists());
      } catch (error) {
        console.error("Check favourite error:", error);
      }
    }
    checkFav();
  }, [currentUser, userData, id]);

  async function handleToggleFavourite() {
    if (!currentUser || userData?.role !== "student") {
      navigate("/login");
      return;
    }

    const favRef = doc(db, "users", currentUser.uid, "favourites", id);
    try {
      if (isFav) {
        await deleteDoc(favRef);
        setIsFav(false);
        setFeedback("Removed from favourites.");
      } else {
        await setDoc(favRef, {
          propertyID: id,
          createdAt: serverTimestamp(),
        });
        setIsFav(true);
        setFeedback("Added to favourites!");
      }
    } catch (error) {
      setFeedback("Unable to update favourites: " + error.message);
    }
  }

  async function handleSendEnquiry(e) {
    e.preventDefault();
    if (!currentUser || userData?.role !== "student") {
      navigate("/login");
      return;
    }

    if (!enquiryMessage.trim()) return;
    setSendingEnquiry(true);

    try {
      await addDoc(collection(db, "enquiries"), {
        propertyID: property.id,
        propertyTitle: property.title,
        ownerID: property.ownerID,
        studentID: currentUser.uid,
        studentName: userData.fullName,
        studentEmail: userData.email,
        studentPhone: userData.phone || "",
        message: enquiryMessage.trim(),
        status: "Pending",
        createdAt: serverTimestamp(),
      });

      setShowEnquiry(false);
      setEnquiryMessage("");
      setFeedback("Your enquiry has been sent to the property owner!");
    } catch (error) {
      setFeedback("Unable to send enquiry: " + error.message);
    } finally {
      setSendingEnquiry(false);
    }
  }

  return (
    <>
      <Navbar />

      <main className="rm-details-page">
        <div className="rm-details-container">
          <Link to="/" className="rm-back-link">
            ← Back to Properties
          </Link>

          {loading ? (
            <div className="sd-empty">Loading property details...</div>
          ) : !property ? (
            <div className="sd-empty">
              <h3>Property Not Found</h3>
              <p>This listing may have been removed.</p>
            </div>
          ) : (
            <div className="rm-details-card">
              <div className="rm-card-badges">
                <span className="rm-badge">{property.type}</span>
                <span className="rm-badge rm-badge-light">
                  {property.gender}
                </span>
                <span className="rm-badge rm-badge-light">
                  {property.furnishing}
                </span>
              </div>

              <h1>{property.title}</h1>
              <p className="rm-card-city">
                📍 {property.address}, {property.city}
              </p>

              {feedback && (
                <div className="rm-alert rm-alert-success">{feedback}</div>
              )}

              {property.imageURLs && property.imageURLs.length > 0 && (
                <div className="rm-details-gallery">
                  {property.imageURLs.map((url, index) => (
                    <img
                      key={url + index}
                      src={url}
                      alt={`${property.title} ${index + 1}`}
                      className="property-thumbnail"
                      onClick={() => {
                        setViewerImages(property.imageURLs);
                        setViewerIndex(index);
                      }}
                    />
                  ))}
                </div>
              )}

              <div className="rm-details-meta">
                <div>
                  <strong>Monthly Rent</strong>
                  <span>₹{property.rent}</span>
                </div>
                <div>
                  <strong>Available Rooms</strong>
                  <span>{property.rooms}</span>
                </div>
                <div>
                  <strong>Gender Preference</strong>
                  <span>{property.gender}</span>
                </div>
                <div>
                  <strong>Furnishing</strong>
                  <span>{property.furnishing}</span>
                </div>
              </div>

              <div className="rm-details-desc">
                <h3>About this property</h3>
                <p>{property.description}</p>
              </div>

              <div className="rm-details-actions">
                {userData?.role === "student" ? (
                  <>
                    <button
                      type="button"
                      className="sd-primary-btn"
                      onClick={handleToggleFavourite}
                    >
                      {isFav ? "❤️ Remove Favourite" : "🤍 Add to Favourites"}
                    </button>
                    <button
                      type="button"
                      className="rm-accent-btn"
                      onClick={() => setShowEnquiry(true)}
                    >
                      📩 Enquire Now
                    </button>
                  </>
                ) : !currentUser ? (
                  <Link to="/login" className="sd-primary-btn">
                    Login as Student to Enquire
                  </Link>
                ) : null}
              </div>
            </div>
          )}
        </div>
      </main>

      {showEnquiry && property && (
        <div className="enquiry-modal">
          <div className="enquiry-modal-content">
            <h2>Send Property Enquiry 📩</h2>
            <form onSubmit={handleSendEnquiry}>
              <label>Property</label>
              <input type="text" value={property.title} readOnly />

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
                  onClick={() => setShowEnquiry(false)}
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

      <Footer />
    </>
  );
}
