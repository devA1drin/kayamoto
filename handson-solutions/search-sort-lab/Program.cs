using System;
using System.Collections.Generic;

class Program
{
    // Insertion sort, in place: O(n^2) worst case, O(n) when already sorted.
    static void InsertionSort(int[] a)
    {
        for (int i = 1; i < a.Length; i++)
        {
            int key = a[i], j = i - 1;
            while (j >= 0 && a[j] > key) { a[j + 1] = a[j]; j--; }
            a[j + 1] = key;
        }
    }

    // Returns (index or -1, probes). Each probe looks at one middle element.
    static (int Index, int Probes) BinarySearch(int[] a, int target)
    {
        int lo = 0, hi = a.Length - 1, probes = 0;
        while (lo <= hi)
        {
            int mid = lo + (hi - lo) / 2; // avoids overflow of (lo + hi)
            probes++;
            if (a[mid] == target) return (mid, probes);
            if (a[mid] < target) lo = mid + 1; else hi = mid - 1;
        }
        return (-1, probes);
    }

    // Plain linear scan with no early exit: checks every element until found.
    static int LinearChecks(int[] a, int target)
    {
        int checks = 0;
        foreach (int v in a) { checks++; if (v == target) break; }
        return checks;
    }

    static void Main()
    {
        var values = new List<int>();
        foreach (var tok in (Console.ReadLine() ?? "").Split(' ', StringSplitOptions.RemoveEmptyEntries))
        {
            if (int.TryParse(tok, out int v)) values.Add(v);
            else Console.WriteLine($"Ignored: {tok}");
        }
        int[] a = values.ToArray();
        InsertionSort(a);
        Console.WriteLine("Sorted: " + string.Join(" ", a));

        string? line;
        while ((line = Console.ReadLine()) != null)
        {
            var c = line.Trim().Split(' ', StringSplitOptions.RemoveEmptyEntries);
            if (c.Length != 2 || c[0] != "find") continue;
            if (!int.TryParse(c[1], out int t)) { Console.WriteLine($"Ignored: {c[1]}"); continue; }
            var (index, probes) = BinarySearch(a, t);
            string where = index >= 0 ? $"index {index}" : "not found";
            Console.WriteLine($"{t}: {where} (binary probes {probes}, linear checks {LinearChecks(a, t)})");
        }
    }
}
