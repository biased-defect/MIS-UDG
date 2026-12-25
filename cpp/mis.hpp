#pragma once
#include <algorithm>
#include <cmath>
#include <iomanip>
#include <map>
#include <numeric>
#include <random>
#include <sstream>
#include <string>
#include <vector>
using namespace std;
struct Point {
  double x, y;
};
using Points = vector<Point>;
using Set = vector<int>;
constexpr double H = 1.7320508075688772, L = H + 2;
Points makePoints(int kind, int n, unsigned seed, double scale = 1) {
  mt19937 rng(seed);
  auto u = [&]() { return rng() / 4294967296.; };
  double w = 2.35 * sqrt(n);
  Points p;
  int cols = ceil(sqrt(n));
  for (int i = 0; i < n; i++) {
    double x = w * (u() - .5), y = w * (u() - .5), a = i * 2.39996,
           r = .2 * w * (1 + i % 3);
    switch (kind) {
    case 1:
      x = x * .32 + ((i % 2) - .5) * .55 * w;
      y = y * .32 + ((i / 2 % 2) - .5) * .55 * w;
      for (int k = 0; k < 5; k++) {
        x += .07 * w * (u() - .5);
        y += .07 * w * (u() - .5);
      }
      break;
    case 2:
      x = 2 * (i % cols) + (i / cols % 2) + .36 * u();
      y = H * (i / cols) + .36 * u();
      break;
    case 3:
    case 4:
      y = 4.25 * (i % max(2, cols / 2)) + u() * .9;
      if (kind == 4) {
        double t = x;
        x = .8 * x - .6 * y;
        y = .6 * t + .8 * y;
      }
      break;
    case 5:
      x = r * cos(a);
      y = r * sin(a);
      break;
    case 6:
      if (i % 2) {
        x *= .34;
        y *= .34;
      }
      break;
    case 8: {
      // A hub and five arms. Each full block has 41 points.
      int block = i / 41, slot = i % 41;
      int width = ceil(sqrt(ceil(n / 41.0)));
      x = 11 * (block % width);
      y = 11 * (block / width);
      if (slot) {
        int arm = (slot - 1) / 8, index = (slot - 1) % 8;
        double theta = arm * 2 * acos(-1.) / 5;
        double radius = index == 0 ? 1.86 : index < 6 ? 2.62 : 4.30;
        x += radius * cos(theta);
        y += radius * sin(theta);
      }
      x += .06 * (u() - .5);
      y += .06 * (u() - .5);
      break;
    }
    case 7:
      x = 1.35 * (i % cols);
      y = 1.5 * L * (i / cols);
      break;
    }
    p.push_back({x * scale, y * scale});
  }
  return p;
}
struct Frame {
  string note;
  Set chosen, focus;
  vector<double> bands;
  Set candidates;
  int depth=0, best=0;
  long long event=0;
};
struct Solver {
  Points p;
  Set all;
  vector<Set> adj;
  vector<Frame> frames;
  bool tracing;
  double a, b;
  int gridSide = 0;
  long long nodes = 0;
  Solver(Points data, bool trace = false, double x = 0, double y = 0)
      : p(std::move(data)), adj(p.size()), tracing(trace), a(x), b(y) {
    for (int i = 0; i < (int)p.size(); i++) {
      all.push_back(i);
      for (int j = 0; j < i; j++)
        if (edge(i, j)) {
          adj[i].push_back(j);
          adj[j].push_back(i);
        }
    }
  }
  bool edge(int i, int j) const {
    double x = p[i].x - p[j].x, y = p[i].y - p[j].y;
    return x * x + y * y <= 4;
  }
  bool fits(int i, const Set &s) const {
    for (int j : s)
      if (edge(i, j))
        return false;
    return true;
  }
  bool valid(const Set &s) const {
    Set t;
    for (int i : s) {
      if (i < 0 || i >= int(p.size()) || !fits(i, t))
        return false;
      t.push_back(i);
    }
    return true;
  }
  void log(string note, const Set &s, Set f = {}, vector<double> bands = {}) {
    if (tracing && frames.size() < 300)
      frames.push_back({note, s, std::move(f), std::move(bands)});
  }
  static void add(Set &s, const Set &t) {
    s.insert(s.end(), t.begin(), t.end());
  }
  Set removeClosed(const Set &s, int i) {
    Set t;
    for (int j : s)
      if (!edge(i, j))
        t.push_back(j);
    return t;
  }
  // A: update residual degrees on deletion.
  Set greedy() {
    Set d, ans;
    for (auto &v : adj)
      d.push_back(v.size());
    while (true) {
      int v = -1;
      for (int i : all)
        if (d[i] >= 0 && (v < 0 || d[i] < d[v]))
          v = i;
      if (v < 0)
        return ans;
      ans.push_back(v);
      Set del = {v};
      for (int j : adj[v])
        if (d[j] >= 0)
          del.push_back(j);
      for (int j : del) {
        d[j] = -1;
        for (int k : adj[j])
          if (d[k] >= 0)
            d[k]--;
      }
      log("Minimum degree", ans, del);
    }
  }
  // D: private neighbors have exactly one selected blocker.
  Set local() {
    Set s = greedy();
    while (true) {
      vector<Set> priv(p.size());
      for (int i : all) {
        int count = 0, last = -1;
        for (int j : s)
          if (edge(i, j)) {
            count++;
            last = j;
          }
        if (count == 1 && last != i)
          priv[last].push_back(i);
      }
      bool improved = false;
      for (int &v : s) {
        int old = v;
        for (int i : priv[old]) {
          for (int j : priv[old])
            if (i < j && !edge(i, j)) {
              v = i;
              s.push_back(j);
              for (int k : all)
                if (fits(k, s))
                  s.push_back(k);
              log("Swap one for two and refill", s, {old});
              improved = true;
              break;
            }
          if (improved)
            break;
        }
        if (improved)
          break;
      }
      if (!improved)
        return s;
    }
  }
  // Trace the search path independently of each call's local return value.
  Set path, pending;
  int recordBest=0;
  long long events=0, stride=1;
  void snapshot(const char* label,const Set& remaining,int depth,int pivot=-1){
    if(!tracing)return;
    recordBest=max(recordBest,int(path.size()));
    if(events++ % stride)return;
    // Thin uniformly over the entire search, retaining its beginning.
    if(frames.size()>=384){
      for(int i=1;i<192;i++)frames[i]=std::move(frames[2*i]);
      frames.resize(192);
      stride*=2;
    }
    Frame f{label,path,{}, {},remaining,depth,recordBest,events};
    add(f.candidates,pending);
    if(pivot>=0)f.focus.push_back(pivot);
    frames.push_back(std::move(f));
  }
  // F: isolated/leaf reductions, components and include/exclude branching.
  Set exact(Set s, int depth = 0) {
    ++nodes;
    const auto base=path.size();
    if(!depth)snapshot("Start search",s,depth);
    Set fixed;
    while (!s.empty()) {
      int v = -1, mx = -1, leaf = -1;
      vector<bool> in(p.size());
      for (int i : s)
        in[i] = true;
      for (int i : s) {
        int d = 0;
        for (int j : adj[i])
          d += in[j];
        if (d <= 1) {
          leaf = i;
          break;
        }
        if (d > mx) {
          mx = d;
          v = i;
        }
      }
      if (leaf >= 0) {
        fixed.push_back(leaf);
        s = removeClosed(s, leaf);
        if(tracing) path.push_back(leaf);
        snapshot("Take leaf or isolated vertex",s,depth);
        continue;
      }
      Set component = {s.front()};
      in[s.front()] = false;
      for (size_t i = 0; i < component.size(); i++)
        for (int j : adj[component[i]])
          if (in[j]) {
            in[j] = false;
            component.push_back(j);
          }
      if (component.size() < s.size()) {
        erase_if(s, [&](int j) { return !in[j]; });
        const auto saved=pending.size();
        if(tracing)add(pending,s);
        auto part=exact(component, depth+1);
        add(fixed,part);
        if(tracing){ pending.resize(saved); add(path,part); }
        snapshot("Merge solved component",s,depth);
        continue;
      }
      snapshot("Choose branch vertex",s,depth,v);
      auto child=removeClosed(s,v);
      if(tracing)path.push_back(v);
      snapshot("Include vertex",child,depth+1,v);
      auto yes = exact(std::move(child), depth + 1);
      if(tracing)path.pop_back();
      yes.push_back(v);
      erase(s, v);
      // Greedy clique partition upper bound on the exclude branch.
      vector<Set> groups;
      for (int i : s) {
        size_t k = 0;
        while (k < groups.size() && !all_of(
                                        groups[k].begin(), groups[k].end(),
                                        [&](int j) { return edge(i, j); }))
          k++;
        if (k == groups.size())
          groups.emplace_back();
        groups[k].push_back(i);
      }
      bool prune=groups.size()<=yes.size();
      if (!prune) {
        snapshot("Backtrack and exclude vertex",s,depth+1,v);
        auto no = exact(s, depth + 1);
        if (no.size() > yes.size())
          yes = std::move(no);
      }
      add(fixed, yes);
      if(tracing)add(path,yes);
      snapshot(prune ? "Prune exclusion by clique bound" : "Return better branch",{},depth);
      break;
    }
    if(tracing)path.resize(base);
    return fixed;
  }
  // E: solve successive BFS balls on the residual graph.
  Set expand(double eps) {
    Set left = all, out;
    while (!left.empty()) {
      Set ball = {left[0]}, inner = ball;
      vector<bool> in(p.size());
      in[left[0]] = true;
      while (true) {
        Set outer = ball;
        for (int i : left)
          if (!in[i] && !fits(i, ball)) {
            outer.push_back(i);
            in[i] = true;
          }
        bool save = tracing;
        tracing = false;
        auto next = exact(outer);
        tracing = save;
        log("Expand BFS ball", out, outer);
        if (next.size() <= (1 + eps) * inner.size()) {
          add(out, inner);
          erase_if(left, [&](int i) { return in[i]; });
          log("Keep inner optimum", out, outer);
          break;
        }
        inner = std::move(next);
        ball = std::move(outer);
      }
    }
    return out;
  }
  // Narrow strip: input ordered by x. Only the last selected point matters.
  Set strip(const Set &s) {
    if (s.empty())
      return {};
    Set d(s.size(), 1), prev(s.size(), -1);
    int best = 0;
    for (int i = 0; i < int(s.size()); i++) {
      for (int j = 0; j < i; j++)
        if (!edge(s[i], s[j]) && d[j] + 1 > d[i]) {
          d[i] = d[j] + 1;
          prev[i] = j;
        }
      if (d[i] > d[best])
        best = i;
    }
    Set t;
    for (; best >= 0; best = prev[best])
      t.push_back(s[best]);
    return t;
  }
  Set xorder() {
    Set s = all;
    stable_sort(s.begin(), s.end(),
                [&](int i, int j) { return p[i].x < p[j].x; });
    return s;
  }
  // C: membership is constant between successive phase events.
  Set periodic() {
    Set order = xorder(), best;
    vector<double> events = {0, L}, bands;
    for (auto q : p)
      for (double y : {q.y, q.y - H})
        events.push_back(y - L * floor(y / L));
    sort(events.begin(), events.end());
    for (size_t k = 1; k < events.size(); k++) {
      if (events[k] == events[k - 1])
        continue;
      double t = midpoint(events[k], events[k - 1]);
      map<int, Set> rows;
      for (int i : order) {
        int j = floor((p[i].y - t) / L);
        if (p[i].y < t + j * L + H)
          rows[j].push_back(i);
      }
      Set s;
      vector<double> bds;
      for (auto &[j, row] : rows) {
        add(s, strip(row));
        bds.insert(bds.end(), {t + j * L, t + j * L + H});
      }
      if (s.size() > best.size() && valid(s)) {
        best = s;
        bands = bds;
        log("Better periodic phase", s, {}, bands);
      }
    }
    log("Best periodic phase", best, {}, bands);
    return best;
  }
  // G: F[j] optimizes the first j distinct heights.
  Set adaptive() {
    auto order = xorder();
    vector<double> y;
    for (auto q : p)
      y.push_back(q.y);
    sort(y.begin(), y.end());
    y.erase(unique(y.begin(), y.end()), y.end());
    int m = y.size();
    Set score(m + 1), prev(m + 1), start(m + 1, -1);
    vector<Set> take(m + 1);
    for (int j = 1; j <= m; j++) {
      score[j] = score[j - 1];
      prev[j] = j - 1;
      for (int i = j - 1; i >= 0 && y[j - 1] - y[i] <= H; i--) {
        int k = lower_bound(y.begin(), y.end(), y[i] - 2) - y.begin();
        while (k && y[i] - y[k - 1] <= 2)
          --k;
        Set row;
        for (int v : order)
          if (p[v].y >= y[i] && p[v].y <= y[j - 1])
            row.push_back(v);
        auto t = strip(row);
        if (score[k] + int(t.size()) > score[j]) {
          score[j] = score[k] + t.size();
          prev[j] = k;
          start[j] = i;
          take[j] = std::move(t);
        }
      }
    }
    Set out;
    vector<double> bands;
  Set candidates;
  int depth=0, best=0;
  long long event=0;
    for (int j = m; j; j = prev[j])
      if (start[j] >= 0) {
        add(out, take[j]);
        bands.insert(bands.end(), {y[start[j]], y[j - 1]});
        log("Backtrack optimal bands", out, {}, bands);
      }
    return out;
  }
  // Enumerate independent subsets of a single 2 by 2 cell.
  Set solveCell(const Set &cell) {
    Set best, current;
    auto visit = [&](auto &&self, size_t first) -> void {
      if (current.size() > best.size())
        best = current;
      if (current.size() == 4)
        return;
      for (size_t k = first; k < cell.size(); ++k) {
        if (!fits(cell[k], current))
          continue;
        current.push_back(cell[k]);
        self(self, k + 1);
        current.pop_back();
      }
    };
    visit(visit, 0);
    return best;
  }

  Set fixedGrid() {
    gridSide = 2;
    map<pair<int, int>, Set> cells;
    for (int v : all) {
      int i = floor(p[v].x / 2), j = floor(p[v].y / 2);
      cells[{i, j}].push_back(v);
    }
    Set groups[2][2], best;
    for (const auto &[ij, cell] : cells) {
      int x = (ij.first % 2 + 2) % 2;
      int y = (ij.second % 2 + 2) % 2;
      add(groups[x][y], solveCell(cell));
    }
    a = b = 0;
    for (int x = 0; x < 2; ++x)
      for (int y = 0; y < 2; ++y) {
        const Set &candidate = groups[x][y];
        log("Combine cells of one label", candidate, {}, {double(x),double(y)});
        if (candidate.size() > best.size()) {
          best = candidate;
          a = x;
          b = y;
        }
      }
    return best;
  }

  // B2 tries all shifts. The single-shift mode is used in tests.
  Set grid(bool optimize, double eps) {
    gridSide = int(ceil(6.0 / eps));
    const int side = gridSide;
    // Distinct shifts often leave exactly the same points in a square.
    map<Set,Set> cache;
    const int count = optimize ? side : 1;
    Set best;
    for (int i = 0; i < count; ++i) {
      for (int j = 0; j < count; ++j) {
        const int x = optimize ? i : int(a);
        const int y = optimize ? j : int(b);
        map<pair<int,int>,Set> cells;
        Set removed;
        for (int v : all) {
          int col = floor((p[v].x - x) / side);
          int row = floor((p[v].y - y) / side);
          double dx = p[v].x - (x + col * side);
          double dy = p[v].y - (y + row * side);
          // A tangent disk is also deleted.
          if (min({dx,dy,side-dx,side-dy}) <= 1) {
            removed.push_back(v);
            continue;
          }
          cells[{col,row}].push_back(v);
        }
        Set current;
        const bool save = tracing;
        for (const auto& cell : cells) {
          tracing = false;
          auto [it, fresh] = cache.try_emplace(cell.second);
          if (fresh) it->second = exact(cell.second);
          add(current, it->second);
          tracing = save;
          if (!optimize)
            log("Solve one more cell",current,removed,{double(x),double(y)});
        }
        if ((!i && !j) || current.size() > best.size()) {
          best = std::move(current);
          a = x;
          b = y;
          if (optimize)
            log("Best shift so far",best,removed,{a,b});
        }
      }
    }
    return best;
  }
  Set solve(string id, double eps = .5) {
    Set s;
    if (id == "A")
      s = greedy();
    else if (id == "B1")
      s = fixedGrid();
    else if (id == "B2")
      s = grid(true,eps);
    else if (id == "C")
      s = periodic();
    else if (id == "D")
      s = local();
    else if (id == "E")
      s = expand(eps);
    else if (id == "F")
      s = exact(all);
    else if (id == "G")
      s = adaptive();
    if(tracing && id=="F")
      frames.push_back({"Optimal independent set",s,{},{},{},0,int(s.size()),events+1});
    else if(tracing && gridSide)
      frames.push_back({"Final independent set",s,{},{a,b}});
    else if (tracing)
      frames.push_back(
          {"Final independent set",
           s,
           {},
           frames.empty() ? vector<double>{} : frames.back().bands});
    return s;
  }
};
