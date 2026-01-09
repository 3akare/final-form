import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import type { App } from 'firebase-admin/app';
import type { Firestore } from 'firebase-admin/firestore';

let app: App | undefined;
let db: Firestore | undefined;

export function getFirebaseApp(): App {
    if (app) return app;

    const existingApps = getApps();
    if (existingApps.length > 0) {
        app = existingApps[0];
        return app;
    }

    const projectId = process.env.FIREBASE_PROJECT_ID;
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
    const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');

    if (!projectId || !clientEmail || !privateKey) {
        throw new Error('Missing Firebase credentials in environment variables');
    }

    app = initializeApp({
        credential: cert({
            projectId,
            clientEmail,
            privateKey,
        }),
    });

    return app;
}

export function getDb(): Firestore {
    if (db) return db;

    getFirebaseApp();
    db = getFirestore();

    return db;
}

// Collection names
export const COLLECTIONS = {
    WEEKLY_RUNS: 'weekly_runs',
    PRODUCTS_SNAPSHOT: 'products_snapshot',
    ANALYSIS: 'analysis',
} as const;
