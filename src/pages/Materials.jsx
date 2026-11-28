import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

const API_URL = "http://localhost:5000/api/materials";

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

function normalizeText(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/đ/g, "d")
    .trim();
}

export default function Materials() {
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState(() => searchParams.get("q") || "");
  const selectedSubject = searchParams.get("subject") || "";
  const searchTerms = normalizeText(search).split(/\s+/).filter(Boolean);
  const normalizedSubject = normalizeText(selectedSubject);

  useEffect(() => {
    fetch(API_URL)
      .then((response) => {
        if (!response.ok) throw new Error("Không thể tải danh sách học liệu.");
        return response.json();
      })
      .then(setMaterials)
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, []);

  const visibleMaterials = materials.filter((material) => {
    const searchableFields = [
      material.title,
      material.subjectCode,
      material.subject,
      material.category,
      material.originalName,
    ].map(normalizeText);
    const matchesSearch = searchTerms.every((term) =>
      searchableFields.some((field) => field.includes(term))
    );
    const matchesSubject = !normalizedSubject || [
      material.subject,
      material.subjectCode,
    ].some((value) => normalizeText(value) === normalizedSubject);
    return matchesSearch && matchesSubject;
  });

  return (
    <div style={{ backgroundColor: "#f5f7fa", minHeight: "100vh" }}>
      <section style={{ background: "linear-gradient(135deg, #8f0000 0%, #b30000 60%, #d00000 100%)", color: "white" }}>
        <div className="container py-5">
          <div className="text-uppercase fw-semibold mb-2" style={{ fontSize: 14, letterSpacing: 1 }}>Kho học liệu PTIT</div>
          <h1 className="fw-bold mb-3">Học liệu</h1>
          <p className="mb-0" style={{ opacity: 0.9 }}>Tìm theo tên tài liệu, mã môn hoặc môn học.</p>
        </div>
      </section>

      <main className="container py-4">
        {selectedSubject && (
          <div className="d-flex align-items-center gap-2 mb-3">
            <span className="text-secondary">Môn học: <strong>{selectedSubject}</strong></span>
            <Link to="/materials" className="small text-danger">Xóa bộ lọc</Link>
          </div>
        )}
        <label className="visually-hidden" htmlFor="material-search">Tìm theo tên tài liệu, mã môn hoặc môn học</label>
        <input
          id="material-search"
          className="form-control mb-2"
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Tìm theo tên tài liệu, mã môn hoặc môn học..."
        />
        {!error && !loading && materials.length > 0 && (
          <p className="small text-secondary mb-4" aria-live="polite">
            Hiển thị {visibleMaterials.length}/{materials.length} tài liệu
          </p>
        )}
        {error ? (
          <div className="alert alert-danger" role="alert">{error}</div>
        ) : loading ? (
          <div className="card border-0 shadow-sm"><div className="card-body text-center py-5">Đang tải...</div></div>
        ) : materials.length === 0 ? (
          <section className="card border-0 shadow-sm">
            <div className="card-body text-center py-5">
              <div className="display-5 mb-3" aria-hidden="true">📂</div>
              <h2 className="h5 fw-bold">Chưa có học liệu</h2>
              <p className="text-secondary mb-0">Tài liệu mới sẽ hiển thị tại đây sau khi được tải lên.</p>
            </div>
          </section>
        ) : visibleMaterials.length === 0 ? (
          <section className="card border-0 shadow-sm">
            <div className="card-body text-center py-5">
              <div className="display-5 mb-3" aria-hidden="true">📂</div>
              <h2 className="h5 fw-bold">Không tìm thấy tài liệu</h2>
              <p className="text-secondary mb-0">Thử từ khóa khác hoặc xóa bộ lọc môn học.</p>
            </div>
          </section>
        ) : (
          <div className="row g-3">
            {visibleMaterials.map((material) => (
              <div className="col-md-6 col-lg-4" key={material.id}>
                <article className="card border-0 shadow-sm h-100">
                  <div className="card-body d-flex flex-column">
                    <span className="badge text-bg-danger align-self-start mb-3">{material.category}</span>
                    <h2 className="h5 fw-bold">{material.title}</h2>
                    <p className="text-secondary mb-1">{material.subject}</p>
                    {material.subjectCode && <p className="small text-secondary mb-4">Mã môn: {material.subjectCode}</p>}
                    <button
                      className="btn btn-outline-danger mt-auto"
                      type="button"
                      onClick={() => downloadMaterial(material).catch((requestError) => window.alert(requestError.message))}
                    >
                      Tải tài liệu
                    </button>
                  </div>
                </article>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
