import { compartirPeticion } from '@/utils/compartirPeticion'
import { api } from './api'
import type {
    Order, OwnProduct, Paginated, Product, ProductCategory, ProductFacets, Store, StoreDashboard, StoreStats,
} from '@/types/marketplace'

// El backend envuelve todo en {success, data}. Aquí se devuelve ya desenvuelto,
// que es lo que consumen las vistas.
type Envelope<T> = { success: boolean; data: T; message?: string }

const unwrap = <T>(response: { data: Envelope<T> }): T => response.data.data

export interface ProductFilters {
    search?: string
    category?: string
    store_id?: number
    seller_id?: number
    universidad_id?: number
    min_price?: number
    max_price?: number
    /** Uno o varios estados separados por coma */
    condition?: string
    only_available?: boolean
    sort_by?: 'created_at' | 'price'
    sort_order?: 'asc' | 'desc'
    page?: number
}

const clean = (filters: ProductFilters) => Object.fromEntries(
    Object.entries(filters).filter(([, value]) => value !== undefined && value !== '' && value !== null)
)

export const marketplaceService = {
    // ---- Catálogo (público) ----
    async categories(): Promise<ProductCategory[]> {
        return unwrap(await api.get('/marketplace/categories'))
    },

    async products(filters: ProductFilters = {}): Promise<Paginated<Product>> {
        const params = clean(filters)
        return compartirPeticion(`productos:${JSON.stringify(params)}`, async () => unwrap(await api.get('/marketplace/products', { params })), 400)
    },

    async product(id: number): Promise<Product> {
        return unwrap(await api.get(`/marketplace/products/${id}`))
    },

    /** Cuántos hay por estado, categoría, campus y tramo de precio con los filtros puestos. */
    async facets(filters: ProductFilters = {}): Promise<ProductFacets> {
        return unwrap(await api.get('/marketplace/products/facets', { params: clean({ ...filters, page: undefined }) }))
    },

    async related(id: number): Promise<{ from_seller: Product[]; similar: Product[] }> {
        return unwrap(await api.get(`/marketplace/products/${id}/related`))
    },

    async store(slug: string, page = 1): Promise<{ store: Store; products: Paginated<Product>; stats?: StoreStats }> {
        return unwrap(await api.get(`/marketplace/stores/${slug}`, { params: { page } }))
    },

    // ---- Favoritos (en la cuenta) ----
    async favorites(page = 1): Promise<Paginated<Product>> {
        return unwrap(await api.get('/marketplace/my/favorites', { params: { page } }))
    },

    async favoriteIds(): Promise<number[]> {
        const ids = unwrap<unknown>(await api.get('/marketplace/my/favorites/ids'))
        return Array.isArray(ids) ? ids.map(Number).filter(Boolean) : []
    },

    async setFavorite(id: number, favorite: boolean): Promise<{ is_favorite: boolean; favorites_count: number }> {
        const url = `/marketplace/products/${id}/favorite`
        return unwrap(favorite ? await api.put(url) : await api.delete(url))
    },

    // ---- Publicar ----
    /** Sube una imagen ya optimizada a WebP y devuelve el filename que espera createProduct. */
    async uploadImage(blob: Blob): Promise<{ filename: string; url: string }> {
        const form = new FormData()
        form.append('file', blob, 'image.webp')
        return unwrap(await api.post('/marketplace/images', form, {
            headers: { 'Content-Type': 'multipart/form-data' },
        }))
    },

    async uploadImages(blobs: Blob[]): Promise<string[]> {
        const uploaded = await Promise.all(blobs.map(blob => this.uploadImage(blob)))
        return uploaded.map(image => image.filename)
    },

    async createProduct(payload: Record<string, unknown>): Promise<Product> {
        return unwrap(await api.post('/marketplace/products', payload))
    },

    async updateProduct(id: number, payload: Record<string, unknown>): Promise<Product> {
        return unwrap(await api.put(`/marketplace/products/${id}`, payload))
    },

    async deleteProduct(id: number): Promise<void> {
        await api.delete(`/marketplace/products/${id}`)
    },

    async myProducts(page = 1, status?: 'active' | 'paused'): Promise<Paginated<OwnProduct>> {
        return unwrap(await api.get('/marketplace/my/products', { params: { page, status } }))
    },

    // ---- Apartados ----
    async createOrders(payload: {
        uuid_cliente: string
        items: { product_id: number; quantity: number }[]
        meeting_point?: string | null
        meeting_at?: string | null
        note?: string | null
    }): Promise<Order[]> {
        return unwrap(await api.post('/marketplace/orders', payload))
    },

    async purchases(page = 1, status?: string): Promise<Paginated<Order>> {
        return unwrap(await api.get('/marketplace/my/orders', { params: { page, status } }))
    },

    async sales(page = 1, status?: string): Promise<Paginated<Order>> {
        return unwrap(await api.get('/marketplace/my/sales', { params: { page, status } }))
    },

    async order(id: number): Promise<Order> {
        return unwrap(await api.get(`/marketplace/orders/${id}`))
    },

    /** Punto y hora del encuentro: lo puede proponer cualquiera de las dos partes. */
    async updateMeeting(id: number, payload: { meeting_point?: string | null; meeting_at?: string | null }): Promise<Order> {
        return unwrap(await api.patch(`/marketplace/orders/${id}`, payload))
    },

    async deliverOrder(id: number): Promise<Order> {
        return unwrap(await api.post(`/marketplace/orders/${id}/deliver`))
    },

    async cancelOrder(id: number, reason?: string): Promise<Order> {
        return unwrap(await api.post(`/marketplace/orders/${id}/cancel`, { reason }))
    },

    // ---- Tienda ----
    async myStore(): Promise<Store | null> {
        return unwrap(await api.get('/marketplace/my/store'))
    },

    async dashboard(): Promise<StoreDashboard> {
        return unwrap(await api.get('/marketplace/my/dashboard'))
    },

    async createStore(payload: FormData | Record<string, unknown>): Promise<Store> {
        const isForm = payload instanceof FormData
        return unwrap(await api.post('/marketplace/store', payload,
            isForm ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined))
    },

    async updateStore(payload: FormData | Record<string, unknown>): Promise<Store> {
        // Laravel no parsea multipart en PUT: se usa method spoofing, igual que
        // hace AuthService.updateProfile con /user/edit.
        if (payload instanceof FormData) {
            payload.append('_method', 'PUT')
            return unwrap(await api.post('/marketplace/store', payload, {
                headers: { 'Content-Type': 'multipart/form-data' },
            }))
        }
        return unwrap(await api.put('/marketplace/store', payload))
    },
}

/** Mensaje legible a partir de un error de axios, para toasts. */
export function marketplaceError(error: any, fallback = 'Algo salió mal. Intentá de nuevo.'): string {
    const data = error?.response?.data
    if (data?.errors) {
        const first = Object.values(data.errors)[0]
        if (Array.isArray(first) && first.length) return String(first[0])
    }
    return data?.message || fallback
}

export default marketplaceService
