import java.util.Scanner;

public class Main {
    static final String DIGITS = "0123456789ABCDEF";

    /** Repeated division: collect remainders, then read them in reverse. */
    static String toBase(int n, int base) {
        if (n == 0) return "0";
        StringBuilder sb = new StringBuilder();
        while (n > 0) {
            sb.append(DIGITS.charAt(n % base));
            n /= base;
        }
        return sb.reverse().toString();
    }

    static int ones(int n) {
        int count = 0;
        while (n > 0) {
            count += n & 1; // lowest bit
            n >>= 1;
        }
        return count;
    }

    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        while (in.hasNextLine()) {
            String t = in.nextLine().trim();
            if (t.equalsIgnoreCase("q")) break;
            int n;
            try {
                n = Integer.parseInt(t);
            } catch (NumberFormatException e) {
                System.out.println("Not a number: " + t);
                continue;
            }
            if (n < 0 || n > 65535) {
                System.out.println("Out of range: " + t);
                continue;
            }
            System.out.println(n + ": bin " + toBase(n, 2) + ", oct " + toBase(n, 8) + ", hex " + toBase(n, 16) + ", ones " + ones(n));
        }
    }
}
