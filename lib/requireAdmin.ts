
import { auth } from "@/auth";

export async function requireAdmin() {
  const session = await auth();

  const adminEmail = process.env.ADMIN_EMAIL
    ?.toLowerCase()
    .trim();

  const loggedInEmail = session?.user?.email
    ?.toLowerCase()
    .trim();

  return Boolean(
    session?.user &&
    adminEmail &&
    loggedInEmail === adminEmail
  );
}
