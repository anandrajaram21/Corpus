import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { GoogleLogoIcon, SignOutIcon } from "@phosphor-icons/react/ssr";

import { Button } from "@/components/ui/button";
import { auth } from "@/server/better-auth";

type AuthActionProps = {
  callbackURL?: string;
  className?: string;
  signedIn: boolean;
  size?: "default" | "sm" | "lg";
  variant?: "default" | "outline" | "ghost";
};

export function AuthAction({
  callbackURL = "/dashboard",
  className,
  signedIn,
  size,
  variant,
}: AuthActionProps) {
  if (signedIn) {
    return (
      <form>
        <Button
          className={className}
          formAction={async () => {
            "use server";
            await auth.api.signOut({ headers: await headers() });
            redirect("/");
          }}
          size={size ?? "sm"}
          variant={variant ?? "ghost"}
        >
          <SignOutIcon />
          Sign out
        </Button>
      </form>
    );
  }

  return (
    <form>
      <Button
        className={className}
        formAction={async () => {
          "use server";
          const res = await auth.api.signInSocial({
            body: { callbackURL, provider: "google" },
          });
          if (!res.url) throw new Error("No URL returned from signInSocial");
          redirect(res.url);
        }}
        size={size}
        variant={variant}
      >
        <GoogleLogoIcon weight="bold" />
        Sign in with Google
      </Button>
    </form>
  );
}
