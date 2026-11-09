// Capstone sketch: one possible structure, not the only correct one.
// Needs the SQLite JDBC driver on the classpath (org.xerial:sqlite-jdbc).
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Scanner;

/** Abstraction + inheritance. */
abstract class Person {
    protected final String surname, given;
    Person(String surname, String given) { this.surname = surname; this.given = given; }
    String displayName() { return surname + ", " + given; }
}

class Student extends Person {
    final String studentNo, program;
    Student(String no, String surname, String given, String program) {
        super(surname, given);
        this.studentNo = no;
        this.program = program;
    }
}

/** Encapsulation: units are validated once, in the constructor. */
final class Course {
    private final String code, title;
    private final int units;
    Course(String code, String title, int units) {
        if (!code.matches("[A-Z]{2,4}[0-9]{2,3}") || units < 1 || units > 6) throw new IllegalArgumentException("Invalid course: " + code);
        this.code = code;
        this.title = title;
        this.units = units;
    }
    String code() { return code; }
    String title() { return title; }
    int units() { return units; }
}

/** Database manipulation (CRUD) for students, courses and enrollments. */
class Registrar {
    static final int UNIT_LIMIT = 24;            // practice rule
    static final double FEE_PER_UNIT = 500.00;   // practice rule, not a real tuition rate
    private final Connection db;

    Registrar(Connection db) throws SQLException {
        this.db = db;
        try (Statement st = db.createStatement()) {
            st.execute("PRAGMA foreign_keys = ON");
            st.execute("CREATE TABLE students (student_no TEXT PRIMARY KEY, surname TEXT NOT NULL, given TEXT NOT NULL, program TEXT NOT NULL)");
            st.execute("CREATE TABLE courses (code TEXT PRIMARY KEY, title TEXT NOT NULL, units INTEGER NOT NULL CHECK (units BETWEEN 1 AND 6))");
            st.execute("CREATE TABLE enrollments (student_no TEXT NOT NULL REFERENCES students(student_no), "
                    + "code TEXT NOT NULL REFERENCES courses(code), PRIMARY KEY (student_no, code))");
        }
    }

    boolean addStudent(Student s) throws SQLException {
        try (PreparedStatement ps = db.prepareStatement("INSERT OR IGNORE INTO students VALUES (?, ?, ?, ?)")) {
            ps.setString(1, s.studentNo); ps.setString(2, s.surname); ps.setString(3, s.given); ps.setString(4, s.program);
            return ps.executeUpdate() == 1;
        }
    }

    void addCourse(Course c) throws SQLException {
        try (PreparedStatement ps = db.prepareStatement("INSERT INTO courses VALUES (?, ?, ?)")) {
            ps.setString(1, c.code()); ps.setString(2, c.title()); ps.setInt(3, c.units());
            ps.executeUpdate();
        }
    }

    int scalar(String sql, String... args) throws SQLException {
        try (PreparedStatement ps = db.prepareStatement(sql)) {
            for (int i = 0; i < args.length; i++) ps.setString(i + 1, args[i]);
            try (ResultSet rs = ps.executeQuery()) { return rs.next() ? rs.getInt(1) : 0; }
        }
    }

    int units(String no) throws SQLException {
        return scalar("SELECT COALESCE(SUM(c.units), 0) FROM enrollments e JOIN courses c ON c.code = e.code WHERE e.student_no = ?", no);
    }

    String enroll(String no, String code) throws SQLException {
        if (scalar("SELECT COUNT(*) FROM students WHERE student_no = ?", no) == 0) return "No such student: " + no;
        int courseUnits = scalar("SELECT units FROM courses WHERE code = ?", code);
        if (courseUnits == 0) return "No such course: " + code;
        if (scalar("SELECT COUNT(*) FROM enrollments WHERE student_no = ? AND code = ?", no, code) > 0) return "Already enrolled: " + no + " " + code;
        if (units(no) + courseUnits > UNIT_LIMIT) return "Unit limit reached for " + no;
        try (PreparedStatement ps = db.prepareStatement("INSERT INTO enrollments VALUES (?, ?)")) {
            ps.setString(1, no); ps.setString(2, code);
            ps.executeUpdate();
        }
        return "Enrolled " + no + " in " + code;
    }

    String drop(String no, String code) throws SQLException {
        try (PreparedStatement ps = db.prepareStatement("DELETE FROM enrollments WHERE student_no = ? AND code = ?")) {
            ps.setString(1, no); ps.setString(2, code);
            return ps.executeUpdate() == 1 ? "Dropped " + no + " from " + code : "Not enrolled: " + no + " " + code;
        }
    }

    List<Student> students() throws SQLException {
        List<Student> out = new ArrayList<>(); // ArrayList handling
        try (Statement st = db.createStatement(); ResultSet rs = st.executeQuery("SELECT * FROM students")) {
            while (rs.next()) out.add(new Student(rs.getString(1), rs.getString(2), rs.getString(3), rs.getString(4)));
        }
        return out;
    }
}

public class Main {
    /** File handling with input validation: skip bad rows and say which ones. */
    static void importCsv(Registrar reg, Path file) throws Exception {
        List<String> lines = Files.readAllLines(file);
        int imported = 0;
        List<Integer> skipped = new ArrayList<>();
        for (int i = 1; i < lines.size(); i++) { // line 1 is the header
            String[] f = lines.get(i).split(",");
            boolean ok = f.length == 4 && f[0].matches("\\d{4}-\\d{4}") && !f[1].isBlank() && !f[2].isBlank() && !f[3].isBlank();
            if (ok && reg.addStudent(new Student(f[0], f[1].trim(), f[2].trim(), f[3].trim()))) imported++;
            else skipped.add(i + 1);
        }
        StringBuilder sb = new StringBuilder("Imported " + imported + " students, skipped " + skipped.size());
        if (!skipped.isEmpty()) {
            sb.append(" (line ");
            for (int k = 0; k < skipped.size(); k++) sb.append(k == 0 ? "" : ", ").append(skipped.get(k));
            sb.append(")");
        }
        System.out.println(sb);
    }

    public static void main(String[] args) throws Exception {
        try (Connection db = DriverManager.getConnection("jdbc:sqlite::memory:")) {
            Registrar reg = new Registrar(db);
            Scanner in = new Scanner(System.in);
            while (in.hasNextLine()) {
                String[] c = in.nextLine().trim().split(" ", 2);
                String arg = c.length > 1 ? c[1].trim() : "";
                switch (c[0]) {
                    case "import" -> {
                        if (Files.exists(Paths.get(arg))) importCsv(reg, Paths.get(arg));
                        else System.out.println("File not found: " + arg);
                    }
                    case "course" -> {
                        String[] f = arg.split("\\|");
                        try {
                            Course course = new Course(f[0], f[1], Integer.parseInt(f[2]));
                            reg.addCourse(course);
                            System.out.println("Course " + course.code() + " added");
                        } catch (RuntimeException e) {
                            System.out.println("Invalid course: " + f[0]);
                        }
                    }
                    case "enroll", "drop" -> {
                        String[] f = arg.split(" ");
                        if (f.length != 2) { System.out.println("Use: " + c[0] + " <student-no> <code>"); break; }
                        System.out.println(c[0].equals("enroll") ? reg.enroll(f[0], f[1]) : reg.drop(f[0], f[1]));
                    }
                    case "report" -> {
                        List<Student> list = reg.students();
                        list.sort(Comparator.comparing((Student s) -> s.surname).thenComparing(s -> s.given));
                        for (Student s : list) {
                            int u = reg.units(s.studentNo);
                            long amount = Math.round(u * Registrar.FEE_PER_UNIT);
                            System.out.printf(Locale.US, "%s (%s) %d units, PHP %.2f, ref 0x%X%n", s.displayName(), s.studentNo, u, (double) amount, amount);
                        }
                    }
                    default -> System.out.println("Commands: import, course, enroll, drop, report");
                }
            }
        }
    }
}
