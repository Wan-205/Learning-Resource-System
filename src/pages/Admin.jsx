import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";

const API_URL = "http://localhost:5000/api/materials";
const FILES_URL = "http://localhost:5000";
const categories = ["Giáo trình", "Bài giảng", "Bài tập", "Đề thi", "Tài liệu tham khảo"];

async function downloadMaterial(material) {
  const headers = getAuthHeader();
  if (!headers.Authorization) {
    window.location.assign("/login");
    return;
  }
  const response = await fetch(`${FILES_URL}${material.url}`, { headers });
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

function getAuthHeader() {
  try {
    const auth = JSON.parse(localStorage.getItem("auth") || "null");
    return auth?.token ? { Authorization: `Bearer ${auth.token}` } : {};
  } catch {
    return {};
  }
}

function Admin() {
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    fetch(API_URL)
      .then(async (response) => {
        if (!response.ok) throw new Error("Không thể tải danh sách học liệu.");
        return response.json();
      })
      .then(setMaterials)
      .catch((error) => setFeedback({ type: "danger", text: error.message }))
      .finally(() => setLoading(false));
  }, []);

  const uploadMaterial = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const file = form.elements.file.files[0];
    if (!file || !file.name.toLowerCase().endsWith(".pdf")) {
      setFeedback({ type: "danger", text: "Vui lòng chọn file PDF." });
      return;
    }

    setUploading(true);
    setFeedback(null);
    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: getAuthHeader(),
        body: new FormData(form),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Tải tài liệu thất bại.");

      setMaterials((current) => [result, ...current]);
      form.reset();
      setFeedback({ type: "success", text: "Tải tài liệu thành công." });
    } catch (error) {
      setFeedback({ type: "danger", text: error.message });
    } finally {
      setUploading(false);
    }
  };

  const deleteMaterial = async (material) => {
    if (!window.confirm(`Xóa tài liệu "${material.title}"?`)) return;

    setDeletingId(material.id);
    setFeedback(null);
    try {
      const response = await fetch(`${API_URL}/${encodeURIComponent(material.id)}`, {
        method: "DELETE",
        headers: getAuthHeader(),
      });
      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.message || "Không thể xóa tài liệu.");
      }

      setMaterials((current) => current.filter((item) => item.id !== material.id));
      setFeedback({ type: "success", text: "Đã xóa tài liệu." });
    } catch (error) {
      setFeedback({ type: "danger", text: error.message });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <main className="min-vh-100 py-4 py-lg-5" style={{ backgroundColor: "#f7f8fb" }}>
      <div className="container" style={{ maxWidth: 1120 }}>
        <header className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
          <div>
            <p className="text-danger text-uppercase fw-semibold mb-1" style={{ fontSize: 12, letterSpacing: 1 }}>Trang quản trị</p>
            <h1 className="h3 fw-bold mb-1">Quản lý học liệu</h1>
            <p className="text-secondary mb-0">Tải lên, xem và xóa tài liệu PDF.</p>
          </div>
          <Link to="/" className="btn btn-outline-danger">← Về trang chủ</Link>
        </header>

        {feedback && <div className={`alert alert-${feedback.type}`} role="alert">{feedback.text}</div>}

        <section className="card border-0 shadow-sm mb-4">
          <div className="card-body p-3 p-md-4">
            <h2 className="h5 fw-bold mb-3">Thêm học liệu</h2>
            <form className="row g-3 align-items-end" onSubmit={uploadMaterial}>
              <div className="col-md-6">
                <label className="form-label" htmlFor="material-title">Tên tài liệu</label>
                <input id="material-title" className="form-control" name="title" placeholder="Ví dụ: Giáo trình Toán cao cấp" required />
              </div>
              <div className="col-md-6">
                <label className="form-label" htmlFor="material-subject">Môn học</label>
                <input id="material-subject" className="form-control" name="subject" placeholder="Ví dụ: Toán cao cấp" required />
              </div>
              <div className="col-md-4">
                <label className="form-label" htmlFor="material-subject-code">Mã môn (không bắt buộc)</label>
                <input id="material-subject-code" className="form-control" name="subjectCode" placeholder="Ví dụ: INT1234" />
              </div>
              <div className="col-md-5">
                <label className="form-label" htmlFor="material-category">Danh mục</label>
                <select id="material-category" className="form-select" name="category" defaultValue={categories[0]}>
                  {categories.map((category) => <option key={category}>{category}</option>)}
                </select>
              </div>
              <div className="col-md-7">
                <label className="form-label" htmlFor="material-file">File PDF (tối đa 20 MB)</label>
                <input id="material-file" className="form-control" type="file" name="file" accept=".pdf,application/pdf" required />
              </div>
              <div className="col-12">
                <button className="btn btn-danger" type="submit" disabled={uploading}>
                  {uploading ? "Đang tải lên..." : "Tải tài liệu lên"}
                </button>
              </div>
            </form>
          </div>
        </section>

        <section className="card border-0 shadow-sm">
          <div className="card-body p-3 p-md-4">
            <div className="d-flex align-items-center justify-content-between mb-3">
              <h2 className="h5 fw-bold mb-0">Danh sách tài liệu</h2>
              <span className="badge text-bg-light">{materials.length} tài liệu</span>
            </div>
            {loading ? (
              <p className="text-secondary text-center py-4 mb-0">Đang tải dữ liệu...</p>
            ) : materials.length === 0 ? (
              <p className="text-secondary text-center py-4 mb-0">Chưa có tài liệu nào.</p>
            ) : (
              <div className="table-responsive">
                <table className="table align-middle mb-0">
                  <thead>
                    <tr>
                      <th scope="col">Tên tài liệu</th>
                      <th scope="col">Môn học</th>
                      <th scope="col">Danh mục</th>
                      <th scope="col" className="text-end">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {materials.map((material) => (
                      <tr key={material.id}>
                        <td>
                          <strong>{material.title}</strong>
                          <div className="small text-secondary">{material.originalName}</div>
                        </td>
                        <td>{material.subject}</td>
                        <td>{material.category}</td>
                        <td className="text-end text-nowrap">
                          <button
                            className="btn btn-sm btn-outline-secondary me-2"
                            type="button"
                            onClick={() => downloadMaterial(material).catch((requestError) => window.alert(requestError.message))}
                          >
                            Tải PDF
                          </button>
                          <button
                            className="btn btn-sm btn-outline-danger"
                            type="button"
                            disabled={deletingId === material.id}
                            onClick={() => deleteMaterial(material)}
                          >
                            {deletingId === material.id ? "Đang xóa..." : "Xóa"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}

export default Admin;
