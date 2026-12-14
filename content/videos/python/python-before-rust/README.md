# Before you ask AI to rewrite Python in Rust

Run `python bench.py` from this folder with CPython and `rustc` on your path.
The script builds [count.rs](count.rs) into `out/` and calls it through
[`ctypes`](https://docs.python.org/3.12/library/ctypes.html).
No pip packages or Cargo dependencies are required.

## Can you beat the built-in?

One byte represents one order's status. Zero means rejected. All four
implementations must agree on empty input, embedded zeros, every byte value
and a million seeded random bytes (3,874 rejects).

| Implementation | Median of 11 calls in the episode |
| --- | ---: |
| Python loop | 46.105 ms |
| Rust via ctypes, packing and calling per byte, summing in Python | 989.024 ms |
| [`data.count(0)`](https://docs.python.org/3.12/library/stdtypes.html#bytes.count) | 0.882 ms |
| Same Rust function, one call for the buffer | 0.514 ms |

Windows x64, CPython 3.12.12, rustc 1.99.1 with `-O`. The script checks
answers before timing. Input generation, compilation, loading and disk I/O
are outside the timer. The per-byte result includes object allocation and
summation, so it cannot isolate the cost of a foreign function call.
Keep the length tied to the actual buffer. The Rust function trusts the
caller to supply valid memory for that many bytes.

Try varying the input size and the frequency of zeros. If you start with a
list of objects, include conversion to bytes in the timer. For real requests,
measure the whole path too. The 500 ms dashboard in the episode is an example.

## Give your agent a stopping point

> Reproduce my slow request with representative data. Write a correctness
> test. Profile the whole request, including database and network waits.
> Compare the smallest fix with a batched native call, including packing and
> copies. Report end-to-end timings and deployment costs. Stop when you
> meet my target of ___ ms.
