## Summary
<!-- Describe what this PR changes and why. -->

## Plan & Decision Reference
<!-- Link relevant docs in plans/ (e.g. plans/07-roadmap/implementation-phases.md) or decision IDs (e.g. D-13). -->

## Verification Checklist
- [ ] `pnpm lint` passes
- [ ] `pnpm typecheck` (or scoped workspace typecheck) passes
- [ ] `pnpm build` passes
- [ ] New API inputs/env/forms validated with Zod (`@workspace/shared`)
- [ ] Role & tenant (`cafeId` / `customerId`) isolation verified on protected routes
- [ ] No `.env*`, secrets, or generated build artifacts included
