import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { signInWithEmailAndPassword, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "../services/firebase";
import { useAuth } from "../context/AuthContext";
import { getDashboardPath } from "../components/ProtectedRoute";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const navigate = useNavigate();
  const { currentUser, userData } = useAuth();

  useEffect(() => {
    if (currentUser && userData?.role) {
      navigate(getDashboardPath(userData.role), { replace: true });
    }
  }, [currentUser, userData, navigate]);

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMsg("");
    setSubmitting(true);

    try {
      const userCredential = await signInWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );
      const user = userCredential.user;

      const userRef = doc(db, "users", user.uid);
      const userSnapshot = await getDoc(userRef);

      if (!userSnapshot.exists()) {
        await signOut(auth);
        setErrorMsg("User profile not found. Please contact support.");
        return;
      }

      const profile = userSnapshot.data();
      if (!["student", "owner", "admin"].includes(profile.role)) {
        await signOut(auth);
        setErrorMsg("Invalid account type!");
        return;
      }

      navigate(getDashboardPath(profile.role), { replace: true });
    } catch (error) {
      console.error("Login Error:", error);
      if (
        error.code === "auth/invalid-credential" ||
        error.code === "auth/wrong-password" ||
        error.code === "auth/user-not-found"
      ) {
        setErrorMsg("Incorrect email or password!");
      } else if (error.code === "auth/too-many-requests") {
        setErrorMsg("Too many attempts. Please try again later.");
      } else {
        setErrorMsg("Login failed: " + error.message);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="auth-container auth-container-full">
      <div className="auth-box">
        <Link to="/" className="rm-auth-back">
          ← Back to Home
        </Link>

        <h1>Welcome Back!</h1>
          <p>Login to your RentMate account.</p>

          {errorMsg && <div className="rm-alert rm-alert-error">{errorMsg}</div>}

          <form onSubmit={handleSubmit}>
            <label htmlFor="email">Email Address</label>
            <input
              type="email"
              id="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <label htmlFor="password">Password</label>
            <input
              type="password"
              id="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <button type="submit" disabled={submitting}>
              {submitting ? "Logging in..." : "Login"}
            </button>
          </form>

          <p className="auth-link">
            Don't have an account? <Link to="/register">Register Here</Link>
          </p>
        </div>
      </section>
  );
}
