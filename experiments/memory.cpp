#include <cstdint>
// Standalone memory pass. Compile this file alone. Count live requested bytes
// from ordinary C++ new/new[] during solver construction and execution.
#include <cstdlib>
#include <new>
#include <cstddef>
#include <algorithm>
struct alignas(std::max_align_t) Header {std::size_t bytes;};
static std::size_t live=0,peak=0;
static bool track=false;
void* operator new(std::size_t n) {
  if(n>SIZE_MAX-sizeof(Header))throw std::bad_alloc();
  auto h=static_cast<Header*>(std::malloc(n+sizeof(Header)));
  if(!h)throw std::bad_alloc();
  h->bytes=track?n:0;
  live+=h->bytes;
  peak=std::max(live,peak);
  return h+1;
}
void operator delete(void* p) noexcept {
  if(p){auto h=static_cast<Header*>(p)-1;live-=h->bytes;std::free(h);}
}
void operator delete(void* p,std::size_t) noexcept {::operator delete(p);}
void* operator new[](std::size_t n){return ::operator new(n);}
void operator delete[](void* p) noexcept {::operator delete(p);}
void operator delete[](void* p,std::size_t) noexcept {::operator delete(p);}
#include "../cpp/mis.hpp"
#include <iostream>
int main(int argc,char**argv){
 if(argc!=2)return 1;
 Points points;Point q;
 while(std::cin>>q.x>>q.y)points.push_back(q);
 track=true;
 Solver g(points);
 auto result=g.solve(argv[1],0.5);
 track=false;
 std::cout<<peak<<" "<<result.size()<<"\n";
}
