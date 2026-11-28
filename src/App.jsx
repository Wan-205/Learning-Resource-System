import React, { useEffect, useState } from "react";
import { Link, Routes, Route, useLocation, useNavigate, Navigate } from "react-router-dom";
import Navbar from "./components/Navbar";
import Subjects from "./pages/Subjects";
import Materials from "./pages/Materials";
import About from "./pages/About";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";

async function downloadMaterial(material) {
  let token = "";
  try {
    token = JSON.parse(localStorage.getItem("auth") || "null")?.token || "";
  } catch {
    token = "";
  }
  if (!token) {
    window.location.assign("/login");
    return;
  }

  const response = await fetch(`http://localhost:5000${material.url}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (response.status === 401) {
    localStorage.removeItem("auth");
    window.dispatchEvent(new Event("auth-change"));
    window.location.assign("/login");
    return;
  }
  if (!response.ok) throw new Error("Không thể tải tài liệu.");

  const objectUrl = URL.createObjectURL(await response.blob());
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = material.originalName || `${material.title || "hoc-lieu"}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

function Home() {
  const [materials, setMaterials] = useState([]);
  const [materialsLoading, setMaterialsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const navigate = useNavigate();

  function handleSearch(event) {
    event.preventDefault();
    const query = searchTerm.trim();
    navigate(query ? `/materials?q=${encodeURIComponent(query)}` : "/materials");
  }

  useEffect(() => {
    fetch("http://localhost:5000/api/materials")
      .then((response) => {
        if (!response.ok) throw new Error("Không thể tải danh sách học liệu.");
        return response.json();
      })
      .then(setMaterials)
      .catch(() => setMaterials([]))
      .finally(() => setMaterialsLoading(false));
  }, []);

  const featuredMaterials = materials.slice(0, 3);

  return (
    <div>
      {/* HERO */}
      <section
        style={{
          minHeight: "560px",
          backgroundImage: `
            linear-gradient(
              90deg,
              rgba(170, 0, 0, 0.98) 0%,
              rgba(175, 0, 0, 0.94) 20%,
              rgba(180, 0, 0, 0.72) 34%,
              rgba(180, 0, 0, 0.35) 47%,
              rgba(180, 0, 0, 0.08) 60%,
              rgba(0, 0, 0, 0) 72%
            ),
            url("/ptit.webp")
          `,
          backgroundSize: "cover",
          backgroundPosition: "center center",
          display: "flex",
          alignItems: "center",
        }}
      >
        <div className="container">
          <div className="row">
            <div className="col-lg-8 text-white">
              <div
                className="fw-semibold mb-3"
                style={{
                  fontSize: "15px",
                  letterSpacing: "1px",
                }}
              >
                HỌC VIỆN CÔNG NGHỆ
              </div>

              {/* TÊN HỌC VIỆN */}
              <div
                style={{
                  fontWeight: "800",
                  fontSize: "clamp(32px, 5vw, 58px)",
                  lineHeight: "1.08",
                  letterSpacing: "0.5px",
                  width: "700px",
                  maxWidth: "100%",
                }}
              >
                <div
                  style={{
                    height: "63px",
                    display: "flex",
                    alignItems: "center",
                  }}
                >
                  <span
                    style={{
                      display: "inline-block",
                      transform: "scaleX(1.24)",
                      transformOrigin: "left center",
                      whiteSpace: "nowrap",
                    }}
                  >
                    BƯU CHÍNH
                  </span>
                </div>

                <div
                  style={{
                    height: "63px",
                    display: "flex",
                    alignItems: "center",
                  }}
                >
                  <span
                    style={{
                      display: "inline-block",
                      transform: "scaleX(0.99)",
                      transformOrigin: "left center",
                      whiteSpace: "nowrap",
                    }}
                  >
                    VIỄN THÔNG
                  </span>
                </div>
              </div>

              <div
                className="fw-bold mt-4"
                style={{
                  fontSize: "28px",
                }}
              >
                HỌC LIỆU PTIT
              </div>

              <p
                className="mt-3 mb-4"
                style={{
                  maxWidth: "540px",
                  fontSize: "17px",
                  lineHeight: "1.7",
                  opacity: 0.9,
                }}
              >
                Hệ thống lưu trữ và phân phối học liệu
                dành cho sinh viên Học viện Công nghệ
                Bưu chính Viễn thông.
              </p>

              <form className="d-flex gap-2 flex-wrap" role="search" onSubmit={handleSearch}>
                <label className="visually-hidden" htmlFor="home-material-search">
                  Tìm theo tên tài liệu, mã môn hoặc môn học
                </label>
                <input
                  id="home-material-search"
                  className="form-control form-control-lg flex-grow-1"
                  type="search"
                  placeholder="Tên tài liệu, mã môn hoặc môn học"
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                />
                <button type="submit" className="btn btn-warning btn-lg px-4 fw-semibold">
                  Tìm kiếm
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* KHÁM PHÁ KHO HỌC LIỆU */}
      <section className="py-5">
        <div className="container">
          <div className="text-center mb-5">
            <div
              className="text-danger fw-semibold"
              style={{ fontSize: "14px" }}
            >
              KHO HỌC LIỆU
            </div>

            <h2 className="fw-bold mt-2">
              Khám phá kho học liệu
            </h2>

            <p className="text-secondary">
              Tìm kiếm tài liệu học tập theo môn học và
              nội dung bạn cần.
            </p>
          </div>

          <div className="row g-4">
            <div className="col-md-6">
              <div className="card border-0 shadow-sm h-100">
                <div className="card-body p-4">
                  <div
                    className="rounded-3 d-flex align-items-center justify-content-center mb-4"
                    style={{
                      width: "60px",
                      height: "60px",
                      backgroundColor: "#fff0f0",
                      fontSize: "28px",
                    }}
                  >
                    📚
                  </div>

                  <h4 className="fw-bold">
                    Môn học
                  </h4>

                  <p className="text-secondary">
                    Xem danh sách các môn học và truy cập
                    học liệu tương ứng.
                  </p>

                  <Link
                    to="/subjects"
                    className="text-danger fw-semibold text-decoration-none"
                  >
                    Xem môn học →
                  </Link>
                </div>
              </div>
            </div>

            <div className="col-md-6">
              <div className="card border-0 shadow-sm h-100">
                <div className="card-body p-4">
                  <div
                    className="rounded-3 d-flex align-items-center justify-content-center mb-4"
                    style={{
                      width: "60px",
                      height: "60px",
                      backgroundColor: "#fff0f0",
                      fontSize: "28px",
                    }}
                  >
                    🔎
                  </div>

                  <h4 className="fw-bold">
                    Tìm kiếm
                  </h4>

                  <p className="text-secondary">
                    Tìm nhanh tài liệu theo tên, mã môn hoặc
                    môn học.
                  </p>

                  <Link
                    to="/materials"
                    className="text-danger fw-semibold text-decoration-none"
                  >
                    Mở tìm kiếm →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* HỌC LIỆU NỔI BẬT */}
      <section
        className="py-5"
        style={{
          backgroundColor: "#f5f7fa",
        }}
      >
        <div className="container">
          <div className="d-flex justify-content-between align-items-end mb-4">
            <div>
              <div
                className="text-danger fw-semibold"
                style={{ fontSize: "14px" }}
              >
                ĐỀ XUẤT
              </div>

              <h2 className="fw-bold mt-2 mb-0">Học liệu nổi bật</h2>
            </div>
          </div>

          {materialsLoading ? (
            <div className="card border-0 shadow-sm">
              <div className="card-body text-center py-5 text-secondary">Đang tải học liệu...</div>
            </div>
          ) : featuredMaterials.length === 0 ? (
            <div className="card border-0 shadow-sm">
              <div className="card-body text-center py-5">
                <h3 className="h5 fw-bold">Chưa có dữ liệu học liệu</h3>
                <p className="text-secondary mb-3">Tải tài liệu ở trang quản trị để hiển thị tại đây.</p>
                <Link to="/dashboard" className="btn btn-outline-danger btn-sm">Quản lý học liệu</Link>
              </div>
            </div>
          ) : (
            <div className="row g-3">
              {featuredMaterials.map((material) => (
                <div className="col-md-6 col-lg-4" key={material.id}>
                  <article className="card border-0 shadow-sm h-100">
                    <div className="card-body d-flex flex-column">
                      <span className="badge text-bg-danger align-self-start mb-3">{material.category}</span>
                      <h3 className="h5 fw-bold">{material.title}</h3>
                      <p className="text-secondary mb-4">{material.subject}</p>
                      <button
                        type="button"
                        className="btn btn-outline-danger mt-auto"
                        onClick={() => downloadMaterial(material).catch((error) => window.alert(error.message))}
                      >
                        Tải tài liệu
                      </button>
                    </div>
                  </article>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* FOOTER */}
      <footer
        className="text-white"
        style={{
          backgroundColor: "#680000",
        }}
      >
        <div className="container py-5">
          <div className="row g-4">
            <div className="col-md-7">
              <h5 className="fw-bold">
                HỌC LIỆU PTIT
              </h5>

              <p
                className="mb-0"
                style={{
                  opacity: 0.8,
                  lineHeight: "1.7",
                }}
              >
                Hệ thống lưu trữ và phân phối học liệu
                dành cho sinh viên Học viện Công nghệ
                Bưu chính Viễn thông.
              </p>
            </div>

            <div className="col-md-5">
              <h6 className="fw-bold">
                Liên kết
              </h6>

              <div className="d-flex flex-column gap-2">
                <Link
                  to="/subjects"
                  className="text-white text-decoration-none"
                  style={{ opacity: 0.8 }}
                >
                  Môn học
                </Link>

                <Link
                  to="/materials"
                  className="text-white text-decoration-none"
                  style={{ opacity: 0.8 }}
                >
                  Học liệu
                </Link>

                <Link
                  to="/about"
                  className="text-white text-decoration-none"
                  style={{ opacity: 0.8 }}
                >
                  Giới thiệu
                </Link>
              </div>
            </div>
          </div>

          <hr
            className="my-4"
            style={{ opacity: 0.2 }}
          />

          <div
            className="small"
            style={{ opacity: 0.65 }}
          >
            © 2026 Học liệu PTIT
          </div>
        </div>
      </footer>
    </div>
  );
}

function NotFound() {
  return (
    <div
      className="d-flex align-items-center justify-content-center text-center"
      style={{
        minHeight: "70vh",
        backgroundColor: "#f5f7fa",
      }}
    >
      <div>
        <div
          style={{
            fontSize: "70px",
            fontWeight: "700",
            color: "#a50000",
          }}
        >
          404
        </div>

        <h2 className="fw-bold">
          Không tìm thấy trang
        </h2>

        <p className="text-secondary">
          Trang bạn đang tìm kiếm không tồn tại.
        </p>

        <Link
          to="/"
          className="btn btn-danger"
        >
          Về trang chủ
        </Link>
      </div>
    </div>
  );
}

export default function App() {
  const location = useLocation();
  const isAdminPage = location.pathname.startsWith("/admin");

  return (
    <>
      {!isAdminPage && <Navbar />}

      <main>
        <Routes>
          <Route path="/admin" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard />} />

          <Route path="/" element={<Home />} />

          <Route
            path="/subjects"
            element={<Subjects />}
          />

          <Route
            path="/materials"
            element={<Materials />}
          />

          <Route
            path="/about"
            element={<About />}
          />

          <Route
            path="/login"
            element={<Login />}
          />

          <Route
            path="/register"
            element={<Register />}
          />

          <Route
            path="*"
            element={<NotFound />}
          />
        </Routes>
      </main>
    </>
  );
}