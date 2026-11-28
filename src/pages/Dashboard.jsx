import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Admin from "./Admin";
import Materials from "./Materials";

const AUTH_URL = "http://localhost:5000/api/auth";

export default function Dashboard() {
  const navigate = useNavigate();
  const [auth, setAuth] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("auth") || "null");
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!auth?.token) {
      navigate("/login", { replace: true });
      return;
    }

    fetch(`${AUTH_URL}/me`, {
      headers: { Authorization: `Bearer ${auth.token}` },
    })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || "Phiên đăng nhập không hợp lệ.");
        const nextAuth = { ...auth, user: result.user };
        setAuth(nextAuth);
        localStorage.setItem("auth", JSON.stringify(nextAuth));
      })
      .catch((requestError) => {
        setError(requestError.message);
        localStorage.removeItem("auth");
        window.dispatchEvent(new Event("auth-change"));
      })
      .finally(() => setLoading(false));
  }, [auth?.token, navigate]);

  if (loading) {
    return <div className="container py-5 text-center text-secondary">Đang xác thực tài khoản...</div>;
  }

  if (error) {
    return (
      <div className="container py-5">
        <div className="alert alert-danger">{error}</div>
        <Link className="btn btn-danger" to="/login">Đăng nhập lại</Link>
      </div>
    );
  }

  if (auth?.user?.role === "admin") {
    return <Admin />;
  }

  return <Materials />;
}
