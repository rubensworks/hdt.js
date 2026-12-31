// Times triple patterns with the hdt crate.
// Usage: tp <ids|strings> <file.hdt> <patterns.tsv> <passes>
//   ids: looks up the constants of each pattern once, then sums the three ids of every matching triple
//   strings: decodes every matching triple to strings and sums their lengths
use hdt::IdKind;
use std::collections::HashMap;
use std::time::Instant;

fn rss_kb(field: &str) -> i64 {
    let status = std::fs::read_to_string("/proc/self/status").unwrap();
    status
        .lines()
        .find(|l| l.starts_with(field))
        .map(|l| l[field.len()..].trim().trim_end_matches("kB").trim().parse().unwrap())
        .unwrap_or(-1)
}

fn opt(s: &str) -> Option<&str> {
    if s.is_empty() { None } else { Some(s) }
}

#[derive(Default)]
struct Stats {
    times: Vec<f64>,
    results: u64,
    sig: u64,
    chars: u64,
    lookup: f64,
}

fn main() {
    let args: Vec<String> = std::env::args().collect();
    if args.len() != 5 {
        eprintln!("Usage: tp <ids|strings> <file.hdt> <patterns.tsv> <passes>");
        std::process::exit(1);
    }
    let ids = args[1] == "ids";
    let t0 = Instant::now();
    #[cfg(feature = "cache")]
    let hdt = hdt::Hdt::read_from_path(&args[2]).unwrap();
    #[cfg(not(feature = "cache"))]
    let hdt = hdt::Hdt::read(std::io::BufReader::new(std::fs::File::open(&args[2]).unwrap())).unwrap();
    println!("{{\"load_ms\":{:.3},\"rss_kb\":{}}}", t0.elapsed().as_secs_f64() * 1e3, rss_kb("VmRSS:"));
    let text = std::fs::read_to_string(&args[3]).unwrap();
    let patterns: Vec<Vec<&str>> = text
        .lines()
        .filter(|l| !l.is_empty())
        .map(|l| {
            let mut f: Vec<&str> = l.split('\t').collect();
            f.resize(4, "");
            f
        })
        .collect();
    let passes: usize = args[4].parse().unwrap();
    for pass in 1..=passes {
        let mut order: Vec<&str> = Vec::new();
        let mut stats: HashMap<&str, Stats> = HashMap::new();
        for pt in &patterns {
            if !stats.contains_key(pt[0]) {
                order.push(pt[0]);
            }
            let st = stats.entry(pt[0]).or_default();
            let (mut count, mut sum) = (0u64, 0u64);
            let mut start = Instant::now();
            if ids {
                // 0 is a wildcard, so missing terms are marked with usize::MAX
                let id: [usize; 3] = [1, 2, 3].map(|i| match pt[i] {
                    "" => 0,
                    s => match hdt.dict.string_to_id(s, IdKind::KINDS[i - 1]) {
                        0 => usize::MAX,
                        id => id,
                    },
                });
                st.lookup += start.elapsed().as_secs_f64() * 1e6;
                start = Instant::now();
                if !id.contains(&usize::MAX) {
                    for t in hdt.triple_ids_with_id_pattern(id) {
                        sum += (t[0] + t[1] + t[2]) as u64;
                        count += 1;
                    }
                }
            } else {
                for t in hdt.triples_with_pattern(opt(pt[1]), opt(pt[2]), opt(pt[3])) {
                    sum += (t[0].len() + t[1].len() + t[2].len()) as u64;
                    count += 1;
                }
                st.chars += sum;
            }
            st.times.push(start.elapsed().as_secs_f64() * 1e6);
            st.results += count;
            st.sig = st.sig.wrapping_mul(1000003).wrapping_add(if ids { sum } else { count });
        }
        for shape in order {
            let st = stats.get_mut(shape).unwrap();
            let v = &mut st.times;
            let total: f64 = v.iter().sum();
            v.sort_by(|a, b| a.partial_cmp(b).unwrap());
            let chars = if ids { String::new() } else { format!(",\"chars\":{}", st.chars) };
            println!(
                "{{\"pass\":{},\"shape\":\"{}\",\"n\":{},\"results\":{},\"total_ms\":{:.3},\"lookup_ms\":{:.3},\"median_us\":{:.3},\"p90_us\":{:.3},\"sig\":\"{}\"{}}}",
                pass, shape, v.len(), st.results, total / 1e3, st.lookup / 1e3, v[v.len() / 2], v[v.len() * 9 / 10], st.sig, chars
            );
        }
    }
    println!("{{\"rss_kb\":{},\"hwm_kb\":{}}}", rss_kb("VmRSS:"), rss_kb("VmHWM:"));
}
