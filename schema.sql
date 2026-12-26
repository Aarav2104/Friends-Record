-- Run once to set up the database (MySQL 8+).
CREATE DATABASE IF NOT EXISTS friendsrecord;
USE friendsrecord;

CREATE TABLE IF NOT EXISTS students (
    id         INT AUTO_INCREMENT PRIMARY KEY,
    name       VARCHAR(100) NOT NULL,
    regNo      VARCHAR(30)  NOT NULL UNIQUE,
    email      VARCHAR(120) NOT NULL,
    phone      VARCHAR(20),
    dob        DATE,
    cgpa       DECIMAL(4,2),
    year       VARCHAR(20),
    semester   VARCHAR(20),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Optional: a user that can only read and change rows (least privilege).
-- CREATE USER 'app_user'@'localhost' IDENTIFIED BY 'your_password';
-- GRANT SELECT, INSERT, UPDATE, DELETE ON friendsrecord.* TO 'app_user'@'localhost';
