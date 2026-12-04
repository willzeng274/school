// Scratch file: try anything here.
//   ./run "0 Scratch/scratch.cpp"            (bounded, --unroll 10)
//   ./run "0 Scratch/scratch.cpp" induction  (needs loop invariants)
#include "esbmc.hpp"
#include "esbmc.cpp"

int main()
{
  int i = 0, s = 0, n;                       // n is symbolic: every value is tried
  __ESBMC_assume( 0 <= n && n <= 20 );

  __ESBMC_loop_invariant( s == 3 * i && 0 <= i && i <= n );
  while ( i < n ) { s += 3; ++i; }

  __ESBMC_assert( s == 3 * n, "end: s == 3n" );
}
