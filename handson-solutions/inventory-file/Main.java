import java.io.BufferedWriter;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Scanner;
import java.util.regex.Pattern;

public class Main {
    static final Path FILE = Paths.get("items.csv");
    static final Pattern CODE = Pattern.compile("[A-Z]{2}\\d{3}");
    static final Pattern NAME = Pattern.compile("[A-Za-z0-9_-]{1,30}");

    record Item(String code, String name, int qty, double price) {
        String csv() { return String.format(Locale.US, "%s,%s,%d,%.2f", code, name, qty, price); }
        String show() { return String.format(Locale.US, "%s %s %d %.2f", code, name, qty, price); }
    }

    static final Map<String, Item> items = new LinkedHashMap<>(); // keeps file order

    /** Read: load the file, skipping (and reporting) malformed lines. */
    static void load() throws IOException {
        if (!Files.exists(FILE)) return;
        List<String> lines = Files.readAllLines(FILE, StandardCharsets.UTF_8);
        for (int i = 0; i < lines.size(); i++) {
            Item it = parse(lines.get(i).split(",", -1));
            if (it == null || items.containsKey(it.code())) System.out.println("Warning: skipped line " + (i + 1));
            else items.put(it.code(), it);
        }
    }

    /** Validates code, name, qty >= 0 and price >= 0. Returns null if anything is wrong. */
    static Item parse(String[] f) {
        if (f.length != 4 || !CODE.matcher(f[0]).matches() || !NAME.matcher(f[1]).matches()) return null;
        try {
            int qty = Integer.parseInt(f[2].trim());
            double price = Double.parseDouble(f[3].trim());
            return qty < 0 || price < 0 ? null : new Item(f[0], f[1], qty, price);
        } catch (NumberFormatException e) {
            return null;
        }
    }

    /** Write to a temp file first, then replace, so a crash cannot leave half a file. */
    static void save() throws IOException {
        Path tmp = Paths.get("items.csv.tmp");
        try (BufferedWriter w = Files.newBufferedWriter(tmp, StandardCharsets.UTF_8)) {
            for (Item it : items.values()) {
                w.write(it.csv());
                w.newLine();
            }
        }
        Files.move(tmp, FILE, StandardCopyOption.REPLACE_EXISTING);
    }

    public static void main(String[] args) throws IOException {
        load();
        Scanner in = new Scanner(System.in);
        while (in.hasNextLine()) {
            String[] c = in.nextLine().trim().split("\\s+");
            switch (c[0].toUpperCase()) {
                case "LIST" -> items.values().forEach(it -> System.out.println(it.show()));
                case "ADD" -> { // Create
                    Item it = c.length == 5 ? parse(new String[] {c[1], c[2], c[3], c[4]}) : null;
                    if (it == null) System.out.println("Invalid item");
                    else if (items.containsKey(it.code())) System.out.println("Duplicate code " + it.code());
                    else {
                        items.put(it.code(), it);
                        System.out.println("Added " + it.code());
                    }
                }
                case "UPDATE" -> { // Update: adjust stock by a signed amount
                    Item it = c.length == 3 ? items.get(c[1]) : null;
                    int delta;
                    try {
                        delta = c.length == 3 ? Integer.parseInt(c[2]) : 0;
                    } catch (NumberFormatException e) {
                        System.out.println("Invalid amount");
                        break;
                    }
                    if (it == null) System.out.println("Not found");
                    else if (it.qty() + delta < 0) System.out.println("Rejected: " + it.code() + " would go below 0");
                    else {
                        items.put(it.code(), new Item(it.code(), it.name(), it.qty() + delta, it.price()));
                        System.out.println("Updated " + it.code() + " to " + (it.qty() + delta));
                    }
                }
                case "DELETE" -> System.out.println(c.length == 2 && items.remove(c[1]) != null ? "Deleted " + c[1] : "Not found");
                case "QUIT" -> {
                    save();
                    System.out.println("Saved " + items.size() + " items");
                    return;
                }
                default -> System.out.println("Unknown command");
            }
        }
        save();
    }
}
