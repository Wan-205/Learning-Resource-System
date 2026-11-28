import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";

const API_URL = "http://localhost:5000/api/materials";

function normalizeText(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/đ/g, "d")
    .trim();
}

export default function Subjects() {
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(API_URL)
      .then((response) => {
        if (!response.ok) throw new Error("Không thể tải danh sách môn học.");
        return response.json();
      })
      .then(setMaterials)
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, []);

  const subjects = Array.from(materials.reduce((grouped, material) => {
    const name = String(material.subject || "").trim();
    if (!name) return grouped;

    const code = String(material.subjectCode || "").trim().toUpperCase();
    const key = normalizeText(name);
    const subject = grouped.get(key) || { name, codes: new Set(), materialCount: 0 };
    if (code) subject.codes.add(code);
    subject.materialCount += 1;
    grouped.set(key, subject);
    return grouped;
  }, new Map()).values())
    .map((subject) => ({ ...subject, codes: Array.from(subject.codes) }))
    .sort((first, second) => first.name.localeCompare(second.name, "vi"));

  return (
    <div className="bg-light min-vh-100">
      <section className="bg-white border-bottom">
        <div className="container py-5">
          <span className="badge bg-danger mb-3">HỌC LIỆU PTIT</span>
          <h1 className="fw-bold mb-2">Danh mục môn học</h1>
          <p className="text-secondary mb-0">Chọn môn học để xem các tài liệu liên quan.</p>
        </div>
      </section>

      <main className="container py-4">
        {error ? (
          <div className="alert alert-danger" role="alert">{error}</div>
        ) : loading ? (
          <div className="card border-0 shadow-sm"><div className="card-body text-center py-5">Đang tải danh sách môn học...</div></div>
        ) : subjects.length === 0 ? (
          <div className="card border-0 shadow-sm">
            <div className="card-body text-center py-5">
              <div className="display-5 mb-3" aria-hidden="true">📚</div>
              <h2 className="h5 fw-bold">Chưa có môn học</h2>
              <p className="text-secondary mb-3">Môn học sẽ xuất hiện khi có học liệu được gắn với môn đó.</p>
              <Link to="/materials" className="btn btn-outline-danger">Xem kho học liệu</Link>
            </div>
          </div>
        ) : (
          <div className="row g-3">
            {subjects.map((subject) => (
              <div className="col-md-6 col-lg-4" key={subject.name}>
                <article className="card border-0 shadow-sm h-100">
                  <div className="card-body d-flex flex-column">
                    <div className="d-flex align-items-start justify-content-between gap-2 mb-3">
                      <h2 className="h5 fw-bold mb-0">{subject.name}</h2>
                      {subject.codes.length > 0 && <span className="badge text-bg-light">{subject.codes.join(", ")}</span>}
                    </div>
                    <p className="text-secondary mb-4">{subject.materialCount} tài liệu</p>
                    <Link
                      className="btn btn-outline-danger mt-auto"
                      to={`/materials?subject=${encodeURIComponent(subject.name)}`}
                    >
                      Xem học liệu →
                    </Link>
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
