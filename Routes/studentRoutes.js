const express = require("express");
const router = express.Router();
const db = require("../db");

// INSERT
router.post("/", (req, res) => {
    const { name, regNo, email, phone, dob, cgpa, year, semester } = req.body;

    const sql = `
    INSERT INTO students 
    (name, regNo, email, phone, dob, cgpa, year, semester) 
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;

    db.query(sql, [name, regNo, email, phone, dob, cgpa, year, semester],
        (err) => {
            if (err) return res.status(500).json(err);
            res.json({ message: "Student added successfully" });
        });
});

// GET ALL
router.get("/", (req, res) => {
    db.query("SELECT * FROM students", (err, results) => {
        if (err) return res.status(500).json(err);
        res.json(results);
    });
});

// DELETE
router.delete("/:id", (req, res) => {
    db.query("DELETE FROM students WHERE id=?", [req.params.id], (err) => {
        if (err) return res.status(500).json(err);
        res.json({ message: "Student deleted" });
    });
});

module.exports = router;