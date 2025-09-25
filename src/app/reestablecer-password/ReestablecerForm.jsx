'use client'

import { useState } from 'react';
import { sendPasswordResetEmail } from 'firebase/auth';
import { auth, db } from '../../lib/firebase/config';
import { doc, getDoc, collection, query, where, getDocs } from "firebase/firestore";
import FloatingLabelInput from '../components/LabelInput';

export default function PasswordReset() {
    const [correo, setcorreo] = useState('');
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setMessage('');

        try {
            const q = query(
                collection(db, "usuarios"),
                where("correo", "==", correo)
            );
            const snapshot = await getDocs(q);

            if (snapshot.empty) {
                throw new Error("auth/user-not-found");
            }

            await sendPasswordResetEmail(auth, correo);
            setMessage("Instrucciones enviadas a tu correo");
        } catch (err) {
            setError(err.message.includes('user-not-found')
                ? "Usuario no encontrado"
                : "Error al enviar correo");
        }
    };

    return (
        <div className="flex flex-col items-center min-h-screen px-4 ">

            <div className="w-48 h-48 md:w-64 md:h-64 shrink-0">
                <img
                    src="/imagen.png"
                    alt="Imagen de muestra"
                    className="flex items-center mb-6 md:mb-0 w-full h-full rounded-full object-cover border-4 border-[#DD944A] shadow-lg"
                />
            </div>
            <h2 className="pt-6 text-xl font-bold mb-4">Restablecer contraseña</h2>
            {message && <div className="p-3 bg-green-100 text-green-800 mb-4">{message}</div>}
            {error && <div className="p-3 text-red-800">{error}</div>}

            <form onSubmit={handleSubmit} className=" space-y-6 w-full max-w-xs">
                <FloatingLabelInput
                    type="correo"
                    value={correo}
                    name="correo"
                    onChange={(e) => setcorreo(e.target.value)}
                    label="Correo electrónico"
                    required
                />
                <button
                    type="submit"
                    className="w-full py-3 px-6 bg-[#6AB9F7] text-[#2B2A55] rounded-full hover:bg-[#2B2A55] hover:text-white transition duration-300 cursor-pointer"
                >
                    Enviar enlace
                </button>
            </form>
        </div>
    );
}