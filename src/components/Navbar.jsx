import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getDashboardPath } from "./ProtectedRoute";

export default function Navbar() {
  const { currentUser, userData, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    try {
      await logout();
      navigate("/login");
    } catch (error) {
      console.error("Logout failed:", error);
    }
  }

  return (
    <header>
      <nav className="navbar">
        <Link to="/" className="logo-link">
          <h2 className="logo">
            RentMate<span>.</span>
          </h2>
        </Link>

        <ul className="nav-links">
          <li>
            <Link to="/">Home</Link>
          </li>
          <li>
            <a href="/#about">About</a>
          </li>
          <li>
            <a href="/#properties">Properties</a>
          </li>
          <li>
            <a href="/#contact">Contact</a>
          </li>
        </ul>

        <div className="nav-buttons">
          {currentUser && userData ? (
            <>
              <Link
                to={getDashboardPath(userData.role)}
                className="register-btn"
              >
                Dashboard
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="login-btn nav-logout-btn"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="login-btn">
                Login
              </Link>
              <Link to="/register" className="register-btn">
                Register
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
