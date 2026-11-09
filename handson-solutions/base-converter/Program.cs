using System;
using System.Text;

class Program
{
    const string Digits = "0123456789ABCDEF";

    static bool Supported(int b) => b is 2 or 8 or 10 or 16;

    // Positional value: each digit times base^position. Returns -1 and prints why if invalid.
    static long ToDecimal(string text, int b)
    {
        long value = 0;
        foreach (char ch in text.ToUpperInvariant())
        {
            int d = Digits.IndexOf(ch);
            if (d < 0 || d >= b) { Console.WriteLine($"Invalid digit '{ch}' for base {b}"); return -1; }
            if (value > (long.MaxValue - d) / b) { Console.WriteLine("Too large"); return -1; }
            value = value * b + d;
        }
        return value;
    }

    // Repeated division by the target base.
    static string FromDecimal(long n, int b)
    {
        if (n == 0) return "0";
        var sb = new StringBuilder();
        while (n > 0) { sb.Insert(0, Digits[(int)(n % b)]); n /= b; }
        return sb.ToString();
    }

    static void Main()
    {
        string? line;
        while ((line = Console.ReadLine()) != null)
        {
            var p = line.Trim().Split(' ', StringSplitOptions.RemoveEmptyEntries);
            if (p.Length == 0) continue;
            if (p[0].Equals("q", StringComparison.OrdinalIgnoreCase)) break;
            if (p.Length != 3) { Console.WriteLine("Use: <from-base> <number> <to-base>"); continue; }
            if (!int.TryParse(p[0], out int from) || !int.TryParse(p[2], out int to) || !Supported(from) || !Supported(to))
            {
                Console.WriteLine("Unsupported base");
                continue;
            }
            long v = ToDecimal(p[1], from);
            if (v >= 0) Console.WriteLine(FromDecimal(v, to));
        }
    }
}
