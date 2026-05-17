import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function PerfilPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const username =
    (session.user as { username?: string }).username ??
    session.user.name ??
    session.user.email;

  redirect(`/perfil/${username}`);
}
