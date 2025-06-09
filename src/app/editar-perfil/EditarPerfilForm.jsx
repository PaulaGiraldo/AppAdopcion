'use client'

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import FloatingLabelInput from '../components/LabelInput';
import LabelDateInput from '../components/LabelDateInput';
import { ref, uploadBytesResumable, getDownloadURL } from "firebase/storage";
import { doc, updateDoc, getDoc, serverTimestamp, getDocs } from 'firebase/firestore';
import { auth, db, storage } from '../../lib/firebase/config';
import { query, where, collection } from 'firebase/firestore';

const DEFAULT_PHOTO = '/imagen.png';

const EditarPerfilForm = () => {
    const router = useRouter();
    const [formData, setFormData] = useState({
        nombre: '',
        cedula: '',
        correo: '',
        celular: '',
        nacimiento: '',
        ocupacion: '',
        animal: '',
        foto: null,
        previewFoto: DEFAULT_PHOTO
    });

    const [fieldErrors, setFieldErrors] = useState({});
    const [globalError, setGlobalError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [successMessage, setSuccessMessage] = useState('');
    const [isAnimalFocused, setIsAnimalFocused] = useState(false);
    const [rol, setRol] = useState(null);
    const fileInputRef = useRef(null);

    const validarFormulario = () => {
        const errores = {};
        if (!formData.nombre) errores.nombre = 'Nombre es obligatorio';
        if (!formData.correo.includes('@')) errores.correo = 'Correo inválido';
        if (!formData.nacimiento) errores.nacimiento = 'Fecha de nacimiento obligatoria';
        if (!formData.celular) errores.celular = 'Celular es obligatorio';

        return errores;
    };

    useEffect(() => {
        const unsubscribe = auth.onAuthStateChanged(async (user) => {
            if (!user) {
                router.push('/login');
                return;
            }
            try {
                const docSnap = await getDoc(doc(db, 'usuarios', user.uid));
                if (docSnap.exists()) {
                    const data = docSnap.data();
                    setFormData(prev => ({
                        ...prev,
                        ...data,
                        previewFoto: data.foto || DEFAULT_PHOTO,
                    }));
                }
            } catch (error) {
                console.error("Error al cargar los datos del usuario:", error);
            }
        });
        return () => unsubscribe();
    }, [router]);


    useEffect(() => {
        const verificarRol = async () => {
            const user = auth.currentUser;
            if (!user) {
                router.replace('/no-user');
                return;
            }

            const docRef = doc(db, 'usuarios', user.uid);
            const docSnap = await getDoc(docRef);

            if (!docSnap.exists()) {
                router.replace('/no-docsnap');
                return;
            }

            const data = docSnap.data();
            setRol(data.rol);

            if (data.rol !== 'adoptante') {
                router.replace('/no-adoptante');
            }
        };

        //verificarRol();
    }, [router]);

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

    const uploadFile = async (file, correo) => {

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

        const user = auth.currentUser;
        if (!user) {
            router.push('/login');
            return;
        }


        try {
            let fotoUrl = formData.previewFoto;

            if (formData.foto && formData.foto.name) {
                fotoUrl = await uploadFile(formData.foto, formData.correo);
            }
            const uid = auth.currentUser?.uid;
            if (!uid) {
                setGlobalError('No se pudo identificar al usuario');
                setIsSubmitting(false);
                return;
            }

            const q = query(
                collection(db, "usuarios"),
                where("correo", "==", formData.correo)
            );

            const snapshot = await getDocs(q);
            const yaExiste = snapshot.docs.some(doc => doc.id !== auth.currentUser?.uid);

            if (yaExiste) {
                setGlobalError("No puedes usar este correo");
                setIsSubmitting(false);
                return;
            }

            await updateDoc(doc(db, "usuarios", uid), {
                nombre: formData.nombre,
                correo: formData.correo,
                celular: formData.celular,
                nacimiento: new Date(formData.nacimiento).toISOString(),
                ocupacion: formData.ocupacion,
                animalInteres: formData.animal,
                foto: fotoUrl,
                fechaActualizacion: serverTimestamp()
            });

            setSuccessMessage('Perfil actualizado correctamente');

        } catch (err) {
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
                                disabled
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
                                disabled
                            />

                            <FloatingLabelInput
                                type="text"
                                name="ocupacion"
                                label="Ocupación"
                                value={formData.ocupacion}
                                onChange={handleChange}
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
                                    className="absolute left-4 bg-[#fdfdfd] px-1 -top-2.5 text-xs text-blue-500 "
                                >
                                    Animal de interés *
                                </label>
                                <select
                                    name="animal"
                                    value={formData.animal}
                                    onBlur={() => setIsAnimalFocused(false)}
                                    onChange={handleSelectChange}
                                    className="w-full px-4 py-2 border rounded-full appearance-none focus:outline-none border-[#6AB9F7] focus:ring-2 focus:ring-blue-400 hover:ring-2 hover:ring-[#6AB9F7]"

                                >
                                    <option disabled hidden>{formData.animal === 'perro' ? 'Perro' : 'Gato'}</option>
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
                                {isSubmitting ? 'Actualizando...' : 'Actualizar perfil'}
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

export default EditarPerfilForm;
