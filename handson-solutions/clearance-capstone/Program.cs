// Capstone sketch: one possible structure, not the only correct one.
// Needs the Microsoft.Data.Sqlite package:  dotnet add package Microsoft.Data.Sqlite
using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Text.RegularExpressions;
using Microsoft.Data.Sqlite;

// Abstraction + number system: every document gets a hexadecimal control number.
abstract class Document
{
    public int Id { get; protected set; }
    protected abstract string Prefix { get; }
    public string ControlNo => $"{Prefix}-{Id:X4}";

    public static int ParseControl(string s, string prefix) =>
        s.ToUpperInvariant().StartsWith(prefix + "-") &&
        int.TryParse(s[(prefix.Length + 1)..], NumberStyles.HexNumber, CultureInfo.InvariantCulture, out int id) ? id : -1;
}

// Encapsulation + validation in one place.
sealed class Applicant
{
    public string Name { get; }
    public DateTime Birthdate { get; }
    public Applicant(string name, DateTime birthdate)
    {
        if (!Regex.IsMatch(name, @"^[A-Za-z][A-Za-z .'-]{1,59}$")) throw new ArgumentException($"Invalid name: {name}");
        Name = name;
        Birthdate = birthdate;
    }
}

// Inheritance; composition: the applicant record is created with and owned by the request.
class ClearanceRequest : Document
{
    public Applicant Applicant { get; }
    public string Purpose { get; }
    public string Status { get; set; } = "PENDING";
    protected override string Prefix => "BC";
    public ClearanceRequest(int id, Applicant applicant, string purpose) { Id = id; Applicant = applicant; Purpose = purpose; }
    public override string ToString() => $"{ControlNo} {Applicant.Name} | {Purpose} | {Status}";
}

// File handling: append-only audit trail.
class AuditLog
{
    public void Write(string evt)
    {
        try { File.AppendAllText("audit.log", evt + Environment.NewLine); }
        catch (IOException) { Console.WriteLine("Warning: audit log not written"); }
    }
}

// Database manipulation: all SQL lives here (Create, Read, Update, Delete).
class RequestRepository
{
    private readonly SqliteConnection db;
    public RequestRepository(SqliteConnection db)
    {
        this.db = db;
        Run("CREATE TABLE IF NOT EXISTS requests (id INTEGER PRIMARY KEY, name TEXT NOT NULL, birthdate TEXT NOT NULL, purpose TEXT NOT NULL, status TEXT NOT NULL)");
    }

    private SqliteCommand Cmd(string sql, params object[] v)
    {
        var c = db.CreateCommand();
        c.CommandText = sql;
        for (int i = 0; i < v.Length; i++) c.Parameters.AddWithValue($"$p{i}", v[i]);
        return c;
    }
    private int Run(string sql, params object[] v) { using var c = Cmd(sql, v); return c.ExecuteNonQuery(); }

    public int Create(Applicant a, string purpose)
    {
        using var c = Cmd("INSERT INTO requests(name, birthdate, purpose, status) VALUES ($p0, $p1, $p2, 'PENDING'); SELECT last_insert_rowid();",
            a.Name, a.Birthdate.ToString("yyyy-MM-dd"), purpose);
        return (int)(long)c.ExecuteScalar()!;
    }

    public ClearanceRequest? Read(int id) => Query("SELECT id, name, birthdate, purpose, status FROM requests WHERE id = $p0", id).FirstOrDefault();
    public List<ClearanceRequest> All() => Query("SELECT id, name, birthdate, purpose, status FROM requests");
    public void UpdateStatus(int id, string status) => Run("UPDATE requests SET status = $p0 WHERE id = $p1", status, id);
    public bool Delete(int id) => Run("DELETE FROM requests WHERE id = $p0 AND status = 'PENDING'", id) == 1;

    private List<ClearanceRequest> Query(string sql, params object[] v)
    {
        using var c = Cmd(sql, v);
        using var r = c.ExecuteReader();
        var list = new List<ClearanceRequest>();
        while (r.Read())
            list.Add(new ClearanceRequest(r.GetInt32(0), new Applicant(r.GetString(1), DateTime.Parse(r.GetString(2), CultureInfo.InvariantCulture)), r.GetString(3))
            { Status = r.GetString(4) });
        return list;
    }
}

class Program
{
    static void Main()
    {
        foreach (var f in new[] { "clearance.db", "audit.log" }) if (File.Exists(f)) File.Delete(f);
        using var db = new SqliteConnection("Data Source=clearance.db;Pooling=False");
        db.Open();
        var repo = new RequestRepository(db);
        var audit = new AuditLog();
        var queue = new LinkedList<int>(); // FIFO: first filed, first processed

        string? line;
        while ((line = Console.ReadLine()) != null)
        {
            var c = line.Trim().Split(' ', 2);
            string arg = c.Length > 1 ? c[1].Trim() : "";
            switch (c[0])
            {
                case "new":
                {
                    var f = arg.Split('|');
                    if (f.Length != 3) { Console.WriteLine("Use: new name|yyyy-mm-dd|purpose"); break; }
                    if (!DateTime.TryParseExact(f[1].Trim(), "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var bd))
                    { Console.WriteLine($"Invalid birthdate: {f[1].Trim()}"); break; }
                    if (bd.Year < 1900 || !Regex.IsMatch(f[2].Trim(), "^[A-Za-z ]{3,40}$")) { Console.WriteLine("Invalid request"); break; }
                    try
                    {
                        var a = new Applicant(f[0].Trim(), bd);
                        int id = repo.Create(a, f[2].Trim());
                        queue.AddLast(id);
                        var r = repo.Read(id)!;
                        audit.Write($"FILED {r.ControlNo}");
                        Console.WriteLine($"Filed {r.ControlNo} for {a.Name}");
                    }
                    catch (ArgumentException e) { Console.WriteLine(e.Message); }
                    break;
                }
                case "next":
                {
                    ClearanceRequest? r = null;
                    while (queue.Count > 0 && r == null) { r = repo.Read(queue.First!.Value); queue.RemoveFirst(); } // skip cancelled
                    if (r == null) { Console.WriteLine("Queue is empty"); break; }
                    repo.UpdateStatus(r.Id, "RELEASED");
                    audit.Write($"RELEASED {r.ControlNo}");
                    Console.WriteLine($"Released {r.ControlNo} to {r.Applicant.Name}");
                    break;
                }
                case "find":
                {
                    int id = Document.ParseControl(arg, "BC");
                    var r = id < 0 ? null : repo.Read(id);
                    Console.WriteLine(r == null ? $"Not found: {arg}" : r.ToString());
                    break;
                }
                case "cancel":
                {
                    int id = Document.ParseControl(arg, "BC");
                    if (id >= 0 && repo.Delete(id))
                    {
                        queue.Remove(id);
                        audit.Write($"CANCELLED {arg.ToUpperInvariant()}");
                        Console.WriteLine($"Cancelled {arg.ToUpperInvariant()}");
                    }
                    else Console.WriteLine($"Cannot cancel {arg} (not found or already released)");
                    break;
                }
                case "list":
                    foreach (var r in repo.All().OrderBy(r => r.Applicant.Name, StringComparer.Ordinal).ThenBy(r => r.Id)) Console.WriteLine(r);
                    break;
                case "export":
                {
                    var all = repo.All();
                    File.WriteAllLines("requests.csv",
                        new[] { "control,name,purpose,status" }.Concat(all.Select(r => $"{r.ControlNo},{r.Applicant.Name},{r.Purpose},{r.Status}")));
                    Console.WriteLine($"Exported {all.Count} request(s) to requests.csv");
                    break;
                }
                default:
                    Console.WriteLine("Commands: new, next, find, cancel, list, export");
                    break;
            }
        }
    }
}
