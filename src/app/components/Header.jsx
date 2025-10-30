'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import NavbarDrawer from './NavBar';

import { auth, db } from '@/lib/firebase/config';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import HomeLogoButton from './HomeButton';

/* ------------------------- helpers: dropdown ------------------------- */
function useOutsideClose(ref, close) {
    useEffect(() => {
        function onDown(e) {
            if (!ref.current) return;
            if (!ref.current.contains(e.target)) close();
        }
        function onEsc(e) {
            if (e.key === 'Escape') close();
        }
        document.addEventListener('mousedown', onDown);
        document.addEventListener('keydown', onEsc);
        return () => {
            document.removeEventListener('mousedown', onDown);
            document.removeEventListener('keydown', onEsc);
        };
    }, [ref, close]);
}

function Dropdown({ open, onClose, align = 'right', children }) {
    const ref = useRef(null);
    useOutsideClose(ref, onClose);
    if (!open) return null;

    return (
        <div ref={ref}
            className={`absolute mt-2 ${align === 'right' ? 'right-0' : 'left-0'} 
                  z-[60] w-56 rounded-2xl border border-[#B6D8FF] bg-white shadow-lg overflow-hidden`}>
            {children}
        </div>
    );
}

function MenuItem({ children, onClick, href, className = '' }) {
    const Comp = href ? Link : 'button';
    const props = href ? { href } : { onClick, type: 'button' };
    return (
        <Comp
            {...props}
            className={`w-full text-left px-4 py-3 text-[#2B2A55] hover:bg-[#F5FAFF] block cursor-pointer ${className}`}
        >
            {children}
        </Comp>
    );
}

/* ------------------------------ Header ------------------------------ */
export default function Header() {
    const pathname = usePathname();
    const isHome = pathname === '/';
    const router = useRouter();

    const [user, setUser] = useState(null);
    const [rol, setRol] = useState(null); // 'adoptante' | 'fundacion' | 'admin' | null
    const [open, setOpen] = useState(null); // 'user' | 'extra' | null
    const closeAll = () => setOpen(null);

    useEffect(() => {
        const unsub = onAuthStateChanged(auth, async (u) => {
            setUser(u || null);
            setRol(null);

            if (u) {
                try {
                    const snap = await getDoc(doc(db, 'usuarios', u.uid));
                    const r = snap.exists() ? (snap.data()?.rol || null) : null;
                    setRol(r);
                } catch {
                    setRol(null);
                }
            }
        });
        return () => unsub();
    }, []);

    const logout = async () => {
        try {
            await signOut(auth);
        } finally {
            closeAll();
            router.push('/');
        }
    };

    const pillBase =
        'rounded-full px-5 py-2 font-semibold transition focus:outline-none focus:ring-2 focus:ring-[#6AB9F7]';
    const pillBlue =
        'bg-[#6AB9F7] text-[#2B2A55] hover:bg-[#2B2A55] hover:text-white';
    const pillGray = 'bg-[#A3A3A3] text-black';

    const labelByRol =
        rol === 'admin' ? 'Admin' : rol === 'fundacion' ? 'Fundación' : 'Usuario';

    return (
        <header
            className={`fixed top-0 left-0 w-full z-50 transition-colors ${isHome ? 'bg-transparent' : 'bg-white shadow-lg'}`}
        >
            <div className="w-full px-4 h-20 flex items-center justify-between">
                {/* Izquierda: hamburguesa */}
                <div className="flex items-center justify-start flex-1">
                    {isHome ? <NavbarDrawer color="#FFE68E" /> : <NavbarDrawer />}
                </div>

                {/* Centro: logo (oculto en home) */}
                <div className="flex items-center justify-center flex-1">
                    {!isHome && (
                        <HomeLogoButton />
                    )}
                </div>

                {/* Derecha: controles según rol */}
                <div className="flex items-center justify-end flex-1">
                    <div className="ml-auto flex items-center gap-4 relative">
                        {!user && (
                            <Link href="/login" className={`${pillBase} ${pillBlue} cursor-pointer`}>
                                Ingresar
                            </Link>
                        )}

                        {user && rol === 'adoptante' && (
                            <>
                                {/* Corazón + Mis favoritos */}
                                <button
                                    type="button"
                                    onClick={() => router.push('/favoritos')}
                                    onMouseEnter={() => router.prefetch?.('/favoritos')}
                                    className={`${pillBase} ${pillBlue} flex items-center gap-2 cursor-pointer`}
                                    aria-label="Ir a Mis favoritos"
                                >
                                    <svg
                                        xmlns="http://www.w3.org/2000/svg"
                                        viewBox="0 0 24 24"
                                        width={22}
                                        height={22}
                                        role="img"
                                        className="w-5 h-5"
                                    >
                                        <path
                                            d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.622 1.03-4.312 2.538-.69-1.508-2.377-2.538-4.313-2.538C5.1 3.75 3 5.765 3 8.25c0 7.22 9 11.25 9 11.25s9-4.03 9-11.25z"
                                            fill="currentColor"
                                            strokeWidth="1.5"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                        />
                                    </svg>
                                Mis favoritos
                                </button>

                                {/* Botón Usuario */}
                                <div className="relative">
                                    <button
                                        type="button"
                                        onClick={() => setOpen((o) => (o === 'user' ? null : 'user'))}
                                        aria-expanded={open === 'user'}
                                        className={`${pillBase} ${open === 'user' ? pillGray : pillBlue} cursor-pointer`}
                                    >
                                        {labelByRol}
                                    </button>

                                    <Dropdown open={open === 'user'} onClose={closeAll} align="right">
                                        <MenuItem href="/editar-perfil">Ver perfil</MenuItem>
                                        <MenuItem href="/favoritos">Favoritos</MenuItem>
                                        <MenuItem onClick={logout}>Cerrar sesión</MenuItem>
                                    </Dropdown>
                                </div>
                            </>
                        )}

                        {user && rol === 'fundacion' && (
                            <>
                                {/* Añadir animal */}
                                <div className="relative">
                                    <button
                                        type="button"
                                        onClick={() => setOpen((o) => (o === 'extra' ? null : 'extra'))}
                                        aria-expanded={open === 'extra'}
                                        className={`${pillBase} ${open === 'extra' ? pillGray : pillBlue} flex items-center gap-2 cursor-pointer`}
                                    >
                                        <Image
                                            src="/nuevoanimal.svg"
                                            alt="Añadir animal"
                                            width={18}
                                            height={18}
                                        />
                                        Añadir animal
                                    </button>

                                    <Dropdown open={open === 'extra'} onClose={closeAll} align="right">
                                        <MenuItem href="/perros/nuevo">Perro</MenuItem>
                                        <MenuItem href="/gatos/nuevo">Gato</MenuItem>
                                    </Dropdown>
                                </div>

                                {/* Botón Fundación */}
                                <div className="relative">
                                    <button
                                        type="button"
                                        onClick={() => setOpen((o) => (o === 'user' ? null : 'user'))}
                                        aria-expanded={open === 'user'}
                                        className={`${pillBase} ${open === 'user' ? pillGray : pillBlue} cursor-pointer`}
                                    >
                                        {labelByRol}
                                    </button>

                                    <Dropdown open={open === 'user'} onClose={closeAll} align="right">
                                        <MenuItem href="/editar-perfil">Ver perfil privado</MenuItem>
                                        <MenuItem href="/sobre-fundacion">Ver perfil público</MenuItem>
                                        <MenuItem onClick={logout}>Cerrar sesión</MenuItem>
                                    </Dropdown>
                                </div>
                            </>
                        )}

                        {user && rol === 'admin' && (
                            <>
                                {/* Opciones admin */}
                                <div className="relative">
                                    <button
                                        type="button"
                                        onClick={() => setOpen((o) => (o === 'extra' ? null : 'extra'))}
                                        aria-expanded={open === 'extra'}
                                        className={`${pillBase} ${open === 'extra' ? pillGray : pillBlue} cursor-pointer`}
                                    >
                                        Opciones
                                    </button>
                                    <Dropdown open={open === 'extra'} onClose={closeAll} align="right">
                                        <MenuItem href="/panel">Mascotas</MenuItem>
                                        <MenuItem href="/panel/usuarios">Usuarios</MenuItem>
                                        <MenuItem href="/panel/fundaciones">Fundaciones</MenuItem>
                                        <MenuItem href="/panel/comentarios">Comentarios</MenuItem>
                                    </Dropdown>
                                </div>

                                {/* Botón Admin */}
                                <div className="relative">
                                    <button
                                        type="button"
                                        onClick={() => setOpen((o) => (o === 'user' ? null : 'user'))}
                                        aria-expanded={open === 'user'}
                                        className={`${pillBase} ${open === 'user' ? pillGray : pillBlue} cursor-pointer`}
                                    >
                                        {labelByRol}
                                    </button>
                                    <Dropdown open={open === 'user'} onClose={closeAll} align="right">
                                        <MenuItem onClick={logout}>Cerrar sesión</MenuItem>
                                    </Dropdown>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </header>
    );
}
