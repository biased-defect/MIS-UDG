#include "mis.hpp"
#include <chrono>
#include <iostream>
#ifndef _WIN32
#include <sys/resource.h>
#endif
int main(int argc, char **argv) {
  if (argc < 2)
    return 1;
  string id = argv[1];
  if (id == "generate" && argc == 6) {
    for (auto q :
         makePoints(atoi(argv[2]), atoi(argv[3]), atoi(argv[4]), atof(argv[5])))
      cout << setprecision(17) << q.x << " " << q.y << "\n";
    return 0;
  }
  vector<string> ids = {"A", "B1", "B2", "C", "D", "E", "F", "G"};
  if (find(ids.begin(), ids.end(), id) == ids.end())
    return 1;
  Points p;
  Point q;
  while (cin >> q.x >> q.y) {
    if (!isfinite(q.x) || !isfinite(q.y) || abs(q.x) > 1e8 || abs(q.y) > 1e8)
      return 1;
    p.push_back(q);
  }
  double eps = argc > 2 ? atof(argv[2]) : .5;
  if (!(eps > 0) || p.empty())
    return 1;
  using Clock = chrono::steady_clock;
  auto begin = Clock::now();
  Solver g(std::move(p));
  if (id=="B2" && !(eps < 1 && ceil(6/eps) <= 1000000)) return 1;
  auto s = g.solve(id, eps);
  double ms = chrono::duration<double, milli>(Clock::now() - begin).count();
  if (!g.valid(s))
    return 2;
  long rss = -1;
#ifndef _WIN32
  rusage usage{};
  getrusage(RUSAGE_SELF, &usage);
  rss = usage.ru_maxrss;
#ifdef __APPLE__
  rss /= 1024;
#endif
#endif
  cout << "{\"size\":" << s.size() << ",\"ms\":" << ms << ",\"peakKiB\":" << rss
       << ",\"ids\":[";
  for (size_t i = 0; i < s.size(); i++)
    cout << (i ? "," : "") << s[i];
  cout << "]}\n";
}
