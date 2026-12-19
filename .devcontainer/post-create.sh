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

# Headless browser to check the rendering of the site from inside the
# container. The Debian chromium package pulls in every system library it
# needs (GTK, NSS, fonts); its version is fixed by the pinned base image.
# Emoji font added because the minimal image has none.
# Run it with --no-sandbox: Docker does not grant the privileges the
# Chromium sandbox asks for. Acceptable here, only localhost is loaded.
sudo apt-get update
sudo apt-get install -y --no-install-recommends chromium fonts-noto-color-emoji

# AI coding CLIs. Each vendor installer runs as node (never root) and
# installs into the home directory, which remoteEnv puts on the PATH.
# Claude Code: pinned version, binary in ~/.local/bin.
curl -fsSL https://claude.ai/install.sh | bash -s 2.1.332
# OpenCode: installed from npm, not from opencode.ai/install, which now serves
# a different product (binary "lildax", no 1.x builds). The package's own
# postinstall picks the binary for the platform; --prefix puts it in
# ~/.opencode/bin, already on the PATH through remoteEnv.
npm install --global --prefix ~/.opencode --no-audit --no-fund opencode-ai@1.19.6
# Antigravity CLI (agy): its installer offers no version pin and the binary
# updates itself in the background; binary in ~/.local/bin.
curl -fsSL https://antigravity.google/cli/install.sh | bash

# Ponytail (Claude Code plugin): pinned to the v5.4.0 tag through the marketplace
# ref. Its hooks run local node scripts only. Takes effect at the next claude session.
claude plugin marketplace add 'DietrichGebert/ponytail#v5.4.0'
claude plugin install ponytail@ponytail

make site-deps agent-deps
