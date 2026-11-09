// Capstone sketch: one possible structure, not the only correct one.
// Needs the SQLite JDBC driver on the classpath (org.xerial:sqlite-jdbc).
import java.io.FileWriter;
import java.io.IOException;
import java.io.PrintWriter;
import java.nio.file.Files;
import java.nio.file.Paths;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.Deque;
import java.util.List;
import java.util.Scanner;

/** Abstraction + number system: every document gets a hexadecimal control number. */
abstract class Document {
    protected int id;
    abstract String prefix();
    String controlNo() { return String.format("%s-%04X", prefix(), id); }
    static int parseControl(String s, String prefix) {
        if (!s.toUpperCase().startsWith(prefix + "-")) return -1;
        try { return Integer.parseInt(s.substring(prefix.length() + 1), 16); }
        catch (NumberFormatException e) { return -1; }
    }
}

/** Encapsulation + validation in one place. */
final class Applicant {
    private final String name;
    private final LocalDate birthdate;
    Applicant(String name, LocalDate birthdate) {
        if (!name.matches("[A-Za-z][A-Za-z .'-]{1,59}")) throw new IllegalArgumentException("Invalid name: " + name);
        this.name = name;
        this.birthdate = birthdate;
    }
    String name() { return name; }
    LocalDate birthdate() { return birthdate; }
}

/** Inheritance; composition: the applicant record is created with and owned by the request. */
class ClearanceRequest extends Document {
    final Applicant applicant;
    final String purpose;
    String status = "PENDING";
    ClearanceRequest(int id, Applicant applicant, String purpose) {
        this.id = id;
        this.applicant = applicant;
        this.purpose = purpose;
    }
    String prefix() { return "BC"; }
    @Override public String toString() {
        return controlNo() + " " + applicant.name() + " | " + purpose + " | " + status;
    }
}

/** File handling: append-only audit trail. */
class AuditLog {
    void write(String event) {
        try (PrintWriter w = new PrintWriter(new FileWriter("audit.log", true))) { w.println(event); }
        catch (IOException e) { System.out.println("Warning: audit log not written"); }
    }
}

/** Database manipulation: all SQL lives here (Create, Read, Update, Delete). */
class RequestRepository {
    private final Connection db;
    RequestRepository(Connection db) throws SQLException {
        this.db = db;
        try (Statement st = db.createStatement()) {
            st.execute("CREATE TABLE IF NOT EXISTS requests (id INTEGER PRIMARY KEY, name TEXT NOT NULL, "
                    + "birthdate TEXT NOT NULL, purpose TEXT NOT NULL, status TEXT NOT NULL)");
        }
    }
    int create(Applicant a, String purpose) throws SQLException {
        try (PreparedStatement ps = db.prepareStatement(
                "INSERT INTO requests(name, birthdate, purpose, status) VALUES (?, ?, ?, 'PENDING')",
                Statement.RETURN_GENERATED_KEYS)) {
            ps.setString(1, a.name());
            ps.setString(2, a.birthdate().toString());
            ps.setString(3, purpose);
            ps.executeUpdate();
            try (ResultSet k = ps.getGeneratedKeys()) { k.next(); return k.getInt(1); }
        }
    }
    ClearanceRequest read(int id) throws SQLException {
        try (PreparedStatement ps = db.prepareStatement("SELECT id, name, birthdate, purpose, status FROM requests WHERE id = ?")) {
            ps.setInt(1, id);
            try (ResultSet rs = ps.executeQuery()) { return rs.next() ? map(rs) : null; }
        }
    }
    List<ClearanceRequest> all() throws SQLException {
        List<ClearanceRequest> out = new ArrayList<>();
        try (Statement st = db.createStatement();
             ResultSet rs = st.executeQuery("SELECT id, name, birthdate, purpose, status FROM requests")) {
            while (rs.next()) out.add(map(rs));
        }
        return out;
    }
    void updateStatus(int id, String status) throws SQLException {
        try (PreparedStatement ps = db.prepareStatement("UPDATE requests SET status = ? WHERE id = ?")) {
            ps.setString(1, status);
            ps.setInt(2, id);
            ps.executeUpdate();
        }
    }
    boolean delete(int id) throws SQLException {
        try (PreparedStatement ps = db.prepareStatement("DELETE FROM requests WHERE id = ? AND status = 'PENDING'")) {
            ps.setInt(1, id);
            return ps.executeUpdate() == 1;
        }
    }
    private static ClearanceRequest map(ResultSet rs) throws SQLException {
        ClearanceRequest r = new ClearanceRequest(rs.getInt(1),
                new Applicant(rs.getString(2), LocalDate.parse(rs.getString(3))), rs.getString(4));
        r.status = rs.getString(5);
        return r;
    }
}

public class Main {
    public static void main(String[] args) throws Exception {
        Files.deleteIfExists(Paths.get("clearance.db"));
        Files.deleteIfExists(Paths.get("audit.log"));
        try (Connection db = DriverManager.getConnection("jdbc:sqlite:clearance.db")) {
            RequestRepository repo = new RequestRepository(db);
            AuditLog audit = new AuditLog();
            Deque<Integer> queue = new ArrayDeque<>(); // FIFO: first filed, first processed
            Scanner in = new Scanner(System.in);
            while (in.hasNextLine()) {
                String[] c = in.nextLine().trim().split(" ", 2);
                String arg = c.length > 1 ? c[1].trim() : "";
                switch (c[0]) {
                    case "new" -> {
                        String[] f = arg.split("\\|");
                        if (f.length != 3) { System.out.println("Use: new name|yyyy-mm-dd|purpose"); break; }
                        LocalDate bd;
                        try { bd = LocalDate.parse(f[1].trim()); }
                        catch (DateTimeParseException e) { System.out.println("Invalid birthdate: " + f[1].trim()); break; }
                        if (bd.getYear() < 1900 || !f[2].trim().matches("[A-Za-z ]{3,40}")) { System.out.println("Invalid request"); break; }
                        try {
                            Applicant a = new Applicant(f[0].trim(), bd);
                            int id = repo.create(a, f[2].trim());
                            queue.addLast(id);
                            ClearanceRequest r = repo.read(id);
                            audit.write("FILED " + r.controlNo());
                            System.out.println("Filed " + r.controlNo() + " for " + a.name());
                        } catch (IllegalArgumentException e) { System.out.println(e.getMessage()); }
                    }
                    case "next" -> {
                        ClearanceRequest r = null;
                        while (!queue.isEmpty() && (r = repo.read(queue.pollFirst())) == null) { } // skip cancelled
                        if (r == null) { System.out.println("Queue is empty"); break; }
                        repo.updateStatus(r.id, "RELEASED");
                        audit.write("RELEASED " + r.controlNo());
                        System.out.println("Released " + r.controlNo() + " to " + r.applicant.name());
                    }
                    case "find" -> {
                        int id = Document.parseControl(arg, "BC");
                        ClearanceRequest r = id < 0 ? null : repo.read(id);
                        System.out.println(r == null ? "Not found: " + arg : r.toString());
                    }
                    case "cancel" -> {
                        int id = Document.parseControl(arg, "BC");
                        if (id >= 0 && repo.delete(id)) {
                            queue.remove(id);
                            audit.write("CANCELLED " + arg.toUpperCase());
                            System.out.println("Cancelled " + arg.toUpperCase());
                        } else System.out.println("Cannot cancel " + arg + " (not found or already released)");
                    }
                    case "list" -> {
                        List<ClearanceRequest> all = repo.all();
                        all.sort(Comparator.comparing((ClearanceRequest r) -> r.applicant.name()).thenComparingInt(r -> r.id));
                        all.forEach(System.out::println);
                    }
                    case "export" -> {
                        List<ClearanceRequest> all = repo.all();
                        try (PrintWriter w = new PrintWriter("requests.csv")) {
                            w.println("control,name,purpose,status");
                            for (ClearanceRequest r : all) w.println(r.controlNo() + "," + r.applicant.name() + "," + r.purpose + "," + r.status);
                        }
                        System.out.println("Exported " + all.size() + " request(s) to requests.csv");
                    }
                    default -> System.out.println("Commands: new, next, find, cancel, list, export");
                }
            }
        }
    }
}
