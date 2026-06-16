const express = require("express");
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 3001;

const CLIENT_ID = "dd523953-55c2-4d4a-b556-4e53b94b8fb8";
const CLIENT_SECRET = "9f6a4e7a-bc55-4192-bbbf-e91a2477f4a3";
const ETA_TOKEN_URL = "https://id.eta.gov.eg/connect/token";
const ETA_API_BASE = "https://api.invoicing.eta.gov.eg/api/v1";

app.use(cors());
app.use(express.json());

let cachedToken = null;
let tokenExpiry = null;

async function getToken() {
  if (cachedToken && tokenExpiry && Date.now() < tokenExpiry) {
    return cachedToken;
  }
  const params = new URLSearchParams({
    grant_type: "client_credentials",
    client_id: CLIENT_ID,
    client_secret: CLIENT_SECRET,
  });
  const res = await fetch(ETA_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: params,
  });
  if (!res.ok) throw new Error("Failed to get token");
  const data = await res.json();
  cachedToken = data.access_token;
  tokenExpiry = Date.now() + (data.expires_in - 60) * 1000;
  return cachedToken;
}

app.get("/api/token", async (req, res) => {
  try {
    const token = await getToken();
    res.json({ token });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get("/api/documents", async (req, res) => {
  try {
    const token = await getToken();
    const { pageNo = 1, pageSize = 50 } = req.query;
    const date = new Date();
    date.setMonth(date.getMonth() - 3);
    const from = date.toISOString().split("T")[0];
    const url = `${ETA_API_BASE}/documents/search?pageNo=${pageNo}&pageSize=${pageSize}&issueDateFrom=${from}`;
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    });
    if (!response.ok) throw new Error("Failed to fetch documents");
    const data = await response.json();
    res.json(data);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get("/health", (req, res) => res.json({ status: "ok" }));

app.listen(PORT, () => console.log(`Monaliza backend running on port ${PORT}`));

