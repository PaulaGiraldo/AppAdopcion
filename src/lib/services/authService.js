import {auth, createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail, signOut} from '../firebase/auth';
import { createUserDocument } from '../firebase/firestore';

export const AuthService = {
    
    async signUp(email, password, userData) {
        try {
            // 1. Crear usuario en Authentication
            const userCredential = await createUserWithEmailAndPassword(
                auth,
                email,
                password
            );

            // 2. Crear documento en Firestore
            await createUserDocument(userCredential.user.uid, {
                ...userData,
                email: email,
                estado: 'activo',
                rol: userData.rol || 'adoptante'
            });

            return userCredential.user;
        } catch (error) {
            throw new Error(error.message);
        }
    },

    
    async signIn(email, password) {
        try {
            const userCredential = await signInWithEmailAndPassword(
                auth,
                email,
                password
            );
            return userCredential.user;
        } catch (error) {
            throw new Error(error.message);
        }
    },

    
    async resetPassword(email) {
        try {
            await sendPasswordResetEmail(auth, email);
            return true;
        } catch (error) {
            throw new Error(error.message);
        }
    },

    
    async signOut() {
        try {
            await signOut(auth);
            return true;
        } catch (error) {
            throw new Error(error.message);
        }
    }
};