#!/bin/sh
# Launch the onshape-mcp server (stdio) with API keys from the repo's .env.
# .env uses ONSHAPE_PUBLIC_API_KEY / ONSHAPE_SECRET_API_KEY; onshape-mcp wants
# ONSHAPE_MCP_AUTH__ACCESS_KEY / ONSHAPE_MCP_AUTH__SECRET_KEY. Never prints values.
set -eu
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
[ -f "$ROOT/.env" ] || { echo "onshape-mcp.sh: missing $ROOT/.env" >&2; exit 1; }
# Plain source (no `set -a`): .env values stay unexported shell variables, so only
# the mapped keys below reach the server process.
. "$ROOT/.env"
: "${ONSHAPE_PUBLIC_API_KEY:?onshape-mcp.sh: ONSHAPE_PUBLIC_API_KEY not set in .env}"
: "${ONSHAPE_SECRET_API_KEY:?onshape-mcp.sh: ONSHAPE_SECRET_API_KEY not set in .env}"
ONSHAPE_MCP_AUTH__ACCESS_KEY="$(printf '%s' "$ONSHAPE_PUBLIC_API_KEY" | tr -d '\r')"
ONSHAPE_MCP_AUTH__SECRET_KEY="$(printf '%s' "$ONSHAPE_SECRET_API_KEY" | tr -d '\r')"
ONSHAPE_MCP_AUTH__METHOD=basic
export ONSHAPE_MCP_AUTH__ACCESS_KEY ONSHAPE_MCP_AUTH__SECRET_KEY ONSHAPE_MCP_AUTH__METHOD
unset ONSHAPE_PUBLIC_API_KEY ONSHAPE_SECRET_API_KEY DERBY_API_KEY
exec npx --yes onshape-mcp@0.5.3
