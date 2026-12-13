// Netflix Clone - Node.js/Express server (like NoteNest pattern)
const express = require("express");
const path = require("path");
const app = express();
const PORT = process.env.PORT || 3000;

app.get("/health", (req, res) => {
  res.json({ status: "ok", app: "netflix-clone", version: process.env.APP_VERSION || "dev" });
});
app.get("/", (req, res) => res.sendFile(path.join(__dirname, "index.html")));

app.listen(PORT, () => console.log(`Netflix clone running on port ${PORT}`));
