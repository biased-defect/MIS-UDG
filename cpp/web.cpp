#include "mis.hpp"
static string result;
template <class V> void arr(ostringstream &o, const V &v) {
  o << "[";
  bool first = true;
  for (auto x : v) {
    if (!first)
      o << ",";
    first = false;
    o << x;
  }
  o << "]";
}
extern "C" const char *run(const char *id, const char *data, double eps,
                           double a, double b) {
  istringstream in(data);
  Points p;
  Point q;
  while (in >> q.x >> q.y)
    p.push_back(q);
  Solver g(p, true, a, b);
  auto s = g.solve(id, eps);
  if (!g.valid(s))
    return "null";
  ostringstream o;
  o << setprecision(17) << "[" << g.a << "," << g.b << "," << g.gridSide;
  for (auto &f : g.frames) {
    o << ",[\"" << f.note << "\",";
    arr(o, f.chosen);
    o << ",";
    arr(o, f.focus);
    o << ",";
    arr(o, f.bands);
    o<<",";arr(o,f.candidates);
    o<<","<<f.depth<<","<<f.best<<","<<f.event;
    o << "]";
  }
  o << "]";
  result = o.str();
  return result.c_str();
}
extern "C" const char *sample(int k, int n, int seed, double scale) {
  ostringstream o;
  o << setprecision(17) << "[";
  int i = 0;
  for (auto q : makePoints(k, n, seed, scale)) {
    if (i++)
      o << ",";
    o << "[" << q.x << "," << q.y << "]";
  }
  o << "]";
  result = o.str();
  return result.c_str();
}
