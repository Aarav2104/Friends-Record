# 👥 Friends Record Management System

A full-stack web application built using Node.js, Express, and MySQL to manage friends' records efficiently. This project allows users to perform CRUD (Create, Read, Update, Delete) operations with a secure backend setup.

---

## 🚀 Features

* ➕ Add new friend records
* 📋 View all records
* ✏️ Update existing records
* ❌ Delete records
* 🔐 Secure database connection using environment variables
* 📂 Organised backend using routes

---

## 🛠️ Tech Stack

* **Frontend:** HTML, CSS, JavaScript
* **Backend:** Node.js, Express.js
* **Database:** MySQL
* **Version Control:** Git & GitHub

---

## 📁 Project Structure

```
Friends Record Website/
│
├── Public/                # Frontend files
│   ├── index.html
│   ├── view.html
│   ├── style.css
│   └── script.js
│
├── Routes/                # API routes
│   └── studentRoutes.js
│
├── db.js                  # Database connection
├── server.js              # Main server file
├── .env                   # Environment variables (not uploaded)
├── .gitignore
└── package.json
```

---

## 🔐 Environment Variables

Create a `.env` file in the root directory and add:

```
DB_HOST=localhost
DB_USER=app_user
DB_PASSWORD=your_password
DB_NAME=friendsrecord
```

> ⚠️ Do not upload `.env` to GitHub

---

## ⚙️ Installation & Setup

1. Clone the repository:

```
git clone https://github.com/your-username/friends-record-system.git
```

2. Navigate to the project folder:

```
cd friends-record-system
```

3. Install dependencies:

```
npm install
```

4. Start the server:

```
node server.js
```

5. Open in browser:

```
http://localhost:3000
```

---

## 🗄️ Database Setup

1. Create database:

```
CREATE DATABASE friendsrecord;
```

2. Create a table (example):

```
CREATE TABLE friends (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100),
    age INT,
    email VARCHAR(100)
);
```

3. Create a limited user (recommended):

```
CREATE USER 'app_user'@'localhost' IDENTIFIED BY 'your_password';
GRANT SELECT, INSERT, UPDATE, DELETE ON friendsrecord.* TO 'app_user'@'localhost';
```

---

## 🔒 Security Practices

* Used `.env` to store sensitive data
* Avoided hardcoding database credentials
* Implemented least privilege principle for database user

---

## 📸 Demo

👉 Run locally and test all CRUD operations

---

## 📌 Future Improvements

* Add an authentication system 🔑
* Improve UI/UX design 🎨
* Add search & filter functionality 🔍
* Deploy using cloud services ☁️

---

## 👨‍💻 Author

**Aarav Garg**
BTech CSE | Frontend & Full Stack Developer

---

## ⭐ Acknowledgement

This project was developed as part of academic learning and to strengthen full-stack development skills.

---
