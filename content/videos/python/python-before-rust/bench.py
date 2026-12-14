"""From this folder run python bench.py with rustc on PATH. No packages needed."""
import ctypes as ct
from pathlib import Path
from random import Random
from statistics import median
import subprocess
import sys
from timeit import repeat


def build():
    out = Path(__file__).resolve().parent / "out"
    out.mkdir(exist_ok=True)
    args = ["rustc", "--edition=2021", "--crate-type=cdylib", "-O", "count.rs",
            "--out-dir", str(out), "-Cpanic=abort"]
    if sys.platform == "win32":
        # This leaf function needs neither a DLL initializer nor the MSVC runtime.
        args += ["-Clinker=rust-lld", "-Clink-arg=/NOENTRY", "-Clink-arg=/NODEFAULTLIB"]
    subprocess.run(args, check=True)
    name = {"win32": "count.dll", "darwin": "libcount.dylib"}.get(sys.platform, "libcount.so")
    rejected = ct.CDLL(str(out / name)).rejected
    rejected.argtypes = [ct.c_char_p, ct.c_size_t]
    rejected.restype = ct.c_size_t
    return rejected


def loop(data):
    total = 0
    for status in data:
        if status == 0:
            total += 1
    return total


if __name__ == "__main__":
    rejected = build()
    methods = {
        "Python loop": loop,
        "Rust per byte": lambda data: sum(rejected(bytes([s]), 1) for s in data),
        "bytes.count": lambda data: data.count(0),
        "Rust batch": lambda data: rejected(data, len(data)),
    }
    data = Random(42).randbytes(1_000_000)
    for sample in (b"", b"\0", b"\1\0\0\2", bytes(range(256)), data):
        expected = loop(sample)
        for name, method in methods.items():
            assert method(sample) == expected, name
    print(sys.version, expected, "rejections")
    for name, method in methods.items():
        times = repeat(lambda: method(data), number=1, repeat=11)
        print(name, round(1000 * median(times), 3), "ms")
