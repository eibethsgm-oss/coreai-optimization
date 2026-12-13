# UCS Security Notes

## Security boundaries

- Discovered source files are treated as untrusted data and are never executed.
- Symbolic links are skipped; directory traversal has explicit depth and file-count bounds.
- File reads use non-following opens where supported and compare opened-file metadata with the initial filesystem metadata.
- Oversized files are excluded from content scanning; the scanner reports only rule IDs, severity, and relative paths.
- Manifests contain paths, sizes, language labels, and SHA-256 hashes, not source contents.
- No network access, dependency installation, subprocess invocation, or remote repository mutation is implemented.

## Limitations

The scanner uses regular expressions and is not a substitute for a dedicated secret scanner, SAST, dependency scanner, malware analysis, or human review. It may miss obfuscated or encoded secrets and may flag benign code. Filesystem race resistance depends on operating-system support for `O_NOFOLLOW`; metadata checks reduce but do not eliminate all races on every platform.

Do not treat a clean scan as proof that a repository is safe. Review findings and run established security tooling independently.
