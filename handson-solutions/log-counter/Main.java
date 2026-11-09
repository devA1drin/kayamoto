import java.io.BufferedReader;
import java.io.IOException;
import java.io.PrintWriter;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.NoSuchFileException;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Scanner;
import java.util.regex.Pattern;

public class Main {
    static final Pattern LINE = Pattern.compile("^\\d{4}-\\d{2}-\\d{2} (INFO|WARN|ERROR) \\S.*$");

    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        String name = in.hasNextLine() ? in.nextLine().trim() : "";
        Path path = Paths.get(name);

        Map<String, Integer> counts = new LinkedHashMap<>();
        counts.put("INFO", 0);
        counts.put("WARN", 0);
        counts.put("ERROR", 0);
        List<Integer> bad = new ArrayList<>();

        try (BufferedReader r = Files.newBufferedReader(path, StandardCharsets.UTF_8)) {
            String line;
            int no = 0;
            while ((line = r.readLine()) != null) {
                no++;
                if (LINE.matcher(line).matches()) {
                    String level = line.split(" ")[1];
                    counts.put(level, counts.get(level) + 1);
                } else {
                    bad.add(no);
                }
            }
        } catch (NoSuchFileException e) {
            System.out.println("File not found: " + name);
            return;
        } catch (IOException e) {
            System.out.println("Cannot read " + name + ": " + e.getMessage());
            return;
        }

        List<String> report = new ArrayList<>();
        counts.forEach((k, v) -> report.add(k + ": " + v));
        StringBuilder lines = new StringBuilder();
        for (int i = 0; i < bad.size(); i++) lines.append(i == 0 ? "" : ", ").append(bad.get(i));
        report.add("Malformed: " + bad.size() + (bad.isEmpty() ? "" : " (line " + lines + ")"));

        try (PrintWriter w = new PrintWriter(Files.newBufferedWriter(Paths.get("summary.txt"), StandardCharsets.UTF_8))) {
            for (String s : report) w.println(s); // create or overwrite
        } catch (IOException e) {
            System.out.println("Cannot write summary.txt: " + e.getMessage());
        }
        report.forEach(System.out::println);
    }
}
