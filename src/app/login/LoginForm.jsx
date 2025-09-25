'use client'

import { useState, useRef } from 'react';
import { setPersistence, browserLocalPersistence, browserSessionPersistence } from "firebase/auth";
import { signInWithEmailAndPassword } from 'firebase/auth';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import FloatingLabelInput from '../components/LabelInput';
import { auth, db } from '../../lib/firebase/config';

const LoginForm = () => {
    const router = useRouter();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [rememberMe, setRememberMe] = useState(false);


    const [formData, setFormData] = useState({
        correo: '',
        password: '',
    });

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };


    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            await setPersistence(
                auth,
                rememberMe ? browserLocalPersistence : browserSessionPersistence
            );
            const userCredential = await signInWithEmailAndPassword(auth, formData.correo, formData.password);

            const user = userCredential.user;
            console.log('Usuario logeado:', user);
            router.push('/editar-perfil');


        } catch (error) {
            let errorMessage = "Error al iniciar sesión";

            switch (error.code) {
                case 'auth/invalid-credential':
                    errorMessage = "Correo o contraseña incorrectos";
                    break;
            }
            setError(errorMessage);
        } finally {
            setLoading(false);
        }
    };


    return (

        <div className="flex flex-col items-center justify-center max-w-[960px] w-full mx-auto mb-10 pt-20 px-4">
            <div className="flex flex-col md:flex-row gap-8 w-full">
                {/* Columna izquierda - Imagen circular */}
                <div className="flex items-center justify-center md:w-1/3 w-full">
                    <div className="w-48 h-48 md:w-64 md:h-64 shrink-0">
                        <img
                            src="/imagen.png"
                            alt="Imagen de muestra"
                            className="flex items-center justify-center mb-6 md:mb-0 w-full h-full rounded-full object-cover border-4 border-[#DD944A] shadow-lg"
                        />
                    </div>
                </div>

                {/* Columna derecha - Formulario */}
                <div className="md:w-2/3">
                    <h2 className="text-2xl text-center text-[#DD944A] mb-8">Inicia sesión</h2>
                    <form onSubmit={handleSubmit} className="space-y-6 text-lg" >
                        {error && <p className="text-red-500 text-sm">{error}</p>}
                        <FloatingLabelInput
                            type="email"
                            name="correo"
                            label="Correo electrónico"
                            value={formData.correo}
                            onChange={handleChange}
                            required
                        />
                        <FloatingLabelInput
                            type="password"
                            name="password"
                            label="Contraseña"
                            value={formData.password}
                            onChange={handleChange}
                            required
                        />

                        <div className="grid grid-cols-2 text-[#2B2A55]">

                            <div className="flex items-center justify-start">
                                <Link href="/reestablecer-password" className="text-md text-[#2B2A55] border-b border-[#2B2A55] pb-2">Olvidé mi contraseña</Link>
                            </div>

                            <div className="flex items-center justify-end">
                                <Link href="/registro" className="text-md text-[#2B2A55] border-b border-[#2B2A55] pb-2">Registrarme</Link>
                            </div>
                        </div>

                        <div className="flex items-center mt-4">
                            <input
                                type="checkbox"
                                id="rememberMe"
                                checked={rememberMe}
                                onChange={(e) => setRememberMe(e.target.checked)}
                                className="h-4 w-4 text-[#2B2A55] focus:ring-[#2B2A55] border-gray-300 rounded"
                            />
                            <label htmlFor="rememberMe" className="ml-2 block text-sm text-gray-700">
                                Mantener la sesión iniciada
                            </label>
                        </div>

                        <div className="flex justify-end mt-4">
                            <button
                                type="submit"
                                disabled={loading}
                                className={`text-xl w-40 py-3 px-6 rounded-full transition duration-300 ${loading
                                    ? 'bg-gray-400 text-white cursor-not-allowed'
                                    : 'bg-[#6AB9F7] text-[#2B2A55] hover:bg-[#2B2A55] hover:text-white cursor-pointer'
                                    }`}
                            >
                                {loading ? 'Cargando...' : 'Ingresar'}
                            </button>

                        </div>
                    </form>
                </div >

            </div >
            <div className="text-lg text-[#2B2A55] pt-15 border-b-2 border-[#2B2A55] pb-3 w-full">Entrar con</div>
            <button
                className="text-xl w-70 border-2 border-solid border-[#6AB9F7] text-[#2B2A55] py-3 px-6 rounded-full hover:border-[#2B2A55] transition duration-300 mt-6 cursor-pointer"
            >
                Continúa con Google
            </button>
        </div>
    );
};

export default LoginForm;