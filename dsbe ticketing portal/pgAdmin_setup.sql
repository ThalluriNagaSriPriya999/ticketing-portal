-- ══════════════════════════════════════════════════════════
--  SupportDesk – PostgreSQL Setup Script
--  Run this in pgAdmin Query Tool (after creating the DB)
-- ══════════════════════════════════════════════════════════

-- STEP 1: Create the database (run this line alone first)
-- CREATE DATABASE supportdesk;

-- STEP 2: Connect to supportdesk database in pgAdmin, then run the rest below:

-- ─────────────────────────────────────────────
-- USERS TABLE
-- Spring Boot auto-creates this via ddl-auto=update
-- But you can also create it manually here:
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
    id       BIGSERIAL PRIMARY KEY,
    name     VARCHAR(100)  NOT NULL,
    email    VARCHAR(150)  UNIQUE NOT NULL,
    username VARCHAR(50)   UNIQUE NOT NULL,
    password VARCHAR(255)  NOT NULL,   -- BCrypt hashed (never plain text)
    role     VARCHAR(20)   NOT NULL    -- 'admin' or 'customer'
);

-- ─────────────────────────────────────────────
-- VERIFY TABLE WAS CREATED
-- ─────────────────────────────────────────────
SELECT * FROM users;

-- ─────────────────────────────────────────────
-- OPTIONAL: Seed one default admin manually
-- NOTE: The password below is BCrypt hash of "Admin@123"
-- You can sign up normally from the UI instead — this is just for reference
-- ─────────────────────────────────────────────
-- INSERT INTO users (name, email, username, password, role)
-- VALUES (
--     'Super Admin',
--     'admin@supportdesk.io',
--     'superadmin',
--     '$2a$10$7QJ5qM1kXf3z8pN2wR6YuOeKtLmH4DvS9cIaBjEgFhWoZpXyVuC3e',
--     'admin'
-- );

-- ─────────────────────────────────────────────
-- USEFUL QUERIES FOR DEBUGGING
-- ─────────────────────────────────────────────

-- View all users:
-- SELECT id, name, email, username, role FROM users;

-- Delete a user by username (for testing):
-- DELETE FROM users WHERE username = 'testuser';

-- Check if username exists:
-- SELECT COUNT(*) FROM users WHERE username = 'john';

-- Change a user's role:
-- UPDATE users SET role = 'admin' WHERE username = 'john';

-- Reset (clear all users):
-- TRUNCATE TABLE users RESTART IDENTITY;
