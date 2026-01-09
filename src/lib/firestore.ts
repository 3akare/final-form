import { getDb, COLLECTIONS } from './firebase';
import type { WeeklyRun, ProductSnapshot, Analysis } from '../types';

// Weekly Runs
export async function saveWeeklyRun(run: WeeklyRun): Promise<void> {
    const db = getDb();
    await db.collection(COLLECTIONS.WEEKLY_RUNS).doc(run.run_id).set(run);
}

export async function getLatestRun(): Promise<WeeklyRun | null> {
    const db = getDb();
    const snapshot = await db
        .collection(COLLECTIONS.WEEKLY_RUNS)
        .orderBy('run_date', 'desc')
        .limit(1)
        .get();

    if (snapshot.empty) return null;
    return snapshot.docs[0].data() as WeeklyRun;
}

export async function getRunHistory(limit = 10): Promise<WeeklyRun[]> {
    const db = getDb();
    const snapshot = await db
        .collection(COLLECTIONS.WEEKLY_RUNS)
        .orderBy('run_date', 'desc')
        .limit(limit)
        .get();

    return snapshot.docs.map(doc => doc.data() as WeeklyRun);
}

// Product Snapshots
export async function saveProductSnapshots(products: ProductSnapshot[]): Promise<void> {
    const db = getDb();
    const batch = db.batch();

    for (const product of products) {
        const ref = db.collection(COLLECTIONS.PRODUCTS_SNAPSHOT).doc(product.product_id);
        batch.set(ref, product);
    }

    await batch.commit();
}

export async function getProductsByIds(ids: string[]): Promise<ProductSnapshot[]> {
    if (ids.length === 0) return [];

    const db = getDb();
    const snapshot = await db
        .collection(COLLECTIONS.PRODUCTS_SNAPSHOT)
        .where('product_id', 'in', ids)
        .get();

    return snapshot.docs.map(doc => doc.data() as ProductSnapshot);
}

export async function getTopProductsForRun(runId: string): Promise<ProductSnapshot[]> {
    const db = getDb();
    const runDoc = await db.collection(COLLECTIONS.WEEKLY_RUNS).doc(runId).get();

    if (!runDoc.exists) return [];

    const run = runDoc.data() as WeeklyRun;
    return getProductsByIds(run.top_product_ids);
}

// Analysis
export async function saveAnalyses(analyses: Analysis[]): Promise<void> {
    const db = getDb();
    const batch = db.batch();

    for (const analysis of analyses) {
        const ref = db.collection(COLLECTIONS.ANALYSIS).doc(analysis.product_id);
        batch.set(ref, analysis);
    }

    await batch.commit();
}

export async function getAnalysesByProductIds(ids: string[]): Promise<Analysis[]> {
    if (ids.length === 0) return [];

    const db = getDb();
    const snapshot = await db
        .collection(COLLECTIONS.ANALYSIS)
        .where('product_id', 'in', ids)
        .get();

    return snapshot.docs.map(doc => doc.data() as Analysis);
}

// Dashboard data
export async function getDashboardData(): Promise<{
    last_run: WeeklyRun | null;
    top_products: ProductSnapshot[];
    analyses: Analysis[];
    history: WeeklyRun[];
}> {
    const lastRun = await getLatestRun();
    const history = await getRunHistory(10);

    if (!lastRun) {
        return {
            last_run: null,
            top_products: [],
            analyses: [],
            history: [],
        };
    }

    const topProducts = await getProductsByIds(lastRun.top_product_ids);
    const analyses = await getAnalysesByProductIds(lastRun.top_product_ids);

    return {
        last_run: lastRun,
        top_products: topProducts,
        analyses,
        history,
    };
}
