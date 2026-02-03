'use client';

import { useEffect, useState } from 'react';
import { collection, query, where, getDocs, orderBy, updateDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { db, auth } from '@/lib/firebase/config';
import CardSolicitud from '@/app/components/CardSolicitud';
import ModalSolicitud from './ModalSolicitud';

const DEFAULT_PHOTO = '/imagen.png';

const SolicitudesFundacionesList = () => {
    const [solicitudes, setSolicitudes] = useState([]);
    const [modalAbierto, setModalAbierto] = useState(false);
    const [fundacionSeleccionada, setFundacionSeleccionada] = useState(null);
    const [loading, setLoading] = useState(false);

    const abrirModal = (fundacion) => {
        console.log('Fundación seleccionada:', fundacion);
        setFundacionSeleccionada(fundacion);
        setModalAbierto(true);
    };

    const generarPasswordTemporal = () => {
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
        let password = '';
        for (let i = 0; i < 10; i++) {
            password += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return password;
    };

    const enviarCorreoAceptacion = async (email, nombreFundacion, passwordTemporal) => {
        try {
            const response = await fetch('/api/enviar-aceptacion-fundacion', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    email,
                    nombreFundacion,
                    passwordTemporal,
                }),
            });

            if (!response.ok) {
                throw new Error('Error al enviar el correo');
            }

            return true;
        } catch (error) {
            console.error('Error al enviar correo:', error);
            throw error;
        }
    };

    const aceptarSolicitud = async (id) => {
        if (loading) return;
        setLoading(true);

        try {
            const fundacion = solicitudes.find(s => s.id === id);
            if (!fundacion) {
                throw new Error('Fundación no encontrada');
            }

            // Generar password temporal
            const passwordTemporal = generarPasswordTemporal();

            // Crear usuario en Firebase Auth
            const userCredential = await createUserWithEmailAndPassword(
                auth,
                fundacion.correo,
                passwordTemporal
            );

            const uid = userCredential.user.uid;

            // Crear documento en colección usuarios
            await setDoc(doc(db, 'usuarios', uid), {
                nombre: fundacion.nombre,
                nombreFundacion: fundacion.nombreFundacion,
                correo: fundacion.correo,
                celular: fundacion.celular,
                cedula: fundacion.documento,
                direccion: fundacion.direccion || '',
                foto: fundacion.foto || DEFAULT_PHOTO,
                rol: 'fundacion',
                estado: 'activo',
                perfilCompleto: true,
                fechaCreacion: serverTimestamp(),
                fechaActualizacion: serverTimestamp(),
            });

            // Actualizar estado de la solicitud en fundaciones
            await updateDoc(doc(db, 'fundaciones', id), {
                estado: 'aprobado',
                fechaAprobacion: serverTimestamp(),
                uid: uid,
            });

            // Enviar correo con credenciales
            await enviarCorreoAceptacion(
                fundacion.correo,
                fundacion.nombreFundacion,
                passwordTemporal
            );

            // Cerrar la sesión del nuevo usuario para que no afecte al admin
            await signOut(auth);

            alert('Solicitud aceptada correctamente. Se ha enviado un correo con las credenciales de acceso.');
            setModalAbierto(false);
            
            // Recargar la página para restaurar la sesión del admin
            window.location.reload();
        } catch (error) {
            console.error('Error al aceptar solicitud:', error);
            
            if (error.code === 'auth/email-already-in-use') {
                alert('Este correo ya está registrado en el sistema.');
            } else {
                alert('Error al aceptar la solicitud: ' + error.message);
            }
        } finally {
            setLoading(false);
        }
    };

    const rechazarSolicitud = async (id) => {
        if (loading) return;
        setLoading(true);

        try {
            await updateDoc(doc(db, 'fundaciones', id), {
                estado: 'rechazado',
                fechaRechazo: serverTimestamp(),
            });
            
            alert('Solicitud rechazada correctamente.');
            setModalAbierto(false);
            fetchSolicitudes();
        } catch (error) {
            console.error('Error al rechazar solicitud:', error);
            alert('Error al rechazar la solicitud: ' + error.message);
        } finally {
            setLoading(false);
        }
    };

    const fetchSolicitudes = async () => {
        try {
            const q = query(
                collection(db, 'fundaciones'),
                where('estado', '==', 'pendiente'),
                orderBy('fechaCreacion', 'desc')
            );

            const snapshot = await getDocs(q);
            const datos = snapshot.docs.map(docSnapshot => {
                const data = docSnapshot.data();
                return {
                    id: docSnapshot.id,
                    nombre: data.nombre || 'Sin nombre',
                    nombreFundacion: data.nombreFundacion || 'Sin nombre',
                    foto: data.foto || DEFAULT_PHOTO,
                    fecha: data.fechaCreacion?.toDate().toLocaleDateString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric' }) || 'Fecha desconocida',
                    documento: data.documento || 'Sin documento',
                    direccion: data.direccion || 'Sin dirección',
                    celular: data.celular || 'Sin teléfono',
                    correo: data.correo || 'Sin correo',
                    archivos: Array.isArray(data.archivos) ? data.archivos : [],
                    estado: data.estado || 'pendiente',
                    fechaCreacion: data.fechaCreacion,
                };
            });

            setSolicitudes(datos);
        } catch (err) {
            console.error('Error al obtener solicitudes:', err);
        }
    };

    useEffect(() => {
        fetchSolicitudes();
    }, []);

    return (
        <div className="min-h-screen relative overflow-x-hidden px-4">
            <div className="rounded-[28px] w-[200vh] max-w-[960px] bg-[url('/bluespots.svg')] bg-cover p-8 space-y-4 mx-auto h-[70vh] min-h-[400px] overflow-y-auto scrollbar">
                {solicitudes.map((sol) => (
                    <CardSolicitud
                        key={sol.id}
                        nombreFundacion={sol.nombreFundacion}
                        fecha={sol.fecha}
                        fotoUrl={sol.foto}
                        fondo="#E9E7EC"
                        onVerMas={() => abrirModal(sol)}
                    />
                ))}
                <p className="text-center text-white mt-4">
                    {solicitudes.length === 0 ? 'No hay solicitudes pendientes' : 'Has llegado al final de las solicitudes'}
                </p>
            </div>
            
            <ModalSolicitud
                isOpen={modalAbierto}
                onClose={() => setModalAbierto(false)}
                data={fundacionSeleccionada}
                onAceptar={() => aceptarSolicitud(fundacionSeleccionada?.id)}
                onRechazar={() => rechazarSolicitud(fundacionSeleccionada?.id)}
                loading={loading}
            />
        </div>
    );
};

export default SolicitudesFundacionesList;
