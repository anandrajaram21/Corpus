import "server-only";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { auth } from ".";

/** Session for the current request (deduplicated per render). */
export const getSession = cache(async () =>
  auth.api.getSession({ headers: await headers() }),
);

/**
 * Session for pages that require sign-in. Every protected page calls this
 * itself; layouts render in parallel with pages, so a layout-only check is
 * not enough.
 */
export const requireSession = cache(async () => {
  const session = await getSession();
  if (!session?.user?.id) redirect("/?auth=required");
  return session;
});
