import { toNextJsHandler } from "better-auth/next-js";
import { isPortable } from "@/server/config";
import { getAuth } from "@/server/auth/auth";
import { signupAllowed } from "@/server/auth/hosted";

const nope = () => new Response("Not found", { status: 404 });

// Account-changing endpoints that must stay shut on the public demo
const DEMO_BLOCKED = [
  "/change-password",
  "/set-password",
  "/reset-password",
  "/update-user",
  "/change-email",
  "/delete-user",
  "/revoke",
];

export const GET = (req: Request) =>
  isPortable ? nope() : toNextJsHandler(getAuth()).GET(req);

export const POST = async (req: Request) => {
  if (isPortable) return nope();
  const { pathname } = new URL(req.url);
  if (
    process.env.DEMO === "1" &&
    DEMO_BLOCKED.some((p) => pathname.includes(p))
  )
    return Response.json({ message: "Disabled in the demo." }, { status: 403 });
  if (pathname.includes("/sign-up") && !(await signupAllowed()))
    return Response.json({ message: "Sign-up is closed." }, { status: 403 });
  return toNextJsHandler(getAuth()).POST(req);
};
