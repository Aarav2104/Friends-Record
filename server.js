require("dotenv").config();

const path = require("path");
const express = require("express");
const cors = require("cors");

const studentRoutes = require("./Routes/studentRoutes");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: "100kb" }));

// The folder is "Public" with a capital P. Linux hosts are case-sensitive,
// so the exact name has to match or the site comes up blank.
app.use(express.static(path.join(__dirname, "Public")));

app.use("/api/students", studentRoutes);

// Unknown API paths get JSON, not an HTML page.
app.use("/api", (req, res) => res.status(404).json({ message: "Not found" }));

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
