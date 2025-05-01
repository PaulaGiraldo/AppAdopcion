import { useRouter } from 'next/router';
import { useAuth } from '../hooks/useAuth';

export function withAuth(Component) {
  return function ProtectedRoute(props) {
    const { currentUser, loading } = useAuth();
    const router = useRouter();

    if (loading) {
      return <div>Cargando...</div>;
    }

    if (!currentUser) {
      router.push('/login');
      return null;
    }

    return <Component {...props} />;
  };
}