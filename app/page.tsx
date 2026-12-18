import Gateway from "./gateway";
import { ClerkProvider } from "@clerk/nextjs";
export const dynamic = "force-dynamic";
export default function Page() {
  const pk = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  if (pk && process.env.CLERK_SECRET_KEY && process.env.DATABASE_URL)
    return (
      <ClerkProvider publishableKey={pk}>
        <Gateway cloud />
      </ClerkProvider>
    );
  if (
    pk ||
    process.env.VERCEL ||
    process.env.CLERK_SECRET_KEY ||
    process.env.DATABASE_URL
  )
    return (
      <main>
        Setup incomplete. Add the three environment variables in README.md and
        redeploy.
      </main>
    );
  return <Gateway cloud={false} />;
}
