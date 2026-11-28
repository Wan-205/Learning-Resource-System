# Learning-Resource-System

## Chay frontend va backend cung luc

```powershell
npm run dev:all
```

- Frontend: http://localhost:5173
- Backend: http://localhost:5000
- Health check: http://localhost:5000/api/health
- API hoc lieu: http://localhost:5000/api/materials
- Dang nhap chung: http://localhost:5173/login
- Trang sau dang nhap: http://localhost:5173/dashboard
- Tai khoan quan tri mac dinh: admin@ptit.edu.vn / admin12345
- Quan tri vien va sinh vien cung su dung trang dang nhap va `/dashboard`; noi dung duoc chon theo `user.role` tra ve tu API.

Trang quan tri cho phep tai len va xoa file PDF (toi da 20 MB). File va danh sach hoc lieu duoc luu trong `backend/uploads/` va `backend/data/`.

Danh muc mon hoc duoc tong hop tu hoc lieu da tai len. Trang hoc lieu ho tro tim theo ten tai lieu, ma mon va ten mon; ma mon co the nhap khi tai hoc lieu trong trang quan tri.

Chay rieng tung phan:

```powershell
npm run frontend
npm run backend
```