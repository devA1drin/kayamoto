import java.util.Scanner;

public class Main {
    static final String DIGITS = "0123456789ABCDEF";

    static boolean supported(int b) {
        return b == 2 || b == 8 || b == 10 || b == 16;
    }

    /** Positional value: each digit times base^position. Returns -1 and prints why if invalid. */
    static long toDecimal(String text, int base) {
        long value = 0;
        for (char ch : text.toUpperCase().toCharArray()) {
            int d = DIGITS.indexOf(ch);
            if (d < 0 || d >= base) {
                System.out.println("Invalid digit '" + ch + "' for base " + base);
                return -1;
            }
            if (value > (Long.MAX_VALUE - d) / base) {
                System.out.println("Too large");
                return -1;
            }
            value = value * base + d;
        }
        return value;
    }

    /** Repeated division by the target base. */
    static String fromDecimal(long n, int base) {
        if (n == 0) return "0";
        StringBuilder sb = new StringBuilder();
        while (n > 0) {
            sb.append(DIGITS.charAt((int) (n % base)));
            n /= base;
        }
        return sb.reverse().toString();
    }

    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        while (in.hasNextLine()) {
            String[] p = in.nextLine().trim().split("\\s+");
            if (p[0].equalsIgnoreCase("q")) break;
            if (p.length != 3) {
                System.out.println("Use: <from-base> <number> <to-base>");
                continue;
            }
            int from, to;
            try {
                from = Integer.parseInt(p[0]);
                to = Integer.parseInt(p[2]);
            } catch (NumberFormatException e) {
                System.out.println("Unsupported base");
                continue;
            }
            if (!supported(from) || !supported(to)) {
                System.out.println("Unsupported base");
                continue;
            }
            long v = toDecimal(p[1], from);
            if (v >= 0) System.out.println(fromDecimal(v, to));
        }
    }
}
