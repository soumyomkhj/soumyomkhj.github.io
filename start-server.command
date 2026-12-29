#!/bin/bash
cd "$(dirname "$0")"

PORT=8000
echo "Starting local server for soumyomkhj.github.io at http://localhost:${PORT}/"
echo "Press Ctrl+C to stop the server."
echo ""

(sleep 1 && open "http://localhost:${PORT}/") &

if command -v python3 >/dev/null 2>&1; then
    python3 -m http.server "$PORT"
elif command -v python >/dev/null 2>&1; then
    python -m http.server "$PORT"
else
    echo "Python was not found. Please install Python or serve this folder with another static server."
    read -n 1 -s -r -p "Press any key to close..."
fi
