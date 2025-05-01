import { getFirestore, doc, setDoc, getDoc } from "firebase/firestore";
import { app } from "./config";

const db = getFirestore(app);

export const createUserDocument = async (userId, userData) => {
    try {
        const userDoc = {
            ...userData,
            id: userId,  
            fechaCreacion: new Date(),
            fechaActualizacion: new Date()
        };

        await setDoc(doc(db, "usuarios", userId), userDoc);
        return userDoc;  
    } catch (error) {
        console.error("Error detallado:", error);
        throw new Error("No se pudo crear el usuario: " + error.message);
    }
};

export const getUserDocument = async (userId) => {
    try {
        const docRef = doc(db, "usuarios", userId);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
            return { id: docSnap.id, ...docSnap.data() };
        } else {
            throw new Error("Usuario no encontrado");
        }
    } catch (error) {
        throw new Error("Error al obtener usuario");
    }
};