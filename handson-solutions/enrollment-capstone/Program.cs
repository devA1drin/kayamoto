// Capstone sketch: one possible structure, not the only correct one.
// Needs the Microsoft.Data.Sqlite package:  dotnet add package Microsoft.Data.Sqlite
using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Text.RegularExpressions;
using Microsoft.Data.Sqlite;

// Abstraction + inheritance.
abstract class Person
{
    public string Surname { get; }
    public string Given { get; }
    protected Person(string surname, string given) { Surname = surname; Given = given; }
    public virtual string DisplayName => $"{Surname}, {Given}";
}

class Student : Person
{
    public string StudentNo { get; }
    public string Program { get; }
    public Student(string no, string surname, string given, string program) : base(surname, given) { StudentNo = no; Program = program; }
}

// Encapsulation: units are validated once, in the constructor.
sealed class Course
{
    public string Code { get; }
    public string Title { get; }
    public int Units { get; }
    public Course(string code, string title, int units)
    {
        if (!Regex.IsMatch(code, "^[A-Z]{2,4}[0-9]{2,3}$") || units < 1 || units > 6) throw new ArgumentException($"Invalid course: {code}");
        Code = code; Title = title; Units = units;
    }
}

// Database manipulation (CRUD) for students, courses and enrollments.
class Registrar
{
    public const int UnitLimit = 24;            // practice rule
    public const decimal FeePerUnit = 500.00m;  // practice rule, not a real tuition rate
    private readonly SqliteConnection db;

    public Registrar(SqliteConnection db)
    {
        this.db = db;
        Run("PRAGMA foreign_keys = ON");
        Run("CREATE TABLE students (student_no TEXT PRIMARY KEY, surname TEXT NOT NULL, given TEXT NOT NULL, program TEXT NOT NULL)");
        Run("CREATE TABLE courses (code TEXT PRIMARY KEY, title TEXT NOT NULL, units INTEGER NOT NULL CHECK (units BETWEEN 1 AND 6))");
        Run("CREATE TABLE enrollments (student_no TEXT NOT NULL REFERENCES students(student_no), code TEXT NOT NULL REFERENCES courses(code), PRIMARY KEY (student_no, code))");
    }

    private SqliteCommand Cmd(string sql, params object[] v)
    {
        var c = db.CreateCommand();
        c.CommandText = sql;
        for (int i = 0; i < v.Length; i++) c.Parameters.AddWithValue($"$p{i}", v[i]);
        return c;
    }
    private int Run(string sql, params object[] v) { using var c = Cmd(sql, v); return c.ExecuteNonQuery(); }
    private int Scalar(string sql, params object[] v) { using var c = Cmd(sql, v); return Convert.ToInt32(c.ExecuteScalar() ?? 0); }

    public bool AddStudent(Student s) => Run("INSERT OR IGNORE INTO students VALUES ($p0, $p1, $p2, $p3)", s.StudentNo, s.Surname, s.Given, s.Program) == 1;
    public void AddCourse(Course c) => Run("INSERT INTO courses VALUES ($p0, $p1, $p2)", c.Code, c.Title, c.Units);
    public int Units(string no) => Scalar("SELECT COALESCE(SUM(c.units), 0) FROM enrollments e JOIN courses c ON c.code = e.code WHERE e.student_no = $p0", no);

    public string Enroll(string no, string code)
    {
        if (Scalar("SELECT COUNT(*) FROM students WHERE student_no = $p0", no) == 0) return $"No such student: {no}";
        int courseUnits = Scalar("SELECT COALESCE((SELECT units FROM courses WHERE code = $p0), 0)", code);
        if (courseUnits == 0) return $"No such course: {code}";
        if (Scalar("SELECT COUNT(*) FROM enrollments WHERE student_no = $p0 AND code = $p1", no, code) > 0) return $"Already enrolled: {no} {code}";
        if (Units(no) + courseUnits > UnitLimit) return $"Unit limit reached for {no}";
        Run("INSERT INTO enrollments VALUES ($p0, $p1)", no, code);
        return $"Enrolled {no} in {code}";
    }

    public string Drop(string no, string code) =>
        Run("DELETE FROM enrollments WHERE student_no = $p0 AND code = $p1", no, code) == 1 ? $"Dropped {no} from {code}" : $"Not enrolled: {no} {code}";

    public List<Student> Students()
    {
        using var c = Cmd("SELECT * FROM students");
        using var r = c.ExecuteReader();
        var list = new List<Student>(); // List<T> is C#'s ArrayList equivalent
        while (r.Read()) list.Add(new Student(r.GetString(0), r.GetString(1), r.GetString(2), r.GetString(3)));
        return list;
    }
}

class Program
{
    // File handling with input validation: skip bad rows and say which ones.
    static void ImportCsv(Registrar reg, string path)
    {
        var lines = File.ReadAllLines(path);
        int imported = 0;
        var skipped = new List<int>();
        for (int i = 1; i < lines.Length; i++) // line 1 is the header
        {
            var f = lines[i].Split(',');
            bool ok = f.Length == 4 && Regex.IsMatch(f[0], @"^\d{4}-\d{4}$") && f.Skip(1).All(x => !string.IsNullOrWhiteSpace(x));
            if (ok && reg.AddStudent(new Student(f[0], f[1].Trim(), f[2].Trim(), f[3].Trim()))) imported++;
            else skipped.Add(i + 1);
        }
        Console.WriteLine($"Imported {imported} students, skipped {skipped.Count}" + (skipped.Count > 0 ? $" (line {string.Join(", ", skipped)})" : ""));
    }

    static void Main()
    {
        using var db = new SqliteConnection("Data Source=:memory:");
        db.Open();
        var reg = new Registrar(db);
        var inv = CultureInfo.InvariantCulture;
        string? line;
        while ((line = Console.ReadLine()) != null)
        {
            var c = line.Trim().Split(' ', 2);
            string arg = c.Length > 1 ? c[1].Trim() : "";
            switch (c[0])
            {
                case "import":
                    if (File.Exists(arg)) ImportCsv(reg, arg); else Console.WriteLine($"File not found: {arg}");
                    break;
                case "course":
                {
                    var f = arg.Split('|');
                    try
                    {
                        var course = new Course(f[0], f[1], int.Parse(f[2], inv));
                        reg.AddCourse(course);
                        Console.WriteLine($"Course {course.Code} added");
                    }
                    catch (Exception e) when (e is ArgumentException or FormatException or IndexOutOfRangeException or SqliteException)
                    {
                        Console.WriteLine($"Invalid course: {f[0]}");
                    }
                    break;
                }
                case "enroll":
                case "drop":
                {
                    var f = arg.Split(' ', StringSplitOptions.RemoveEmptyEntries);
                    if (f.Length != 2) { Console.WriteLine($"Use: {c[0]} <student-no> <code>"); break; }
                    Console.WriteLine(c[0] == "enroll" ? reg.Enroll(f[0], f[1]) : reg.Drop(f[0], f[1]));
                    break;
                }
                case "report":
                    foreach (var s in reg.Students().OrderBy(s => s.Surname, StringComparer.Ordinal).ThenBy(s => s.Given, StringComparer.Ordinal))
                    {
                        int u = reg.Units(s.StudentNo);
                        long amount = (long)Math.Round(u * Registrar.FeePerUnit);
                        Console.WriteLine(string.Format(inv, "{0} ({1}) {2} units, PHP {3:F2}, ref 0x{4:X}", s.DisplayName, s.StudentNo, u, (decimal)amount, amount));
                    }
                    break;
                default:
                    Console.WriteLine("Commands: import, course, enroll, drop, report");
                    break;
            }
        }
    }
}
