using System;
using System.Globalization;

class Program
{
    // Practice fare table (made up for this exercise, not an LTFRB fare matrix).
    const decimal BaseFare = 15.00m, PerKm = 2.00m, Discount = 0.20m;
    const double BaseKm = 4, MaxKm = 50;
    static readonly CultureInfo Inv = CultureInfo.InvariantCulture;

    static decimal Fare(double km, char category)
    {
        decimal extraKm = (decimal)Math.Ceiling(Math.Max(0, km - BaseKm)); // every started kilometre counts
        decimal fare = BaseFare + extraKm * PerKm;
        if (category is 'S' or 'E' or 'D') fare *= 1 - Discount;
        return Math.Round(fare, 2);
    }

    static void Main()
    {
        int passengers = 0;
        decimal total = 0;
        string? line;
        while ((line = Console.ReadLine()) != null)
        {
            var p = line.Trim().Split(' ', StringSplitOptions.RemoveEmptyEntries);
            if (p.Length == 0) continue;
            if (p[0] == "0") break;
            if (!double.TryParse(p[0], NumberStyles.Float, Inv, out double km) || km <= 0 || km > MaxKm)
            {
                Console.WriteLine($"Invalid distance: {p[0]}");
                continue;
            }
            if (p.Length != 2 || p[1].Length != 1 || "RSED".IndexOf(p[1][0]) < 0)
            {
                Console.WriteLine($"Invalid category: {(p.Length > 1 ? p[1] : "(none)")}");
                continue;
            }
            decimal f = Fare(km, p[1][0]);
            passengers++;
            total += f;
            Console.WriteLine(string.Format(Inv, "{0:F1} km {1}: {2:F2}", km, p[1], f));
        }
        Console.WriteLine(string.Format(Inv, "Passengers: {0}  Total: {1:F2}", passengers, total));
    }
}
