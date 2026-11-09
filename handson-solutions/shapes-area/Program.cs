using System;
using System.Collections.Generic;
using System.Globalization;

// Abstraction: every shape can describe itself and report its area.
abstract class Shape
{
    public abstract double Area { get; }
    public abstract string Describe();

    protected static double Positive(double v) =>
        v > 0 ? v : throw new ArgumentException("dimension must be positive");

    protected static string F(double v) => v.ToString("F2", CultureInfo.InvariantCulture);
}

class Circle : Shape
{
    private readonly double r; // encapsulated, validated in the constructor
    public Circle(double r) { this.r = Positive(r); }
    public override double Area => Math.PI * r * r;
    public override string Describe() => $"Circle(r={F(r)})";
}

class Rectangle : Shape
{
    protected readonly double W, H;
    public Rectangle(double w, double h) { W = Positive(w); H = Positive(h); }
    public override double Area => W * H;
    public override string Describe() => $"Rectangle({F(W)} x {F(H)})";
}

// Inheritance: a square is a rectangle with equal sides; it overrides only Describe().
class Square : Rectangle
{
    public Square(double side) : base(side, side) { }
    public override string Describe() => $"Square({F(W)})";
}

class Program
{
    static double Num(string s) => double.Parse(s, CultureInfo.InvariantCulture);

    static Shape? Parse(string[] p) => p[0].ToLowerInvariant() switch
    {
        "circle" when p.Length == 2 => new Circle(Num(p[1])),
        "rect" when p.Length == 3 => new Rectangle(Num(p[1]), Num(p[2])),
        "square" when p.Length == 2 => new Square(Num(p[1])),
        _ => null,
    };

    static void Main()
    {
        var shapes = new List<Shape>();
        string? line;
        while ((line = Console.ReadLine()?.Trim()) != null && !line.Equals("end", StringComparison.OrdinalIgnoreCase))
        {
            if (line.Length == 0) continue;
            Shape? s;
            try { s = Parse(line.Split(' ', StringSplitOptions.RemoveEmptyEntries)); }
            catch (Exception e) when (e is FormatException || e is ArgumentException) { s = null; }
            if (s == null) Console.WriteLine($"Skipped: {line}");
            else shapes.Add(s);
        }
        double total = 0;
        Shape? largest = null;
        foreach (var s in shapes) // polymorphism: Area and Describe() resolve at run time
        {
            Console.WriteLine($"{s.Describe()} area={s.Area.ToString("F2", CultureInfo.InvariantCulture)}");
            total += s.Area;
            if (largest == null || s.Area > largest.Area) largest = s;
        }
        Console.WriteLine($"Total area: {total.ToString("F2", CultureInfo.InvariantCulture)}");
        if (largest != null) Console.WriteLine($"Largest: {largest.Describe()}");
    }
}
