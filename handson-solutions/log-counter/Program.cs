using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text.RegularExpressions;

class Program
{
    static readonly Regex Line = new(@"^\d{4}-\d{2}-\d{2} (INFO|WARN|ERROR) \S.*$");

    static void Main()
    {
        string name = (Console.ReadLine() ?? "").Trim();
        var counts = new Dictionary<string, int> { ["INFO"] = 0, ["WARN"] = 0, ["ERROR"] = 0 };
        var bad = new List<int>();

        if (!File.Exists(name))
        {
            Console.WriteLine($"File not found: {name}");
            return;
        }
        try
        {
            int no = 0;
            foreach (string line in File.ReadLines(name))
            {
                no++;
                var m = Line.Match(line);
                if (m.Success) counts[m.Groups[1].Value]++;
                else bad.Add(no);
            }
        }
        catch (IOException e)
        {
            Console.WriteLine($"Cannot read {name}: {e.Message}");
            return;
        }

        var report = new List<string> { $"INFO: {counts["INFO"]}", $"WARN: {counts["WARN"]}", $"ERROR: {counts["ERROR"]}" };
        report.Add($"Malformed: {bad.Count}" + (bad.Count == 0 ? "" : $" (line {string.Join(", ", bad)})"));

        try { File.WriteAllLines("summary.txt", report); } // create or overwrite
        catch (IOException e) { Console.WriteLine($"Cannot write summary.txt: {e.Message}"); }
        report.ForEach(Console.WriteLine);
    }
}
