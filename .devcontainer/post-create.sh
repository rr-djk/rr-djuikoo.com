#!/usr/bin/env bash
# Runs once, at container creation (postCreateCommand), as the node user.
set -euo pipefail

# pre-commit comes from requirements-tools.txt, generated with
# pip-compile --generate-hashes: --require-hashes refuses any package
# whose digest does not match, dependencies included.
python3 -m venv ~/.venv-tools
~/.venv-tools/bin/pip install --require-hashes --no-deps -r .devcontainer/requirements-tools.txt

# The base image ships git; installed only if a future image drops it.
if ! command -v git >/dev/null; then
  sudo apt-get update
  sudo apt-get install -y --no-install-recommends git
fi

# AI coding CLIs. Each vendor installer runs as node (never root) and
# installs into the home directory, which remoteEnv puts on the PATH.
# Claude Code: pinned version, binary in ~/.local/bin.
curl -fsSL https://claude.ai/install.sh | bash -s 2.1.332
# OpenCode: pinned version, binary in ~/.opencode/bin; --no-modify-path
# because the PATH comes from remoteEnv, not from shell rc files.
curl -fsSL https://opencode.ai/install | bash -s -- --version 1.19.6 --no-modify-path
# Antigravity CLI (agy): its installer offers no version pin and the binary
# updates itself in the background; binary in ~/.local/bin.
curl -fsSL https://antigravity.google/cli/install.sh | bash

make site-deps agent-deps
