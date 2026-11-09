import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.List;
import java.util.Scanner;

public class Main {
    /** Practice rule: serve priority first, but after 2 priority in a row, serve a waiting regular. */
    static final int MAX_PRIORITY_RUN = 2;

    record Served(String name, boolean priority, int runBefore) {}

    static final Deque<String> priority = new ArrayDeque<>(); // FIFO queues
    static final Deque<String> regular = new ArrayDeque<>();
    static final Deque<Served> history = new ArrayDeque<>();  // stack, for UNDO
    static final List<String> servedOrder = new ArrayList<>();
    static int run = 0; // consecutive priority serves

    static void serve() {
        boolean takePriority = !priority.isEmpty() && (run < MAX_PRIORITY_RUN || regular.isEmpty());
        if (!takePriority && regular.isEmpty()) {
            System.out.println("No one waiting");
            return;
        }
        String name = takePriority ? priority.pollFirst() : regular.pollFirst();
        history.push(new Served(name, takePriority, run));
        servedOrder.add(name);
        run = takePriority ? run + 1 : 0;
        System.out.println("Serving " + name + (takePriority ? " (priority)" : " (regular)"));
    }

    static void undo() {
        if (history.isEmpty()) {
            System.out.println("Nothing to undo");
            return;
        }
        Served s = history.pop();
        (s.priority() ? priority : regular).addFirst(s.name()); // back to the front of its line
        servedOrder.remove(servedOrder.size() - 1);
        run = s.runBefore();
        System.out.println("Undo: " + s.name() + " back to the front of " + (s.priority() ? "priority" : "regular"));
    }

    static String join(Iterable<String> xs) {
        String s = String.join(", ", xs);
        return s.isEmpty() ? "-" : s;
    }

    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        while (in.hasNextLine()) {
            String[] c = in.nextLine().trim().split("\\s+");
            switch (c[0].toUpperCase()) {
                case "ARRIVE" -> {
                    if (c.length == 3 && (c[2].equals("P") || c[2].equals("R"))) {
                        (c[2].equals("P") ? priority : regular).addLast(c[1]);
                    } else System.out.println("Use: ARRIVE <name> P|R");
                }
                case "SERVE" -> serve();
                case "UNDO" -> undo();
                case "STATUS" -> System.out.println("Priority: " + join(priority) + " | Regular: " + join(regular)
                        + " | Served: " + join(servedOrder));
                default -> System.out.println("Unknown command");
            }
        }
    }
}
