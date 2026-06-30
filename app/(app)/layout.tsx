import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { xpToLevel, getLevelTitle } from "@/lib/xp";
import AppSidebar from "@/components/AppSidebar";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { username: true, xp: true, streak: true },
  });

  if (!user) redirect("/login");

  const level = xpToLevel(user.xp);
  const title = getLevelTitle(level);

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "var(--bg)" }}>
      <AppSidebar
        username={user.username}
        level={level}
        title={title}
        streak={user.streak}
      />
      <main style={{
        flex: 1,
        marginLeft: 220,
        minHeight: "100vh",
        overflow: "auto",
      }}>
        {children}
      </main>
    </div>
  );
}
