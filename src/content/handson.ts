import type { HandsOnTask } from "./types";

/*
 * Original practice briefs for the hands-on stage. They are NOT DICT tasks and the
 * rubrics are our own. Nothing here executes or grades code: the self-checks are
 * a structured way to assess your own work honestly.
 */

const COMMON_NOTES = [
  "Use any language from the allowed list in the 2023 DICT FAQ (C, C# or C++; Java; Visual Basic 6.0 / .NET). Confirm the current list with DICT before exam day.",
  "Work without internet search to simulate exam conditions; keep only the language's offline documentation if you normally use it.",
];

export const handsOnTasks: HandsOnTask[] = [
  {
    id: "grade-sheet",
    title: "Class grade sheet",
    focus: ["Data manipulation", "Control structures", "Arrays"],
    suggestedMinutes: 60,
    level: "warm-up",
    brief:
      "Read a list of students with three quiz scores each, compute each average and remark, then print a report sorted from highest to lowest average.",
    requirements: [
      "Ask for the number of students (1–50); reject anything outside that range and ask again.",
      "For each student, read a name and three integer scores from 0 to 100; re-prompt on invalid input.",
      "Compute the average to two decimal places. Remark: 'Passed' if the average is at least 75, otherwise 'Failed'.",
      "Sort by average, descending. Break ties alphabetically by name.",
      "Print a formatted table, then the class average and the number of students who passed.",
    ],
    sampleInput: `3
Reyes 80 90 85
Cruz 70 72 75
Abad 85 90 80`,
    sampleOutput: `NAME      AVERAGE  REMARK
Abad        85.00  Passed
Reyes       85.00  Passed
Cruz        72.33  Failed
Class average: 80.78
Passed: 2 of 3`,
    rubric: [
      { criterion: "Correct results", points: 40, lookFor: "Averages, remarks, sort order and tie-break match the sample and your own test cases." },
      { criterion: "Input validation", points: 20, lookFor: "Out-of-range counts and scores, and non-numeric input, are handled without crashing." },
      { criterion: "Structure", points: 20, lookFor: "Separate functions for input, computation and output; no copy-pasted blocks." },
      { criterion: "Readability", points: 20, lookFor: "Clear names, aligned output, constants for 75 and 100." },
    ],
    selfChecks: [
      "My output matches the sample exactly, including the tie between Abad and Reyes.",
      "Entering 0 or 51 students is rejected with a clear message.",
      "Entering 'abc' or 101 as a score does not crash the program.",
      "The passing mark is defined once, not repeated as a literal.",
      "I tested a case where every student fails.",
    ],
    notes: COMMON_NOTES,
  },
  {
    id: "base-converter",
    title: "Number base converter",
    focus: ["Number systems", "Loops", "Strings"],
    suggestedMinutes: 75,
    level: "warm-up",
    brief:
      "Convert a non-negative integer between bases 2, 8, 10 and 16 without using the language's built-in base conversion functions.",
    requirements: [
      "Read the source base, the number as text, and the target base.",
      "Validate that every digit is legal in the source base (e.g. '9' is invalid in base 8; 'G' is invalid in base 16). Accept upper- and lower-case hex digits.",
      "Convert by your own algorithm: source → decimal via positional value, decimal → target via repeated division.",
      "Print the result in upper case. Zero must print as 0.",
      "Loop until the user chooses to quit.",
    ],
    sampleInput: `16 b7 2
8 175 10
2 102 10
q`,
    sampleOutput: `10110111
125
Invalid digit '2' for base 2`,
    rubric: [
      { criterion: "Correct conversions", points: 45, lookFor: "All base pairs work, including 0 and large values within the integer range." },
      { criterion: "Validation", points: 25, lookFor: "Illegal digits and unsupported bases produce clear messages." },
      { criterion: "Own algorithm", points: 15, lookFor: "No built-in parse/format with a radix argument." },
      { criterion: "Readability", points: 15, lookFor: "Helper functions such as digitValue() and toBase()." },
    ],
    selfChecks: [
      "I checked my results against hand conversions for at least five numbers.",
      "Input 0 in every base prints 0.",
      "Lower-case hex input is accepted.",
      "I did not use a built-in radix conversion function.",
    ],
    notes: COMMON_NOTES,
  },
  {
    id: "inventory-file",
    title: "Supply inventory with file storage",
    focus: ["File handling", "CRUD", "Records"],
    suggestedMinutes: 120,
    level: "core",
    brief:
      "Build a menu-driven inventory of office supplies that keeps its data in a text file between runs.",
    requirements: [
      "Each item has a code (unique, e.g. 'BP-001'), description, unit, quantity and reorder level.",
      "Menu: Add, List all, Search by code, Update quantity, Delete, Show items at or below reorder level, Exit.",
      "Load items from inventory.txt on start (create the file if it does not exist). Save after every change.",
      "Reject duplicate codes and negative quantities. Confirm before deleting.",
      "Use one record per line with a delimiter of your choice, and handle a description that contains the delimiter (escape it or reject it).",
    ],
    sampleInput: `1  BP-001  Bond paper A4  ream  12  5
1  BP-001  (duplicate)
4  BP-001  -20
6
7`,
    sampleOutput: `Added BP-001.
Code BP-001 already exists.
Quantity cannot go below zero (current: 12).
No items at or below reorder level.
Saved 1 item(s). Goodbye.`,
    rubric: [
      { criterion: "Persistence", points: 30, lookFor: "Data survives a restart; missing file is created; corrupt lines are skipped with a warning." },
      { criterion: "CRUD correctness", points: 30, lookFor: "Every menu option works and keeps codes unique." },
      { criterion: "Validation and safety", points: 20, lookFor: "Negative quantities rejected; delete is confirmed; file is closed after writes." },
      { criterion: "Design", points: 20, lookFor: "An Item record/class and a separate storage module or functions." },
    ],
    selfChecks: [
      "I restarted the program and my items were still there.",
      "Deleting inventory.txt before starting does not crash the program.",
      "A hand-edited line with a missing field is skipped, not fatal.",
      "Every file I open is closed, even when an error occurs.",
      "The low-stock report includes items exactly at the reorder level.",
    ],
    notes: COMMON_NOTES,
  },
  {
    id: "library-db",
    title: "Library borrowing records (database)",
    focus: ["Database manipulation", "SQL", "CRUD"],
    suggestedMinutes: 150,
    level: "core",
    brief:
      "Model a small library in a relational database and write a program that records borrowing and returning of books.",
    requirements: [
      "Tables: book (id, title, author, copies), member (id, name), loan (id, book_id, member_id, borrowed_on, returned_on). Use primary and foreign keys.",
      "Program functions: add book, add member, borrow, return, list a member's open loans, list overdue loans (more than 7 days, not returned).",
      "Borrowing must fail when no copies are available; returning restores a copy. Do both changes in one transaction.",
      "Use parameterised queries, never string-concatenated SQL.",
      "Any embedded or local database is fine (e.g. SQLite, MySQL, SQL Server Express, MS Access).",
    ],
    sampleInput: `add-book "Noli Me Tangere" "Jose Rizal" 1
add-member "Liza Santos"
borrow 1 1
borrow 1 1`,
    sampleOutput: `Book #1 added.
Member #1 added.
Loan #1: "Noli Me Tangere" to Liza Santos.
No copies available for book #1.`,
    rubric: [
      { criterion: "Schema", points: 25, lookFor: "Correct keys, foreign keys and sensible types; no repeated data." },
      { criterion: "Correct operations", points: 35, lookFor: "Borrow/return keep copy counts consistent; queries return the right rows." },
      { criterion: "Transactions and safety", points: 20, lookFor: "Borrow/return are atomic; parameterised queries throughout." },
      { criterion: "Usability", points: 20, lookFor: "Clear messages; errors from the database are reported, not swallowed." },
    ],
    selfChecks: [
      "A second borrow of the last copy fails and the copy count does not go negative.",
      "If the loan insert fails, the copy count is not changed (I forced an error to check).",
      "I can write the overdue query from memory.",
      "There is no SQL built by concatenating user input.",
    ],
    notes: COMMON_NOTES,
  },
  {
    id: "payroll-oop",
    title: "Payroll with inheritance",
    focus: ["OOP", "Polymorphism", "Data manipulation"],
    suggestedMinutes: 120,
    level: "core",
    brief:
      "Compute pay for different kinds of employees through a common base class so that adding a new kind does not change the payroll loop.",
    requirements: [
      "Abstract base Employee with id, name and an abstract computePay() method.",
      "RegularEmployee: monthly salary; pay = salary − 5% of salary as a sample contribution.",
      "ContractualEmployee: daily rate × days worked.",
      "HourlyEmployee: hourly rate × hours, with hours beyond 40 paid at 1.25× (a sample rule for this exercise, not a labour-law statement).",
      "Store employees in one collection of type Employee and print a payslip for each, plus the total payroll.",
    ],
    sampleInput: `R 101 Ana 30000
C 102 Ben 800 22
H 103 Carla 150 44`,
    sampleOutput: `101 Ana     Regular       28,500.00
102 Ben     Contractual   17,600.00
103 Carla   Hourly         6,750.00
Total payroll:            52,850.00`,
    rubric: [
      { criterion: "Correct pay", points: 35, lookFor: "All three types match the sample and an extra test of your own." },
      { criterion: "OOP design", points: 35, lookFor: "Abstract base, overriding, private fields, no type checks inside the payroll loop." },
      { criterion: "Output", points: 15, lookFor: "Aligned columns and two decimal places." },
      { criterion: "Extensibility", points: 15, lookFor: "A new employee type needs only a new subclass." },
    ],
    selfChecks: [
      "Carla's pay is 40 × 150 + 4 × 150 × 1.25 = 6,750.",
      "My payroll loop has no if/switch on the employee type.",
      "Fields are private and set through constructors.",
      "I added a fourth employee type in under five minutes without touching the loop.",
    ],
    notes: COMMON_NOTES,
  },
  {
    id: "queue-sim",
    title: "Service counter queue",
    focus: ["Data structures", "Queues", "Control structures"],
    suggestedMinutes: 90,
    level: "core",
    brief:
      "Simulate a priority lane and a regular lane at a government service counter using queues you implement yourself.",
    requirements: [
      "Implement a queue (array-based circular buffer or linked list) — do not use the library's queue type.",
      "Commands: 'take R <name>' or 'take P <name>' issues a ticket in the regular or priority lane; 'serve' calls the next client; 'status' lists both lanes.",
      "Serving rule: priority lane first, but after three consecutive priority clients, serve one regular client if any is waiting.",
      "Ticket numbers are sequential per lane: R-001, P-001 …",
      "Report 'No clients waiting' when both lanes are empty.",
    ],
    sampleInput: `take R Mario
take P Lola Ines
take P Mang Ben
serve
serve
serve`,
    sampleOutput: `Ticket R-001 for Mario
Ticket P-001 for Lola Ines
Ticket P-002 for Mang Ben
Now serving P-001 Lola Ines
Now serving P-002 Mang Ben
Now serving R-001 Mario`,
    rubric: [
      { criterion: "Own queue implementation", points: 30, lookFor: "Correct enqueue/dequeue, empty and full handling." },
      { criterion: "Serving rule", points: 35, lookFor: "The 3-priority-then-1-regular rule works, including when the regular lane is empty." },
      { criterion: "Commands", points: 20, lookFor: "Unknown commands are reported; status output is clear." },
      { criterion: "Readability", points: 15, lookFor: "Queue logic separated from command handling." },
    ],
    selfChecks: [
      "With four priority and one regular client, the regular client is served fourth.",
      "With only priority clients waiting, all are served in order.",
      "My circular buffer wraps around correctly (I tested more enqueues than its size after some dequeues).",
    ],
    notes: COMMON_NOTES,
  },
  {
    id: "clearance-capstone",
    title: "Capstone: barangay clearance request system",
    focus: ["File handling", "Database manipulation", "OOP", "Data manipulation"],
    suggestedMinutes: 360,
    level: "capstone",
    brief:
      "A six-hour rehearsal that combines everything: a small application that records clearance requests, tracks their status and produces a daily report. Use it to practise pacing a full day.",
    requirements: [
      "Entities: Resident (id, name, address, birthdate) and Request (id, resident, purpose, fee, status: Pending / Released / Cancelled, dates).",
      "Store data in a database. Export a daily report of released requests to a text or CSV file named with the date.",
      "Features: register resident, file request, search by name, update status, cancel with reason, list pending older than 3 days.",
      "Validate input: required fields, dates not in the future, fee not negative, no status change after Released.",
      "Provide a simple menu or form interface and a short README explaining how to run it.",
      "Suggested pacing: 45 min design, 3 h core features, 1 h validation and report, 45 min testing, 30 min cleanup.",
    ],
    sampleInput: `register "Juan Dela Cruz" "Purok 3" 1990-05-14
request 1 "Employment" 50
release 1
report 2026-11-07`,
    sampleOutput: `Resident #1 registered.
Request #1 filed (Pending).
Request #1 released.
Wrote report-2026-11-07.csv (1 request, total fees 50.00).`,
    rubric: [
      { criterion: "Working core features", points: 35, lookFor: "Register, request, status changes and search all work end to end." },
      { criterion: "Data layer", points: 20, lookFor: "Sound schema, parameterised queries, consistent statuses." },
      { criterion: "File output", points: 15, lookFor: "Report file is correct, named by date, and safely written." },
      { criterion: "Validation", points: 15, lookFor: "Bad input is rejected with clear messages." },
      { criterion: "Code quality and README", points: 15, lookFor: "Classes for entities, separated layers, run instructions." },
    ],
    selfChecks: [
      "I finished a working version of every core feature before polishing any of them.",
      "I kept to the suggested pacing within 30 minutes per block.",
      "A released request cannot be cancelled or changed.",
      "The report total matches the sum I computed by hand.",
      "Someone else could run the program from my README alone.",
    ],
    notes: [
      ...COMMON_NOTES,
      "The six-hour length mirrors the duration described in the 2023 DICT FAQ; the task itself is our own.",
    ],
  },
];

export const handsOnById = (id: string) => handsOnTasks.find((t) => t.id === id);
