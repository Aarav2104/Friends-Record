document.getElementById("studentForm").addEventListener("submit", async (e) => {
    e.preventDefault();

    const student = {
    name: document.getElementById("name").value,
    regNo: document.getElementById("regNo").value,
    email: document.getElementById("email").value,
    phone: document.getElementById("phone").value,
    dob: document.getElementById("dob").value,
    cgpa: document.getElementById("cgpa").value,
    year: document.getElementById("year").value,
    semester: document.getElementById("semester").value
};

    await fetch("/api/students", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(student)
    });

    alert("Student Saved!");
    document.getElementById("studentForm").reset();
});