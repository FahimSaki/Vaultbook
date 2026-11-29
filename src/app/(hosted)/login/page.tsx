import { LoginForm } from "@/components/HostedAuthForms";
import { signupAllowed } from "@/server/auth/hosted";
import { DEMO_ACCOUNTS } from "@/server/seed/demo-accounts";

export default async function LoginPage() {
  const demo = process.env.DEMO === "1";
  return (
    <>
      <LoginForm showSignup={await signupAllowed()} />
      {demo ? (
        <div className="mt-6 space-y-1 rounded-lg bg-muted p-3 text-xs">
          <p className="font-medium">Demo logins (fake data, reset daily)</p>
          <p>
            Owner: {DEMO_ACCOUNTS.owner.email} / {DEMO_ACCOUNTS.owner.password}
          </p>
          <p>
            Staff: {DEMO_ACCOUNTS.staff.email} / {DEMO_ACCOUNTS.staff.password}
          </p>
          <p className="text-muted-foreground">
            Compare them: staff never sees costs, margins or the Team page.
          </p>
        </div>
      ) : null}
    </>
  );
}
