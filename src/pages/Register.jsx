import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "../services/firebase";
import Navbar from "../components/Navbar";

export default function Register() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const navigate = useNavigate();

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (password !== confirmPassword) {
      setErrorMsg("Passwords do not match!");
      return;
    }

    if (!["student", "owner", "admin"].includes(role)) {
      setErrorMsg("Please select a valid account type!");
      return;
    }

    if (!agreed) {
      setErrorMsg("Please agree to the Terms and Conditions.");
      return;
    }

    setSubmitting(true);

    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );
      const user = userCredential.user;

      await setDoc(doc(db, "users", user.uid), {
        uid: user.uid,
        fullName: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        role,
        createdAt: serverTimestamp(),
      });

      setSuccessMsg("Registration successful! Redirecting to login...");
      setTimeout(() => {
        navigate("/login");
      }, 1000);
    } catch (error) {
      console.error("Registration Error:", error);
      if (error.code === "auth/email-already-in-use") {
        setErrorMsg("This email is already registered!");
      } else if (error.code === "auth/weak-password") {
        setErrorMsg("Password must contain at least 6 characters!");
      } else {
        setErrorMsg("Registration failed: " + error.message);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <Navbar />

      <section className="auth-container">
        <div className="auth-box">
          <h1>Create Account</h1>
          <p>Join RentMate and find your perfect space.</p>

          {errorMsg && <div className="rm-alert rm-alert-error">{errorMsg}</div>}
          {successMsg && (
            <div className="rm-alert rm-alert-success">{successMsg}</div>
          )}

          <form onSubmit={handleSubmit}>
            <label htmlFor="name">Full Name</label>
            <input
              type="text"
              id="name"
              placeholder="Enter your full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />

            <label htmlFor="email">Email Address</label>
            <input
              type="email"
              id="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <label htmlFor="phone">Phone Number</label>
            <input
              type="tel"
              id="phone"
              placeholder="Enter 10-digit phone number"
              pattern="[0-9]{10}"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />

            <label htmlFor="userRole">Register As</label>
            <select
              id="userRole"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              required
            >
              <option value="">Select Account Type</option>
              <option value="student">Student / Tenant</option>
              <option value="owner">Property Owner</option>
              <option value="admin">Admin</option>
            </select>

            <label htmlFor="password">Password</label>
            <input
              type="password"
              id="password"
              placeholder="Create a password"
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <label htmlFor="confirmPassword">Confirm Password</label>
            <input
              type="password"
              id="confirmPassword"
              placeholder="Confirm your password"
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />

            <div className="terms">
              <input
                type="checkbox"
                id="terms"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                required
              />
              <label htmlFor="terms">
                I agree to the Terms and Conditions.
              </label>
            </div>

            <button type="submit" disabled={submitting}>
              {submitting ? "Creating Account..." : "Create Account"}
            </button>
          </form>

          <p className="auth-link">
            Already have an account? <Link to="/login">Login Here</Link>
          </p>
        </div>
      </section>
    </>
  );
}
