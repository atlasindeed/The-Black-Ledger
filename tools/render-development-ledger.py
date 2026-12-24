"""Compatibility entry point for the canonical Node tracker renderer."""
import pathlib, subprocess, sys
raise SystemExit(subprocess.call(['node', str(pathlib.Path(__file__).with_suffix('.cjs')), *sys.argv[1:]]))
