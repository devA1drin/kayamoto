PRAGMA foreign_keys = ON;

CREATE TABLE books (
  id     INTEGER PRIMARY KEY,
  title  TEXT NOT NULL,
  author TEXT NOT NULL,
  copies INTEGER NOT NULL CHECK (copies >= 0)
);

CREATE TABLE members (
  id   INTEGER PRIMARY KEY,
  name TEXT NOT NULL
);

CREATE TABLE loans (
  id        INTEGER PRIMARY KEY,
  book_id   INTEGER NOT NULL REFERENCES books(id),
  member_id INTEGER NOT NULL REFERENCES members(id),
  borrowed  TEXT NOT NULL,          -- ISO date, e.g. 2026-03-01
  due       TEXT NOT NULL,
  returned  TEXT                    -- NULL while the book is out
);

-- Borrow (in one transaction):
--   SELECT title, copies FROM books WHERE id = ?;          -- must have copies > 0
--   UPDATE books SET copies = copies - 1 WHERE id = ?;
--   INSERT INTO loans(book_id, member_id, borrowed, due)
--     VALUES (?, ?, ?, date(?, '+14 days'));
-- Return:
--   UPDATE loans SET returned = ? WHERE id = ? AND returned IS NULL;
--   UPDATE books SET copies = copies + 1 WHERE id = (SELECT book_id FROM loans WHERE id = ?);
-- Overdue on a date:
--   SELECT l.id, b.title, m.name, l.due FROM loans l
--     JOIN books b ON b.id = l.book_id JOIN members m ON m.id = l.member_id
--    WHERE l.returned IS NULL AND l.due < ? ORDER BY l.due;
-- Delete a book only when it has no open loans:
--   SELECT COUNT(*) FROM loans WHERE book_id = ? AND returned IS NULL;   -- must be 0
--   DELETE FROM books WHERE id = ?;
