'use client';

import { useState, useRef, useEffect } from 'react';
import { addDoc, updateDoc, doc, collection, serverTimestamp } from 'firebase/firestore';
import { db, storage } from '../../../lib/firebase/config';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import FloatingLabelInput from '../../components/LabelInput';
import LabelDateInput from '../../components/LabelDateInput';
import FloatingLabelSelect from '../../components/LabelSelect';
import RatingSelector from '../../components/RatingSelect';
import ImageCarousel from '@/app/components/ImageCarousel.jsx';

const DEFAULT_PHOTO = '/imagen.png';

const PerroForm = ({ modo = 'crear', mascotaData = null, onSuccess }) => {
  const fileInputRef = useRef();

  const [formData, setFormData] = useState({
    nombre: '',
    sexo: '',
    tamano: '',
    nacimiento: '',
    condicion: '',
    descripcionCondicion: '',
    personalidad: {},
    compatibilidad: {},
    historia: '',
    imagenes: [],
    archivos: []
  });

  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

 useEffect(() => {
  if (mascotaData) {
    setFormData((prev) => ({
      ...prev,
      ...mascotaData,
      nacimiento: mascotaData.nacimiento ? new Date(mascotaData.nacimiento) : '',
      imagenes: mascotaData.imagenes || [],
      archivos: [],
    }));
  }
}, [mascotaData]);

  const rasgosPersonalidad = [
    { name: 'reactividad', label: 'Reactivo' },
    { name: 'miedosidad', label: 'Miedoso' },
    { name: 'actividad', label: 'Activo' },
    { name: 'sociabilidad', label: 'Sociable' },
    { name: 'entrenabilidad', label: 'Entrenable' },
    { name: 'sumision', label: 'Sumiso' },
    { name: 'agresividad', label: 'Agresivo' },
  ];

  const camposCompatibilidad = [
    { name: 'ninos', label: 'Niños' },
    { name: 'adultos', label: 'Adultos' },
    { name: 'otrosPerros', label: 'Otros perros' },
    { name: 'otrosAnimales', label: 'Otros animales' },
  ];

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'historia' && value.length > 1500) return;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files);
    const previews = files.map((file) => URL.createObjectURL(file));
    setFormData((prev) => ({
      ...prev,
      imagenes: [...prev.imagenes, ...previews],
      archivos: [...prev.archivos, ...files]
    }));
  };

  const validarFormulario = () => {
    const errores = {};
    if (!formData.nombre) errores.nombre = 'El nombre es obligatorio';
    if (!formData.sexo) errores.sexo = 'El sexo es obligatorio';
    if (!formData.tamano) errores.tamano = 'El tamaño es obligatorio';
    if (!formData.nacimiento) errores.nacimiento = 'La fecha de nacimiento es obligatoria';
    if (!formData.condicion) errores.condicion = 'La condición médica es obligatoria';
    if (!formData.descripcionCondicion) errores.descripcionCondicion = 'La descripción es obligatoria';
    if (!formData.historia) errores.historia = 'La historia es obligatoria';
    if (modo === 'crear' && formData.archivos.length === 0 && formData.imagenes.length === 0)
      errores.imagenes = 'Debes subir al menos una imagen';

    rasgosPersonalidad.forEach(({ name }) => {
      if (!formData.personalidad[name]) errores[name] = 'Requerido';
    });
    camposCompatibilidad.forEach(({ name }) => {
      if (!formData.compatibilidad[name]) errores[name] = 'Requerido';
    });

    return errores;
  };

  const uploadImages = async () => {
    const urls = [];
    for (let i = 0; i < formData.archivos.length; i++) {
      const file = formData.archivos[i];
      const path = `mascotas/${formData.nombre}_${Date.now()}_${i}.jpg`;
      const storageRef = ref(storage, path);
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);
      urls.push(url);
    }
    return urls;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    const errores = validarFormulario();
    if (Object.keys(errores).length > 0) {
      setFieldErrors(errores);
      return;
    }

    try {
      let imageUrls = formData.imagenes || [];
      if (formData.archivos.length > 0) {
        const nuevas = await uploadImages();
        imageUrls = [...imageUrls.filter(url => url.startsWith('http')), ...nuevas];
      }

      const mascotaInfo = {
        nombre: formData.nombre,
        sexo: formData.sexo,
        tamano: formData.tamano,
        nacimiento: formData.nacimiento,
        condicion: formData.condicion,
        descripcionCondicion: formData.descripcionCondicion,
        historia: formData.historia,
        imagenes: imageUrls,
        personalidad: formData.personalidad,
        compatibilidad: formData.compatibilidad,
        fechaActualizacion: serverTimestamp(),
      };

      if (modo === 'editar' && mascotaData?.id) {
        await updateDoc(doc(db, 'mascotas', mascotaData.id), mascotaInfo);
      } else {
        await addDoc(collection(db, 'mascotas'), {
          ...mascotaInfo,
          fechaCreacion: serverTimestamp(),
        });
      }

      setSuccess('Datos guardados correctamente');
      if (onSuccess) onSuccess();
    } catch (err) {
      console.error(err);
      setError('Error al guardar los datos');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="items-center px-4 w-[70vw] mx-auto">
      <div className="flex flex-col md:flex-row gap-8 w-full pt-10">
        {/* Columna izquierda */}
        <div className="md:w-1/2 space-y-6">
          <FloatingLabelInput
            label="Nombre"
            name="nombre"
            value={formData.nombre}
            onChange={handleChange}
            error={fieldErrors.nombre}
          />

          <div>
            <ImageCarousel
              images={formData.imagenes.length > 0 ? formData.imagenes : [DEFAULT_PHOTO]}
              onDelete={(index) => {
                const nuevasImagenes = [...formData.imagenes];
                const nuevosArchivos = [...formData.archivos];
                nuevasImagenes.splice(index, 1);
                nuevosArchivos.splice(index, 1);
                setFormData((prev) => ({
                  ...prev,
                  imagenes: nuevasImagenes,
                  archivos: nuevosArchivos
                }));
              }}
            />

            <input type="file" ref={fileInputRef} onChange={handleImageChange} className="hidden" multiple accept="image/*" />
            <button
              type="button"
              onClick={() => fileInputRef.current.click()}
              className="bg-[#6AB9F7] text-[#2B2A55] w-10 h-10 rounded-full flex items-center justify-center shadow-md hover:bg-[#2B2A55] hover:text-white transition mt-2"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
              </svg>
            </button>
            {fieldErrors.imagenes && <p className="text-sm text-red-500 mt-1">{fieldErrors.imagenes}</p>}

          </div>

          <div className="border border-[#FFE68E] border-[3px] rounded-lg p-6 space-y-6">
            <div>
              <p className="text-sm font-medium text-[#2B2A55] mb-2">Mi historia</p>
              <textarea
                name="historia"
                value={formData.historia}
                onChange={handleChange}
                maxLength={1500}
                className="w-full rounded-lg border border-[#FFE68E] resize-none text-sm text-[#2B2A55] focus:ring-2 focus:ring-[#6AB9F7] hover:ring-2 hover:ring-[#6AB9F7]"
                rows={8}
                placeholder="Hola, soy..."
              ></textarea>
              <div className="text-xs text-right text-gray-500">{formData.historia.length}/1500</div>
              {fieldErrors.historia && <p className="text-sm text-red-500 mt-1">{fieldErrors.historia}</p>}

            </div>

            <FloatingLabelSelect
              label="Sexo *"
              name="sexo"
              value={formData.sexo}
              onChange={handleChange}
              options={[
                { value: 'macho', label: 'Macho' },
                { value: 'hembra', label: 'Hembra' },
              ]}
              error={fieldErrors.sexo}
            />

            <FloatingLabelSelect
              label="Tamaño"
              name="tamano"
              value={formData.tamano}
              onChange={handleChange}
              options={[
                { value: 'mini', label: 'Mini' },
                { value: 'pequeño', label: 'Pequeño' },
                { value: 'mediano', label: 'Mediano' },
                { value: 'grande', label: 'Grande' },
                { value: 'gigante', label: 'Gigante' },
              ]}
              error={fieldErrors.tamano}
            />

            <LabelDateInput
              type="date"
              name="nacimiento"
              label="Fecha de nacimiento *"
              value={formData.nacimiento}
              onChange={handleChange}
              error={fieldErrors.nacimiento}
              minAge={0}
              maxAge={29}
            />

            <FloatingLabelSelect
              label="Condición médica *"
              name="condicion"
              value={formData.condicion}
              onChange={handleChange}
              options={[
                { value: 'sano', label: 'Sano' },
                { value: 'en tratamiento', label: 'En tratamiento' },
                { value: 'condición permanente', label: 'Condición permanente' },
              ]}
              error={fieldErrors.condicion}
            />

            <FloatingLabelInput
              label="Describe la condición médica"
              name="descripcionCondicion"
              value={formData.descripcionCondicion}
              onChange={handleChange}
              error={fieldErrors.descripcionCondicion}
            />
          </div>

        </div>

        {/* Columna derecha */}
        <div className="md:w-1/2 mt-10 md:mt-0 border border-[#FFE68E] border-[3px] rounded-lg p-6 space-y-6">
          <p className="text-md font-medium text-[#2B2A55] mb-4">Personalidad</p>
          {rasgosPersonalidad.map(({ name, label }) => (
            <RatingSelector
              key={name}
              pregunta={label}
              name={name}
              value={formData.personalidad[name] || 0}
              onChange={(e) => setFormData((prev) => ({
                ...prev,
                personalidad: {
                  ...prev.personalidad,
                  [e.target.name]: parseInt(e.target.value),
                },
              }))}
            />
          ))}

          <p className="text-md font-medium text-[#2B2A55] mt-8 mb-4">Bueno con</p>
          {camposCompatibilidad.map(({ name, label }) => (
            <RatingSelector
              key={name}
              pregunta={label}
              name={name}
              value={formData.compatibilidad[name] || 0}
              onChange={(e) => setFormData((prev) => ({
                ...prev,
                compatibilidad: {
                  ...prev.compatibilidad,
                  [e.target.name]: parseInt(e.target.value),
                },
              }))}
            />
          ))}
        </div>
      </div>

      <div className="flex justify-center mt-6">
        <button type="submit" className="bg-[#6AB9F7] text-[#2B2A55] py-3 w-full max-w-md rounded-full font-semibold hover:bg-[#2B2A55] hover:text-white transition">
          Guardar
        </button>
      </div>
      {success && <p className="text-green-600 text-center mt-4">{success}</p>}
      {error && <p className="text-red-500 text-center mt-4">{error}</p>}
    </form>
  );
};

export default PerroForm;
