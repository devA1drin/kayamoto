import java.util.ArrayList;
import java.util.List;
import java.util.Scanner;

public class Main {
    static boolean isValid(String s) {
        if (s.length() < 2 || s.length() > 40) return false;
        for (char c : s.toCharArray()) {
            if (!(Character.isLetter(c) || c == ' ' || c == '-' || c == '\'' || c == '.')) return false;
        }
        return true;
    }

    // Capitalise the first letter and any letter after a space or hyphen.
    static String tidy(String s) {
        StringBuilder sb = new StringBuilder();
        boolean up = true;
        for (char c : s.toLowerCase().toCharArray()) {
            sb.append(up ? Character.toUpperCase(c) : c);
            up = (c == ' ' || c == '-');
        }
        return sb.toString();
    }

    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        int n;
        try {
            n = Integer.parseInt(in.nextLine().trim());
        } catch (NumberFormatException e) {
            n = -1;
        }
        if (n < 1 || n > 20) {
            System.out.println("Invalid count");
            return;
        }
        List<String> names = new ArrayList<>();
        for (int k = 1; k <= n; k++) {
            String t = in.nextLine().trim().replaceAll("\\s+", " ");
            if (!isValid(t)) {
                System.out.println("Line " + k + ": invalid");
                continue;
            }
            names.add(tidy(t));
        }
        for (String name : names) System.out.println(name);

        String term = in.hasNextLine() ? in.nextLine().trim().toLowerCase() : "";
        System.out.println("Matches for \"" + term + "\":");
        boolean any = false;
        for (String name : names) {
            if (name.toLowerCase().contains(term)) {
                System.out.println(name);
                any = true;
            }
        }
        if (!any) System.out.println("No match");
    }
}
