'use client';

import { useState, useRef, useEffect } from 'react';
import { addDoc, updateDoc, doc, collection, serverTimestamp, getDoc } from 'firebase/firestore';
import { auth, db, storage } from '../../../lib/firebase/config';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import FloatingLabelInput from '../../components/LabelInput';
import LabelDateInput from '../../components/LabelDateInput';
import FloatingLabelSelect from '../../components/LabelSelect';
import RatingSelector from '../../components/RatingSelect';
import ImageCarousel from '@/app/components/ImageCarousel.jsx';

const DEFAULT_PHOTO = '/catframe.svg';

const GatoForm = ({ modo = 'crear', mascotaData = null, onSuccess }) => {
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
    responsable: {},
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
    { name: 'neuroticismo', label: 'Neuroticismo' },
    { name: 'extraversión', label: 'Extraversión' },
    { name: 'dominancia', label: 'Dominancia' },
    { name: 'impulsividad', label: 'Impulsividad' },
    { name: 'amabilidad', label: 'Amabilidad' },
  ];

  const camposCompatibilidad = [
    { name: 'ninos', label: 'Niños' },
    { name: 'adultos', label: 'Adultos' },
    { name: 'otrosGatos', label: 'Otros gatos' },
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
      const path = `gatos/${formData.nombre}_${Date.now()}_${i}.jpg`;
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
        imageUrls = await uploadImages();

        setFormData((prev) => ({
          ...prev,
          imagenes: imageUrls
        }));
      }

      const user = auth.currentUser;
      if (!user) {
        setError("Debes iniciar sesión para crear/editar una mascota.");
        return;
      }

      const perfilRef = doc(db, "usuarios", user.uid);
      const perfilSnap = await getDoc(perfilRef);
      if (!perfilSnap.exists()) {
        setError("No se encontró el perfil del responsable.");
        return;
      }
      const perfil = perfilSnap.data();

      const responsable = {
        tipo: perfil.rol === "fundacion" ? "fundacion" : "persona",
        uid: user.uid,
        ref: perfilRef,
        nombre: perfil.rol === "fundacion" ? (perfil.nombreFundacion || perfil.nombre) : perfil.nombre,
        telefono: perfil.celular || "",
        correo: perfil.correo || ""
      };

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
        responsable,
        fechaActualizacion: serverTimestamp(),
      };

      if (modo === 'editar' && mascotaData?.id) {
        await updateDoc(doc(db, 'mascotas', mascotaData.id), mascotaInfo);
      } else {
        const user = auth.currentUser;
        await addDoc(collection(db, 'mascotas'), {
          ...mascotaInfo,
          uidResponsable: user.uid,
          responsableRef: doc(db, 'usuarios', user.uid),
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
        <div className="md:w-1/2 space-y-6">
          <FloatingLabelInput
            label="Nombre"
            name="nombre"
            value={formData.nombre}
            onChange={handleChange}
            error={fieldErrors.nombre}
            disabled={modo === 'ver'}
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
              disabled={modo === 'ver'}
            />

            <input type="file" ref={fileInputRef} onChange={handleImageChange} className="hidden" multiple accept="image/*" />
            {modo !== 'ver' && (
              <button
                type="button"
                onClick={() => fileInputRef.current.click()}
                className="bg-[#6AB9F7] text-[#2B2A55] w-10 h-10 rounded-full flex items-center justify-center shadow-md hover:bg-[#2B2A55] hover:text-white transition mt-2"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                </svg>
              </button>
            )}
            {fieldErrors.imagenes && <p className="text-sm text-red-500 mt-1">{fieldErrors.imagenes}</p>}
          </div>


          <div className="border border-[#FFE68E] bg-[#FFE68E] border-[3px] rounded-lg p-6 space-y-6">
            <div>
              <p className="text-sm font-medium text-[#2B2A55] mb-2">Mi historia</p>
              <textarea
                name="historia"
                value={formData.historia}
                onChange={handleChange}
                maxLength={1500}
                className="w-full rounded-lg border border-[#FFE68E] resize-none text-sm text-[#2B2A55] focus:ring-2 focus:ring-[#2B2A55] hover:ring-2 hover:ring-[#2B2A55]"
                rows={8}
                placeholder="Hola, soy..."
                disabled={modo === 'ver'}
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
              disabled={modo === 'ver'}
              bgcolor={"#FFE68E"}
            />

            <FloatingLabelSelect
              label="Tamaño *"
              name="tamano"
              value={formData.tamano}
              onChange={handleChange}
              options={[
                { value: 'pequeño', label: 'Pequeño (<4 kg)' },
                { value: 'mediano', label: 'Mediano (4-7 kg)' },
                { value: 'grande', label: 'Grande (>5 kg)' },
                { value: 'extra grande', label: 'Extra grande (>11 kg)' },
              ]}
              error={fieldErrors.tamano}
              disabled={modo === 'ver'}
              bgcolor={"#FFE68E"}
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
              disabled={modo === 'ver'}
              bgcolor={"#FFE68E"}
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
              disabled={modo === 'ver'}
              bgcolor={"#FFE68E"}
            />

            <FloatingLabelInput
              label="Describe la condición médica"
              name="descripcionCondicion"
              value={formData.descripcionCondicion}
              onChange={handleChange}
              error={fieldErrors.descripcionCondicion}
              disabled={modo === 'ver'}
              bgcolor={"#FFE68E"}
            />
          </div>
        </div>
        {/* Columna derecha */}
        <div className="md:w-1/2 mt-10 md:mt-0 border border-[#FFE68E] border-[3px] rounded-lg p-6 space-y-6">
          {modo !== 'crear' && (
            <div className="mb-6">
              <p className="text-sm font-medium text-[#2B2A55] mb-2">Adopción Urgente</p>
            </div>
          )}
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
              disabled={modo === 'ver'}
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
              disabled={modo === 'ver'}
            />
          ))}
        </div>
      </div>
      {success && <p className="text-green-600 text-center mt-4">{success}</p>}
      {error && <p className="text-red-500 text-center mt-4">{error}</p>}
      {modo !== 'ver' && (
        <div className="flex justify-center mt-6">
          <button type="submit" className="bg-[#6AB9F7] text-[#2B2A55] py-3 w-full max-w-md rounded-full font-semibold hover:bg-[#2B2A55] hover:text-white transition">
            Guardar
          </button>
        </div>
      )}

    </form>
  );
};

export default GatoForm;
