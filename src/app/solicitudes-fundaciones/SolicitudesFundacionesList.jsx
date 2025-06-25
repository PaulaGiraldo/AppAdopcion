'use client';

import { useEffect, useState } from 'react';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { db } from '../../lib/firebase/config';
import CardSolicitud from '../components/CardSolicitud';
import ModalSolicitud from './ModalSolicitud';

const DEFAULT_PHOTO = '/imagen.png';

const SolicitudesFundacionesList = () => {
    const [solicitudes, setSolicitudes] = useState([]);
    const [modalAbierto, setModalAbierto] = useState(false);
    const [fundacionSeleccionada, setFundacionSeleccionada] = useState(null);

    const abrirModal = (fundacion) => {
        setFundacionSeleccionada(fundacion);
        setModalAbierto(true);
    };

    const aceptarSolicitud = async (id) => {
        try {
            await updateDoc(doc(db, "fundaciones", id), {
                estado: 'aprobado',
                fechaAprobacion: serverTimestamp(),
            });
            setModalAbierto(false);
        } catch (error) {
            console.error("Error al aprobar solicitud:", error);
        }
    };

    const rechazarSolicitud = async (id) => {
        try {
            await updateDoc(doc(db, "fundaciones", id), {
                estado: 'rechazado',
                fechaAprobacion: serverTimestamp(),
            });
            setModalAbierto(false);
        } catch (error) {
            console.error("Error al rechazar solicitud:", error);
        }
    };


    useEffect(() => {
        const fetchSolicitudes = async () => {
            try {
                const q = query(
                    collection(db, 'fundaciones'),
                    where('estado', '==', 'pendiente'),
                    orderBy('fechaCreacion', 'desc')
                );

                const snapshot = await getDocs(q);
                const datos = snapshot.docs.map(doc => {
                    const data = doc.data();
                    return {
                        id: doc.id,
                        nombre: data.nombre || 'Sin nombre',
                        nombreFundacion: data.nombreFundacion || 'Sin nombre',
                        foto: data.foto || DEFAULT_PHOTO,
                        fecha: data.fechaCreacion?.toDate().toLocaleDateString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric' }) || 'Fecha desconocida',
                        documento: data.documento || 'Sin documento',
                        direccion: data.direccion || 'Sin dirección',
                        celular: data.celular || 'Sin teléfono',
                        correo: data.correo || 'Sin correo',
                    };
                });

                setSolicitudes(datos);
            } catch (err) {
                console.error('Error al obtener solicitudes:', err);
            }
        };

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
                {/*  {/*   */}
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
                {solicitudes.map((sol) => (
                    <CardSolicitud
                        key={sol.id}
                        nombreFundacion={sol.nombreFundacion}
                        fecha={sol.fecha}
                        fotoUrl={sol.foto}
                        fondo="#E9E7EC"
                        onVerMas={() => abrirModal(sol)}
                    />
                ))}  {/*  */   }  
                <p className="text-center text-white mt-4">
                    {solicitudes.length === 0 ? 'No hay solicitudes pendientes' : 'Has llegado al final de las solicitudes'}
                </p>
            </div>
            
            <ModalSolicitud
                isOpen={modalAbierto}
                onClose={() => setModalAbierto(false)}
                data={fundacionSeleccionada}
                onAceptar={() => aceptarSolicitud(fundacionSeleccionada.id)}
                onRechazar={() => rechazarSolicitud(fundacionSeleccionada.id)}
            />

        </div>

    );
};

export default SolicitudesFundacionesList;
