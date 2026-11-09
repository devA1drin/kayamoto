// Needs the SQLite JDBC driver on the classpath (org.xerial:sqlite-jdbc), e.g.
//   javac Main.java && java -cp ".:sqlite-jdbc.jar:slf4j-api.jar" Main
import java.nio.file.Files;
import java.nio.file.Paths;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.Scanner;

public class Main {
    static final String SCHEMA = """
            CREATE TABLE contacts (
              id     INTEGER PRIMARY KEY AUTOINCREMENT,
              name   TEXT NOT NULL CHECK (length(trim(name)) > 0),
              mobile TEXT NOT NULL UNIQUE,
              city   TEXT
            )""";

    static boolean validMobile(String m) {
        return m.matches("09\\d{9}"); // 11 digits, e.g. 09171234567
    }

    public static void main(String[] args) throws Exception {
        Files.deleteIfExists(Paths.get("contacts.db")); // fresh file so ids start at 1
        try (Connection db = DriverManager.getConnection("jdbc:sqlite:contacts.db")) {
            try (Statement st = db.createStatement()) {
                st.execute(SCHEMA);
            }
            Scanner in = new Scanner(System.in);
            while (in.hasNextLine()) {
                String line = in.nextLine().trim();
                String[] c = line.split(" ", 2);
                try {
                    switch (c[0]) {
                        case "add" -> add(db, c.length > 1 ? c[1] : "");
                        case "list" -> list(db);
                        case "update" -> update(db, c.length > 1 ? c[1] : "");
                        case "delete" -> delete(db, Integer.parseInt(c[1].trim()));
                        default -> System.out.println("Unknown command");
                    }
                } catch (NumberFormatException | ArrayIndexOutOfBoundsException e) {
                    System.out.println("Invalid command: " + line);
                }
            }
        }
    }

    // Create
    static void add(Connection db, String args) throws SQLException {
        String[] f = args.split("\\|", -1);
        if (f.length != 3 || f[0].isBlank()) {
            System.out.println("Use: add name|mobile|city");
            return;
        }
        if (!validMobile(f[1].trim())) {
            System.out.println("Invalid mobile: " + f[1].trim());
            return;
        }
        String sql = "INSERT INTO contacts(name, mobile, city) VALUES (?, ?, ?)";
        try (PreparedStatement ps = db.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            ps.setString(1, f[0].trim());
            ps.setString(2, f[1].trim());
            ps.setString(3, f[2].trim());
            ps.executeUpdate();
            try (ResultSet k = ps.getGeneratedKeys()) {
                k.next();
                System.out.println("Added #" + k.getInt(1));
            }
        } catch (SQLException e) {
            if (e.getMessage().contains("UNIQUE")) System.out.println("Duplicate mobile: " + f[1].trim());
            else throw e;
        }
    }

    // Read
    static void list(Connection db) throws SQLException {
        try (Statement st = db.createStatement();
             ResultSet rs = st.executeQuery("SELECT id, name, mobile, city FROM contacts ORDER BY id")) {
            boolean any = false;
            while (rs.next()) {
                any = true;
                System.out.println(rs.getInt(1) + " " + rs.getString(2) + " " + rs.getString(3) + " " + rs.getString(4));
            }
            if (!any) System.out.println("(no contacts)");
        }
    }

    // Update: "update <id> city=<value>" or "update <id> mobile=<value>"
    static void update(Connection db, String args) throws SQLException {
        String[] p = args.split(" ", 2);
        int id = Integer.parseInt(p[0]);
        String[] kv = p[1].split("=", 2);
        String column = switch (kv[0]) { // whitelist: never build SQL from raw input
            case "city" -> "city";
            case "mobile" -> "mobile";
            default -> null;
        };
        if (column == null || kv.length < 2) {
            System.out.println("You can update city or mobile");
            return;
        }
        if (column.equals("mobile") && !validMobile(kv[1])) {
            System.out.println("Invalid mobile: " + kv[1]);
            return;
        }
        try (PreparedStatement ps = db.prepareStatement("UPDATE contacts SET " + column + " = ? WHERE id = ?")) {
            ps.setString(1, kv[1].trim());
            ps.setInt(2, id);
            System.out.println(ps.executeUpdate() == 1 ? "Updated #" + id : "No contact #" + id);
        }
    }

    // Delete
    static void delete(Connection db, int id) throws SQLException {
        try (PreparedStatement ps = db.prepareStatement("DELETE FROM contacts WHERE id = ?")) {
            ps.setInt(1, id);
            System.out.println(ps.executeUpdate() == 1 ? "Deleted #" + id : "No contact #" + id);
        }
    }
}
