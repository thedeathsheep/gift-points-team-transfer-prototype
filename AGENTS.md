# Prototype Instructions

Run the local server yourself and open the preview in the browser available to this environment. Do not give the user server-start instructions when you can run it.

Before making substantial visual changes, use the Product Design plugin's `get-context` skill when the visual source is unclear or no longer matches the current goal. When the user gives durable prototype-specific design feedback, preferences, or decisions, record them in `AGENTS.md`.

When implementing from a selected generated mock, treat that image as the source of truth for layout, component anatomy, density, spacing, color, typography, visible content, and hierarchy.

## Current Prototype Decisions

- Use the supplied dark membership-center screenshot as the visual source of truth. Do not redesign the surrounding personal center.
- Add a low-emphasis `转入团队` action beside `赠送积分`.
- Keep the transfer flow intentionally small: one form, one confirmation, and one success message.
- The form only contains transferable balance, target team, transfer amount, and `全部转入`.
- Do not show expiry-batch tables, before/after balance comparisons, or a progress indicator in the formal UI.
- Expiry allocation remains system behavior: earliest expiry first, original expiry retained.
- The success state only confirms the team and transferred amount.
