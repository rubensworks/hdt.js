// Times triple patterns with hdt-java, or with qEndpoint once setup.sh replaces the package names.
// Usage: java Tp <ids|strings> <file.hdt> <patterns.tsv> <passes>
//   ids: looks up the constants of each pattern once, then sums the three ids of every matching triple
//   strings: decodes every matching triple to strings and sums their lengths
import java.nio.file.Files;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.rdfhdt.hdt.dictionary.Dictionary;
import org.rdfhdt.hdt.enums.TripleComponentRole;
import org.rdfhdt.hdt.exceptions.NotFoundException;
import org.rdfhdt.hdt.hdt.HDT;
import org.rdfhdt.hdt.hdt.HDTManager;
import org.rdfhdt.hdt.triples.IteratorTripleID;
import org.rdfhdt.hdt.triples.IteratorTripleString;
import org.rdfhdt.hdt.triples.TripleID;
import org.rdfhdt.hdt.triples.TripleString;

public class Tp {
  static final TripleComponentRole[] ROLES = {
    TripleComponentRole.SUBJECT, TripleComponentRole.PREDICATE, TripleComponentRole.OBJECT,
  };

  static class Stats {
    final List<Double> times = new ArrayList<>();
    long results, sig, chars;
    double lookup;
  }

  static long rssKb(String field) throws Exception {
    for (String line : Files.readAllLines(Paths.get("/proc/self/status"))) {
      if (line.startsWith(field)) return Long.parseLong(line.substring(field.length()).replace("kB", "").trim());
    }
    return -1;
  }

  public static void main(String[] a) throws Exception {
    boolean ids = a[0].equals("ids");
    long t0 = System.nanoTime();
    HDT hdt = HDTManager.mapIndexedHDT(a[1]);
    System.out.printf(Locale.ROOT, "{\"load_ms\":%.3f,\"rss_kb\":%d}%n", (System.nanoTime() - t0) / 1e6, rssKb("VmRSS:"));
    List<String[]> patterns = new ArrayList<>();
    for (String line : Files.readAllLines(Paths.get(a[2]))) {
      if (line.isEmpty()) continue;
      String[] f = Arrays.copyOf(line.split("\t", -1), 4);
      for (int i = 0; i < 4; i++) if (f[i] == null) f[i] = "";
      patterns.add(f);
    }
    Dictionary dict = hdt.getDictionary();
    int passes = Integer.parseInt(a[3]);
    for (int pass = 1; pass <= passes; pass++) {
      Map<String, Stats> stats = new LinkedHashMap<>();
      for (String[] pt : patterns) {
        Stats st = stats.computeIfAbsent(pt[0], k -> new Stats());
        long count = 0, sum = 0;
        long start = System.nanoTime();
        if (ids) {
          long[] id = new long[3];
          boolean missing = false;
          for (int i = 0; i < 3; i++) {
            id[i] = pt[i + 1].isEmpty() ? 0 : dict.stringToId(pt[i + 1], ROLES[i]);
            missing |= !pt[i + 1].isEmpty() && id[i] <= 0;
          }
          st.lookup += (System.nanoTime() - start) / 1e3;
          start = System.nanoTime();
          if (!missing) {
            IteratorTripleID it = hdt.getTriples().search(new TripleID(id[0], id[1], id[2]));
            while (it.hasNext()) {
              TripleID t = it.next();
              sum += t.getSubject() + t.getPredicate() + t.getObject();
              count++;
            }
          }
        } else {
          try {
            IteratorTripleString it = hdt.search(pt[1], pt[2], pt[3]);
            while (it.hasNext()) {
              TripleString t = it.next();
              sum += t.getSubject().length() + t.getPredicate().length() + t.getObject().length();
              count++;
            }
          } catch (NotFoundException e) {
            // A term is not in the dictionary
          }
          st.chars += sum;
        }
        st.times.add((System.nanoTime() - start) / 1e3);
        st.results += count;
        st.sig = st.sig * 1000003L + (ids ? sum : count);
      }
      for (Map.Entry<String, Stats> e : stats.entrySet()) {
        Stats st = e.getValue();
        List<Double> v = st.times;
        double total = 0;
        for (double x : v) total += x;
        Collections.sort(v);
        System.out.printf(Locale.ROOT,
          "{\"pass\":%d,\"shape\":\"%s\",\"n\":%d,\"results\":%d,\"total_ms\":%.3f,\"lookup_ms\":%.3f,"
            + "\"median_us\":%.3f,\"p90_us\":%.3f,\"sig\":\"%s\"%s}%n",
          pass, e.getKey(), v.size(), st.results, total / 1000, st.lookup / 1000, v.get(v.size() / 2),
          v.get(v.size() * 9 / 10), Long.toUnsignedString(st.sig), ids ? "" : ",\"chars\":" + st.chars);
      }
    }
    System.out.printf("{\"rss_kb\":%d,\"hwm_kb\":%d}%n", rssKb("VmRSS:"), rssKb("VmHWM:"));
    hdt.close();
  }
}
