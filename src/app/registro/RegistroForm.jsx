'use client'

import { useState, useRef, useEffect } from 'react';
import FloatingLabelInput from '../components/LabelInput';
import LabelDateInput from '../components/LabelDateInput';
import { ref, uploadBytesResumable, getDownloadURL } from "firebase/storage";
import { createUserWithEmailAndPassword, EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db, storage } from '../../lib/firebase/config';

const DEFAULT_PHOTO = '/imagen.png';

const RegistroForm = () => {

    const [formData, setFormData] = useState({
        nombre: '',
        cedula: '',
        correo: '',
        celular: '',
        nacimiento: '',
        ocupacion: '',
        animal: '',
        password: '',
        confirmPassword: '',
        foto: null,
        previewFoto: DEFAULT_PHOTO
    });

    const [fieldErrors, setFieldErrors] = useState({});
    const [globalError, setGlobalError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [successMessage, setSuccessMessage] = useState('');
    const [isAnimalFocused, setIsAnimalFocused] = useState(false);
    const fileInputRef = useRef(null);

    const validarFormulario = () => {
        const errores = {};
        if (!formData.nombre) errores.nombre = 'Nombre es obligatorio';
        if (!formData.cedula) errores.cedula = 'Cédula es obligatoria';
        if (!formData.correo.includes('@')) errores.correo = 'Correo inválido';
        if (!formData.nacimiento) errores.nacimiento = 'Fecha de nacimiento obligatoria';
        if (!formData.celular) errores.celular = 'Celular es obligatorio';
        if (formData.password.length < 6) errores.password = 'La contraseña debe tener mínimo 6 caracteres';
        if (formData.password !== formData.confirmPassword) errores.confirmPassword = 'Las contraseñas no coinciden';
        if (!formData.animal) errores.animal = 'Selecciona un animal de interés';
        return errores;
    };

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file && file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setFormData(prev => ({
                    ...prev,
                    foto: file,
                    previewFoto: reader.result
                }));
            };
            reader.readAsDataURL(file);
        } else {
            setGlobalError('El archivo seleccionado no es una imagen válida');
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

    const limpiarFileName = (name) => {
        return name
            .toLowerCase()
            .replace(/\s+/g, '_')
            .replace(/[^\w.-]+/g, '')
            .replace(/_+/g, '_');
    };

    const uploadFile = async (file, correo, onProgress) => {
        const safeCorreo = encodeURIComponent(correo);
        const safeFileName = encodeURIComponent(limpiarFileName(file.name));
        const storageRef = ref(storage, `usuarios/${safeCorreo}/${safeFileName}`);
        const uploadTask = uploadBytesResumable(storageRef, file);

        return new Promise((resolve, reject) => {
            uploadTask.on('state_changed', null, reject, async () => {

                try {
                    const url = await getDownloadURL(uploadTask.snapshot.ref);
                    resolve(url);
                } catch (err) {
                    reject(err);
                }

            });
        });
    };


    const handleSubmit = async (e) => {

        e.preventDefault();
        setIsSubmitting(true);
        setFieldErrors({});
        setGlobalError('');
        setSuccessMessage('');


        const errores = validarFormulario();
        if (Object.keys(errores).length > 0) {
            setFieldErrors(errores);
            setIsSubmitting(false);
            return;
        }

        try {
            const userCredential = await createUserWithEmailAndPassword(
                auth,
                formData.correo,
                formData.password
            );
            const uid = userCredential.user.uid;
            let fotoUrl = DEFAULT_PHOTO;

            if (formData.foto) {
                fotoUrl = await uploadFile(formData.foto, formData.correo);
            }

            await setDoc(doc(db, "usuarios", uid), {
                nombre: formData.nombre,
                cedula: formData.cedula,
                correo: formData.correo,
                celular: formData.celular,
                nacimiento: new Date(formData.nacimiento).toISOString(),
                ocupacion: formData.ocupacion,
                animalInteres: formData.animal,
                foto: fotoUrl,
                rol: 'adoptante',
                estado: 'activo',
                fechaCreacion: serverTimestamp(),
                fechaActualizacion: serverTimestamp()
            });



            setSuccessMessage('Registro exitoso ¡Te damos la bienvenida!');
            setFormData({
                nombre: '',
                cedula: '',
                correo: '',
                celular: '',
                nacimiento: '',
                ocupacion: '',
                animal: '',
                password: '',
                confirmPassword: '',
                foto: null,
                previewFoto: DEFAULT_PHOTO
            });
        } catch (err) {
            if (auth.currentUser) {
                try {
                    const credential = EmailAuthProvider.credential(formData.correo, formData.password);
                    await reauthenticateWithCredential(auth.currentUser, credential);
                    await auth.currentUser.delete();
                } catch (innerErr) {
                    console.error("No se pudo eliminar el usuario:", innerErr);
                }
            }
            console.error('Error en registro:', err);
            setGlobalError(err.message);
        }
        setIsSubmitting(false);
    };

    return (
        <div className="min-h-screen flex items-center justify-center p-4">
            <div className="overflow-hidden w-full max-w-4xl">
                <form onSubmit={handleSubmit} className="md:flex" >
                    {/* Columna izquierda - Foto de perfil */}
                    <div className="md:w-1/3 p-8 pr-8 flex flex-col justify-center items-center">
                        <div className="relative">
                            <div className="w-64 h-64 rounded-full overflow-hidden border-4 border-white shadow-lg">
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

                            </button>
                            <input
                                type="file"
                                ref={fileInputRef}
                                onChange={handleFileChange}
                                className="hidden"
                                accept="image/*"
                            />
                        </div>

                    </div>

                    {/* Columna derecha - Campos del formulario */}
                    <div className="md:w-2/3 p-8">
                        <h2 className="text-xl">Detalles del perfil</h2>
                        <div className="space-y-5">

                            <FloatingLabelInput
                                label="Nombre completo *"
                                name="nombre"
                                value={formData.nombre}
                                onChange={handleChange}
                                error={fieldErrors.nombre}
                            />

                            <FloatingLabelInput
                                name="cedula"
                                label="Cédula *"
                                value={formData.cedula}
                                onChange={handleChange}
                                error={fieldErrors.cedula}
                            />

                            <FloatingLabelInput
                                type="email"
                                name="correo"
                                label="Correo electrónico *"
                                value={formData.correo}
                                onChange={handleChange}
                                error={fieldErrors.correo}
                            />

                            <FloatingLabelInput
                                name="celular"
                                label="Número de celular *"
                                value={formData.celular}
                                onChange={handleChange}
                                error={fieldErrors.celular}
                            />

                            <LabelDateInput
                                type="date"
                                name="nacimiento"
                                label="Fecha de nacimiento *"
                                value={formData.nacimiento}
                                onChange={handleChange}
                                error={fieldErrors.nacimiento}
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
                                label="Contraseña *"
                                value={formData.password}
                                onChange={handleChange}
                                error={fieldErrors.password}
                            />

                            <FloatingLabelInput
                                type="password"
                                name="confirmPassword"
                                label="Confirmar contraseña *"
                                value={formData.confirmPassword}
                                onChange={handleChange}
                                error={fieldErrors.confirmPassword}
                            />

                            <div className="relative mt-6">
                                <svg
                                    className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    viewBox="0 0 24 24"
                                >
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                                </svg>

                                <label
                                    className={`absolute left-4 transition-all duration-200 bg-[#fdfdfd] px-1 pointer-events-none
                    ${isAnimalFocused || formData.animal ? '-top-2.5 text-xs text-blue-500' : 'top-2.5 text-gray-400'}`}
                                >
                                    Animal de interés *
                                </label>
                                <select
                                    name="animal"
                                    value={formData.animal}
                                    onFocus={() => setIsAnimalFocused(true)}
                                    onBlur={() => setIsAnimalFocused(false)}
                                    onChange={handleSelectChange}
                                    className="w-full px-4 py-2 border rounded-full appearance-none focus:outline-none border-[#6AB9F7] focus:ring-2 focus:ring-blue-400 hover:ring-2 hover:ring-[#6AB9F7]"

                                >
                                    <option value="" disabled hidden></option>
                                    <option value="perro">Perro</option>
                                    <option value="gato">Gato</option>
                                </select>
                                {fieldErrors.animal && <p className="text-sm text-red-500">{fieldErrors.animal}</p>}
                            </div>

                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className='w-full px-4 py-2 bg-[#6AB9F7] text-[#2B2A55] rounded-full hover:bg-[#2B2A55] hover:text-white transition duration-300 shadow-lg disabled:opacity-50'
                            >
                                {isSubmitting ? 'Registrando...' : 'Registrarme'}
                            </button>
                            {successMessage && <p className="text-green-600 mt-4 text-sm text-center">{successMessage}</p>}
                            {globalError && <p className="text-red-500 mt-2 text-sm text-center">{globalError}</p>}
                        </div>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default RegistroForm;
