import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { z, ZodError } from "zod";

import { backupFilename } from "@/lib/backup";
import { auth } from "@/server/better-auth";
import { db } from "@/server/db";
import { exportFinanceBackup, importFinanceBackup } from "@/server/data-backup";

export async function GET(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const backup = await exportFinanceBackup(db, session.user.id);

  return new NextResponse(JSON.stringify(backup, null, 2), {
    headers: {
      "Cache-Control": "no-store",
      "Content-Disposition": `attachment; filename="${backupFilename(backup.exportedAt)}"`,
      "Content-Type": "application/json; charset=utf-8",
    },
  });
}

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const payload: unknown = await request.json();
    const result = await importFinanceBackup(db, session.user.id, payload);

    revalidatePath("/", "layout");

    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        {
          error: "The selected file is not a valid Corpus backup.",
          issues: z.flattenError(error),
        },
        { status: 400 },
      );
    }

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "The backup could not be imported.",
      },
      { status: 400 },
    );
  }
}
