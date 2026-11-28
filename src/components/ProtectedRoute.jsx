import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function getDashboardPath(role) {
  if (role === "owner") return "/owner-dashboard";
  if (role === "admin") return "/admin-dashboard";
  return "/student-dashboard";
}

export default function ProtectedRoute({ allowedRole, children }) {
  const { currentUser, userData, loading } = useAuth();

  if (loading) {
    return (
      <div className="rm-loading-screen">
        <p>Loading RentMate...</p>
      </div>
    );
  }

  if (!currentUser || !userData) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRole && userData.role !== allowedRole) {
    return <Navigate to={getDashboardPath(userData.role)} replace />;
  }

  return children;
}
