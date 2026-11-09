using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Text.RegularExpressions;

class Program
{
    static bool IsValid(string s) =>
        s.Length >= 2 && s.Length <= 40 &&
        s.All(c => char.IsLetter(c) || c == ' ' || c == '-' || c == '\'' || c == '.');

    // Capitalise the first letter and any letter after a space or hyphen.
    static string Tidy(string s)
    {
        var sb = new StringBuilder();
        bool up = true;
        foreach (char c in s.ToLowerInvariant())
        {
            sb.Append(up ? char.ToUpperInvariant(c) : c);
            up = c == ' ' || c == '-';
        }
        return sb.ToString();
    }

    static void Main()
    {
        if (!int.TryParse(Console.ReadLine()?.Trim(), out int n) || n < 1 || n > 20)
        {
            Console.WriteLine("Invalid count");
            return;
        }
        var names = new List<string>();
        for (int k = 1; k <= n; k++)
        {
            string t = Regex.Replace((Console.ReadLine() ?? "").Trim(), @"\s+", " ");
            if (!IsValid(t))
            {
                Console.WriteLine($"Line {k}: invalid");
                continue;
            }
            names.Add(Tidy(t));
        }
        names.ForEach(Console.WriteLine);

        string term = (Console.ReadLine() ?? "").Trim().ToLowerInvariant();
        Console.WriteLine($"Matches for \"{term}\":");
        var hits = names.Where(x => x.ToLowerInvariant().Contains(term)).ToList();
        if (hits.Count == 0) Console.WriteLine("No match");
        hits.ForEach(Console.WriteLine);
    }
}
