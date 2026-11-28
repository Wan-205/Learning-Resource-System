import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

const AUTH_URL = "http://localhost:5000/api/auth";

function PasswordToggle({ visible, onClick }) {
  return (
    <button
      type="button"
      className="btn btn-outline-secondary"
      onClick={onClick}
      aria-label={visible ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
      aria-pressed={visible}
    >
      {visible ? (
        <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 3l18 18" />
          <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
          <path d="M9.9 5.2A10.7 10.7 0 0 1 12 5c5.5 0 9 7 9 7a15.7 15.7 0 0 1-3.1 3.8" />
          <path d="M6.2 6.2C3.9 7.7 3 12 3 12s3.5 7 9 7a10.5 10.5 0 0 0 4-.8" />
        </svg>
      ) : (
        <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      )}
    </button>
  );
}

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    try {
      const response = await fetch(`${AUTH_URL}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Đăng nhập thất bại.");

      localStorage.setItem("auth", JSON.stringify(result));
      window.dispatchEvent(new Event("auth-change"));
      navigate("/dashboard");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="container-fluid min-vh-100 d-flex align-items-center py-5" style={{ backgroundColor: "#f5f7fa" }}>
      <div className="row g-0 mx-auto overflow-hidden rounded-4 shadow bg-white" style={{ width: "min(100%, 960px)" }}>
        <section
          className="col-lg-5 d-none d-lg-flex flex-column justify-content-between p-5 text-white"
          style={{
            minHeight: 570,
            background: "linear-gradient(145deg, #790000 0%, #a50000 55%, #c62121 100%)",
          }}
        >
          <Link to="/" className="d-flex align-items-center gap-3 text-white text-decoration-none">
            <img src="/Logo_PTIT_University.png" alt="Logo PTIT" style={{ width: 52, height: 52, objectFit: "contain", borderRadius: "50%", backgroundColor: "#fff", padding: 3 }} />
            <span>
              <strong className="d-block" style={{ letterSpacing: ".7px" }}>HỌC LIỆU PTIT</strong>
              <small style={{ opacity: 0.8 }}>Học viện Công nghệ Bưu chính Viễn thông</small>
            </span>
          </Link>

          <div className="py-5">
            <div className="text-uppercase fw-semibold mb-3" style={{ letterSpacing: 1.5, fontSize: 12, opacity: 0.8 }}>Chào mừng trở lại</div>
            <h1 className="fw-bold mb-3" style={{ fontSize: 38, lineHeight: 1.2 }}>Tri thức trong tầm tay.</h1>
            <p className="mb-0" style={{ maxWidth: 330, lineHeight: 1.8, opacity: 0.82 }}>
              Đăng nhập để tiếp tục khám phá và chia sẻ học liệu cùng cộng đồng PTIT.
            </p>
          </div>

          <small style={{ opacity: 0.7 }}>© 2026 Học liệu PTIT</small>
        </section>

        <section className="col-12 col-lg-7 d-flex align-items-center justify-content-center p-4 p-md-5">
          <div className="w-100" style={{ maxWidth: 390 }}>
            <Link to="/" className="d-inline-flex d-lg-none align-items-center gap-2 mb-4 text-decoration-none" style={{ color: "#8f0000" }}>
              <img src="/Logo_PTIT_University.png" alt="Logo PTIT" style={{ width: 40, height: 40, objectFit: "contain" }} />
              <strong>HỌC LIỆU PTIT</strong>
            </Link>

            <div className="mb-4">
              <span className="badge rounded-pill mb-3 px-3 py-2" style={{ color: "#a50000", backgroundColor: "#fff0f0" }}>TÀI KHOẢN PTIT</span>
              <h2 className="fw-bold mb-2" style={{ color: "#202b3c" }}>Đăng nhập</h2>
              <p className="text-secondary mb-0">Nhập thông tin tài khoản của bạn để tiếp tục.</p>
            </div>

            {message && (
              <div className="alert alert-warning py-2" role="status" style={{ fontSize: 13 }}>
                {message}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="mb-3">
                <label htmlFor="login-email" className="form-label fw-semibold">Email hoặc mã sinh viên</label>
                <input
                  id="login-email"
                  className="form-control form-control-lg"
                  type="text"
                  autoComplete="username"
                  placeholder="Nhập email hoặc mã sinh viên"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </div>

              <div className="mb-3">
                <label htmlFor="login-password" className="form-label fw-semibold">Mật khẩu</label>
                <div className="input-group input-group-lg">
                  <input
                    id="login-password"
                    className="form-control"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Nhập mật khẩu"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    required
                  />
                  <PasswordToggle
                    visible={showPassword}
                    onClick={() => setShowPassword((visible) => !visible)}
                  />
                </div>
              </div>

              <div className="d-flex align-items-center justify-content-between mb-4">
                <div className="form-check">
                  <input id="remember-me" className="form-check-input" type="checkbox" />
                  <label htmlFor="remember-me" className="form-check-label text-secondary small">Ghi nhớ đăng nhập</label>
                </div>
                <span className="small text-secondary">Quên mật khẩu?</span>
              </div>

              <button type="submit" className="btn btn-lg w-100 text-white fw-semibold" style={{ backgroundColor: "#a50000" }} disabled={loading}>
                {loading ? "Đang đăng nhập..." : "Đăng nhập"}
              </button>
            </form>

            <div className="text-center mt-4">
              <Link to="/" className="small text-decoration-none" style={{ color: "#a50000" }}>← Quay lại trang chủ</Link>
            </div>

          </div>
        </section>
      </div>
    </main>
  );
}
