CREATE TABLE IF NOT EXISTS categories (
  id SERIAL PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS tasks (
  id SERIAL PRIMARY KEY,
  title VARCHAR(100) NOT NULL,
  description TEXT,
  priority VARCHAR(10) NOT NULL DEFAULT 'medium'
    CHECK (priority IN ('high', 'medium', 'low')),
  status VARCHAR(15) NOT NULL DEFAULT 'todo'
    CHECK (status IN ('todo', 'in_progress', 'done')),
  due_date DATE,
  buffer_date DATE,
  category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_buffer_before_due
    CHECK (buffer_date IS NULL OR due_date IS NULL OR buffer_date <= due_date)
);

INSERT INTO categories (name) VALUES ('Kuliah') ON CONFLICT (name) DO NOTHING;
INSERT INTO categories (name) VALUES ('Kerja') ON CONFLICT (name) DO NOTHING;
INSERT INTO categories (name) VALUES ('Pribadi') ON CONFLICT (name) DO NOTHING;