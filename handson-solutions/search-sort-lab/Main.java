import java.util.ArrayList;
import java.util.List;
import java.util.Scanner;

public class Main {
    /** Insertion sort, in place: O(n^2) worst case, O(n) when already sorted. */
    static void insertionSort(int[] a) {
        for (int i = 1; i < a.length; i++) {
            int key = a[i];
            int j = i - 1;
            while (j >= 0 && a[j] > key) {
                a[j + 1] = a[j];
                j--;
            }
            a[j + 1] = key;
        }
    }

    /** Returns {index or -1, probes}. Each probe looks at one middle element. */
    static int[] binarySearch(int[] a, int target) {
        int lo = 0, hi = a.length - 1, probes = 0;
        while (lo <= hi) {
            int mid = lo + (hi - lo) / 2; // avoids overflow of (lo + hi)
            probes++;
            if (a[mid] == target) return new int[] {mid, probes};
            if (a[mid] < target) lo = mid + 1;
            else hi = mid - 1;
        }
        return new int[] {-1, probes};
    }

    /** Plain linear scan with no early exit: checks every element until found. */
    static int linearChecks(int[] a, int target) {
        int checks = 0;
        for (int v : a) {
            checks++;
            if (v == target) break;
        }
        return checks;
    }

    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        List<Integer> values = new ArrayList<>();
        for (String tok : in.nextLine().trim().split("\\s+")) {
            try {
                values.add(Integer.parseInt(tok));
            } catch (NumberFormatException e) {
                System.out.println("Ignored: " + tok);
            }
        }
        int[] a = values.stream().mapToInt(Integer::intValue).toArray();
        insertionSort(a);
        StringBuilder sb = new StringBuilder("Sorted:");
        for (int v : a) sb.append(' ').append(v);
        System.out.println(sb);

        while (in.hasNextLine()) {
            String[] c = in.nextLine().trim().split("\\s+");
            if (c.length != 2 || !c[0].equals("find")) continue;
            int t;
            try {
                t = Integer.parseInt(c[1]);
            } catch (NumberFormatException e) {
                System.out.println("Ignored: " + c[1]);
                continue;
            }
            int[] r = binarySearch(a, t);
            String where = r[0] >= 0 ? "index " + r[0] : "not found";
            System.out.println(t + ": " + where + " (binary probes " + r[1] + ", linear checks " + linearChecks(a, t) + ")");
        }
    }
}
