using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Text.RegularExpressions;

record Item(string Code, string Name, int Qty, double Price)
{
    static readonly CultureInfo Inv = CultureInfo.InvariantCulture;
    public string Csv() => string.Format(Inv, "{0},{1},{2},{3:F2}", Code, Name, Qty, Price);
    public string Show() => string.Format(Inv, "{0} {1} {2} {3:F2}", Code, Name, Qty, Price);
}

class Program
{
    const string FileName = "items.csv";
    static readonly Regex CodeRx = new(@"^[A-Z]{2}\d{3}$");
    static readonly Regex NameRx = new(@"^[A-Za-z0-9_-]{1,30}$");
    static readonly List<Item> items = new(); // keeps file order

    // Validates code, name, qty >= 0 and price >= 0.
    static Item? Parse(string[] f)
    {
        if (f.Length != 4 || !CodeRx.IsMatch(f[0]) || !NameRx.IsMatch(f[1])) return null;
        if (!int.TryParse(f[2].Trim(), out int qty) || qty < 0) return null;
        if (!double.TryParse(f[3].Trim(), NumberStyles.Float, CultureInfo.InvariantCulture, out double price) || price < 0) return null;
        return new Item(f[0], f[1], qty, price);
    }

    static Item? Find(string code) => items.FirstOrDefault(i => i.Code == code);

    // Read: load the file, skipping (and reporting) malformed lines.
    static void Load()
    {
        if (!File.Exists(FileName)) return;
        var lines = File.ReadAllLines(FileName);
        for (int i = 0; i < lines.Length; i++)
        {
            var it = Parse(lines[i].Split(','));
            if (it == null || Find(it.Code) != null) Console.WriteLine($"Warning: skipped line {i + 1}");
            else items.Add(it);
        }
    }

    // Write to a temp file first, then replace, so a crash cannot leave half a file.
    static void Save()
    {
        File.WriteAllLines(FileName + ".tmp", items.Select(i => i.Csv()));
        File.Move(FileName + ".tmp", FileName, overwrite: true);
    }

    static void Main()
    {
        Load();
        string? line;
        while ((line = Console.ReadLine()) != null)
        {
            var c = line.Trim().Split(' ', StringSplitOptions.RemoveEmptyEntries);
            if (c.Length == 0) continue;
            switch (c[0].ToUpperInvariant())
            {
                case "LIST":
                    items.ForEach(i => Console.WriteLine(i.Show()));
                    break;
                case "ADD": // Create
                {
                    var it = c.Length == 5 ? Parse(c[1..]) : null;
                    if (it == null) Console.WriteLine("Invalid item");
                    else if (Find(it.Code) != null) Console.WriteLine($"Duplicate code {it.Code}");
                    else { items.Add(it); Console.WriteLine($"Added {it.Code}"); }
                    break;
                }
                case "UPDATE": // Update: adjust stock by a signed amount
                {
                    var it = c.Length == 3 ? Find(c[1]) : null;
                    if (c.Length != 3 || !int.TryParse(c[2], out int delta)) { Console.WriteLine("Invalid amount"); break; }
                    if (it == null) Console.WriteLine("Not found");
                    else if (it.Qty + delta < 0) Console.WriteLine($"Rejected: {it.Code} would go below 0");
                    else
                    {
                        items[items.IndexOf(it)] = it with { Qty = it.Qty + delta };
                        Console.WriteLine($"Updated {it.Code} to {it.Qty + delta}");
                    }
                    break;
                }
                case "DELETE":
                {
                    var it = c.Length == 2 ? Find(c[1]) : null;
                    if (it != null) items.Remove(it);
                    Console.WriteLine(it != null ? $"Deleted {c[1]}" : "Not found");
                    break;
                }
                case "QUIT":
                    Save();
                    Console.WriteLine($"Saved {items.Count} items");
                    return;
                default:
                    Console.WriteLine("Unknown command");
                    break;
            }
        }
        Save();
    }
}
