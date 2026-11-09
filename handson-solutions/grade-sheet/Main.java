import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Scanner;

public class Main {
    static final int PASSING = 75;
    static final int MAX_SCORE = 100;

    static class Student {
        final String name;
        final int[] scores = new int[3]; // fixed-size array per student

        Student(String name, int a, int b, int c) {
            this.name = name;
            scores[0] = a;
            scores[1] = b;
            scores[2] = c;
        }

        double average() {
            int sum = 0;
            for (int s : scores) sum += s;
            return sum / 3.0;
        }

        String remark() {
            return average() >= PASSING ? "Passed" : "Failed";
        }
    }

    /** Returns a Student, or null if the line is not "name s1 s2 s3" with scores 0..100. */
    static Student parse(String line) {
        String[] p = line.trim().split("\\s+");
        if (p.length != 4) return null;
        int[] v = new int[3];
        for (int i = 0; i < 3; i++) {
            try {
                v[i] = Integer.parseInt(p[i + 1]);
            } catch (NumberFormatException e) {
                return null;
            }
            if (v[i] < 0 || v[i] > MAX_SCORE) return null;
        }
        return new Student(p[0], v[0], v[1], v[2]);
    }

    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        int n = 0;
        while (n < 1 || n > 50) {
            String line = in.nextLine().trim();
            try {
                n = Integer.parseInt(line);
            } catch (NumberFormatException e) {
                n = 0;
            }
            if (n < 1 || n > 50) System.out.println("Enter a number from 1 to 50:");
        }

        List<Student> list = new ArrayList<>(); // ArrayList of records
        while (list.size() < n) {
            Student s = parse(in.nextLine());
            if (s == null) System.out.println("Invalid line, re-enter:");
            else list.add(s);
        }

        list.sort(Comparator.comparingDouble(Student::average).reversed().thenComparing(s -> s.name));

        System.out.printf(Locale.US, "%-10s%7s  %s%n", "NAME", "AVERAGE", "REMARK");
        double total = 0;
        int passed = 0;
        for (Student s : list) {
            System.out.printf(Locale.US, "%-10s%7.2f  %s%n", s.name, s.average(), s.remark());
            total += s.average();
            if (s.average() >= PASSING) passed++;
        }
        System.out.printf(Locale.US, "Class average: %.2f%n", total / list.size());
        System.out.println("Passed: " + passed + " of " + list.size());

        // Searching: "find <name>" (linear search; the list is sorted by average, not by name)
        while (in.hasNextLine()) {
            String[] cmd = in.nextLine().trim().split("\\s+", 2);
            if (cmd.length < 2 || !cmd[0].equalsIgnoreCase("find")) continue;
            int rank = -1;
            for (int i = 0; i < list.size(); i++) {
                if (list.get(i).name.equalsIgnoreCase(cmd[1])) {
                    rank = i;
                    break;
                }
            }
            if (rank < 0) System.out.println("Not found: " + cmd[1]);
            else {
                Student s = list.get(rank);
                System.out.printf(Locale.US, "Found: %s %.2f rank %d%n", s.name, s.average(), rank + 1);
            }
        }
    }
}
