'use client';

import { useState, useRef, useEffect } from 'react';
import { addDoc, updateDoc, doc, collection, serverTimestamp, getDoc, Timestamp } from 'firebase/firestore';
import { auth, db, storage } from '../../../lib/firebase/config';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { ref as storageRef, deleteObject } from 'firebase/storage';
import { useRouter } from 'next/navigation';  
import FloatingLabelInput from '../../components/LabelInput';
import LabelDateInput from '../../components/LabelDateInput';
import FloatingLabelSelect from '../../components/LabelSelect';
import RatingSelector from '../../components/RatingSelect';
import ImageCarousel from '@/app/components/ImageCarousel.jsx';
import { computeUrgency } from '@/lib/urgencia';

const DEFAULT_PHOTO = '/dogframe.svg';

const formatISODate = (v) => {
  if (!v) return '';
  const d = v.toDate ? v.toDate() : (v instanceof Date ? v : new Date(v));
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
};

const PerroForm = ({ modo = 'crear', mascotaData = null, onSuccess }) => {

  const router = useRouter();
  const [isOwner, setIsOwner] = useState(false);

  useEffect(() => {
    const unsub = auth.onAuthStateChanged((u) => {
      if (!u || !mascotaData?.uidResponsable) {
        setIsOwner(false);
        return;
      }
      setIsOwner(u.uid === mascotaData.uidResponsable);
    });

    return () => unsub();
  }, [mascotaData?.uidResponsable]);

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
      formData.imagenes.forEach(img => {
        if (img.src?.startsWith('blob:')) URL.revokeObjectURL(img.src);
      });
    };
  }, [formData.imagenes]);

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
    
    // Limpiar error del campo cuando el usuario empieza a escribir
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
  };

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files);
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
    
    // Limpiar error de imágenes al agregar una
    if (fieldErrors.imagenes) {
      setFieldErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors.imagenes;
        return newErrors;
      });
    }
    
    e.target.value = '';
  };

  const validarFormulario = () => {
    const errores = {};
    
    // Validar campos básicos
    if (!formData.nombre.trim()) errores.nombre = 'El nombre es obligatorio';
    if (!formData.sexo) errores.sexo = 'El sexo es obligatorio';
    if (!formData.tamano) errores.tamano = 'El tamaño es obligatorio';
    if (!formData.nacimiento) errores.nacimiento = 'La fecha de nacimiento es obligatoria';
    if (!formData.condicion) errores.condicion = 'La condición médica es obligatoria';
    if (!formData.descripcionCondicion.trim()) errores.descripcionCondicion = 'La descripción de la condición es obligatoria';
    if (!formData.historia.trim()) errores.historia = 'La historia es obligatoria';
    
    // Validar que haya al menos una imagen
    if (!formData.imagenes || formData.imagenes.length === 0) {
      errores.imagenes = 'Debes agregar al menos una foto';
    }
    
    // Validar rasgos de personalidad
    rasgosPersonalidad.forEach(({ name }) => {
      if (!formData.personalidad[name]) {
        errores[`personalidad_${name}`] = 'Requerido';
      }
    });
    
    // Validar compatibilidad
    camposCompatibilidad.forEach(({ name }) => {
      if (!formData.compatibilidad[name]) {
        errores[`compatibilidad_${name}`] = 'Requerido';
      }
    });

    return errores;
  };

  const uploadImages = async () => {
    const locales = formData.imagenes.filter((img) => img.file);
    const results = await Promise.all(
      locales.map(async (img, i) => {
        const path = `mascotas/${formData.nombre}_${Date.now()}_${i}.jpg`;
        const storageRef = ref(storage, path);
        await uploadBytes(storageRef, img.file);
        const url = await getDownloadURL(storageRef);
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
      setError('Por favor, completa todos los campos obligatorios');
      
      // Scroll al primer error
      const primerError = Object.keys(errores)[0];
      const elemento = document.querySelector(`[name="${primerError}"]`) || 
                      document.querySelector(`[data-error="${primerError}"]`);
      if (elemento) {
        elemento.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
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
        tipo: 'perro',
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

  const handleDeleteImage = async (index) => {
    const target = formData.imagenes?.[index];
    if (!target) return;

    if (target.src?.startsWith('blob:')) {
      URL.revokeObjectURL(target.src);
      setFormData(p => ({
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
      setFormData(p => ({
        ...p,
        imagenes: p.imagenes.filter((_, i) => i !== index),
      }));
    }
  };

  return (
    <form 
      onSubmit={handleSubmit} 
      className="items-center px-2 sm:px-4 lg:px-6 w-full max-w-7xl mx-auto" 
      data-testid="perro-form"
      aria-label="Formulario de registro de perro"
    >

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

          <div 
            data-error="imagenes" 
            data-testid="imagen-container"
            role="region"
            aria-label="Sección de imágenes"
          >
            <ImageCarousel
              images={formData.imagenes.length > 0 ? formData.imagenes : [DEFAULT_PHOTO]}
              onDelete={handleDeleteImage}
              disabled={modo === 'ver'}
            />
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleImageChange} 
              className="hidden" 
              multiple 
              accept="image/*"
              data-testid="file-input"
              aria-label="Selector de imágenes"
            />
            {modo !== 'ver' && (
              <button
                type="button"
                onClick={() => fileInputRef.current.click()}
                className="bg-[#6AB9F7] text-[#2B2A55] w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center shadow-md hover:bg-[#2B2A55] hover:text-white transition mt-2 cursor-pointer"
                data-testid="upload-image-button"
                aria-label="Subir imagen"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 sm:h-5 sm:w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                </svg>
              </button>
            )}
            {fieldErrors.imagenes && (
              <p 
                className="text-sm text-red-500 mt-1" 
                data-testid="error-imagenes"
                role="alert"
                aria-live="polite"
              >
                {fieldErrors.imagenes}
              </p>
            )}
          </div>

          <div className="border-2 border-[#FFE68E] rounded-lg p-3 sm:p-4 lg:p-6 space-y-4 sm:space-y-6">
            <div 
              data-error="historia" 
              data-testid="historia-container"
              role="region"
              aria-labelledby="historia-heading"
            >
              <p id="historia-heading" className="text-sm sm:text-md font-medium text-[#2B2A55] mb-2">Mi historia</p>
              <textarea
                name="historia"
                value={formData.historia}
                onChange={handleChange}
                maxLength={1500}
                className={`w-full rounded-lg border ${fieldErrors.historia ? 'border-red-500' : 'border-[#FFE68E]'} resize-none text-sm text-[#2B2A55] focus:ring-2 focus:ring-[#FFE68E] hover:ring-2 hover:ring-[#FFE68E] p-2 sm:p-3`}
                rows={6}
                placeholder="Hola, soy..."
                disabled={modo === 'ver'}
                data-testid="historia-textarea"
                aria-label="Campo de texto para la historia del perro"
                aria-describedby="historia-counter"
                aria-invalid={!!fieldErrors.historia}
              ></textarea>
              <div className="flex justify-between items-center">
                <div>
                  {fieldErrors.historia && (
                    <p 
                      className="text-sm text-red-500 mt-1" 
                      data-testid="error-historia"
                      role="alert"
                      aria-live="polite"
                    >
                      {fieldErrors.historia}
                    </p>
                  )}
                </div>
                <div 
                  id="historia-counter"
                  className="text-xs text-right text-gray-500" 
                  data-testid="historia-counter"
                  aria-live="polite"
                >
                  {formData.historia.length}/1500
                </div>
              </div>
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
                { value: 'mini', label: 'Mini' },
                { value: 'pequeño', label: 'Pequeño' },
                { value: 'mediano', label: 'Mediano' },
                { value: 'grande', label: 'Grande' },
                { value: 'gigante', label: 'Gigante' },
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
          <section aria-labelledby="personalidad-heading">
            <h2 id="personalidad-heading" className="text-base sm:text-lg font-medium text-[#2B2A55] mb-3 sm:mb-4">Personalidad</h2>
            <div className="mt-2 border-l-2 sm:border-l-4 border-[#FFE68E] pl-3 sm:pl-4 lg:pl-6 bg-[#FFF8DC]/30 rounded-r-lg py-2 sm:py-3 space-y-3 sm:space-y-4">
              {rasgosPersonalidad.map(({ name, label }) => (
                <div 
                  key={name} 
                  className="space-y-1" 
                  data-error={`personalidad_${name}`} 
                  data-testid={`personalidad-${name}`}
                  role="group"
                  aria-labelledby={`personalidad-${name}-label`}
                >
                  <RatingSelector
                    pregunta={label}
                    name={name}
                    value={formData.personalidad[name] || 0}
                    onChange={(e) => {
                      setFormData((prev) => ({
                        ...prev,
                        personalidad: {
                          ...prev.personalidad,
                          [e.target.name]: parseInt(e.target.value),
                        },
                      }));
                      // Limpiar error cuando se selecciona un valor
                      if (fieldErrors[`personalidad_${name}`]) {
                        setFieldErrors((prev) => {
                          const newErrors = { ...prev };
                          delete newErrors[`personalidad_${name}`];
                          return newErrors;
                        });
                      }
                    }}
                    disabled={modo === 'ver'}
                  />
                  {fieldErrors[`personalidad_${name}`] && (
                    <p 
                      className="text-xs text-red-500 ml-2" 
                      data-testid={`error-personalidad-${name}`}
                      role="alert"
                      aria-live="polite"
                    >
                      {fieldErrors[`personalidad_${name}`]}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>

          <hr className="border-dashed border-[#FFE68E]" />

          {/* Bloque: Bueno con */}
          <section aria-labelledby="compatibilidad-heading">
            <h2 id="compatibilidad-heading" className="text-base sm:text-lg font-medium text-[#2B2A55] mt-6 sm:mt-8 mb-3 sm:mb-4">Bueno con</h2>
            <div className="mt-2 border-l-2 sm:border-l-4 border-[#FFE68E] pl-3 sm:pl-4 lg:pl-6 bg-[#FFF8DC]/30 rounded-r-lg py-2 sm:py-3 space-y-3 sm:space-y-4">
              {camposCompatibilidad.map(({ name, label }) => (
                <div 
                  key={name} 
                  className="space-y-1" 
                  data-error={`compatibilidad_${name}`} 
                  data-testid={`compatibilidad-${name}`}
                  role="group"
                  aria-labelledby={`compatibilidad-${name}-label`}
                >
                  <RatingSelector
                    pregunta={label}
                    name={name}
                    value={formData.compatibilidad[name] || 0}
                    onChange={(e) => {
                      setFormData((prev) => ({
                        ...prev,
                        compatibilidad: {
                          ...prev.compatibilidad,
                          [e.target.name]: parseInt(e.target.value),
                        },
                      }));
                      // Limpiar error cuando se selecciona un valor
                      if (fieldErrors[`compatibilidad_${name}`]) {
                        setFieldErrors((prev) => {
                          const newErrors = { ...prev };
                          delete newErrors[`compatibilidad_${name}`];
                          return newErrors;
                        });
                      }
                    }}
                    disabled={modo === 'ver'}
                  />
                  {fieldErrors[`compatibilidad_${name}`] && (
                    <p 
                      className="text-xs text-red-500 ml-2" 
                      data-testid={`error-compatibilidad-${name}`}
                      role="alert"
                      aria-live="polite"
                    >
                      {fieldErrors[`compatibilidad_${name}`]}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      {success && (
        <p 
          className="text-green-600 text-center mt-4 text-sm sm:text-base" 
          data-testid="success-message"
          role="status"
          aria-live="polite"
        >
          {success}
        </p>
      )}
      {error && (
        <p 
          className="text-red-500 text-center mt-4 text-sm sm:text-base" 
          data-testid="error-message"
          role="alert"
          aria-live="assertive"
        >
          {error}
        </p>
      )}

      <div className="flex justify-center mt-4 sm:mt-6 pb-4 sm:pb-6">
        {modo === 'ver' && isOwner && (
          <><button
            type="button"
            onClick={() => router.push(`/perro/${mascotaData.id}/editar`)}
            className="bg-[#FFE68E] text-[#2B2A55] py-2 sm:py-3 w-full max-w-sm sm:max-w-md rounded-full font-semibold hover:bg-[#f7d86a] transition cursor-pointer mr-3"
            data-testid="edit-button"
            aria-label="Editar información del perro"
          >
            Editar
          </button>
          
          <button
            type="button"
            onClick={() => router.push(`/mascotas/${mascotaData.id}/adoptante`)}
            className="bg-[#FFE68E] text-[#2B2A55] py-2 sm:py-3 w-full max-w-sm sm:max-w-md rounded-full font-semibold hover:bg-[#f7d86a] transition cursor-pointer"
            data-testid="edit-button"
            aria-label="Ver adoptante del perro"
          >
              Ver adoptante
            </button></>
        )}

        {modo === 'ver' && !isOwner && (
          <button
            type="button"
            onClick={() => router.push(`/perros/${mascotaData.id}/responsable`)}
            className="bg-[#FFE68E] text-[#2B2A55] py-2 sm:py-3 w-full max-w-sm sm:max-w-md rounded-full font-semibold hover:bg-[#f7d86a] transition cursor-pointer"
            data-testid="responsable-button"
            aria-label="Ver responsable del perro"
          >
            Información
          </button>
        )}

        {modo !== 'ver' && (
          <button
            type="submit"
            className="bg-[#6AB9F7] text-[#2B2A55] py-2 sm:py-3 w-full max-w-sm sm:max-w-md rounded-full font-semibold hover:bg-[#2B2A55] hover:text-white transition cursor-pointer"
            data-testid="submit-button"
            aria-label="Guardar información del perro"
          >
            Guardar
          </button>
        )}
      </div>
    </form>
  );
};

export default PerroForm;
