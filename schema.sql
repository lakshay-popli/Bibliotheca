-- PostgreSQL / MySQL Relational Schema for Library Management System (LMS)

-- Enums
CREATE TYPE role_type AS ENUM ('LIBRARIAN', 'PATRON');
CREATE TYPE patron_status AS ENUM ('ACTIVE', 'SUSPENDED', 'EXPIRED');
CREATE TYPE copy_status AS ENUM ('AVAILABLE', 'BORROWED', 'RESERVED', 'MAINTENANCE', 'LOST');
CREATE TYPE copy_condition AS ENUM ('NEW', 'GOOD', 'WORN', 'DAMAGED');
CREATE TYPE loan_status AS ENUM ('ACTIVE', 'RETURNED', 'OVERDUE', 'LOST');
CREATE TYPE reservation_status AS ENUM ('WAITING', 'READY', 'FULFILLED', 'CANCELLED', 'EXPIRED');
CREATE TYPE fine_status AS ENUM ('UNPAID', 'PAID', 'WAIVED');

-- Users Table
CREATE TABLE users (
    id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    role role_type NOT NULL DEFAULT 'PATRON',
    member_code VARCHAR(50) UNIQUE NOT NULL,
    status patron_status NOT NULL DEFAULT 'ACTIVE',
    max_loan_limit INT NOT NULL DEFAULT 5,
    reading_goal INT NOT NULL DEFAULT 12,
    avatar_url VARCHAR(500),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Categories Table
CREATE TABLE categories (
    id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) UNIQUE NOT NULL,
    description TEXT
);

-- Books Table
CREATE TABLE books (
    id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid(),
    isbn VARCHAR(20) UNIQUE NOT NULL,
    title VARCHAR(255) NOT NULL,
    author VARCHAR(255) NOT NULL,
    description TEXT,
    cover_image VARCHAR(500),
    publisher VARCHAR(255),
    publish_year INT,
    page_count INT,
    language VARCHAR(50) DEFAULT 'English',
    total_copies INT DEFAULT 1,
    available_copies INT DEFAULT 1,
    shelf_location VARCHAR(100) DEFAULT 'General Shelf',
    category_id VARCHAR(36) NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Physical Book Copies Table
CREATE TABLE book_copies (
    id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid(),
    barcode VARCHAR(50) UNIQUE NOT NULL,
    book_id VARCHAR(36) NOT NULL REFERENCES books(id) ON DELETE CASCADE,
    status copy_status NOT NULL DEFAULT 'AVAILABLE',
    condition copy_condition NOT NULL DEFAULT 'GOOD',
    shelf_location VARCHAR(100),
    acquired_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Loans Table
CREATE TABLE loans (
    id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id VARCHAR(36) NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    copy_id VARCHAR(36) NOT NULL REFERENCES book_copies(id) ON DELETE RESTRICT,
    issued_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    due_date TIMESTAMP WITH TIME ZONE NOT NULL,
    returned_at TIMESTAMP WITH TIME ZONE,
    renew_count INT DEFAULT 0,
    max_renews INT DEFAULT 2,
    status loan_status NOT NULL DEFAULT 'ACTIVE',
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Reservations Table
CREATE TABLE reservations (
    id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id VARCHAR(36) NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    book_id VARCHAR(36) NOT NULL REFERENCES books(id) ON DELETE CASCADE,
    queue_position INT NOT NULL,
    status reservation_status NOT NULL DEFAULT 'WAITING',
    reserved_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP WITH TIME ZONE,
    fulfilled_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Overdue Fines Table
CREATE TABLE fines (
    id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid(),
    loan_id VARCHAR(36) UNIQUE NOT NULL REFERENCES loans(id) ON DELETE CASCADE,
    user_id VARCHAR(36) NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    overdue_days INT NOT NULL DEFAULT 0,
    status fine_status NOT NULL DEFAULT 'UNPAID',
    paid_at TIMESTAMP WITH TIME ZONE,
    waived_by VARCHAR(36),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indices for Fast Queries
CREATE INDEX idx_books_isbn ON books(isbn);
CREATE INDEX idx_books_category ON books(category_id);
CREATE INDEX idx_copies_barcode ON book_copies(barcode);
CREATE INDEX idx_copies_book ON book_copies(book_id);
CREATE INDEX idx_loans_user ON loans(user_id);
CREATE INDEX idx_loans_status ON loans(status);
CREATE INDEX idx_reservations_book_queue ON reservations(book_id, queue_position);
CREATE INDEX idx_fines_user_status ON fines(user_id, status);
