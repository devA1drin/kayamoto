import type { Lesson } from "./types";

export const dictLessons: Lesson[] = [
  {
    subject: "program-simulation",
    summary:
      "Program simulation means running code in your head. Keep a trace table — one column per variable, one row per step — and never skip a step because it 'looks obvious'.",
    sections: [
      {
        heading: "How to trace",
        points: [
          "Write each variable as a column header. Record a new row every time any value changes.",
          "For loops, note the condition check each time — that is where off-by-one errors hide.",
          "Track output separately, in the exact order and format it is printed.",
        ],
      },
      {
        heading: "Language details that change answers",
        table: {
          head: ["Detail", "Behaviour"],
          rows: [
            ["Integer division", "17 / 5 is 3 when both operands are integers; 17 % 5 is 2"],
            ["Post- vs pre-increment", "x++ yields the old value; ++x yields the new value"],
            ["Short-circuit && and ||", "The right side is skipped when the left side decides the result"],
            ["switch without break", "Execution falls through into the next case"],
            ["Array indices", "Start at 0; an array of length n ends at n − 1"],
          ],
        },
      },
    ],
    examples: [
      {
        problem: "Trace: s = 0; for i = 1 to 4: if i % 2 == 0 then s = s + i else s = s − 1. Output s.",
        steps: ["i=1 (odd): s = −1.", "i=2 (even): s = 1.", "i=3 (odd): s = 0.", "i=4 (even): s = 4."],
        answer: "4",
      },
    ],
    pitfalls: [
      "Stopping a loop one iteration early or late — check the condition with the boundary value.",
      "Assuming C behaves like Java for expressions such as x++ + ++x (undefined in C).",
    ],
  },
  {
    subject: "number-systems",
    summary:
      "Computers store everything in binary; octal and hexadecimal are compact ways to write binary. Conversions are mechanical once you know positional value.",
    sections: [
      {
        heading: "Positional value",
        paragraphs: [
          "In base b, each digit is multiplied by b raised to its position (starting at 0 on the right). 175₈ = 1·8² + 7·8¹ + 5·8⁰ = 125.",
        ],
      },
      {
        heading: "Conversion methods",
        table: {
          head: ["From → To", "Method"],
          rows: [
            ["Decimal → base b", "Divide repeatedly by b; read remainders bottom to top"],
            ["Base b → decimal", "Sum digit × bᵖᵒˢⁱᵗⁱᵒⁿ"],
            ["Binary ↔ hex", "Group bits in fours from the right (1011 0111 = B7)"],
            ["Binary ↔ octal", "Group bits in threes from the right (101 110 = 56₈)"],
            ["Decimal fraction → binary", "Multiply the fraction by 2; record integer parts top to bottom"],
          ],
        },
      },
      {
        heading: "Signed numbers",
        points: [
          "Two's complement of −n: write +n in binary, invert every bit, add 1.",
          "With n bits, two's complement covers −2ⁿ⁻¹ to 2ⁿ⁻¹ − 1 (8 bits: −128 to 127).",
          "The leftmost bit is 1 for negative numbers.",
        ],
      },
    ],
    examples: [
      {
        problem: "Convert 156₁₀ to binary and hexadecimal.",
        steps: [
          "156 ÷ 2 → remainders 0,0,1,1,1,0,0,1 (bottom to top: 10011100).",
          "Group in fours: 1001 1100 = 9C.",
        ],
        answer: "10011100₂ = 9C₁₆",
      },
    ],
    pitfalls: ["Reading remainders in the wrong direction.", "Forgetting that A–F stand for 10–15 in hexadecimal."],
  },
  {
    subject: "data-structures",
    summary:
      "Know what each structure is good at and what it costs. Exam items usually ask you to simulate operations (push/pop, enqueue/dequeue, insertions into a tree) or to choose the right structure.",
    sections: [
      {
        heading: "Core structures",
        table: {
          head: ["Structure", "Order / shape", "Typical costs"],
          rows: [
            ["Array", "Contiguous, indexed", "Access O(1); insert in middle O(n)"],
            ["Linked list", "Nodes with next pointers", "Insert at head O(1); search O(n)"],
            ["Stack", "LIFO", "push/pop O(1)"],
            ["Queue", "FIFO", "enqueue/dequeue O(1)"],
            ["Binary search tree", "Left < node < right", "Search O(log n) if balanced, O(n) worst case"],
            ["Hash table", "Key → bucket", "Average O(1) lookup"],
          ],
        },
      },
      {
        heading: "Tree traversals",
        points: [
          "Pre-order: node, left, right (copying a tree).",
          "In-order: left, node, right (sorted order for a BST).",
          "Post-order: left, right, node (deleting a tree, evaluating expressions).",
        ],
      },
      {
        heading: "Searching and sorting",
        points: [
          "Linear search works on any list: O(n).",
          "Binary search needs sorted data: O(log n).",
          "Bubble, selection, insertion sorts: O(n²). Merge sort and heap sort: O(n log n).",
        ],
      },
    ],
    examples: [
      {
        problem: "Evaluate the postfix expression 6 2 / 3 +.",
        steps: ["Push 6, push 2.", "'/' pops 2 and 6 → 6 / 2 = 3; push 3.", "Push 3. '+' pops → 3 + 3 = 6."],
        answer: "6",
      },
    ],
    pitfalls: ["Popping operands in the wrong order for − and /.", "Running binary search on unsorted data."],
  },
  {
    subject: "sdlc",
    summary:
      "The SDLC describes how software moves from an idea to a maintained system. Know the phases, what each produces, how process models differ, and the main kinds of testing and maintenance.",
    sections: [
      {
        heading: "Phases and their outputs",
        table: {
          head: ["Phase", "Key output"],
          rows: [
            ["Planning / feasibility", "Scope, schedule, feasibility study"],
            ["Requirements analysis", "Requirements specification"],
            ["Design", "Architecture, database and interface designs"],
            ["Implementation", "Source code"],
            ["Testing", "Test plans, results, defect reports"],
            ["Deployment", "Installed system, user training"],
            ["Maintenance", "Fixes and enhancements"],
          ],
        },
      },
      {
        heading: "Process models",
        points: [
          "Waterfall: sequential; suits stable requirements.",
          "Iterative / incremental: build in portions and refine.",
          "Spiral: iterations with explicit risk analysis.",
          "Agile (e.g. Scrum): short iterations, working software, continuous feedback.",
          "Prototyping: a quick model to clarify requirements with users.",
        ],
      },
      {
        heading: "Testing and maintenance vocabulary",
        points: [
          "Unit → integration → system → user acceptance testing.",
          "Black-box: by specification. White-box: by internal structure.",
          "Maintenance: corrective (bugs), adaptive (environment), perfective (improvements), preventive (future problems).",
        ],
      },
    ],
    examples: [],
    pitfalls: ["Confusing verification ('built it right') with validation ('built the right thing')."],
  },
  {
    subject: "oop",
    summary:
      "OOP organises programs around objects that hold state and behaviour. The four pillars — encapsulation, abstraction, inheritance and polymorphism — show up both as definitions and in code-reading items.",
    sections: [
      {
        heading: "The four pillars",
        table: {
          head: ["Pillar", "Meaning", "In code"],
          rows: [
            ["Encapsulation", "Hide internal state behind methods", "private fields, public getters/setters"],
            ["Abstraction", "Expose what an object does, not how", "abstract classes, interfaces"],
            ["Inheritance", "Reuse and extend a base type ('is-a')", "class Dog extends Animal"],
            ["Polymorphism", "One interface, many implementations", "overriding; overloading"],
          ],
        },
      },
      {
        heading: "Terms that are often confused",
        points: [
          "Class (blueprint) vs object (instance).",
          "Overloading (same name, different parameters, compile time) vs overriding (subclass redefines inherited method, runtime).",
          "Static members belong to the class; instance members belong to each object.",
          "Composition ('has-a') is often preferred to inheritance for reuse.",
        ],
      },
    ],
    examples: [
      {
        problem: "Shape s = new Circle(2); s.area(); — which area() runs if Circle overrides it?",
        steps: ["The variable's type is Shape, but the object is a Circle.", "Overridden methods dispatch on the runtime type."],
        answer: "Circle's area()",
      },
    ],
    pitfalls: ["Thinking a private field is inherited as accessible — subclasses cannot access it directly."],
  },
  {
    subject: "networking",
    summary: "Know the layered models, the common protocols and ports, and basic IPv4 addressing.",
    sections: [
      {
        heading: "OSI layers",
        table: {
          head: ["#", "Layer", "Examples"],
          rows: [
            ["7", "Application", "HTTP, DNS, SMTP"],
            ["6", "Presentation", "Encoding, encryption formats"],
            ["5", "Session", "Session management"],
            ["4", "Transport", "TCP, UDP"],
            ["3", "Network", "IP, routers"],
            ["2", "Data link", "Ethernet, MAC, switches"],
            ["1", "Physical", "Cables, signals"],
          ],
        },
      },
      {
        heading: "Common ports",
        points: ["HTTP 80 · HTTPS 443 · DNS 53 · SSH 22 · FTP 21 · SMTP 25"],
      },
      {
        heading: "IPv4 essentials",
        points: [
          "Usable hosts in a subnet = 2^(host bits) − 2.",
          "Private ranges: 10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16.",
          "DHCP assigns addresses; DNS resolves names; NAT lets private hosts share a public address.",
        ],
      },
    ],
    examples: [
      {
        problem: "How many usable hosts are in 192.168.10.0/26?",
        steps: ["32 − 26 = 6 host bits.", "2⁶ = 64 addresses; minus network and broadcast = 62."],
        answer: "62",
      },
    ],
    pitfalls: ["Treating 172.32.x.x as private — the private block stops at 172.31.255.255."],
  },
  {
    subject: "file-access",
    summary:
      "File access methods decide how a program reaches a record. The 2023 DICT FAQ also lists file handling among the hands-on areas, so practise it in code, not only in theory.",
    sections: [
      {
        heading: "Access methods",
        table: {
          head: ["Method", "How", "Best for"],
          rows: [
            ["Sequential", "Read records in order from the start", "Batch processing every record"],
            ["Direct (random)", "Jump to a computed position", "Fixed-length records, quick lookup"],
            ["Indexed sequential", "Sorted records plus an index", "Both batch runs and lookups"],
          ],
        },
        paragraphs: ["For fixed-length records numbered from 1, the byte offset of record n is (n − 1) × record length."],
      },
      {
        heading: "File operations",
        points: [
          "Open with the right mode: read, write (truncates), append.",
          "Check that the open succeeded before using the handle.",
          "Close or flush to make sure buffered writes reach the disk.",
          "For text records, choose a delimiter and handle the delimiter appearing inside a field.",
        ],
      },
    ],
    examples: [],
    pitfalls: ["Opening an existing data file in write mode and erasing it."],
  },
  {
    subject: "databases",
    summary:
      "Expect relational concepts (keys, relationships, normalization), SQL reading and writing, and transaction properties. The 2023 DICT FAQ lists database manipulation among the hands-on areas, so practise writing SQL by hand.",
    sections: [
      {
        heading: "Keys and relationships",
        points: [
          "Primary key: unique, non-null identifier of a row.",
          "Foreign key: references another table's key; enforces referential integrity.",
          "One-to-many is modelled with a foreign key on the 'many' side; many-to-many needs a junction table.",
        ],
      },
      {
        heading: "Normal forms",
        table: {
          head: ["Form", "Requirement"],
          rows: [
            ["1NF", "Atomic values; no repeating groups"],
            ["2NF", "1NF + no partial dependency on part of a composite key"],
            ["3NF", "2NF + no transitive dependency (non-key → non-key)"],
          ],
        },
      },
      {
        heading: "SQL you should be able to write",
        table: {
          head: ["Task", "Statement"],
          rows: [
            ["Create", "CREATE TABLE item (id INT PRIMARY KEY, name VARCHAR(80), qty INT);"],
            ["Insert", "INSERT INTO item (id, name, qty) VALUES (1, 'Bond paper', 20);"],
            ["Read", "SELECT name, qty FROM item WHERE qty < 10 ORDER BY name;"],
            ["Update", "UPDATE item SET qty = qty - 1 WHERE id = 1;"],
            ["Delete", "DELETE FROM item WHERE id = 1;"],
            ["Aggregate", "SELECT category, COUNT(*) FROM item GROUP BY category;"],
          ],
        },
      },
      {
        heading: "ACID",
        points: ["Atomicity: all or nothing.", "Consistency: rules hold before and after.", "Isolation: concurrent transactions do not interfere.", "Durability: committed data survives failures."],
      },
    ],
    examples: [],
    pitfalls: ["Writing UPDATE or DELETE without WHERE.", "Using WHERE to filter aggregates — use HAVING."],
  },
  {
    subject: "ict-trends",
    summary:
      "Supplementary topic. It does not appear in the 2023 coverage list we could read, but it was in the outline supplied by the site owner and is useful general knowledge for public-sector ICT work.",
    sections: [
      {
        heading: "Philippine ICT laws",
        table: {
          head: ["Law", "Title"],
          rows: [
            ["RA 8792", "Electronic Commerce Act of 2000"],
            ["RA 10173", "Data Privacy Act of 2012"],
            ["RA 10175", "Cybercrime Prevention Act of 2012"],
            ["RA 10844", "Department of Information and Communications Technology Act of 2015"],
            ["RA 10929", "Free Internet Access in Public Places Act"],
          ],
        },
      },
      {
        heading: "Cloud and security basics",
        points: [
          "IaaS (infrastructure), PaaS (platform), SaaS (finished software).",
          "Multi-factor authentication combines knowledge, possession and inherence factors.",
          "Phishing, ransomware and social engineering exploit people as much as systems.",
        ],
      },
    ],
    examples: [],
    pitfalls: [],
  },
];
