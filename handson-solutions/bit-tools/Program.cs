using System;
using System.Text;

class Program
{
    const string Digits = "0123456789ABCDEF";

    // Repeated division: collect remainders, then read them in reverse.
    static string ToBase(int n, int b)
    {
        if (n == 0) return "0";
        var sb = new StringBuilder();
        while (n > 0) { sb.Insert(0, Digits[n % b]); n /= b; }
        return sb.ToString();
    }

    static int Ones(int n)
    {
        int count = 0;
        while (n > 0) { count += n & 1; n >>= 1; } // lowest bit
        return count;
    }

    static void Main()
    {
        string? t;
        while ((t = Console.ReadLine()?.Trim()) != null && !t.Equals("q", StringComparison.OrdinalIgnoreCase))
        {
            if (!int.TryParse(t, out int n)) { Console.WriteLine($"Not a number: {t}"); continue; }
            if (n < 0 || n > 65535) { Console.WriteLine($"Out of range: {t}"); continue; }
            Console.WriteLine($"{n}: bin {ToBase(n, 2)}, oct {ToBase(n, 8)}, hex {ToBase(n, 16)}, ones {Ones(n)}");
        }
    }
}
