'use client'

import { useState, useRef } from 'react';
import FloatingLabelInput from '../components/LabelInput';
import { ref, uploadBytesResumable, getDownloadURL } from "firebase/storage";
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db, storage } from '../../lib/firebase/config';

const AsociateForm = () => {
    const [fieldErrors, setFieldErrors] = useState({});
    const [loading, setLoading] = useState(false);
    const [successMessage, setSuccessMessage] = useState('');
    const [errorMessage, setErrorMessage] = useState('');
    const fileInputRef = useRef(null);

    const [formData, setFormData] = useState({
        nombreFundacion: '',
        nombre: '',
        documento: '',
        correo: '',
        celular: '',
        archivos: [], // Array de archivos
    });

    const validarFormulario = () => {
        const errores = {};
        if (!formData.nombreFundacion) errores.nombreFundacion = 'Nombre de la fundación es obligatorio';
        if (!formData.nombre) errores.nombre = 'Nombre es obligatorio';
        if (!formData.documento) errores.documento = 'Documento es obligatorio';
        if (!formData.correo.includes('@')) errores.correo = 'Correo inválido';
        if (!formData.celular) errores.celular = 'Celular es obligatorio';
        if (formData.archivos.length === 0) errores.archivos = 'Debes adjuntar al menos un archivo';

        return errores;
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleFileChange = (e) => {
        const files = Array.from(e.target.files || []);
        setFormData(prev => ({
            ...prev,
            archivos: [...prev.archivos, ...files]
        }));
        // Limpiar el error de archivos si existía
        if (fieldErrors.archivos) {
            setFieldErrors(prev => ({ ...prev, archivos: '' }));
        }
    };

    const removeFile = (index) => {
        setFormData(prev => ({
            ...prev,
            archivos: prev.archivos.filter((_, i) => i !== index)
        }));
    };

    const limpiarFileName = (name) => {
        return name
            .toLowerCase()
            .replace(/\s+/g, '_')
            .replace(/[^\w.-]+/g, '')
            .replace(/_+/g, '_');
    };

    const uploadFile = async (file, fundacion) => {
        const safeFundacion = encodeURIComponent(fundacion);
        const safeFileName = encodeURIComponent(limpiarFileName(file.name));
        const storageRef = ref(storage, `fundaciones/${safeFundacion}/${Date.now()}_${safeFileName}`);
        const uploadTask = uploadBytesResumable(storageRef, file);

        return new Promise((resolve, reject) => {
            uploadTask.on('state_changed', 
                null, 
                reject, 
                async () => {
                    try {
                        const url = await getDownloadURL(uploadTask.snapshot.ref);
                        resolve({
                            nombre: file.name,
                            url: url,
                            tipo: file.type,
                            tamaño: file.size
                        });
                    } catch (err) {
                        reject(err);
                    }
                }
            );
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setSuccessMessage('');
        setErrorMessage('');
        setFieldErrors({});

        const errores = validarFormulario();
        if (Object.keys(errores).length > 0) {
            setFieldErrors(errores);
            setLoading(false);
            return;
        }

        try {
            // Subir todos los archivos
            const archivosSubidos = await Promise.all(
                formData.archivos.map(file => uploadFile(file, formData.nombreFundacion))
            );

            // Guardar la solicitud en Firestore
            await addDoc(collection(db, 'fundaciones'), {
                nombreFundacion: formData.nombreFundacion,
                nombre: formData.nombre,
                documento: formData.documento,
                correo: formData.correo,
                celular: formData.celular,
                archivos: archivosSubidos,
                estado: 'pendiente',
                fechaCreacion: serverTimestamp(),
                fechaActualizacion: serverTimestamp(),
            });

            setSuccessMessage('Solicitud enviada correctamente. Nos pondremos en contacto contigo pronto.');
            
            // Limpiar el formulario
            setFormData({
                nombreFundacion: '',
                nombre: '',
                documento: '',
                correo: '',
                celular: '',
                archivos: [],
            });
            
            // Limpiar el input de archivos
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }

        } catch (error) {
            console.error('Error al enviar la solicitud:', error);
            setErrorMessage('Hubo un error al enviar la solicitud. Por favor, intenta de nuevo.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex flex-col items-center justify-center max-w-[960px] w-full mx-auto mb-10 pt-20 px-4">
            <div className="flex flex-col md:flex-row gap-8 w-full">
                <div className="md:w-1/2">
                    <form onSubmit={handleSubmit} className="space-y-6 text-lg">
                        {successMessage && (
                            <div className="bg-yellow-100 border-l-4 border-yellow-500 text-yellow-700 p-4 mb-4">
                                <p >{successMessage}</p>
                            </div>
                        )}
                        {errorMessage && (
                            <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded">
                                <p className="text-red-700">{errorMessage}</p>
                            </div>
                        )}
                        
                        <FloatingLabelInput
                            label="Nombre de la fundación *"
                            name="nombreFundacion"
                            value={formData.nombreFundacion}
                            onChange={handleChange}
                            error={fieldErrors.nombreFundacion}
                        />
                        <FloatingLabelInput
                            label="Nombre del representante legal *"
                            name="nombre"
                            value={formData.nombre}
                            onChange={handleChange}
                            error={fieldErrors.nombre}
                        />
                        <FloatingLabelInput
                            name="documento"
                            label="NIT o cédula del representante legal *"
                            value={formData.documento}
                            onChange={handleChange}
                            error={fieldErrors.documento}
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

                        {/* Input de archivos */}
                        <div className="space-y-2">
                            <label className="block text-sm font-medium text-[#2B2A55]">
                                Documentos adjuntos *
                            </label>
                            <div className="flex items-center gap-2">
                                <input
                                    type="file"
                                    ref={fileInputRef}
                                    onChange={handleFileChange}
                                    className="hidden"
                                    multiple
                                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                                />
                                <button
                                    type="button"
                                    onClick={() => fileInputRef.current?.click()}
                                    className="px-4 py-2 bg-[#FFE68E] text-[#2B2A55] rounded-full hover:bg-[#2B2A55] hover:text-white transition cursor-pointer"
                                >
                                    Seleccionar archivos
                                </button>
                                <span className="text-sm text-gray-500">
                                    {formData.archivos.length} archivo(s) seleccionado(s)
                                </span>
                            </div>
                            {fieldErrors.archivos && (
                                <p className="text-sm text-red-500">{fieldErrors.archivos}</p>
                            )}

                            {/* Lista de archivos seleccionados */}
                            {formData.archivos.length > 0 && (
                                <div className="mt-3 space-y-2">
                                    {formData.archivos.map((file, index) => (
                                        <div
                                            key={index}
                                            className="flex items-center justify-between bg-gray-50 p-3 rounded-lg border border-gray-200"
                                        >
                                            <div className="flex items-center gap-2 flex-1 min-w-0">
                                                <svg
                                                    className="w-5 h-5 text-[#6AB9F7] flex-shrink-0"
                                                    fill="none"
                                                    stroke="currentColor"
                                                    viewBox="0 0 24 24"
                                                >
                                                    <path
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                        strokeWidth={2}
                                                        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                                                    />
                                                </svg>
                                                <span className="text-sm text-[#2B2A55] truncate">
                                                    {file.name}
                                                </span>
                                                <span className="text-xs text-gray-500 flex-shrink-0">
                                                    ({(file.size / 1024).toFixed(1)} KB)
                                                </span>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => removeFile(index)}
                                                className="ml-2 text-red-500 hover:text-red-700 flex-shrink-0 cursor-pointer"
                                                aria-label="Eliminar archivo"
                                            >
                                                <svg
                                                    className="w-5 h-5"
                                                    fill="none"
                                                    stroke="currentColor"
                                                    viewBox="0 0 24 24"
                                                >
                                                    <path
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                        strokeWidth={2}
                                                        d="M6 18L18 6M6 6l12 12"
                                                    />
                                                </svg>
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="flex justify-end mt-4">
                            <button
                                type="submit"
                                disabled={loading}
                                className={`text-xl w-40 py-3 px-6 rounded-full transition duration-300 ${
                                    loading
                                        ? 'bg-gray-400 text-white cursor-not-allowed'
                                        : 'bg-[#6AB9F7] text-[#2B2A55] hover:bg-[#2B2A55] hover:text-white cursor-pointer'
                                }`}
                            >
                                {loading ? 'Enviando...' : 'Enviar'}
                            </button>
                        </div>
                    </form>
                </div>

                {/* Columna derecha */}
                <div className="md:w-1/2 space-y-14">
                <div className="rounded-[25px] bg-[url('/yellowspots.svg')] bg-cover p-8 space-y-4 mx-auto">
                        <p className="text-2xl font-semibold text-[#2B2A55]">
                            ¿Qué archivos debo subir?
                        </p>
                        <p className="text-sm font-semibold text-[#2B2A55]">
                            Sube los documentos que acrediten la existencia legal de tu fundación, así como cualquier otro documento relevante que respalde tu solicitud de asociación.
                        </p>
                    </div>
                    <div className="rounded-[25px] bg-[url('/yellowspots.svg')] bg-cover p-8 space-y-4 mx-auto">
                        <p className="text-2xl font-semibold text-[#2B2A55]">
                            ¿Tienes problemas al cargar los archivos?
                        </p>
                        <p className="text-sm font-semibold text-[#DD944A]">Contáctanos:</p>
                        <p className="text-sm font-semibold text-[#2B2A55]">
                            asociaciones@hachiko.com.co
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AsociateForm;