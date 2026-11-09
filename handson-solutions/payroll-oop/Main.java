import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Scanner;

/** Composition: a payslip only exists inside the employee that issued it. */
final class Payslip {
    final double gross, net;

    Payslip(double gross, double net) {
        this.gross = gross;
        this.net = net;
    }
}

/** Abstraction + encapsulation: fields are private; subclasses supply only the pay rule. */
abstract class Employee {
    private final int id;
    private final String name;
    private Employee supervisor; // association: both objects live independently
    private final List<Payslip> payslips = new ArrayList<>(); // composition

    Employee(int id, String name) {
        if (name == null || name.isBlank()) throw new IllegalArgumentException("name required");
        this.id = id;
        this.name = name;
    }

    int getId() { return id; }
    String getName() { return name; }
    Employee getSupervisor() { return supervisor; }
    void setSupervisor(Employee s) { supervisor = s; }

    abstract String kind();
    abstract double gross();
    double deduction() { return 0; }

    Payslip issuePayslip() {
        Payslip p = new Payslip(gross(), gross() - deduction());
        payslips.add(p);
        return p;
    }

    List<Payslip> history() { return Collections.unmodifiableList(payslips); }
}

class Regular extends Employee {
    static final double CONTRIBUTION = 0.05; // practice rule, not an actual deduction table
    private final double monthly;

    Regular(int id, String name, double monthly) {
        super(id, name);
        if (monthly <= 0) throw new IllegalArgumentException("salary must be positive");
        this.monthly = monthly;
    }

    String kind() { return "Regular"; }
    double gross() { return monthly; }
    @Override double deduction() { return monthly * CONTRIBUTION; }
}

class Contractual extends Employee {
    private final double dailyRate;
    private final int days;

    Contractual(int id, String name, double dailyRate, int days) {
        super(id, name);
        if (dailyRate <= 0 || days < 0 || days > 31) throw new IllegalArgumentException("bad rate or days");
        this.dailyRate = dailyRate;
        this.days = days;
    }

    String kind() { return "Contractual"; }
    double gross() { return dailyRate * days; }
}

/** Aggregation: a department lists employees but does not own them. */
class Department {
    private final Map<Integer, Employee> members = new LinkedHashMap<>();

    void add(Employee e) {
        if (members.containsKey(e.getId())) throw new IllegalArgumentException("duplicate id " + e.getId());
        members.put(e.getId(), e);
    }

    Employee find(int id) { return members.get(id); }
    Iterable<Employee> all() { return members.values(); }
}

public class Main {
    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        Department dept = new Department();
        while (in.hasNextLine()) {
            String line = in.nextLine().trim();
            if (line.equalsIgnoreCase("end")) break;
            String[] p = line.split("\\s+");
            try {
                Employee e;
                int sup = -1;
                if (p[0].equals("R") && (p.length == 4 || p.length == 5)) {
                    e = new Regular(Integer.parseInt(p[1]), p[2], Double.parseDouble(p[3]));
                    if (p.length == 5) sup = Integer.parseInt(p[4]);
                } else if (p[0].equals("C") && (p.length == 5 || p.length == 6)) {
                    e = new Contractual(Integer.parseInt(p[1]), p[2], Double.parseDouble(p[3]), Integer.parseInt(p[4]));
                    if (p.length == 6) sup = Integer.parseInt(p[5]);
                } else {
                    System.out.println("Skipped: " + line);
                    continue;
                }
                if (sup >= 0) {
                    Employee s = dept.find(sup);
                    if (s == null) throw new IllegalArgumentException("unknown supervisor " + sup);
                    e.setSupervisor(s);
                }
                dept.add(e);
            } catch (IllegalArgumentException ex) { // includes NumberFormatException
                System.out.println("Skipped: " + line);
            }
        }
        double total = 0;
        for (Employee e : dept.all()) { // polymorphism: gross() and deduction() per type
            Payslip ps = e.issuePayslip();
            total += ps.net;
            String sup = e.getSupervisor() == null ? "" : "  supervisor " + e.getSupervisor().getName();
            System.out.printf(Locale.US, "%d %-8s %-12s gross %.2f  net %.2f%s%n",
                    e.getId(), e.getName(), e.kind(), ps.gross, ps.net, sup);
        }
        System.out.printf(Locale.US, "Department total net: %.2f%n", total);
    }
}
