import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { isPublicAuthPath, SESSION_COOKIE_NAME } from "@/features/auth/constants";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (isPublicAuthPath(pathname)) {
    return NextResponse.next();
  }

  const session = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!session) {
    const signInUrl = new URL("/signin", request.url);
    signInUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(signInUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/",
    "/((?!signin|signup|error-404|_next/static|_next/image|favicon.ico|images|.*\\..*).*)",
  ],
};