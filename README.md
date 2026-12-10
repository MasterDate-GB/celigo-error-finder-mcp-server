# Celigo Error Finder MCP Server

A read-only MCP server on Celigo integrator.io (CSM Production) that lets Claude find every open flow error in the environment and recommend how to fix it.

Built: 10 December 2026, by Gio Bautista.

## How it works

```
Celigo Error Finder API Connection  ->  2 tools  ->  Celigo Error Finder MCP Server  ->  Claude
```

1. `list_flows_with_errors` (no input) checks every integration and returns the flows with open errors, the open error count and the time of the latest error.
2. `get_flow_errors` (input: `flowId`) returns the flow name and each failing step's errors, grouped by pattern, with counts, first and last seen times, a full sample message and up to 3 sample error IDs.
3. Claude reads the error groups, explains each root cause and recommends a fix.

It never retries, resolves, edits or deletes anything, and it posts nowhere.

## What's in this folder

| File | Celigo resource | ID |
|---|---|---|
| `integration.json` | Integration "Celigo Error Finder MCP Server" | 6b1ac14462909c77fa4de8c0 |
| `connection.json` | HTTP connection "Celigo Error Finder API Connection" | 6b18560ac652ade950f0c5d3 |
| `mcp-server.json` | MCP server, relative URI `/celigo-error-finder` | 6b1ac1757a818fe84613942e |
| `tools/list_flows_with_errors.json` | Tool "List flows with errors" | 6b1ac16630d3e0fadbe183aa |
| `tools/get_flow_errors.json` | Tool "Get flow errors" | 6b1ac16edba0d13eeb899ae9 |
| `exports/1-list-integrations.json` | Lookup: GET /integrations | 6b1ac1488e4493292366d8d9 |
| `exports/2-integration-error-counts.json` | Lookup (repeats per integration): GET /integrations/{id}/errors | 6b1ac14b966ea0ceac3495e1 |
| `exports/3-flow-details.json` | Lookup: GET /flows/{flowId} | 6b1ac14c966ea0ceac3495ef |
| `exports/4-flow-step-error-counts.json` | Lookup: GET /flows/{flowId}/errors | 6b1ac14d8e4493292366d902 |
| `exports/5-step-errors-grouped.json` | Lookup (repeats per failing step): GET /flows/{flowId}/{stepId}/errors | 6b1ac14f8e4493292366d91c |
| `scripts/error-fingerprint-grouping.js` | preSavePage hook that groups errors by pattern | 6b1ab995dba0d13eeb86b791 |

## Connect it to Claude Code

```bash
claude mcp add --scope user --transport http celigo-error-finder https://api.integrator.io/mcp/<your account alias>/celigo-error-finder
```

Then run `claude`, type `/mcp`, choose `celigo-error-finder` and sign in with Celigo. Check it with `claude mcp list`.

## Important notes

- This is a backup and reference of the configuration, not a Celigo template that can be installed with one click. To rebuild it in another account, create the resources in this order: connection, script, exports, integration, tools, MCP server. Then replace the IDs in each file with the new IDs.
- The API token is not included. `connection.json` has a placeholder. Add a Celigo API token with read access when you rebuild it.
- Server-managed fields (created dates, apiIdentifier and similar) were left out.
- The grouping script is shared with the "AI Error Triage (Custom MCP) v3" build, so editing it changes both.
- Limits: grouping reads up to the first 1,000 errors per step and keeps the top 8 patterns. The full open error count for each step is always returned.
