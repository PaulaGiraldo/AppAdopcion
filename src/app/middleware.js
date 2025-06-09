import { NextResponse } from 'next/server';
import { auth } from './lib/firebase/config'; 

export function middleware(request) {
  const isLoggedIn = request.cookies.get('loggedIn')?.value === 'true';

  const protectedPaths = ['/editar-perfil'];

  const pathname = request.nextUrl.pathname;

  if (protectedPaths.includes(pathname) && !isLoggedIn) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/editar-perfil'], 
};