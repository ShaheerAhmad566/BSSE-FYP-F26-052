#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
if [ ! -d .venv ]; then python3 -m venv .venv; . .venv/bin/activate; pip install -r requirements.txt; else . .venv/bin/activate; fi
[ -f config.json ] || cp config.example.json config.json
while true; do python -m dineflow_agent.agent --config config.json || true; echo "restart in 5s"; sleep 5; done
