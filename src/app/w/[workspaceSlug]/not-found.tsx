import { BackLink } from "@/features/mayap/ui/parts";
import { page, title } from "@/features/mayap/ui/styles";

// Inside the workspace frame, so the menu is still there to go somewhere else.
export default function WorkspaceNotFound() {
  return (
    <main className={page}>
      <BackLink label="Workspaces" href="/workspaces" />
      <h1 className={title}>Page not found</h1>
    </main>
  );
}
