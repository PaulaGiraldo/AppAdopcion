'use client'

import { useState, useRef } from 'react';
import { AuthService } from '../../lib/services/authService';
import FloatingLabelInput from './LabelInput';
import LabelDateInput from './LabelDateInput';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import {
    ref,
    uploadBytes,
    getDownloadURL
} from 'firebase/storage';
import { auth, db, storage } from '../../lib/firebase/config';

const RegistroForm = () => {
    const options = [
        { value: 'perro', label: 'Perro' },
        { value: 'gato', label: 'Gato' }
    ];

    const [formData, setFormData] = useState({
        nombre: '',
        cedula: '',
        correo: '',
        celular: '',
        nacimiento: null,
        ocupacion: '',
        animal: '',
        password: '',
        confirmPassword: '',
        foto: null,
        previewFoto: '/imagen.png'
    });

    const [error, setError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const fileInputRef = useRef(null);

    const getFirebaseError = (code) => {
        const errors = {
            'auth/email-already-in-use': 'El correo ya está registrado',
            'auth/invalid-email': 'Correo electrónico inválido',
            'auth/weak-password': 'La contraseña debe tener al menos 6 caracteres',
        };
        return errors[code] || 'Ocurrió un error al registrar';
    };

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setFormData(prev => ({
                    ...prev,
                    foto: file,
                    previewFoto: reader.result
                }));
            };
            reader.readAsDataURL(file);
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleSelectChange = (e) => {
        setFormData(prev => ({ ...prev, animal: e.target.value }));
    };

    const uploadFile = async (userId, file) => {
        // TODO
    };

    const handleSubmit = async (e) => {

        e.preventDefault();
        setError('');
        setIsSubmitting(true);

        if (!formData.nombre || !formData.cedula || !formData.correo || !formData.nacimiento) {
            setError('Todos los campos obligatorios deben ser completados');
            setIsSubmitting(false);
            return;
        }

        if (formData.password.length < 6) {
            setError('La contraseña debe tener al menos 6 caracteres');
            setIsSubmitting(false);
            return;
        }

        try {
            const userCredential = await createUserWithEmailAndPassword(
                auth,
                formData.correo,
                formData.password
            );

            let fotoUrl = formData.previewFoto;
            if (formData.foto) {
                fotoUrl = await uploadFile(userCredential.user.uid, formData.foto);
            }

            await setDoc(doc(db, "usuarios", userCredential.user.uid), {
                nombre: formData.nombre,
                cedula: formData.cedula,
                correo: formData.correo,
                celular: formData.celular,
                nacimiento: formData.nacimiento,
                ocupacion: formData.ocupacion,
                animalInteres: formData.animal,
                foto: fotoUrl,
                rol: 'adoptante',
                estado: 'activo',
                fechaCreacion: serverTimestamp(),
                fechaActualizacion: serverTimestamp()
            });

            console.log('Usuario registrado:', userCredential.user.uid);
            setIsSubmitting(false);
        } catch (err) {
            console.error('Error en registro:', err);
            setError(getFirebaseError(err.code));
            setIsSubmitting(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center p-4">
            <div className="overflow-hidden w-full max-w-4xl">
                <form onSubmit={handleSubmit} className="md:flex" encType="multipart/form-data">
                    {/* Columna izquierda - Foto de perfil */}
                    <div className="md:w-1/3 p-8 pr-20 flex flex-col items-center">
                        <div className="relative mb-6">
                            <div className="w-60 h-60 rounded-full overflow-hidden border-4 border-white shadow-lg">
                                <img
                                    src={formData.previewFoto}
                                    alt="Foto de perfil"
                                    className="w-full h-full object-cover"
                                />
                            </div>
                            <button
                                type="button"
                                onClick={() => fileInputRef.current.click()}
                                className="absolute bottom-2 right-2 bg-[#6AB9F7] text-[#2B2A55] w-10 h-10 rounded-full flex items-center justify-center shadow-md hover:bg-[#2B2A55] hover:text-white transition"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                    <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                                </svg>
                                <input
                                    type="file"
                                    ref={fileInputRef}
                                    onChange={handleFileChange}
                                    className="hidden"
                                    accept="image/*"
                                    name="foto"
                                />
                            </button>
                        </div>

                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="mt-40 text-xl w-full max-w-xs bg-[#6AB9F7] text-[#2B2A55] py-3 px-6 rounded-full hover:bg-[#2B2A55] hover:text-white transition duration-300 shadow-lg disabled:opacity-50"
                        >
                            {isSubmitting ? 'Registrando...' : 'Registrarme'}
                        </button>
                    </div>

                    {/* Columna derecha - Campos del formulario */}
                    <div className="md:w-2/3 p-8">
                        <h2 className="text-xl text-center">Detalles del perfil</h2>
                        <div className="space-y-4">
                            {error && (
                                <div className="text-red-500 text-center mb-4">
                                    {error}
                                </div>
                            )}

                            <FloatingLabelInput
                                label="Nombre completo"
                                name="nombre"
                                value={formData.nombre}
                                onChange={handleChange}
                                required
                            />

                            <FloatingLabelInput
                                type="number"
                                name="cedula"
                                label="Cédula"
                                value={formData.cedula}
                                onChange={handleChange}
                                required
                            />

                            <FloatingLabelInput
                                type="email"
                                name="correo"
                                label="Correo electrónico"
                                value={formData.correo}
                                onChange={handleChange}
                                required
                            />

                            <FloatingLabelInput
                                type="number"
                                name="celular"
                                label="Número de celular"
                                value={formData.celular}
                                onChange={handleChange}
                            />

                            <LabelDateInput
                                type="date"
                                name="nacimiento"
                                value={formData.nacimiento}
                                onChange={handleChange}
                                required
                            />

                            <FloatingLabelInput
                                type="text"
                                name="ocupacion"
                                label="Ocupación"
                                value={formData.ocupacion}
                                onChange={handleChange}
                            />

                            <FloatingLabelInput
                                type="password"
                                name="password"
                                label="Contraseña"
                                value={formData.password}
                                onChange={handleChange}
                                required
                            />

                            <select
                                name="animal"
                                value={formData.animal}
                                onChange={handleSelectChange}
                                className="w-full px-4 py-2 border border-[#6AB9F7] rounded-full focus:outline-none focus:ring-2 focus:ring-blue-400 hover:ring-2 hover:ring-[#2B2A55] transition"
                                required
                            >
                                <option value="" disabled hidden className="text-gray-400">
                                    Animal de interés
                                </option>
                                {options.map(option => (
                                    <option
                                        key={option.value}
                                        value={option.value}
                                        className="text-gray-800"
                                    >
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default RegistroForm;
