const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static("public"));

const studentRoutes = require("./Routes/studentRoutes");

app.use("/api/students", studentRoutes);

app.listen(3000, () => {
    console.log("Server running at http://localhost:3000");
});