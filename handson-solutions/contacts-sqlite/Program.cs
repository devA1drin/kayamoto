// Needs the Microsoft.Data.Sqlite package:  dotnet add package Microsoft.Data.Sqlite
using System;
using System.IO;
using System.Text.RegularExpressions;
using Microsoft.Data.Sqlite;

class Program
{
    const string Schema = @"
        CREATE TABLE contacts (
          id     INTEGER PRIMARY KEY AUTOINCREMENT,
          name   TEXT NOT NULL CHECK (length(trim(name)) > 0),
          mobile TEXT NOT NULL UNIQUE,
          city   TEXT
        )";

    static bool ValidMobile(string m) => Regex.IsMatch(m, @"^09\d{9}$"); // e.g. 09171234567

    static void Main()
    {
        if (File.Exists("contacts.db")) File.Delete("contacts.db"); // fresh file so ids start at 1
        using var db = new SqliteConnection("Data Source=contacts.db;Pooling=False");
        db.Open();
        Exec(db, Schema);

        string? line;
        while ((line = Console.ReadLine()) != null)
        {
            var c = line.Trim().Split(' ', 2);
            try
            {
                switch (c[0])
                {
                    case "add": Add(db, c.Length > 1 ? c[1] : ""); break;
                    case "list": List(db); break;
                    case "update": Update(db, c.Length > 1 ? c[1] : ""); break;
                    case "delete": Delete(db, int.Parse(c[1].Trim())); break;
                    default: Console.WriteLine("Unknown command"); break;
                }
            }
            catch (Exception e) when (e is FormatException || e is IndexOutOfRangeException)
            {
                Console.WriteLine($"Invalid command: {line.Trim()}");
            }
        }
    }

    static void Exec(SqliteConnection db, string sql)
    {
        using var cmd = db.CreateCommand();
        cmd.CommandText = sql;
        cmd.ExecuteNonQuery();
    }

    // Create
    static void Add(SqliteConnection db, string args)
    {
        var f = args.Split('|');
        if (f.Length != 3 || string.IsNullOrWhiteSpace(f[0])) { Console.WriteLine("Use: add name|mobile|city"); return; }
        string mobile = f[1].Trim();
        if (!ValidMobile(mobile)) { Console.WriteLine($"Invalid mobile: {mobile}"); return; }
        using var cmd = db.CreateCommand();
        cmd.CommandText = "INSERT INTO contacts(name, mobile, city) VALUES ($n, $m, $c); SELECT last_insert_rowid();";
        cmd.Parameters.AddWithValue("$n", f[0].Trim());
        cmd.Parameters.AddWithValue("$m", mobile);
        cmd.Parameters.AddWithValue("$c", f[2].Trim());
        try { Console.WriteLine($"Added #{cmd.ExecuteScalar()}"); }
        catch (SqliteException e) when (e.SqliteErrorCode == 19) { Console.WriteLine($"Duplicate mobile: {mobile}"); }
    }

    // Read
    static void List(SqliteConnection db)
    {
        using var cmd = db.CreateCommand();
        cmd.CommandText = "SELECT id, name, mobile, city FROM contacts ORDER BY id";
        using var r = cmd.ExecuteReader();
        bool any = false;
        while (r.Read())
        {
            any = true;
            Console.WriteLine($"{r.GetInt32(0)} {r.GetString(1)} {r.GetString(2)} {r.GetString(3)}");
        }
        if (!any) Console.WriteLine("(no contacts)");
    }

    // Update: "update <id> city=<value>" or "update <id> mobile=<value>"
    static void Update(SqliteConnection db, string args)
    {
        var p = args.Split(' ', 2);
        int id = int.Parse(p[0]);
        var kv = p[1].Split('=', 2);
        string? column = kv[0] switch { "city" => "city", "mobile" => "mobile", _ => null }; // whitelist
        if (column == null || kv.Length < 2) { Console.WriteLine("You can update city or mobile"); return; }
        if (column == "mobile" && !ValidMobile(kv[1])) { Console.WriteLine($"Invalid mobile: {kv[1]}"); return; }
        using var cmd = db.CreateCommand();
        cmd.CommandText = $"UPDATE contacts SET {column} = $v WHERE id = $id";
        cmd.Parameters.AddWithValue("$v", kv[1].Trim());
        cmd.Parameters.AddWithValue("$id", id);
        Console.WriteLine(cmd.ExecuteNonQuery() == 1 ? $"Updated #{id}" : $"No contact #{id}");
    }

    // Delete
    static void Delete(SqliteConnection db, int id)
    {
        using var cmd = db.CreateCommand();
        cmd.CommandText = "DELETE FROM contacts WHERE id = $id";
        cmd.Parameters.AddWithValue("$id", id);
        Console.WriteLine(cmd.ExecuteNonQuery() == 1 ? $"Deleted #{id}" : $"No contact #{id}");
    }
}
