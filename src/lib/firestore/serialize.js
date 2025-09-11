import { Timestamp, DocumentReference, GeoPoint } from 'firebase/firestore';

/** Convierte objetos Firestore en datos serializables para RSC/props */
export function serializeFirestore(obj) {
  if (obj == null) return obj;

  if (typeof obj !== 'object') return obj;

  if (obj instanceof Timestamp) {
    return obj.toDate().toISOString();
  }

  if (obj instanceof DocumentReference) {
    return { id: obj.id, path: obj.path, collection: obj.parent?.path || null };
  }

  if (obj instanceof GeoPoint) {
    return { lat: obj.latitude, lng: obj.longitude };
  }

  if (Array.isArray(obj)) {
    return obj.map(serializeFirestore);
  }

  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (/ref$/i.test(k) && v instanceof DocumentReference) {
      out[`${k}Path`] = v.path;
      continue;
    }
    out[k] = serializeFirestore(v);
  }
  return out;
}