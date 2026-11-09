// Needs the Microsoft.Data.Sqlite package:  dotnet add package Microsoft.Data.Sqlite
using System;
using System.IO;
using System.Text.RegularExpressions;
using Microsoft.Data.Sqlite;

class Program
{
    static SqliteConnection db = null!;

    static void Main()
    {
        if (File.Exists("library.db")) File.Delete("library.db");
        db = new SqliteConnection("Data Source=library.db;Pooling=False");
        db.Open();
        Exec("PRAGMA foreign_keys = ON");
        Exec("CREATE TABLE books (id INTEGER PRIMARY KEY, title TEXT NOT NULL, author TEXT NOT NULL, copies INTEGER NOT NULL CHECK (copies >= 0))");
        Exec("CREATE TABLE members (id INTEGER PRIMARY KEY, name TEXT NOT NULL)");
        Exec("CREATE TABLE loans (id INTEGER PRIMARY KEY, book_id INTEGER NOT NULL REFERENCES books(id), member_id INTEGER NOT NULL REFERENCES members(id), borrowed TEXT NOT NULL, due TEXT NOT NULL, returned TEXT)");

        string? line;
        while ((line = Console.ReadLine()) != null)
        {
            var c = line.Trim().Split(' ', 2);
            string rest = c.Length > 1 ? c[1] : "";
            try
            {
                switch (c[0])
                {
                    case "book": AddBook(rest); break;
                    case "member": AddMember(rest); break;
                    case "borrow": Borrow(rest.Split(' ')); break;
                    case "return": GiveBack(rest.Split(' ')); break;
                    case "overdue": Overdue(rest); break;
                    case "delete-book": DeleteBook(int.Parse(rest)); break;
                    default: Console.WriteLine("Unknown command"); break;
                }
            }
            catch (Exception e) when (e is FormatException || e is IndexOutOfRangeException)
            {
                Console.WriteLine($"Invalid command: {line.Trim()}");
            }
        }
        db.Dispose();
    }

    static SqliteCommand Cmd(string sql, SqliteTransaction? tx, params object[] values)
    {
        var cmd = db.CreateCommand();
        cmd.CommandText = sql;
        cmd.Transaction = tx;
        for (int i = 0; i < values.Length; i++) cmd.Parameters.AddWithValue($"$p{i}", values[i]);
        return cmd;
    }

    static int Exec(string sql, SqliteTransaction? tx = null, params object[] values)
    {
        using var cmd = Cmd(sql, tx, values);
        return cmd.ExecuteNonQuery();
    }

    static object? One(string sql, SqliteTransaction? tx = null, params object[] values)
    {
        using var cmd = Cmd(sql, tx, values);
        return cmd.ExecuteScalar();
    }

    static long Insert(string sql, SqliteTransaction? tx, params object[] values) =>
        (long)One(sql + "; SELECT last_insert_rowid();", tx, values)!;

    static void AddBook(string args)
    {
        var f = args.Split('|');
        if (f.Length != 3 || string.IsNullOrWhiteSpace(f[0]) || string.IsNullOrWhiteSpace(f[1])
            || !int.TryParse(f[2].Trim(), out int copies) || copies < 0)
        {
            Console.WriteLine("Use: book title|author|copies");
            return;
        }
        Console.WriteLine($"Book #{Insert("INSERT INTO books(title, author, copies) VALUES ($p0, $p1, $p2)", null, f[0].Trim(), f[1].Trim(), copies)} added");
    }

    static void AddMember(string name)
    {
        if (string.IsNullOrWhiteSpace(name)) { Console.WriteLine("Name required"); return; }
        Console.WriteLine($"Member #{Insert("INSERT INTO members(name) VALUES ($p0)", null, name.Trim())} added");
    }

    // borrow <memberId> <bookId> <date>: one transaction so copies and loans stay consistent.
    static void Borrow(string[] a)
    {
        int member = int.Parse(a[0]), book = int.Parse(a[1]);
        if (!Regex.IsMatch(a[2], @"^\d{4}-\d{2}-\d{2}$")) { Console.WriteLine($"Invalid date: {a[2]}"); return; }
        var who = One("SELECT name FROM members WHERE id = $p0", null, member) as string;
        var title = One("SELECT title FROM books WHERE id = $p0", null, book) as string;
        if (who == null || title == null) { Console.WriteLine("Unknown member or book"); return; }

        using var tx = db.BeginTransaction();
        long copies = (long)One("SELECT copies FROM books WHERE id = $p0", tx, book)!;
        if (copies == 0) { tx.Rollback(); Console.WriteLine($"No copies left: {title}"); return; }
        Exec("UPDATE books SET copies = copies - 1 WHERE id = $p0", tx, book);
        long id = Insert("INSERT INTO loans(book_id, member_id, borrowed, due) VALUES ($p0, $p1, $p2, date($p2, '+14 days'))", tx, book, member, a[2]);
        var due = One("SELECT due FROM loans WHERE id = $p0", tx, id);
        tx.Commit();
        Console.WriteLine($"Loan #{id}: {title} to {who}, due {due}");
    }

    // return <loanId> <date>
    static void GiveBack(string[] a)
    {
        int loan = int.Parse(a[0]);
        using var tx = db.BeginTransaction();
        if (Exec("UPDATE loans SET returned = $p0 WHERE id = $p1 AND returned IS NULL", tx, a[1], loan) == 0)
        {
            tx.Rollback();
            Console.WriteLine($"No open loan #{loan}");
            return;
        }
        Exec("UPDATE books SET copies = copies + 1 WHERE id = (SELECT book_id FROM loans WHERE id = $p0)", tx, loan);
        tx.Commit();
        Console.WriteLine($"Returned loan #{loan}");
    }

    static void Overdue(string date)
    {
        using var cmd = Cmd("SELECT l.id, b.title, m.name, l.due FROM loans l JOIN books b ON b.id = l.book_id " +
                            "JOIN members m ON m.id = l.member_id WHERE l.returned IS NULL AND l.due < $p0 ORDER BY l.due", null, date);
        using var r = cmd.ExecuteReader();
        bool any = false;
        while (r.Read())
        {
            any = true;
            Console.WriteLine($"Overdue on {date}: loan #{r.GetInt64(0)} {r.GetString(1)} ({r.GetString(2)}), due {r.GetString(3)}");
        }
        if (!any) Console.WriteLine($"Nothing overdue on {date}");
    }

    static void DeleteBook(int id)
    {
        long open = (long)One("SELECT COUNT(*) FROM loans WHERE book_id = $p0 AND returned IS NULL", null, id)!;
        if (open > 0) { Console.WriteLine($"Cannot delete book #{id}: it has open loans"); return; }
        try { Console.WriteLine(Exec("DELETE FROM books WHERE id = $p0", null, id) == 1 ? $"Deleted book #{id}" : $"No book #{id}"); }
        catch (SqliteException) { Console.WriteLine($"Cannot delete book #{id}: it has loan history"); } // past loans reference it
    }
}
