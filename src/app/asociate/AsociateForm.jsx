'use client'

import { useState, useRef } from 'react';
import FloatingLabelInput from '../components/LabelInput';

const AsociateForm = () => {
    const [fieldErrors, setFieldErrors] = useState({});
    const [loading, setLoading] = useState(false);
    const [successMessage, setSuccessMessage] = useState('');
    const [errorMessage, setErrorMessage] = useState('');

    const validarFormulario = () => {
        const errores = {};
        if (!formData.nombre) errores.nombre = 'Nombre es obligatorio';
        if (!formData.documento) errores.documento = 'Documento es obligatorio';
        if (!formData.correo.includes('@')) errores.correo = 'Correo inválido';
        if (!formData.celular) errores.celular = 'Celular es obligatorio';

        return errores;
    };
    const [formData, setFormData] = useState({
        nombre: '',
        documento: '',
        correo: '',
        celular: '',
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


        } catch (error) {
            setErrorMessage('Hubo un error al enviar la solicitud.');
        } finally {
            setLoading(false);
        }
    };


    return (

        <div className="flex flex-col items-center justify-center max-w-[960px] w-full mx-auto mb-10 pt-20 px-4">
            <div className="flex flex-col md:flex-row gap-8 w-full">
                <div className="md:w-1/2">
                    <form onSubmit={handleSubmit} className="space-y-6 text-lg" >
                        {successMessage && <p className="text-green-600">{successMessage}</p>}
                        {errorMessage && <p className="text-red-500">{errorMessage}</p>}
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

                        <div className="flex justify-end mt-4">
                            <button
                                type="submit"
                                disabled={loading}
                                className={`text-xl w-40 py-3 px-6 rounded-full transition duration-300 ${loading
                                    ? 'bg-gray-400 text-white cursor-not-allowed'
                                    : 'bg-[#6AB9F7] text-[#2B2A55] hover:bg-[#2B2A55] hover:text-white'
                                    }`}
                            >
                                {loading ? 'Cargando...' : 'Enviar'}
                            </button>

                        </div>
                    </form>
                </div >

                {/* Columna derecha - Formulario */}
                <div className="md:w-1/2 space-y-14">
                    <div className=" rounded-[25px] bg-[url('/yellowspots.svg')] bg-cover p-8 space-y-4  mx-auto">
                        <p className="text-2xl font-semibold text-[#2B2A55]">¿No te funciona el formulario?</p>
                        <div className="flex items-center gap-4">
                            <p className="text-sm font-semibold text-[#2B2A55]">Prueba otra opción:</p>
                            <button
                                className={`text-sm py-3 px-6 rounded-full transition duration-300 ${loading
                                    ? 'bg-gray-400 text-white cursor-not-allowed'
                                    : 'bg-[#6AB9F7] text-[#2B2A55] hover:bg-[#2B2A55] hover:text-white'
                                    }`}
                            >
                                Formulario de asociación
                            </button>
                        </div>
                    </div>
                    <div className=" rounded-[25px] bg-[url('/yellowspots.svg')] bg-cover p-8 space-y-4  mx-auto">
                        <p className="text-2xl font-semibold text-[#2B2A55]">¿No sabes cómo cargar los documentos?</p>
                        <p className="text-sm font-semibold text-[#DD944A]">Contáctanos:</p>
                        <p className="text-sm font-semibold text-[#2B2A55]">asociaciones@hachiko.com.co</p>
                    </div>
                </div >

            </div >
        </div>
    );
};

export default AsociateForm;