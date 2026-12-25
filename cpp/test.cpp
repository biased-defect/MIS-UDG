#include "mis.hpp"
#include <iostream>
int brute(Solver &g) {
  int opt = 0;
  for (int mask = 1; mask < (1 << g.all.size()); mask++) {
    Set t;
    for (int i : g.all)
      if (mask >> i & 1)
        t.push_back(i);
    if (int(t.size()) > opt && g.valid(t))
      opt = t.size();
  }
  return opt;
}
int main() {
  for (int i = 0; i < 240; i++) {
    Solver g(makePoints(i % 8, 1 + i % 12, i, 0.32 + 0.12 * (i % 10)));
    int opt = brute(g), c = 0;
    for (string id : {"A", "B1", "B2", "C", "D", "E", "F", "G"}) {
      Solver x(g.p);
      auto s = x.solve(id);
      int m = s.size();
      if (id == "C")
        c = m;
      if (id == "B1" && 4*m < opt) return 11;
      if (!x.valid(s) || m > opt || (id!="B1" && m * 5 < opt) || (id == "F" && m != opt) ||
          (id == "G" && m < c) || (id == "B2" && (2*m<opt)) ||
          (id == "E" && 3 * m < 2 * opt) || (id == "C" && m * L < opt * H) ||
          (id == "D" && m * 3 < opt)) {
        cerr << i << " " << id << " " << m << " " << opt << "\n";
        return 1;
      }
    }
  }
  Solver g({{0, 0}, {2, 0}, {4, 0}, {4, 0}});
  if (g.solve("F").size() != 2)
    return 2;
  Solver rows(makePoints(7, 16, 0));
  if (rows.solve("C").size() != 4 || rows.solve("G").size() != 8)
    return 3;
  for(int seed=0;seed<30;++seed){Solver t(makePoints(8,82,seed));if(t.solve("A").size()!=12||t.solve("F").size()!=20)return 4;}
  Solver labels({{-4,0},{0,0},{0,4},{4,4},{2,0},{2,2},{0,2}},true);
  if(labels.solve("B1").size()!=4 || labels.frames.size()!=5) return 12;
  Solver boundary({{0,0},{2,0},{0,2},{2,2}});
  if(boundary.solve("B1").size()!=1)return 13;
  for(int seed=0;seed<80;++seed){
    auto sample=makePoints(0,10,seed,.22);
    for(auto &v:sample){v.x+=1;v.y+=1;}
    Solver cell(sample);
    if(int(cell.solve("B1").size())!=brute(cell))return 14;
  }
  // Exact tangency, negative cells and a shift that deletes everything.
  Solver cut({{1,3},{11,4},{-1,-4},{3,1},{-4,-1},{-2,-2}});
  if(cut.grid(false,.5)!=Set{5}) return 8;
  for(double eps:{.25,.4,.5,.7}){
    Solver optGrid({{0,0},{12,0},{-4,1},{6,6},{6.1,6}});
    auto best=optGrid.solve("B2",eps);
    if(best.size()<(1-eps)*brute(optGrid))return 9;
    int side=ceil(6/eps);
    for(int a=0;a<side;a++)for(int b=0;b<side;b++){
      Solver one(optGrid.p,false,a,b);
      if(one.grid(false,eps).size()>best.size())return 10;
    }
  }
  // Trace invariants
  for(int seed=0;seed<12;seed++){
    Solver trace(makePoints(2,seed?40:500,seed+17),true);
    auto result=trace.solve("F");
    int best=0;
    long long event=0;
    for(auto &frame:trace.frames){
      if(!trace.valid(frame.chosen)||frame.best<best||
         frame.best<int(frame.chosen.size())||frame.event<=event)return 5;
      for(int v:frame.candidates)if(!trace.fits(v,frame.chosen))return 6;
      best=frame.best;event=frame.event;
    }
    if(best!=int(result.size())||trace.frames.size()>385)return 7;
  }
  cout << "All checks passed\n";
}
