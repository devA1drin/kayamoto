using System;
using System.Collections.Generic;
using System.Globalization;

// Composition: a payslip only exists inside the employee that issued it.
sealed class Payslip
{
    public double Gross { get; }
    public double Net { get; }
    public Payslip(double gross, double net) { Gross = gross; Net = net; }
}

// Abstraction + encapsulation: state is private; subclasses supply only the pay rule.
abstract class Employee
{
    private readonly List<Payslip> payslips = new(); // composition
    public int Id { get; }
    public string Name { get; }
    public Employee? Supervisor { get; set; } // association: both live independently

    protected Employee(int id, string name)
    {
        if (string.IsNullOrWhiteSpace(name)) throw new ArgumentException("name required");
        Id = id;
        Name = name;
    }

    public abstract string Kind { get; }
    public abstract double Gross { get; }
    public virtual double Deduction => 0;

    public Payslip IssuePayslip()
    {
        var p = new Payslip(Gross, Gross - Deduction);
        payslips.Add(p);
        return p;
    }

    public IReadOnlyList<Payslip> History => payslips;
}

class Regular : Employee
{
    const double Contribution = 0.05; // practice rule, not an actual deduction table
    private readonly double monthly;
    public Regular(int id, string name, double monthly) : base(id, name)
    {
        if (monthly <= 0) throw new ArgumentException("salary must be positive");
        this.monthly = monthly;
    }
    public override string Kind => "Regular";
    public override double Gross => monthly;
    public override double Deduction => monthly * Contribution;
}

class Contractual : Employee
{
    private readonly double dailyRate;
    private readonly int days;
    public Contractual(int id, string name, double dailyRate, int days) : base(id, name)
    {
        if (dailyRate <= 0 || days < 0 || days > 31) throw new ArgumentException("bad rate or days");
        this.dailyRate = dailyRate;
        this.days = days;
    }
    public override string Kind => "Contractual";
    public override double Gross => dailyRate * days;
}

// Aggregation: a department lists employees but does not own them.
class Department
{
    private readonly List<Employee> order = new();
    private readonly Dictionary<int, Employee> byId = new();

    public void Add(Employee e)
    {
        if (byId.ContainsKey(e.Id)) throw new ArgumentException($"duplicate id {e.Id}");
        byId[e.Id] = e;
        order.Add(e);
    }

    public Employee? Find(int id) => byId.TryGetValue(id, out var e) ? e : null;
    public IEnumerable<Employee> All => order;
}

class Program
{
    static readonly CultureInfo Inv = CultureInfo.InvariantCulture;

    static void Main()
    {
        var dept = new Department();
        string? line;
        while ((line = Console.ReadLine()?.Trim()) != null && !line.Equals("end", StringComparison.OrdinalIgnoreCase))
        {
            var p = line.Split(' ', StringSplitOptions.RemoveEmptyEntries);
            try
            {
                Employee e;
                int sup = -1;
                if (p.Length is 4 or 5 && p[0] == "R")
                {
                    e = new Regular(int.Parse(p[1]), p[2], double.Parse(p[3], Inv));
                    if (p.Length == 5) sup = int.Parse(p[4]);
                }
                else if (p.Length is 5 or 6 && p[0] == "C")
                {
                    e = new Contractual(int.Parse(p[1]), p[2], double.Parse(p[3], Inv), int.Parse(p[4]));
                    if (p.Length == 6) sup = int.Parse(p[5]);
                }
                else
                {
                    Console.WriteLine($"Skipped: {line}");
                    continue;
                }
                if (sup >= 0) e.Supervisor = dept.Find(sup) ?? throw new ArgumentException($"unknown supervisor {sup}");
                dept.Add(e);
            }
            catch (Exception ex) when (ex is FormatException || ex is ArgumentException)
            {
                Console.WriteLine($"Skipped: {line}");
            }
        }
        double total = 0;
        foreach (var e in dept.All) // polymorphism: Gross and Deduction per type
        {
            var ps = e.IssuePayslip();
            total += ps.Net;
            string sup = e.Supervisor == null ? "" : $"  supervisor {e.Supervisor.Name}";
            Console.WriteLine(string.Format(Inv, "{0} {1,-8} {2,-12} gross {3:F2}  net {4:F2}{5}", e.Id, e.Name, e.Kind, ps.Gross, ps.Net, sup));
        }
        Console.WriteLine(string.Format(Inv, "Department total net: {0:F2}", total));
    }
}
