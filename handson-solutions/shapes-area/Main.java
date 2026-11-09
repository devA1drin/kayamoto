import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Scanner;

/** Abstraction: every shape can describe itself and report its area. */
abstract class Shape {
    abstract double area();

    abstract String describe();

    static double positive(double v) {
        if (!(v > 0)) throw new IllegalArgumentException("dimension must be positive");
        return v;
    }
}

class Circle extends Shape {
    private final double r; // encapsulated, validated in the constructor

    Circle(double r) {
        this.r = positive(r);
    }

    double area() {
        return Math.PI * r * r;
    }

    String describe() {
        return String.format(Locale.US, "Circle(r=%.2f)", r);
    }
}

class Rectangle extends Shape {
    protected final double w, h;

    Rectangle(double w, double h) {
        this.w = positive(w);
        this.h = positive(h);
    }

    double area() {
        return w * h;
    }

    String describe() {
        return String.format(Locale.US, "Rectangle(%.2f x %.2f)", w, h);
    }
}

/** Inheritance: a square is a rectangle with equal sides; it overrides only describe(). */
class Square extends Rectangle {
    Square(double side) {
        super(side, side);
    }

    @Override
    String describe() {
        return String.format(Locale.US, "Square(%.2f)", w);
    }
}

public class Main {
    static Shape parse(String[] p) {
        switch (p[0].toLowerCase()) {
            case "circle":
                return p.length == 2 ? new Circle(Double.parseDouble(p[1])) : null;
            case "rect":
                return p.length == 3 ? new Rectangle(Double.parseDouble(p[1]), Double.parseDouble(p[2])) : null;
            case "square":
                return p.length == 2 ? new Square(Double.parseDouble(p[1])) : null;
            default:
                return null;
        }
    }

    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        List<Shape> shapes = new ArrayList<>();
        while (in.hasNextLine()) {
            String line = in.nextLine().trim();
            if (line.equalsIgnoreCase("end")) break;
            if (line.isEmpty()) continue;
            Shape s;
            try {
                s = parse(line.split("\\s+"));
            } catch (IllegalArgumentException e) { // also catches NumberFormatException
                s = null;
            }
            if (s == null) System.out.println("Skipped: " + line);
            else shapes.add(s);
        }
        double total = 0;
        Shape largest = null;
        for (Shape s : shapes) { // polymorphism: area() and describe() resolve at run time
            System.out.printf(Locale.US, "%s area=%.2f%n", s.describe(), s.area());
            total += s.area();
            if (largest == null || s.area() > largest.area()) largest = s;
        }
        System.out.printf(Locale.US, "Total area: %.2f%n", total);
        if (largest != null) System.out.printf(Locale.US, "Largest: %s%n", largest.describe());
    }
}
