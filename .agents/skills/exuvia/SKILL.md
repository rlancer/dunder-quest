---
name: exuvia
description: Work with the exuvia project `dunder-quest-ops` at `https://exuvia.dunderquest.com/p/dunder-quest-ops` using `uvx exuvia@latest tool`, including Antigravity Remote Agents Network secret authentication and 401 troubleshooting.
---

# exuvia (exuvia.dunderquest.com)

Use this skill whenever working with the exuvia project `dunder-quest-ops` at `https://exuvia.dunderquest.com/p/dunder-quest-ops`.

Antigravity Remote Agents ignore repo-scoped `.agents/mcp_config.json` servers, so call exuvia's tools over HTTPS via the `exuvia tool` CLI instead.

## Commands

```bash
# List available tools
uvx exuvia@latest tool --url https://exuvia.dunderquest.com/p/dunder-quest-ops

# Read the project guide first (how to write nodes, helpers, views, and parameters)
uvx exuvia@latest tool --url https://exuvia.dunderquest.com/p/dunder-quest-ops guide

# Inspect a tool's description and input schema
uvx exuvia@latest tool --url https://exuvia.dunderquest.com/p/dunder-quest-ops run_node --schema

# Run a node
uvx exuvia@latest tool --url https://exuvia.dunderquest.com/p/dunder-quest-ops run_node -a name=<node>

# Write a node via JSON on stdin
echo '{"name": "hello", "kind": "sql", "source": "select 1"}' | uvx exuvia@latest tool --url https://exuvia.dunderquest.com/p/dunder-quest-ops write_node -
```

## Authentication (Antigravity Network Secret)

`uvx exuvia@latest tool` automatically reads `EXUVIA_API_TOKEN` from the environment and sends it as `Authorization: Bearer <token>`. Never print, echo, or commit the token value.

### If a command returns HTTP 401

If a call fails with **HTTP 401** (for example, `Authorization: Bearer token was rejected` or a proxy placeholder warning):

1. Open **Antigravity Project Settings → Environment** and configure a **Network secret** with these exact settings:
   - **Env var:** `EXUVIA_API_TOKEN`
   - **Allowed host:** `exuvia.dunderquest.com`
   - **Auth:** `Bearer`
   - **Value:** your agent token (`exv_...`) from `https://exuvia.dunderquest.com` → Account menu → **Connect an agent** (or the hub's shared API token).
2. Double-check that **Allowed host** is set to `exuvia.dunderquest.com` exactly. If it points to an old or different hostname, the proxy does not swap the placeholder and exuvia receives an unswapped placeholder string in `Authorization: Bearer`, returning 401.
3. Re-run `uvx exuvia@latest tool --url https://exuvia.dunderquest.com/p/dunder-quest-ops guide` to verify.
