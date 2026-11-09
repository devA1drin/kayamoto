import java.util.Locale;
import java.util.Scanner;

public class Main {
    // Practice fare table (made up for this exercise, not an LTFRB fare matrix).
    static final double BASE_FARE = 15.00;
    static final double BASE_KM = 4;
    static final double PER_KM = 2.00;
    static final double DISCOUNT = 0.20;
    static final double MAX_KM = 50;

    static double fare(double km, char category) {
        double extraKm = Math.ceil(Math.max(0, km - BASE_KM)); // every started kilometre counts
        double fare = BASE_FARE + extraKm * PER_KM;
        if (category == 'S' || category == 'E' || category == 'D') fare *= 1 - DISCOUNT;
        return Math.round(fare * 100) / 100.0;
    }

    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        int passengers = 0;
        double total = 0;
        while (in.hasNextLine()) {
            String[] p = in.nextLine().trim().split("\\s+");
            if (p[0].equals("0")) break;
            double km;
            try {
                km = Double.parseDouble(p[0]);
            } catch (NumberFormatException e) {
                km = -1;
            }
            if (km <= 0 || km > MAX_KM) {
                System.out.println("Invalid distance: " + p[0]);
                continue;
            }
            if (p.length != 2 || p[1].length() != 1 || "RSED".indexOf(p[1].charAt(0)) < 0) {
                System.out.println("Invalid category: " + (p.length > 1 ? p[1] : "(none)"));
                continue;
            }
            double f = fare(km, p[1].charAt(0));
            passengers++;
            total += f;
            System.out.printf(Locale.US, "%.1f km %s: %.2f%n", km, p[1], f);
        }
        System.out.printf(Locale.US, "Passengers: %d  Total: %.2f%n", passengers, total);
    }
}
