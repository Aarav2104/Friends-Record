const test = require("node:test");
const assert = require("node:assert");
const { validateStudent } = require("../Routes/validate");

const good = { name: " Riya Sharma ", regNo: "21bce1001", email: "Riya@Example.com", phone: "+91 98765 43210",
    dob: "2004-05-17", cgpa: "8.456", year: "3rd Year", semester: "Sem 5" };

test("accepts and cleans a full record", () => {
    const { data, errors } = validateStudent(good);
    assert.equal(errors, undefined);
    assert.equal(data.name, "Riya Sharma");
    assert.equal(data.regNo, "21BCE1001");
    assert.equal(data.email, "riya@example.com");
    assert.equal(data.cgpa, 8.46);
});

test("optional fields may be empty", () => {
    const { data, errors } = validateStudent({ name: "A", regNo: "R1", email: "a@b.co", phone: "", dob: "", cgpa: "", year: "", semester: "" });
    assert.equal(errors, undefined);
    assert.deepEqual([data.phone, data.dob, data.cgpa, data.year, data.semester], [null, null, null, null, null]);
});

test("rejects bad values with a message per field", () => {
    const { errors } = validateStudent({ name: "", regNo: "", email: "nope", phone: "abc", dob: "2004-02-31",
        cgpa: "11", year: "Year", semester: "Semester" });
    assert.deepEqual(Object.keys(errors).sort(), ["cgpa", "dob", "email", "name", "phone", "regNo", "semester", "year"]);
});

test("rejects a birth date in the future", () => {
    const { errors } = validateStudent({ ...good, dob: "2999-01-01" });
    assert.ok(errors.dob);
});
