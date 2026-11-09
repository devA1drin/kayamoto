import java.util.Scanner;

public class Main {
    static boolean isPrime(long n) {
        if (n < 2) return false;
        for (long d = 2; d * d <= n; d++) {
            if (n % d == 0) return false;
        }
        return true;
    }

    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        menu:
        while (in.hasNextLine()) {
            String[] p = in.nextLine().trim().split("\\s+");
            long value = 0;
            boolean hasValue = false;
            if (p.length == 2) {
                try {
                    value = Long.parseLong(p[1]);
                    hasValue = true;
                } catch (NumberFormatException e) {
                    hasValue = false;
                }
            }
            switch (p[0]) {
                case "0":
                    System.out.println("Bye");
                    break menu; // leave the loop
                case "1":
                    if (!hasValue) break;
                    System.out.println(value + (isPrime(value) ? " is prime" : " is not prime"));
                    continue;
                case "2": {
                    if (!hasValue || value < 0) break;
                    long sum = 0, rev = 0;
                    for (long n = value; n > 0; n /= 10) {
                        sum += n % 10;
                        rev = rev * 10 + n % 10;
                    }
                    System.out.println("Digit sum " + sum + ", reversed " + rev);
                    continue;
                }
                case "3":
                    if (!hasValue || value < 1 || value > 12) break;
                    for (int i = 1; i <= 10; i++) System.out.println(value + " x " + i + " = " + value * i);
                    continue;
                case "4":
                    if (!hasValue || value < 1 || value > 20) break;
                    for (int row = 1; row <= value; row++) { // nested loops
                        StringBuilder sb = new StringBuilder();
                        for (int s = 0; s < value - row; s++) sb.append(' ');
                        for (int k = 0; k < 2 * row - 1; k++) sb.append('*');
                        System.out.println(sb);
                    }
                    continue;
                default:
                    break;
            }
            System.out.println("Invalid choice");
        }
    }
}
