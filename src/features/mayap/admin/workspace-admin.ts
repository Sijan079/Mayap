// Pure rules for switching workspaces off and deleting them. No database here.

// Delete is only for a workspace that is already switched off.
export function canDelete(deactivatedAt: Date | null) {
  return deactivatedAt !== null;
}

// The typed name must be exactly the workspace name.
export function nameMatches(name: string, typed: string | undefined) {
  return typeof typed === "string" && typed.length > 0 && typed === name;
}
