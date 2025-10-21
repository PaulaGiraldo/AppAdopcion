'use client';

import { useState, useRef, useEffect } from 'react';
import { addDoc, updateDoc, doc, collection, serverTimestamp, getDoc, Timestamp } from 'firebase/firestore';
import { auth, db, storage } from '../../../lib/firebase/config';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { ref as storageRef, deleteObject } from 'firebase/storage';
import FloatingLabelInput from '../../components/LabelInput';
import LabelDateInput from '../../components/LabelDateInput';
import FloatingLabelSelect from '../../components/LabelSelect';
import RatingSelector from '../../components/RatingSelect';
import ImageCarousel from '@/app/components/ImageCarousel.jsx';
import { computeUrgency } from '@/lib/urgencia';

const DEFAULT_PHOTO = '/catframe.svg';

const formatISODate = (v) => {
  if (!v) return '';
  const d = v.toDate ? v.toDate() : (v instanceof Date ? v : new Date(v));
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
};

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
  });

  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (mascotaData) {
      const imagenesExistentes = (mascotaData.imagenes || []).map((url) => ({
        id: crypto.randomUUID(),
        src: url,
        uploaded: true,
      }));
      setFormData((prev) => ({
        ...prev,
        ...mascotaData,
        nacimiento: mascotaData.nacimiento ? formatISODate(mascotaData.nacimiento) : '',
        imagenes: imagenesExistentes,
      }));
    }
  }, [mascotaData]);

  useEffect(() => {
    return () => {
      formData.imagenes.forEach((img) => {
        if (img.src?.startsWith('blob:')) URL.revokeObjectURL(img.src);
      });
    };
  }, [formData.imagenes]);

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
    const files = Array.from(e.target.files || []);
    const items = files.map((file) => ({
      id: crypto.randomUUID(),
      src: URL.createObjectURL(file),
      file,
      uploaded: false,
    }));
    setFormData((prev) => ({
      ...prev,
      imagenes: [...prev.imagenes, ...items],
    }));
    e.target.value = '';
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

    rasgosPersonalidad.forEach(({ name }) => {
      if (!formData.personalidad[name]) errores[name] = 'Requerido';
    });
    camposCompatibilidad.forEach(({ name }) => {
      if (!formData.compatibilidad[name]) errores[name] = 'Requerido';
    });

    return errores;
  };

  const uploadImages = async () => {
    const locales = formData.imagenes.filter((img) => img.file);
    const results = await Promise.all(
      locales.map(async (img, i) => {
        const path = `mascotas/${formData.nombre}_${Date.now()}_${i}.jpg`;
        const sref = ref(storage, path);
        await uploadBytes(sref, img.file);
        const url = await getDownloadURL(sref);
        return { ...img, src: url, file: undefined, uploaded: true };
      })
    );

    setFormData((prev) => ({
      ...prev,
      imagenes: [
        ...prev.imagenes.filter((i) => !i.file),
        ...results,
      ],
    }));

    return results.map((r) => r.src);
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
      let imageUrls = formData.imagenes.map((i) => i.src).filter(Boolean);
      if (formData.imagenes.some((i) => i.file)) {
        const nuevas = await uploadImages();
        imageUrls = [
          ...imageUrls.filter((url) => url.startsWith('http')),
          ...nuevas,
        ];
      }

      const user = auth.currentUser;
      if (!user) {
        setError('Debes iniciar sesión para crear/editar una mascota.');
        return;
      }

      const perfilRef = doc(db, 'usuarios', user.uid);
      const perfilSnap = await getDoc(perfilRef);
      if (!perfilSnap.exists()) {
        setError('No se encontró el perfil del responsable.');
        return;
      }
      const perfil = perfilSnap.data();

      const responsableDenorm = {
        tipo: perfil.rol === 'fundacion' ? 'fundacion' : 'persona',
        nombre: perfil.rol === 'fundacion' ? (perfil.nombreFundacion || perfil.nombre) : perfil.nombre,
        telefono: perfil.celular || '',
        correo: perfil.correo || '',
        zona: perfil.zona || ''
      };

      const nacimientoTS = formData.nacimiento
        ? Timestamp.fromDate(new Date(formData.nacimiento))
        : null;

      const responsableRef = perfilRef;

      const mascotaInfo = {
        nombre: formData.nombre,
        sexo: formData.sexo,
        tamano: formData.tamano,
        nacimiento: nacimientoTS,
        condicion: formData.condicion,
        descripcionCondicion: formData.descripcionCondicion,
        historia: formData.historia,
        imagenes: imageUrls,
        personalidad: formData.personalidad,
        compatibilidad: formData.compatibilidad,
        uidResponsable: user.uid,
        responsableRef,
        responsableDenorm,
        tipo: 'gato',
        estado: 'en adopcion',
        fechaCreacion: modo === 'editar' ? mascotaData?.fechaCreacion : new Date(),
        fechaActualizacion: new Date(),
      };

      const urgencia = computeUrgency(mascotaInfo);

      mascotaInfo.urgencia = urgencia;

      if (modo === 'editar' && mascotaData?.id) {
        await updateDoc(doc(db, 'mascotas', mascotaData.id), {
          ...mascotaInfo,
          fechaActualizacion: serverTimestamp(),
        });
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
    <form onSubmit={handleSubmit} className="items-center  px-2 sm:px-4 lg:px-6 w-full max-w-7xl mx-auto">
      <div className="flex flex-col lg:flex-row gap-4 sm:gap-6 lg:gap-8 w-full pt-6 sm:pt-8 lg:pt-10">
        {/* Columna izquierda */}
        <div className="w-full lg:w-1/2 space-y-4 sm:space-y-6">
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
              onDelete={async (index) => {
                const target = formData.imagenes?.[index];
                if (!target) return;

                if (target.src?.startsWith('blob:')) {
                  URL.revokeObjectURL(target.src);
                  setFormData((p) => ({
                    ...p,
                    imagenes: p.imagenes.filter((_, i) => i !== index),
                  }));
                  return;
                }

                try {
                  const r = storageRef(storage, target.src);
                  await deleteObject(r);
                } catch (e) {
                  console.warn('No se pudo borrar en Storage (se continúa de todos modos):', e?.code || e?.message || e);
                } finally {
                  setFormData((p) => ({
                    ...p,
                    imagenes: p.imagenes.filter((_, i) => i !== index),
                  }));
                }
              }}
              disabled={modo === 'ver'}
            />
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleImageChange}
              className="hidden"
              multiple
              accept="image/*"
            />
            {modo !== 'ver' && (
              <button
                type="button"
                onClick={() => fileInputRef.current.click()}
                className="bg-[#6AB9F7] text-[#2B2A55] w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center shadow-md hover:bg-[#2B2A55] hover:text-white transition mt-2 cursor-pointer"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                </svg>
              </button>
            )}
            {fieldErrors.imagenes && <p className="text-sm text-red-500 mt-1">{fieldErrors.imagenes}</p>}
          </div>

          <div className="border-2 border-[#FFE68E] rounded-lg p-3 sm:p-4 lg:p-6 space-y-4 sm:space-y-6">
            <div>
              <p className="text-sm sm:text-md font-medium text-[#2B2A55] mb-2">Mi historia</p>
              <textarea
                name="historia"
                value={formData.historia}
                onChange={handleChange}
                maxLength={1500}
                className="w-full rounded-lg border border-[#FFE68E] resize-none text-sm text-[#2B2A55] focus:ring-2 focus:ring-[#FFE68E] hover:ring-2 hover:ring-[#FFE68E] p-2 sm:p-3"
                rows={6}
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
            />

            <FloatingLabelSelect
              label="Tamaño"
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
            />

            <FloatingLabelInput
              label="Describe la condición médica"
              name="descripcionCondicion"
              value={formData.descripcionCondicion}
              onChange={handleChange}
              error={fieldErrors.descripcionCondicion}
              disabled={modo === 'ver'}
            />
          </div>
        </div>

        {/* Columna derecha */}
        <div className="w-full lg:w-1/2 mt-6 lg:mt-0 border border-[#FFE68E] border-2 sm:border-[3px] rounded-lg p-3 sm:p-4 lg:p-6 space-y-4 sm:space-y-6">
          {/* Bloque: Personalidad */}
          <section>
            <p className="text-base sm:text-lg font-medium text-[#2B2A55] mb-3 sm:mb-4">Personalidad</p>
            <div className="mt-2 border-l-2 sm:border-l-4 border-[#FFE68E] pl-3 sm:pl-4 lg:pl-6 bg-[#FFF8DC]/30 rounded-r-lg py-2 sm:py-3 space-y-3 sm:space-y-4">
              {rasgosPersonalidad.map(({ name, label }) => (
                <div key={name} className="space-y-1">
                  
                  <RatingSelector
                    pregunta={label}
                    name={name}
                    value={formData.personalidad[name] || 0}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        personalidad: {
                          ...prev.personalidad,
                          [e.target.name]: parseInt(e.target.value),
                        },
                      }))
                    }
                    disabled={modo === 'ver'}
                  />
                </div>
              ))}
            </div>
          </section>

          {/* Separador visual entre bloques */}
          <hr className="border-dashed border-[#FFE68E]" />

          {/* Bloque: Bueno con */}
          <section>
            <p className="text-base sm:text-lg font-medium text-[#2B2A55] mt-6 sm:mt-8 mb-3 sm:mb-4">Bueno con</p>
            <div className="mt-2 border-l-2 sm:border-l-4 border-[#FFE68E] pl-3 sm:pl-4 lg:pl-6 bg-[#FFF8DC]/30 rounded-r-lg py-2 sm:py-3 space-y-3 sm:space-y-4">
              {camposCompatibilidad.map(({ name, label }) => (
                <div key={name} className="space-y-1">
                  
                  <RatingSelector
                    pregunta={label}
                    name={name}
                    value={formData.compatibilidad[name] || 0}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        compatibilidad: {
                          ...prev.compatibilidad,
                          [e.target.name]: parseInt(e.target.value),
                        },
                      }))
                    }
                    disabled={modo === 'ver'}
                  />
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
      {success && <p className="text-green-600 text-center mt-4 text-sm sm:text-base">{success}</p>}
      {error && <p className="text-red-500 text-center mt-4 text-sm sm:text-base">{error}</p>}
      {modo !== 'ver' && (
        <div className="flex justify-center mt-4 sm:mt-6 pb-4 sm:pb-6">
          <button
            type="submit"
            className="bg-[#6AB9F7] text-[#2B2A55] py-2 sm:py-3 w-full max-w-sm sm:max-w-md rounded-full font-semibold hover:bg-[#2B2A55] hover:text-white transition cursor-pointer text-sm sm:text-base"
          >
            Guardar
          </button>
        </div>
      )}
    </form>
  );
};

export default GatoForm;
