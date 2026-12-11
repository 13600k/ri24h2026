#!/bin/sh
# Launch the onshape-mcp server (stdio) with API keys from the repo's .env.
# .env uses ONSHAPE_PUBLIC_API_KEY / ONSHAPE_SECRET_API_KEY; onshape-mcp wants
# ONSHAPE_MCP_AUTH__ACCESS_KEY / ONSHAPE_MCP_AUTH__SECRET_KEY. Never prints values.
# .env is parsed, not sourced, so values with shell characters are safe and nothing
# else from it reaches the server process.
set -eu
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ENV_FILE="$ROOT/.env"
[ -f "$ENV_FILE" ] || { echo "onshape-mcp.sh: missing $ENV_FILE" >&2; exit 1; }

# envval NAME -> last value of NAME in .env (optional "export ", CR and surrounding quotes stripped)
envval() {
  sed -n "s/^[[:space:]]*\(export[[:space:]]\{1,\}\)\{0,1\}$1=//p" "$ENV_FILE" | tail -n 1 |
    tr -d '\r' | sed -e 's/^"\(.*\)"$/\1/' -e "s/^'\(.*\)'\$/\1/"
}

ACCESS="$(envval ONSHAPE_PUBLIC_API_KEY)"
SECRET="$(envval ONSHAPE_SECRET_API_KEY)"
[ -n "$ACCESS" ] || { echo "onshape-mcp.sh: ONSHAPE_PUBLIC_API_KEY not set in .env" >&2; exit 1; }
[ -n "$SECRET" ] || { echo "onshape-mcp.sh: ONSHAPE_SECRET_API_KEY not set in .env" >&2; exit 1; }

ONSHAPE_MCP_AUTH__ACCESS_KEY="$ACCESS" ONSHAPE_MCP_AUTH__SECRET_KEY="$SECRET" \
ONSHAPE_MCP_AUTH__METHOD=basic exec npx --yes onshape-mcp@0.5.3
