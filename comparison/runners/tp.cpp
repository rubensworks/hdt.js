// Times triple patterns with hdt-cpp.
// Usage: tp <ids|strings> <file.hdt> <patterns.tsv> <passes>
//   ids: looks up the constants of each pattern once, then sums the three ids of every matching triple
//   strings: decodes every matching triple to strings and sums their lengths
#include <HDTManager.hpp>
#include <algorithm>
#include <chrono>
#include <cstdio>
#include <cstring>
#include <fstream>
#include <map>
#include <sstream>
#include <string>
#include <vector>

using namespace hdt;
using clk = std::chrono::steady_clock;

static long rssKb(const char *field) {
  std::ifstream f("/proc/self/status");
  std::string line;
  while (std::getline(f, line)) {
    if (line.rfind(field, 0) == 0) return std::stol(line.substr(strlen(field)));
  }
  return -1;
}

static double since(clk::time_point start) {
  return std::chrono::duration<double, std::micro>(clk::now() - start).count();
}

struct Stats {
  std::vector<double> times;
  unsigned long long results = 0, sig = 0, chars = 0;
  double lookup = 0;
};

int main(int argc, char **argv) {
  if (argc != 5) {
    fprintf(stderr, "Usage: tp <ids|strings> <file.hdt> <patterns.tsv> <passes>\n");
    return 1;
  }
  bool ids = strcmp(argv[1], "ids") == 0;
  auto t0 = clk::now();
  HDT *hdt = HDTManager::mapIndexedHDT(argv[2]);
  printf("{\"load_ms\":%.3f,\"rss_kb\":%ld}\n", since(t0) / 1000, rssKb("VmRSS:"));
  fflush(stdout);
  std::vector<std::vector<std::string>> patterns;
  std::ifstream in(argv[3]);
  std::string line;
  while (std::getline(in, line)) {
    if (line.empty()) continue;
    std::vector<std::string> fields;
    std::stringstream ss(line);
    std::string field;
    while (std::getline(ss, field, '\t')) fields.push_back(field);
    fields.resize(4);
    patterns.push_back(fields);
  }
  Dictionary *dict = hdt->getDictionary();
  Triples *triples = hdt->getTriples();
  const TripleComponentRole roles[3] = {SUBJECT, PREDICATE, OBJECT};
  int passes = atoi(argv[4]);
  for (int pass = 1; pass <= passes; pass++) {
    std::map<std::string, Stats> stats;
    std::vector<std::string> order;
    for (auto &pt : patterns) {
      if (!stats.count(pt[0])) order.push_back(pt[0]);
      Stats &st = stats[pt[0]];
      unsigned long long count = 0, sum = 0;
      auto start = clk::now();
      if (ids) {
        size_t id[3];
        bool missing = false;
        for (int i = 0; i < 3; i++) {
          id[i] = pt[i + 1].empty() ? 0 : dict->stringToId(pt[i + 1], roles[i]);
          missing |= !pt[i + 1].empty() && id[i] == 0;
        }
        st.lookup += since(start);
        start = clk::now();
        if (!missing) {
          TripleID pattern(id[0], id[1], id[2]);
          IteratorTripleID *it = triples->search(pattern);
          while (it->hasNext()) {
            TripleID *t = it->next();
            sum += t->getSubject() + t->getPredicate() + t->getObject();
            count++;
          }
          delete it;
        }
      } else {
        try {
          IteratorTripleString *it = hdt->search(pt[1].c_str(), pt[2].c_str(), pt[3].c_str());
          while (it->hasNext()) {
            TripleString *t = it->next();
            sum += t->getSubject().size() + t->getPredicate().size() + t->getObject().size();
            count++;
          }
          delete it;
        } catch (std::exception &e) {
          // A term is not in the dictionary
        }
        st.chars += sum;
      }
      st.times.push_back(since(start));
      st.results += count;
      st.sig = st.sig * 1000003ULL + (ids ? sum : count);
    }
    for (auto &shape : order) {
      Stats &st = stats[shape];
      auto &v = st.times;
      double total = 0;
      for (double x : v) total += x;
      std::sort(v.begin(), v.end());
      printf("{\"pass\":%d,\"shape\":\"%s\",\"n\":%zu,\"results\":%llu,\"total_ms\":%.3f,\"lookup_ms\":%.3f,"
             "\"median_us\":%.3f,\"p90_us\":%.3f,\"sig\":\"%llu\"",
             pass, shape.c_str(), v.size(), st.results, total / 1000, st.lookup / 1000, v[v.size() / 2],
             v[v.size() * 9 / 10], st.sig);
      if (!ids) printf(",\"chars\":%llu", st.chars);
      printf("}\n");
    }
    fflush(stdout);
  }
  printf("{\"rss_kb\":%ld,\"hwm_kb\":%ld}\n", rssKb("VmRSS:"), rssKb("VmHWM:"));
  delete hdt;
  return 0;
}
