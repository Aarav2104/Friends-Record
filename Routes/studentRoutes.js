const express = require("express");
const db = require("../db");
const { validateStudent } = require("./validate");

const router = express.Router();

const FIELDS = ["name", "regNo", "email", "phone", "dob", "cgpa", "year", "semester"];
const COLUMNS = "id, name, regNo, email, phone, dob, cgpa, year, semester";

function parseId(req, res) {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
        res.status(400).json({ message: "That record id isn't valid." });
        return null;
    }
    return id;
}

// Database errors are logged on the server; the browser gets a plain message, never the raw error.
function fail(res, err) {
    if (err && err.code === "ER_DUP_ENTRY") {
        return res.status(409).json({
            message: "Another record already uses this registration number.",
            errors: { regNo: "This registration number is already saved." }
        });
    }
    console.error(err);
    return res.status(500).json({ message: "The database didn't respond. Check that MySQL is running and try again." });
}

// LIST
router.get("/", async (req, res) => {
    try {
        const [rows] = await db.query(`SELECT ${COLUMNS} FROM students ORDER BY name`);
        res.json(rows);
    } catch (err) {
        fail(res, err);
    }
});

// ONE
router.get("/:id", async (req, res) => {
    const id = parseId(req, res);
    if (!id) return;
    try {
        const [rows] = await db.query(`SELECT ${COLUMNS} FROM students WHERE id = ?`, [id]);
        if (!rows.length) return res.status(404).json({ message: "That record no longer exists." });
        res.json(rows[0]);
    } catch (err) {
        fail(res, err);
    }
});

// CREATE
router.post("/", async (req, res) => {
    const { data, errors } = validateStudent(req.body);
    if (errors) return res.status(400).json({ message: "Some fields need fixing.", errors });
    try {
        const [result] = await db.query(
            `INSERT INTO students (${FIELDS.join(", ")}) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            FIELDS.map((f) => data[f])
        );
        res.status(201).json({ id: result.insertId, ...data });
    } catch (err) {
        fail(res, err);
    }
});

// UPDATE
router.put("/:id", async (req, res) => {
    const id = parseId(req, res);
    if (!id) return;
    const { data, errors } = validateStudent(req.body);
    if (errors) return res.status(400).json({ message: "Some fields need fixing.", errors });
    try {
        const [result] = await db.query(
            `UPDATE students SET ${FIELDS.map((f) => `${f} = ?`).join(", ")} WHERE id = ?`,
            [...FIELDS.map((f) => data[f]), id]
        );
        if (!result.affectedRows) return res.status(404).json({ message: "That record no longer exists." });
        res.json({ id, ...data });
    } catch (err) {
        fail(res, err);
    }
});

// DELETE
router.delete("/:id", async (req, res) => {
    const id = parseId(req, res);
    if (!id) return;
    try {
        const [result] = await db.query("DELETE FROM students WHERE id = ?", [id]);
        if (!result.affectedRows) return res.status(404).json({ message: "That record no longer exists." });
        res.status(204).end();
    } catch (err) {
        fail(res, err);
    }
});

module.exports = router;
