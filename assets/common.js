// Đọc giá trị một node trên Firebase Realtime Database
async function dbGet(path) {
  const snap = await window.db.ref(path).once("value");
  return snap.val();
}

// Ghi dữ liệu vào node trên Firebase Realtime Database
async function dbPush(path, data) {
  const ref = await window.db.ref(path).push(data);
  return ref.key;
}

// Kiểm tra mật khẩu lưu trên Firebase
async function verifyFirebasePassword(authPath, inputPassword) {
  const expected = await dbGet(authPath);
  if (typeof expected !== "string" || expected.length === 0) {
    return { ok: false, message: "Chưa cấu hình mật khẩu trên Firebase tại: " + authPath };
  }
  return {
    ok: inputPassword === expected,
    message: inputPassword === expected ? "Xác thực thành công." : "Mật khẩu không đúng."
  };
}

// Làm sạch tên file và đặt trong thư mục image/
function buildImageRepoPath(fileName, isSecret) {
  const extMatch = fileName.match(/(\.[a-zA-Z0-9]+)$/);
  const ext = extMatch ? extMatch[1].toLowerCase() : ".png";
  const baseName = fileName
    .replace(/(\.[a-zA-Z0-9]+)$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, "-")
    .replace(/^-+|-+$/g, "") || "artwork";
  const stamp = Date.now();
  const subFolder = isSecret ? "secret/" : "";
  return `image/${subFolder}${stamp}-${baseName}${ext}`;
}

// Vẽ ảnh gốc và chữ bản quyền (nếu bật) lên canvas
function renderWatermarkedCanvas(img, canvas, options) {
  canvas.width = img.naturalWidth || img.width;
  canvas.height = img.naturalHeight || img.height;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  if (!options.enabled || !options.text.trim()) {
    return canvas;
  }

  const fontSize = Math.max(16, Math.round(Math.min(canvas.width, canvas.height) * 0.035));
  ctx.save();
  ctx.font = `600 ${fontSize}px system-ui, sans-serif`;
  ctx.fillStyle = `rgba(255, 255, 255, ${options.opacity})`;
  ctx.strokeStyle = `rgba(0, 0, 0, ${Math.min(0.85, options.opacity + 0.2)})`;
  ctx.lineWidth = Math.max(2, Math.round(fontSize * 0.08));

  const pad = Math.round(fontSize * 0.9);
  const text = options.text.trim();
  const metrics = ctx.measureText(text);
  const textW = metrics.width;

  let x = pad;
  let y = canvas.height - pad;
  ctx.textAlign = "left";
  ctx.textBaseline = "bottom";

  if (options.position === "top-left") {
    x = pad;
    y = pad + fontSize;
  } else if (options.position === "top-right") {
    x = canvas.width - textW - pad;
    y = pad + fontSize;
  } else if (options.position === "bottom-left") {
    x = pad;
    y = canvas.height - pad;
  } else if (options.position === "bottom-right") {
    x = canvas.width - textW - pad;
    y = canvas.height - pad;
  } else if (options.position === "center") {
    x = (canvas.width - textW) / 2;
    y = canvas.height / 2 + fontSize / 2;
  }

  ctx.strokeText(text, x, y);
  ctx.fillText(text, x, y);
  ctx.restore();
  return canvas;
}

// Lấy github-token và cấu hình GitHub từ Firebase rồi đẩy file lên thư mục image/ của repo
async function uploadCanvasToGitHub(canvas, fileName, isSecret) {
  const ghConfig = (await dbGet("config/github")) || {};
  const token =
    ghConfig["github-token"] ||
    ghConfig.githubToken ||
    ghConfig.token ||
    (await dbGet("config/github-token"));

  if (!ghConfig.owner || !ghConfig.repo || !token) {
    throw new Error("Thiếu owner, repo hoặc github-token trên Firebase.");
  }

  const branch = ghConfig.branch || "main";
  const repoPath = buildImageRepoPath(fileName, isSecret);
  const dataUrl = canvas.toDataURL("image/png");
  const base64Content = dataUrl.split(",")[1];

  const apiUrl = `https://api.github.com/repos/${encodeURIComponent(ghConfig.owner)}/${encodeURIComponent(ghConfig.repo)}/contents/${repoPath}`;
  const res = await fetch(apiUrl, {
    method: "PUT",
    headers: {
      "Authorization": `Bearer ${token}`,
      "Accept": "application/vnd.github+json",
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      message: `Upload artwork: ${repoPath}`,
      content: base64Content,
      branch: branch
    })
  });

  const payload = await res.json();
  if (!res.ok) {
    throw new Error(payload.message || "Lỗi tải ảnh lên GitHub.");
  }

  const rawUrl = `https://raw.githubusercontent.com/${ghConfig.owner}/${ghConfig.repo}/${branch}/${repoPath}`;
  return {
    path: repoPath,
    downloadUrl: payload.content && payload.content.download_url ? payload.content.download_url : rawUrl,
    htmlUrl: payload.content && payload.content.html_url ? payload.content.html_url : ""
  };
}

function showStatus(el, msg, isOk) {
  el.textContent = msg;
  el.className = "status show " + (isOk ? "ok" : "err");
}
