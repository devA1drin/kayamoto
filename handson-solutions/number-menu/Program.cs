using System;
using System.Text;

class Program
{
    static bool IsPrime(long n)
    {
        if (n < 2) return false;
        for (long d = 2; d * d <= n; d++)
            if (n % d == 0) return false;
        return true;
    }

    static void Main()
    {
        string? line;
        while ((line = Console.ReadLine()) != null)
        {
            var p = line.Trim().Split(' ', StringSplitOptions.RemoveEmptyEntries);
            if (p.Length == 0) continue;
            bool hasValue = p.Length == 2 && long.TryParse(p[1], out _);
            long value = hasValue ? long.Parse(p[1]) : 0;
            bool ok = true;
            switch (p[0])
            {
                case "0":
                    Console.WriteLine("Bye");
                    return;
                case "1" when hasValue:
                    Console.WriteLine($"{value} is {(IsPrime(value) ? "" : "not ")}prime");
                    break;
                case "2" when hasValue && value >= 0:
                    long sum = 0, rev = 0;
                    for (long n = value; n > 0; n /= 10) { sum += n % 10; rev = rev * 10 + n % 10; }
                    Console.WriteLine($"Digit sum {sum}, reversed {rev}");
                    break;
                case "3" when hasValue && value >= 1 && value <= 12:
                    for (int i = 1; i <= 10; i++) Console.WriteLine($"{value} x {i} = {value * i}");
                    break;
                case "4" when hasValue && value >= 1 && value <= 20:
                    for (int row = 1; row <= value; row++) // nested loops
                    {
                        var sb = new StringBuilder();
                        for (int s = 0; s < value - row; s++) sb.Append(' ');
                        for (int k = 0; k < 2 * row - 1; k++) sb.Append('*');
                        Console.WriteLine(sb);
                    }
                    break;
                default:
                    ok = false;
                    break;
            }
            if (!ok) Console.WriteLine("Invalid choice");
        }
    }
}
