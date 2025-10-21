'use client'

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import FloatingLabelInput from '../components/LabelInput';
import LabelDateInput from '../components/LabelDateInput';
import FloatingLabelSelect from '../components/LabelSelect';
import { ref, uploadBytesResumable, getDownloadURL } from "firebase/storage";
import { doc, updateDoc, getDoc, serverTimestamp, getDocs, setDoc } from 'firebase/firestore';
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
        zona: '',
        foto: null,
        previewFoto: DEFAULT_PHOTO
    });

    const [fieldErrors, setFieldErrors] = useState({});
    const [globalError, setGlobalError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [successMessage, setSuccessMessage] = useState('');
    const [rol, setRol] = useState(null);
    const [perfilIncompleto, setPerfilIncompleto] = useState(false);
    const fileInputRef = useRef(null);

    const validarFormulario = () => {
        const errores = {};
        if (!formData.nombre.trim()) errores.nombre = 'Nombre es obligatorio';
        if (!formData.correo.includes('@')) errores.correo = 'Correo inválido';
        if (!formData.nacimiento) errores.nacimiento = 'Fecha de nacimiento obligatoria';
        if (!formData.celular.trim()) errores.celular = 'Celular es obligatorio';
        if (!formData.cedula.trim()) errores.cedula = 'Cédula es obligatoria';
        if (!formData.zona) errores.zona = 'Zona es obligatoria';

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
                    
                    // Verificar si el perfil está incompleto
                    const incompleto = !data.cedula || !data.celular || !data.nacimiento || !data.zona;
                    setPerfilIncompleto(incompleto);
                    
                    setFormData(prev => ({
                        ...prev,
                        ...data,
                        zona: data.zona || '',
                        previewFoto: data.foto || DEFAULT_PHOTO,
                    }));
                } else {
                    // Usuario nuevo de Google - crear documento básico
                    const nombre = user.displayName || '';
                    const correo = user.email || '';
                    const foto = DEFAULT_PHOTO;
                    
                    await setDoc(doc(db, 'usuarios', user.uid), {
                        nombre,
                        correo,
                        foto,
                        rol: 'adoptante',
                        estado: 'activo',
                        fechaCreacion: serverTimestamp()
                    });
                    
                    setFormData(prev => ({
                        ...prev,
                        nombre,
                        correo,
                        previewFoto: foto
                    }));
                    
                    setPerfilIncompleto(true);
                }
            } catch (error) {
                console.error("Error al cargar los datos del usuario:", error);
                setGlobalError("Error al cargar los datos del usuario");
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
        // Limpiar error del campo específico
        if (fieldErrors[name]) {
            setFieldErrors(prev => ({ ...prev, [name]: '' }));
        }
    };

    const handleSelectChange = (e) => {
        setFormData(prev => ({ ...prev, zona: e.target.value }));
        if (fieldErrors.zona) {
            setFieldErrors(prev => ({ ...prev, zona: '' }));
        }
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
            setGlobalError('Por favor completa todos los campos obligatorios');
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
                cedula: formData.cedula,
                correo: formData.correo,
                celular: formData.celular,
                nacimiento: new Date(formData.nacimiento).toISOString(),
                ocupacion: formData.ocupacion,
                zona: formData.zona,
                foto: fotoUrl,
                perfilCompleto: true,
                estado: 'activo', 
                fechaActualizacion: serverTimestamp()
            });

            setSuccessMessage('Perfil actualizado correctamente');
            setPerfilIncompleto(false);


        } catch (err) {
            console.error('Error en actualización:', err);
            setGlobalError(err.message || 'Error al actualizar el perfil');
        }
        setIsSubmitting(false);
    };

    // Bloquear navegación si el perfil está incompleto
    useEffect(() => {
        if (perfilIncompleto) {
            const handleBeforeUnload = (e) => {
                e.preventDefault();
                e.returnValue = '';
            };
            
            window.addEventListener('beforeunload', handleBeforeUnload);
            
            return () => {
                window.removeEventListener('beforeunload', handleBeforeUnload);
            };
        }
    }, [perfilIncompleto]);

    return (
        <div className="min-h-screen flex items-center justify-center p-4">
            <div className="overflow-hidden w-full max-w-4xl">
                {perfilIncompleto && (
                    <div className="bg-yellow-100 border-l-4 border-yellow-500 text-yellow-700 p-4 mb-4">
                        <p className="font-bold">Completa tu perfil</p>
                        <p>Debes completar todos los campos obligatorios antes de continuar.</p>
                    </div>
                )}
                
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
                                className="absolute bottom-2 right-2 bg-[#6AB9F7] text-[#2B2A55] w-10 h-10 rounded-full flex items-center justify-center shadow-md hover:bg-[#2B2A55] hover:text-white transition cursor-pointer"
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
                        <h2 className="text-xl mb-4">Detalles del perfil</h2>
                        <div className="space-y-5">
                            <FloatingLabelInput
                                label="Nombre completo"
                                name="nombre"
                                value={formData.nombre}
                                onChange={handleChange}
                                error={fieldErrors.nombre}
                                required
                            />

                            <FloatingLabelInput
                                name="cedula"
                                label="Cédula"
                                value={formData.cedula}
                                onChange={handleChange}
                                error={fieldErrors.cedula}
                                required
                            />

                            <FloatingLabelInput
                                type="email"
                                name="correo"
                                label="Correo electrónico"
                                value={formData.correo}
                                onChange={handleChange}
                                error={fieldErrors.correo}
                                required
                            />

                            <FloatingLabelInput
                                name="celular"
                                label="Número de celular"
                                value={formData.celular}
                                onChange={handleChange}
                                error={fieldErrors.celular}
                                required
                            />

                            <LabelDateInput
                                type="date"
                                name="nacimiento"
                                label="Fecha de nacimiento"
                                value={formData.nacimiento}
                                onChange={handleChange}
                                error={fieldErrors.nacimiento}
                                required
                            />

                            <FloatingLabelInput
                                type="text"
                                name="ocupacion"
                                label="Ocupación"
                                value={formData.ocupacion}
                                onChange={handleChange}
                            />

                            <FloatingLabelSelect
                                label="Zona"
                                name="zona"
                                value={formData.zona}
                                onChange={handleSelectChange}
                                required
                                error={fieldErrors.zona}
                                options={[
                                    { value: '', label: 'Selecciona tu zona' },
                                    { value: 'norte', label: 'Norte' },
                                    { value: 'sur', label: 'Sur' },
                                    { value: 'este', label: 'Este' },
                                    { value: 'oeste', label: 'Oeste' },
                                    { value: 'centro', label: 'Centro' },
                                ]}
                            />

                            {globalError && <p className="text-red-500 text-sm">{globalError}</p>}

                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className='w-full px-4 py-2 bg-[#6AB9F7] text-[#2B2A55] rounded-full hover:bg-[#2B2A55] hover:text-white transition duration-300 shadow-lg disabled:opacity-50 cursor-pointer'
                            >
                                {isSubmitting ? 'Actualizando...' : 'Actualizar perfil'}
                            </button>
                            {successMessage && <p className="text-green-600 mt-4 text-sm text-center">{successMessage}</p>}
                        </div>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default EditarPerfilForm;
