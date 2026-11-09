using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

class Student
{
    public string Name { get; }
    private readonly int[] scores = new int[3]; // fixed-size array per student

    public Student(string name, int a, int b, int c)
    {
        Name = name;
        scores[0] = a;
        scores[1] = b;
        scores[2] = c;
    }

    public double Average => scores.Sum() / 3.0;
    public string Remark => Average >= Program.Passing ? "Passed" : "Failed";
}

class Program
{
    public const int Passing = 75;
    const int MaxScore = 100;
    static readonly CultureInfo Inv = CultureInfo.InvariantCulture;

    // Returns null unless the line is "name s1 s2 s3" with scores 0..100.
    static Student? Parse(string? line)
    {
        var p = (line ?? "").Split(' ', StringSplitOptions.RemoveEmptyEntries);
        if (p.Length != 4) return null;
        var v = new int[3];
        for (int i = 0; i < 3; i++)
            if (!int.TryParse(p[i + 1], out v[i]) || v[i] < 0 || v[i] > MaxScore) return null;
        return new Student(p[0], v[0], v[1], v[2]);
    }

    static void Main()
    {
        int n;
        while (!int.TryParse(Console.ReadLine()?.Trim(), out n) || n < 1 || n > 50)
            Console.WriteLine("Enter a number from 1 to 50:");

        var list = new List<Student>(); // List<T> is C#'s ArrayList
        while (list.Count < n)
        {
            var s = Parse(Console.ReadLine());
            if (s == null) Console.WriteLine("Invalid line, re-enter:");
            else list.Add(s);
        }

        list = list.OrderByDescending(s => s.Average).ThenBy(s => s.Name, StringComparer.Ordinal).ToList();

        Console.WriteLine(string.Format(Inv, "{0,-10}{1,7}  {2}", "NAME", "AVERAGE", "REMARK"));
        foreach (var s in list)
            Console.WriteLine(string.Format(Inv, "{0,-10}{1,7:F2}  {2}", s.Name, s.Average, s.Remark));
        Console.WriteLine(string.Format(Inv, "Class average: {0:F2}", list.Average(s => s.Average)));
        Console.WriteLine($"Passed: {list.Count(s => s.Average >= Passing)} of {list.Count}");

        // Searching: "find <name>" (linear search)
        string? line;
        while ((line = Console.ReadLine()) != null)
        {
            var cmd = line.Trim().Split(' ', 2);
            if (cmd.Length < 2 || !cmd[0].Equals("find", StringComparison.OrdinalIgnoreCase)) continue;
            int rank = list.FindIndex(s => s.Name.Equals(cmd[1], StringComparison.OrdinalIgnoreCase));
            if (rank < 0) Console.WriteLine($"Not found: {cmd[1]}");
            else Console.WriteLine(string.Format(Inv, "Found: {0} {1:F2} rank {2}", list[rank].Name, list[rank].Average, rank + 1));
        }
    }
}
