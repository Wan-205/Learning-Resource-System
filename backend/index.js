require("dotenv").config();

const express = require("express");
const cors = require("cors");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const sql = require("mssql");
const bcrypt = require("bcryptjs");

const dbConfig = {
  server: process.env.DB_SERVER || "localhost",
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  options: {
    encrypt: process.env.DB_ENCRYPT === "true",
    trustServerCertificate: process.env.DB_TRUST_SERVER_CERTIFICATE === "true",
  },
};

if (process.env.DB_INSTANCE) {
  dbConfig.options.instanceName = process.env.DB_INSTANCE;
} else if (process.env.DB_PORT) {
  dbConfig.port = Number(process.env.DB_PORT);
}

const dbPool = new sql.ConnectionPool(dbConfig).connect();
dbPool.catch((error) => {
  console.error("Không thể kết nối MSSQL:", error.message);
});

const app = express();
const port = process.env.PORT || 5000;
const uploadDir = path.join(__dirname, "uploads");
const dataDir = path.join(__dirname, "data");
const metadataFile = path.join(dataDir, "materials.json");
const sessions = new Map();

fs.mkdirSync(uploadDir, { recursive: true });
fs.mkdirSync(dataDir, { recursive: true });
if (!fs.existsSync(metadataFile)) {
  fs.writeFileSync(metadataFile, "[]", "utf8");
}

function publicUser(user) {
  const role = String(user.role || "").toLowerCase() === "admin" ? "admin" : "student";
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    studentId: user.studentId || "",
    role,
  };
}

function getBearerToken(request) {
  const header = request.headers.authorization || "";
  return header.startsWith("Bearer ") ? header.slice(7) : "";
}

function requireAuth(request, response, next) {
  const user = sessions.get(getBearerToken(request));
  if (!user) {
    return response.status(401).json({ message: "Vui lòng đăng nhập." });
  }
  request.user = user;
  next();
}

function requireAdmin(request, response, next) {
  if (request.user.role !== "admin") {
    return response.status(403).json({ message: "Chỉ quản trị viên mới được thực hiện thao tác này." });
  }
  next();
}

function readMaterials() {
  const materials = JSON.parse(fs.readFileSync(metadataFile, "utf8"));
  if (!Array.isArray(materials)) {
    throw new Error("Dữ liệu học liệu không hợp lệ.");
  }
  return materials;
}

function writeMaterials(materials) {
  fs.writeFileSync(metadataFile, JSON.stringify(materials, null, 2), "utf8");
}

async function readDatabaseMaterials() {
  const pool = await dbPool;
  const localMaterials = readMaterials();
  const result = await pool.request().query(`
    SELECT
      d.DocumentID,
      d.DocumentName,
      d.FileName,
      d.FilePath,
      d.FileSize,
      d.Description,
      d.CategoryID,
      s.SubjectCode,
      s.SubjectName,
      d.UploadDate,
      d.Status,
      c.CategoryName
    FROM dbo.Documents d
    LEFT JOIN dbo.Subjects s ON s.SubjectID = d.SubjectID
    LEFT JOIN dbo.Categories c ON c.CategoryID = d.CategoryID
    ORDER BY d.UploadDate DESC
  `);

  return result.recordset.map((row) => {
    const filename = path.basename(String(row.FileName || ""));
    const localMaterial = localMaterials.find((material) =>
      String(material.id) === String(row.DocumentID)
      || (filename && path.basename(String(material.filename || "")) === filename)
    );
    return {
      id: String(row.DocumentID),
      title: row.DocumentName,
      subject: row.SubjectName || row.Description || row.CategoryName || "Chưa phân loại",
      subjectCode: row.SubjectCode || localMaterial?.subjectCode || "",
      category: row.CategoryName || "Tài liệu",
      originalName: row.FileName,
      filename,
      size: Number(row.FileSize || 0),
      uploadedAt: row.UploadDate ? new Date(row.UploadDate).toISOString() : null,
      url: `/uploads/${encodeURIComponent(filename)}`,
    };
  });
}

const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (_request, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    callback(null, `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${extension}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (_request, file, callback) => {
    const isPdf = path.extname(file.originalname).toLowerCase() === ".pdf"
      && file.mimetype === "application/pdf";
    if (!isPdf) {
      const error = new Error("Chỉ chấp nhận file PDF.");
      error.status = 400;
      callback(error);
      return;
    }
    callback(null, true);
  },
});

app.use(cors());
app.use(express.json());
app.use("/uploads", requireAuth, express.static(uploadDir));

app.get("/", (_request, response) => {
  response.redirect("/api/health");
});

app.get("/api/health", async (_request, response) => {
  try {
    const pool = await dbPool;
    const result = await pool.request().query("SELECT DB_NAME() AS DatabaseName");
    const documentCount = await pool.request().query("SELECT COUNT(*) AS DocumentCount FROM dbo.Documents");
    response.json({
      status: "ok",
      database: result.recordset[0].DatabaseName,
      documentCount: documentCount.recordset[0].DocumentCount,
    });
  } catch (error) {
    response.status(500).json({
      status: "error",
      message: error.message,
    });
  }
});

app.post("/api/auth/register", async (request, response) => {
  const name = String(request.body.name || "").trim();
  const email = String(request.body.email || "").trim().toLowerCase();
  const password = String(request.body.password || "");
  const studentId = String(request.body.studentId || "").trim();

  if (!name || !email || password.length < 8) {
    return response.status(400).json({ message: "Vui lòng nhập đủ thông tin và mật khẩu ít nhất 8 ký tự." });
  }

  try {
    const pool = await dbPool;
    const duplicate = await pool.request()
      .input("email", sql.VarChar, email)
      .input("username", sql.VarChar, studentId || email)
      .query("SELECT TOP 1 UserID FROM dbo.Users WHERE LOWER(Email) = LOWER(@email) OR LOWER(Username) = LOWER(@username)");
    if (duplicate.recordset.length > 0) {
      return response.status(409).json({ message: "Email hoặc mã sinh viên đã được sử dụng." });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const username = studentId || email;
    const insertResult = await pool.request()
      .input("username", sql.VarChar, username)
      .input("passwordHash", sql.VarChar, passwordHash)
      .input("fullName", sql.NVarChar, name)
      .input("email", sql.VarChar, email)
      .query(`
        INSERT INTO dbo.Users (Username, PasswordHash, FullName, Email, Role, CreatedAt, IsActive)
        OUTPUT INSERTED.UserID, INSERTED.Username, INSERTED.FullName, INSERTED.Email, INSERTED.Role
        VALUES (@username, @passwordHash, @fullName, @email, 'User', SYSUTCDATETIME(), 1)
      `);
    const row = insertResult.recordset[0];
    const user = {
      id: row.UserID,
      name: row.FullName,
      email: row.Email,
      studentId: row.Username,
      role: row.Role,
    };

    const token = crypto.randomBytes(32).toString("hex");
    sessions.set(token, publicUser(user));
    response.status(201).json({ token, user: publicUser(user) });
  } catch (error) {
    console.error("Không thể đăng ký tài khoản trong MSSQL:", error.message);
    response.status(500).json({ message: "Không thể tạo tài khoản trong cơ sở dữ liệu." });
  }
});

app.post("/api/auth/login", async (request, response) => {
  const identifier = String(request.body.email || request.body.identifier || "").trim().toLowerCase();
  const password = String(request.body.password || "");
  try {
    const pool = await dbPool;
    const result = await pool.request()
      .input("identifier", sql.VarChar, identifier)
      .query(`
        SELECT TOP 1 UserID, Username, PasswordHash, FullName, Email, Role, IsActive
        FROM dbo.Users
        WHERE IsActive = 1
          AND (LOWER(Email) = LOWER(@identifier) OR LOWER(Username) = LOWER(@identifier))
      `);
    const row = result.recordset[0];
    if (!row || !bcrypt.compareSync(password, row.PasswordHash)) {
      return response.status(401).json({ message: "Email/mã sinh viên hoặc mật khẩu không đúng." });
    }

    const user = {
      id: row.UserID,
      name: row.FullName,
      email: row.Email,
      studentId: row.Username,
      role: row.Role,
    };
    const token = crypto.randomBytes(32).toString("hex");
    const sessionUser = publicUser(user);
    sessions.set(token, sessionUser);
    response.json({ token, user: sessionUser });
  } catch (error) {
    console.error("Không thể đăng nhập bằng MSSQL:", error.message);
    return response.status(500).json({
      message: "Không thể kiểm tra tài khoản trong cơ sở dữ liệu. Vui lòng kiểm tra kết nối và cấu trúc bảng dbo.Users.",
    });
  }
});

app.get("/api/auth/me", requireAuth, (request, response) => {
  response.json({ user: request.user });
});

app.get("/api/materials", async (_request, response) => {
  try {
    const databaseMaterials = await readDatabaseMaterials();
    console.log(`API materials: ${databaseMaterials.length} record(s) from MSSQL`);
    response.json(databaseMaterials);
  } catch (error) {
    console.error("Không thể đọc học liệu từ MSSQL:", error.message);
    response.json(readMaterials());
  }
});

app.post("/api/materials", requireAuth, requireAdmin, upload.single("file"), async (request, response) => {
  if (!request.file) {
    return response.status(400).json({ message: "Vui lòng chọn một file PDF." });
  }

  const fileHandle = fs.openSync(request.file.path, "r");
  const signature = Buffer.alloc(5);
  fs.readSync(fileHandle, signature, 0, signature.length, 0);
  fs.closeSync(fileHandle);
  if (signature.toString() !== "%PDF-") {
    fs.unlinkSync(request.file.path);
    return response.status(400).json({ message: "Nội dung file không phải PDF hợp lệ." });
  }

  const title = String(request.body.title || path.parse(request.file.originalname).name).trim();
  const subject = String(request.body.subject || "").trim();
  const subjectCode = String(request.body.subjectCode || "").trim().toUpperCase();
  if (!title || !subject) {
    fs.unlinkSync(request.file.path);
    return response.status(400).json({ message: "Vui lòng nhập tên tài liệu và môn học." });
  }

  const materials = readMaterials();
  const material = {
    id: crypto.randomUUID(),
    title,
    subject,
    subjectCode,
    category: String(request.body.category || "Tài liệu").trim(),
    originalName: request.file.originalname,
    filename: request.file.filename,
    size: request.file.size,
    uploadedAt: new Date().toISOString(),
    url: `/uploads/${encodeURIComponent(request.file.filename)}`,
  };

  let databaseId = null;
  try {
    const pool = await dbPool;
    let categoryResult = await pool.request()
      .input("categoryName", sql.NVarChar, material.category)
      .query("SELECT TOP 1 CategoryID FROM dbo.Categories WHERE CategoryName = @categoryName ORDER BY CategoryID");
    if (categoryResult.recordset.length === 0) {
      categoryResult = await pool.request()
        .query("SELECT TOP 1 CategoryID FROM dbo.Categories ORDER BY CategoryID");
    }
    if (categoryResult.recordset.length === 0) {
      throw new Error("Bảng Categories chưa có dữ liệu.");
    }

    const userResult = await pool.request()
      .query("SELECT TOP 1 UserID FROM dbo.Users WHERE IsActive = 1 ORDER BY UserID");
    if (userResult.recordset.length === 0) {
      throw new Error("Bảng Users chưa có dữ liệu.");
    }

    const subjectResult = await pool.request()
      .input("subjectCode", sql.VarChar, material.subjectCode)
      .input("subjectName", sql.NVarChar, material.subject)
      .query(`
        SELECT TOP 1 SubjectID
        FROM dbo.Subjects
        WHERE IsActive = 1
          AND (
            (@subjectCode <> '' AND SubjectCode = @subjectCode)
            OR (@subjectCode = '' AND SubjectName = @subjectName)
          )
        ORDER BY SubjectID
      `);
    const subjectId = subjectResult.recordset[0]?.SubjectID || null;

    const insertResult = await pool.request()
      .input("name", sql.NVarChar, material.title)
      .input("filename", sql.NVarChar, material.filename)
      .input("filePath", sql.NVarChar, `Uploads/${material.filename}`)
      .input("size", sql.BigInt, material.size)
      .input("fileType", sql.VarChar, "PDF")
      .input("description", sql.NVarChar, material.subject)
      .input("categoryId", sql.Int, categoryResult.recordset[0].CategoryID)
      .input("subjectId", sql.Int, subjectId)
      .input("userId", sql.Int, userResult.recordset[0].UserID)
      .query(`
        INSERT INTO dbo.Documents
          (DocumentName, FileName, FilePath, FileSize, FileType, Description, CategoryID, SubjectID, UserID, UploadDate, Status)
        OUTPUT INSERTED.DocumentID
        VALUES
          (@name, @filename, @filePath, @size, @fileType, @description, @categoryId, @subjectId, @userId, SYSUTCDATETIME(), 'Active')
      `);
    databaseId = insertResult.recordset[0].DocumentID;
  } catch (error) {
    console.error("Không thể lưu học liệu vào MSSQL:", error.message);
  }

  if (databaseId !== null) {
    material.id = String(databaseId);
  }
  materials.unshift(material);
  try {
    writeMaterials(materials);
  } catch (error) {
    fs.unlinkSync(request.file.path);
    throw error;
  }
  response.status(201).json(material);
});

app.delete("/api/materials/:id", requireAuth, requireAdmin, async (request, response) => {
  const materials = readMaterials();
  const material = materials.find((item) => item.id === request.params.id);
  let deletedFromDatabase = false;

  if (/^\d+$/.test(request.params.id)) {
    try {
      const pool = await dbPool;
      const result = await pool.request()
        .input("documentId", sql.Int, Number(request.params.id))
        .query("DELETE FROM dbo.Documents WHERE DocumentID = @documentId");
      deletedFromDatabase = result.rowsAffected[0] > 0;
    } catch (error) {
      console.error("Không thể xóa học liệu khỏi MSSQL:", error.message);
    }
  }

  if (!material && !deletedFromDatabase) {
    return response.status(404).json({ message: "Không tìm thấy tài liệu." });
  }

  if (!material) {
    return response.status(204).send();
  }

  const filePath = path.join(uploadDir, material.filename);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }

  writeMaterials(materials.filter((item) => item.id !== request.params.id));
  response.status(204).send();
});

app.use((error, _request, response, _next) => {
  const status = error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE"
    ? 413
    : error.status || 500;
  const message = status === 413
    ? "File vượt quá giới hạn 20 MB."
    : status === 500
      ? "Đã xảy ra lỗi khi xử lý học liệu."
      : error.message;
  if (status === 500) console.error(error);
  response.status(status).json({ message });
});

app.listen(port, () => {
  console.log(`Backend dang chay tai http://localhost:${port}`);
});
