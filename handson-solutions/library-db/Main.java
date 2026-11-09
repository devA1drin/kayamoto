// Needs the SQLite JDBC driver on the classpath (org.xerial:sqlite-jdbc).
import java.nio.file.Files;
import java.nio.file.Paths;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.Scanner;
import java.util.regex.Pattern;

public class Main {
    static final Pattern DATE = Pattern.compile("\\d{4}-\\d{2}-\\d{2}");
    static Connection db;

    public static void main(String[] args) throws Exception {
        Files.deleteIfExists(Paths.get("library.db"));
        db = DriverManager.getConnection("jdbc:sqlite:library.db");
        try (Statement st = db.createStatement()) {
            st.execute("PRAGMA foreign_keys = ON");
            st.execute("CREATE TABLE books (id INTEGER PRIMARY KEY, title TEXT NOT NULL, author TEXT NOT NULL, copies INTEGER NOT NULL CHECK (copies >= 0))");
            st.execute("CREATE TABLE members (id INTEGER PRIMARY KEY, name TEXT NOT NULL)");
            st.execute("CREATE TABLE loans (id INTEGER PRIMARY KEY, book_id INTEGER NOT NULL REFERENCES books(id), member_id INTEGER NOT NULL REFERENCES members(id), borrowed TEXT NOT NULL, due TEXT NOT NULL, returned TEXT)");
        }
        Scanner in = new Scanner(System.in);
        while (in.hasNextLine()) {
            String line = in.nextLine().trim();
            String[] c = line.split(" ", 2);
            String rest = c.length > 1 ? c[1] : "";
            try {
                switch (c[0]) {
                    case "book" -> addBook(rest);
                    case "member" -> addMember(rest);
                    case "borrow" -> borrow(rest.split(" "));
                    case "return" -> giveBack(rest.split(" "));
                    case "overdue" -> overdue(rest);
                    case "delete-book" -> deleteBook(Integer.parseInt(rest));
                    default -> System.out.println("Unknown command");
                }
            } catch (NumberFormatException | ArrayIndexOutOfBoundsException e) {
                System.out.println("Invalid command: " + line);
            }
        }
        db.close();
    }

    static int insert(String sql, Object... values) throws SQLException {
        try (PreparedStatement ps = db.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            for (int i = 0; i < values.length; i++) ps.setObject(i + 1, values[i]);
            ps.executeUpdate();
            try (ResultSet k = ps.getGeneratedKeys()) {
                k.next();
                return k.getInt(1);
            }
        }
    }

    static void addBook(String args) throws SQLException {
        String[] f = args.split("\\|");
        int copies = f.length == 3 ? Integer.parseInt(f[2].trim()) : -1;
        if (f.length != 3 || f[0].isBlank() || f[1].isBlank() || copies < 0) {
            System.out.println("Use: book title|author|copies");
            return;
        }
        System.out.println("Book #" + insert("INSERT INTO books(title, author, copies) VALUES (?, ?, ?)", f[0].trim(), f[1].trim(), copies) + " added");
    }

    static void addMember(String name) throws SQLException {
        if (name.isBlank()) {
            System.out.println("Name required");
            return;
        }
        System.out.println("Member #" + insert("INSERT INTO members(name) VALUES (?)", name.trim()) + " added");
    }

    static String one(String sql, Object... values) throws SQLException {
        try (PreparedStatement ps = db.prepareStatement(sql)) {
            for (int i = 0; i < values.length; i++) ps.setObject(i + 1, values[i]);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() ? rs.getString(1) : null;
            }
        }
    }

    /** borrow <memberId> <bookId> <date>: one transaction so copies and loans stay consistent. */
    static void borrow(String[] a) throws SQLException {
        int member = Integer.parseInt(a[0]), book = Integer.parseInt(a[1]);
        if (!DATE.matcher(a[2]).matches()) {
            System.out.println("Invalid date: " + a[2]);
            return;
        }
        String who = one("SELECT name FROM members WHERE id = ?", member);
        String title = one("SELECT title FROM books WHERE id = ?", book);
        if (who == null || title == null) {
            System.out.println("Unknown member or book");
            return;
        }
        db.setAutoCommit(false);
        try {
            int copies = Integer.parseInt(one("SELECT copies FROM books WHERE id = ?", book));
            if (copies == 0) {
                db.rollback();
                System.out.println("No copies left: " + title);
                return;
            }
            try (PreparedStatement ps = db.prepareStatement("UPDATE books SET copies = copies - 1 WHERE id = ?")) {
                ps.setInt(1, book);
                ps.executeUpdate();
            }
            int id = insert("INSERT INTO loans(book_id, member_id, borrowed, due) VALUES (?, ?, ?, date(?, '+14 days'))", book, member, a[2], a[2]);
            db.commit();
            System.out.println("Loan #" + id + ": " + title + " to " + who + ", due " + one("SELECT due FROM loans WHERE id = ?", id));
        } catch (SQLException e) {
            db.rollback();
            throw e;
        } finally {
            db.setAutoCommit(true);
        }
    }

    /** return <loanId> <date> */
    static void giveBack(String[] a) throws SQLException {
        int loan = Integer.parseInt(a[0]);
        db.setAutoCommit(false);
        try (PreparedStatement up = db.prepareStatement("UPDATE loans SET returned = ? WHERE id = ? AND returned IS NULL")) {
            up.setString(1, a[1]);
            up.setInt(2, loan);
            if (up.executeUpdate() == 0) {
                db.rollback();
                System.out.println("No open loan #" + loan);
                return;
            }
            try (PreparedStatement ps = db.prepareStatement("UPDATE books SET copies = copies + 1 WHERE id = (SELECT book_id FROM loans WHERE id = ?)")) {
                ps.setInt(1, loan);
                ps.executeUpdate();
            }
            db.commit();
            System.out.println("Returned loan #" + loan);
        } catch (SQLException e) {
            db.rollback();
            throw e;
        } finally {
            db.setAutoCommit(true);
        }
    }

    static void overdue(String date) throws SQLException {
        String sql = "SELECT l.id, b.title, m.name, l.due FROM loans l JOIN books b ON b.id = l.book_id "
                + "JOIN members m ON m.id = l.member_id WHERE l.returned IS NULL AND l.due < ? ORDER BY l.due";
        try (PreparedStatement ps = db.prepareStatement(sql)) {
            ps.setString(1, date);
            try (ResultSet rs = ps.executeQuery()) {
                boolean any = false;
                while (rs.next()) {
                    any = true;
                    System.out.println("Overdue on " + date + ": loan #" + rs.getInt(1) + " " + rs.getString(2)
                            + " (" + rs.getString(3) + "), due " + rs.getString(4));
                }
                if (!any) System.out.println("Nothing overdue on " + date);
            }
        }
    }

    static void deleteBook(int id) throws SQLException {
        int open = Integer.parseInt(one("SELECT COUNT(*) FROM loans WHERE book_id = ? AND returned IS NULL", id));
        if (open > 0) {
            System.out.println("Cannot delete book #" + id + ": it has open loans");
            return;
        }
        try (PreparedStatement ps = db.prepareStatement("DELETE FROM books WHERE id = ?")) {
            ps.setInt(1, id);
            System.out.println(ps.executeUpdate() == 1 ? "Deleted book #" + id : "No book #" + id);
        } catch (SQLException e) { // past loans still reference it
            System.out.println("Cannot delete book #" + id + ": it has loan history");
        }
    }
}
