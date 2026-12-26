// Checks and cleans a record before it reaches the database.
// Returns { data } when the record is fine, or { errors } keyed by field name.

const YEARS = ["1st Year", "2nd Year", "3rd Year", "4th Year"];
const SEMESTERS = ["Sem 1", "Sem 2", "Sem 3", "Sem 4", "Sem 5", "Sem 6", "Sem 7", "Sem 8"];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[0-9 ()-]{7,20}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function text(value) {
    return typeof value === "string" ? value.trim() : value == null ? "" : String(value).trim();
}

function validateStudent(body = {}) {
    const errors = {};
    const data = {};

    data.name = text(body.name);
    if (!data.name) errors.name = "Enter a name.";
    else if (data.name.length > 100) errors.name = "Keep the name under 100 characters.";

    data.regNo = text(body.regNo).toUpperCase();
    if (!data.regNo) errors.regNo = "Enter a registration number.";
    else if (data.regNo.length > 30) errors.regNo = "Keep the registration number under 30 characters.";

    data.email = text(body.email).toLowerCase();
    if (!data.email) errors.email = "Enter an email address.";
    else if (!EMAIL_RE.test(data.email) || data.email.length > 120) errors.email = "Enter an email like name@example.com.";

    data.phone = text(body.phone) || null;
    if (data.phone && !PHONE_RE.test(data.phone)) errors.phone = "Use digits, spaces, +, - or brackets (7 to 20 characters).";

    data.dob = text(body.dob) || null;
    if (data.dob) {
        const d = new Date(data.dob + "T00:00:00Z");
        if (!DATE_RE.test(data.dob) || Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== data.dob) {
            errors.dob = "Enter a real date.";
        } else if (d > new Date()) {
            errors.dob = "Date of birth can't be in the future.";
        }
    }

    const cgpaText = text(body.cgpa);
    if (cgpaText === "") {
        data.cgpa = null;
    } else {
        const n = Number(cgpaText);
        if (!Number.isFinite(n) || n < 0 || n > 10) errors.cgpa = "CGPA must be between 0 and 10.";
        else data.cgpa = Math.round(n * 100) / 100;
    }

    data.year = text(body.year) || null;
    if (data.year && !YEARS.includes(data.year)) errors.year = "Pick a year from the list.";

    data.semester = text(body.semester) || null;
    if (data.semester && !SEMESTERS.includes(data.semester)) errors.semester = "Pick a semester from the list.";

    return Object.keys(errors).length ? { errors } : { data };
}

module.exports = { validateStudent, YEARS, SEMESTERS };
