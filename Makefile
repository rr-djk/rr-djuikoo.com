## --- Variables ---
# Retrieve the first non-loopback local IP address for LAN access
IP := $(shell hostname -I | awk '{print $$1}')
# Use a dedicated port for dev testing to avoid conflicts with 'serve'
DEV_PORT := 8001
SITE_DIR := site
# Region the stack is deployed in; override to point the eval elsewhere.
AWS_REGION ?= us-east-1

.PHONY: build serve dev mock check eval agent-deps site-deps bundle-js plan apply \
	container-up container-rebuild container-shell container-stop hooks tools-lock

## --- Dev container (run these on the host) ---
# Every other target runs inside the container. The devcontainer CLI labels the
# container with the host folder it was started from, which container-stop and
# scripts/git-hooks/pre-commit use to find it.
WORKSPACE := --workspace-folder $(CURDIR)

container-up:
	devcontainer up $(WORKSPACE)

# Needed after editing .devcontainer/: postCreateCommand only runs on creation.
container-rebuild:
	devcontainer up $(WORKSPACE) --remove-existing-container

container-shell:
	devcontainer exec $(WORKSPACE) bash

container-stop:
	docker ps --quiet --filter "label=devcontainer.local_folder=$(CURDIR)" | xargs --no-run-if-empty docker stop

# Copies the versioned hook into .git/hooks/, which git never pushes.
hooks:
	cp scripts/git-hooks/pre-commit .git/hooks/pre-commit

# Regenerates .devcontainer/requirements-tools.txt (versions + hashes) from
# requirements-tools.in, inside the container. pip-tools lives in a throwaway
# venv; run container-rebuild afterwards to install the result.
tools-lock:
	devcontainer exec $(WORKSPACE) sh -c 'python3 -m venv /tmp/pip-tools \
		&& /tmp/pip-tools/bin/pip install --quiet pip-tools==7.7.0 \
		&& /tmp/pip-tools/bin/pip-compile --quiet --generate-hashes --strip-extras \
			--output-file .devcontainer/requirements-tools.txt .devcontainer/requirements-tools.in; \
		status=$$?; rm -rf /tmp/pip-tools; exit $$status'

## --- Build & Local Development ---
build: site-deps
	node scripts/build-site.mjs
	npm run build:js

serve: build
	python3 -m http.server 8000 --directory site/

# Serve the site on the local network with QR code for quick mobile testing
dev: build
	@echo "Serving on http://$(IP):$(DEV_PORT)..."
	@qrencode -t ansiutf8 "http://$(IP):$(DEV_PORT)"
	python3 -m http.server $(DEV_PORT) --bind 0.0.0.0 --directory $(SITE_DIR)

# Serve the real site/ with a fake /api/chat that replays
# pre-recorded NDJSON fixtures from mocks/replies/ in rotation, one per
# request, instead of a live agent backend.
mock: build
	@echo "Mock site: http://localhost:8002/"
	python3 mocks/server.py

# This stamp follows the same pattern as agent/node_modules/.deps-stamp below.
node_modules/.deps-stamp: package.json package-lock.json
	npm ci
	sha256sum package-lock.json | cut -d' ' -f1 > $@

site-deps:
	@[ "$$(cat node_modules/.deps-stamp 2>/dev/null)" = "$$(sha256sum package-lock.json | cut -d' ' -f1)" ] \
		|| rm -f node_modules/.deps-stamp
	@$(MAKE) --no-print-directory node_modules/.deps-stamp

# Bundle site/js/main.js from src/js/ via esbuild-wasm (marked, dompurify, and
# the hand-written app code all land in this one file). Separate target so the
# bundle-js pre-commit hook and CI's alignment check can invoke it directly.
bundle-js: site-deps
	npm run build:js

# AWS Lambda's nodejs22.x runtime lacks 'zod' and '@strands-agents/sdk', and AWS
# won't install them at deploy time. We must package 'node_modules' inside the zip.
# The .deps-stamp file saves the lockfile hash so 'make' and Terraform can detect
# if 'node_modules' is missing or outdated before building the archive.
agent/node_modules/.deps-stamp: agent/package.json agent/package-lock.json
	npm ci --omit=dev --prefix agent
	sha256sum agent/package-lock.json | cut -d' ' -f1 > $@

# Check actual file content, not just timestamps (mtime).
# If the stamp hash does not match package-lock.json, delete the stamp
# to force 'make' to re-run 'npm ci' and rebuild the dependencies cleanly.
agent-deps:
	@[ "$$(cat agent/node_modules/.deps-stamp 2>/dev/null)" = "$$(sha256sum agent/package-lock.json | cut -d' ' -f1)" ] \
		|| rm -f agent/node_modules/.deps-stamp
	@$(MAKE) --no-print-directory agent/node_modules/.deps-stamp

## --- Tests ---
# Split in two because one costs money. 'check' is meant to be run after every
# change; 'eval' calls Bedrock for each question and is run deliberately.
# Both need agent/node_modules: the scripts import the Strands SDK and tar.

# No AWS call and no credentials. Reaches GitHub to fetch the repositories,
# so it is not offline.
# --test-concurrency=1 is required, not a preference: node --test runs one
# process per file, and repo.test.mjs wipes the /tmp tree that tools.test.mjs
# reads. The whole suite takes about three seconds, so parallelism would buy
# nothing and cost an intermittent race.
check: agent-deps
	node --test --test-concurrency=1 --test-reporter=spec tests/*.test.mjs

# Consumes Bedrock tokens and writes eval- prefixed rows into the sessions
# table, which expire with its 24h TTL.
eval: agent-deps
	AWS_REGION=$(AWS_REGION) node tests/agent-eval.mjs

## --- Infrastructure & Deployment ---
plan: agent-deps
	terraform -chdir=terraform plan -out=tfplan

apply:
	terraform -chdir=terraform apply tfplan
