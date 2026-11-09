using System;
using System.Collections.Generic;
using System.Linq;

class Program
{
    // Practice rule: serve priority first, but after 2 priority in a row, serve a waiting regular.
    const int MaxPriorityRun = 2;

    record Served(string Name, bool Priority, int RunBefore);

    static readonly LinkedList<string> priority = new(); // FIFO queues that also allow push-front for UNDO
    static readonly LinkedList<string> regular = new();
    static readonly Stack<Served> history = new();
    static readonly List<string> servedOrder = new();
    static int run = 0; // consecutive priority serves

    static void Serve()
    {
        bool takePriority = priority.Count > 0 && (run < MaxPriorityRun || regular.Count == 0);
        if (!takePriority && regular.Count == 0) { Console.WriteLine("No one waiting"); return; }
        var line = takePriority ? priority : regular;
        string name = line.First!.Value;
        line.RemoveFirst();
        history.Push(new Served(name, takePriority, run));
        servedOrder.Add(name);
        run = takePriority ? run + 1 : 0;
        Console.WriteLine($"Serving {name} ({(takePriority ? "priority" : "regular")})");
    }

    static void Undo()
    {
        if (history.Count == 0) { Console.WriteLine("Nothing to undo"); return; }
        var s = history.Pop();
        (s.Priority ? priority : regular).AddFirst(s.Name); // back to the front of its line
        servedOrder.RemoveAt(servedOrder.Count - 1);
        run = s.RunBefore;
        Console.WriteLine($"Undo: {s.Name} back to the front of {(s.Priority ? "priority" : "regular")}");
    }

    static string Join(IEnumerable<string> xs) => xs.Any() ? string.Join(", ", xs) : "-";

    static void Main()
    {
        string? input;
        while ((input = Console.ReadLine()) != null)
        {
            var c = input.Trim().Split(' ', StringSplitOptions.RemoveEmptyEntries);
            if (c.Length == 0) continue;
            switch (c[0].ToUpperInvariant())
            {
                case "ARRIVE":
                    if (c.Length == 3 && (c[2] == "P" || c[2] == "R")) (c[2] == "P" ? priority : regular).AddLast(c[1]);
                    else Console.WriteLine("Use: ARRIVE <name> P|R");
                    break;
                case "SERVE": Serve(); break;
                case "UNDO": Undo(); break;
                case "STATUS":
                    Console.WriteLine($"Priority: {Join(priority)} | Regular: {Join(regular)} | Served: {Join(servedOrder)}");
                    break;
                default: Console.WriteLine("Unknown command"); break;
            }
        }
    }
}
