import { AppShell } from "@/app/_components/app-shell";
import { requireSession } from "@/server/better-auth/server";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireSession();

  return (
    <AppShell
      user={{
        email: session.user.email,
        image: session.user.image,
        name: session.user.name,
      }}
    >
      {children}
    </AppShell>
  );
}
