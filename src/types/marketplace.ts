// Espejo del backend (snake_case), igual que src/types/study.ts.

export interface ProductCategory {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    icon: string | null;
    sort_order: number;
    is_active: boolean;
}

export interface ProductImage {
    id: number;
    filename: string;
    position: number;
    url: string;
}

/** Foto en el formulario de publicar: nueva (blob WebP) o ya publicada (filename del backend). */
export interface PhotoItem {
    id: string;
    preview: string;
    blob?: Blob;
    filename?: string;
}

export interface MarketplaceUser {
    id: number;
    name: string;
    username: string;
    imagen?: string | null;
    imagen_url?: string | null;
    /** Avatar 2D o recorte de la foto (ver components/lau/Retrato.vue). */
    retrato?: Record<string, unknown> | null;
    rincon?: { tapa?: string } | null;
    universidad?: { id: number; nombre: string; siglas: string | null } | null;
}

export interface StoreSummary {
    id: number;
    name: string;
    slug: string;
    logo: string | null;
    logo_url?: string | null;
    /** Verificado por LaU (revisión legal aprobada). */
    is_verified?: boolean;
    /** Verificado y con PayPal habilitado: se puede pagar en línea. */
    accepts_paypal?: boolean;
}

export type VerificationStatus = 'none' | 'submitted' | 'approved' | 'rejected' | 'suspended';
export type PayPalConnection = 'not_connected' | 'pending' | 'enabled';

export interface StoreVerification {
    id: number;
    legal_name: string;
    business_type: 'persona_natural' | 'sociedad';
    nit: string;
    nrc: string | null;
    legal_representative: string;
    contact_email: string;
    contact_phone: string;
    address: string;
    website: string | null;
    offer_description: string;
    document_original_name: string | null;
    has_document: boolean;
    /** País del negocio (ISO alfa-2). En El Salvador se valida NIT/NRC. */
    country?: string;
    country_label?: string;
    /** Documentos legales (sin rutas): cuáles ya se enviaron. */
    documents?: VerificationDocument[];
    status: Exclude<VerificationStatus, 'none'>;
    status_label: string;
    submitted_at: string | null;
    reviewed_at: string | null;
    review_notes: string | null;
}

export type VerificationDocumentKind = 'document' | 'registration_document' | 'id_document';

export interface VerificationDocument {
    kind: VerificationDocumentKind;
    label: string;
    sent: boolean;
    name: string | null;
}

export interface PaymentGatewayRequest {
    id: number;
    gateway: 'paypal' | 'otra';
    gateway_name: string | null;
    label: string;
    status: 'requested' | 'approved' | 'rejected';
    status_label: string;
    note: string | null;
    requested_at: string | null;
    review_notes: string | null;
}

export interface MerchantStatus {
    store: (StoreSummary & {
        verification_status: VerificationStatus;
        verified_at: string | null;
        paypal_status: PayPalConnection;
        paypal_checked_at: string | null;
        is_verified: boolean;
        accepts_paypal: boolean;
    }) | null;
    verification: StoreVerification | null;
    /** Pasarelas pedidas: aparte de la verificación y opcionales. */
    gateways?: PaymentGatewayRequest[];
    business_types: Record<string, string>;
    countries?: Record<string, string>;
    documents?: { kind: VerificationDocumentKind; label: string }[];
    paypal?: { state: 'habilitado' | 'pendiente' | 'error'; checks: { label: string; ok: boolean }[]; reasons: string[] };
}

export interface Store extends StoreSummary {
    description: string | null;
    category_id: number | null;
    instagram: string | null;
    whatsapp: string | null;
    is_active: boolean;
    category?: ProductCategory | null;
    user?: MarketplaceUser;
    created_at?: string;
}

/** Números públicos de una tienda. */
export interface StoreStats {
    delivered: number;
    since: string | null;
}

export type ProductStatus = 'active' | 'paused';
export type ProductCondition = 'nuevo' | 'como_nuevo' | 'buen_estado' | 'aceptable';

export interface Product {
    id: number;
    user_id: number;
    store_id: number | null;
    category_id: number | null;
    universidad_id: number | null;
    name: string;
    description: string | null;
    price: string;
    stock: number;
    status: ProductStatus;
    condition: ProductCondition | null;
    delivery_point: string | null;
    /** Punto exacto de entrega dentro del campus (opcional). */
    delivery_lat?: number | null;
    delivery_lng?: number | null;
    is_available: boolean;
    created_at: string;
    updated_at: string;
    images: ProductImage[];
    category?: ProductCategory | null;
    user?: MarketplaceUser;
    store?: StoreSummary | null;
    /** Campus donde se entrega: en LaU todo se entrega dentro de un campus. */
    universidad?: ProductCampus | null;
    /** Cuánta gente lo guardó. Solo viene en el detalle y en lo propio. */
    favorites_count?: number;
}

/** Una publicación mía: suma cuánta gente la guardó y cuántos apartados la esperan. */
export interface OwnProduct extends Product {
    favorites_count: number;
    pending_count: number;
}

export interface PriceBar {
    from: number;
    to: number | null;
    count: number;
}

export interface ProductFacets {
    total: number;
    conditions: Record<string, number>;
    categories: Record<string, number>;
    campuses: Record<string, number>;
    price: { min: number | null; max: number | null; bars: PriceBar[] };
}

export interface ProductCampus {
    id: number;
    nombre: string;
    siglas: string | null;
    color_primario: string | null;
    latitud: number | null;
    longitud: number | null;
    radio_entrega_m: number;
}

export type OrderStatus = 'pending' | 'delivered' | 'cancelled';

export interface OrderItem {
    id: number;
    product_id: number | null;
    product_name: string;
    unit_price: string;
    quantity: number;
    image_filename: string | null;
    image_url: string | null;
    subtotal: number;
}

export interface Order {
    id: number;
    code: string;
    uuid_cliente: string;
    buyer_id: number;
    seller_id: number;
    store_id: number | null;
    total: string;
    status: OrderStatus;
    /** in_person: apartado que se paga al entregar · paypal: pagado en línea. */
    payment_method?: 'in_person' | 'paypal';
    payment_status?: 'unpaid' | 'paid';
    paid_at?: string | null;
    meeting_point: string | null;
    meeting_at: string | null;
    note: string | null;
    cancel_reason: string | null;
    cancelled_by: number | null;
    delivered_at: string | null;
    cancelled_at: string | null;
    created_at: string;
    items: OrderItem[];
    buyer?: MarketplaceUser;
    seller?: MarketplaceUser;
    store?: StoreSummary | null;
}

export interface DashboardMetrics {
    delivered_this_month: number;
    delivered_previous_month: number;
    change_percent: number | null;
    pending_orders: number;
    published_products: number;
    delivered_total: number;
    /** Veces que alguien guardó algo tuyo. */
    favorites?: number;
}

export interface WeekSales {
    week: string;
    total: number;
    orders: number;
}

export interface StoreDashboard {
    store: Store | null;
    metrics: DashboardMetrics;
    recent_orders: Order[];
    low_stock: Product[];
    weekly?: WeekSales[];
    top_products?: { product_id: number | null; name: string; units: number }[];
}

/** Lo que el carrito guarda en el dispositivo: snapshot para poder pintar sin red. */
export interface CartItem {
    product_id: number;
    quantity: number;
    name: string;
    price: number;
    image_url: string | null;
    stock: number;
    seller_id: number;
    seller_name: string;
    delivery_point: string | null;
    /** Tienda del producto: si cobra con PayPal, su grupo del carrito se paga en línea. */
    store_id?: number | null;
    store_name?: string | null;
    store_logo_url?: string | null;
    accepts_paypal?: boolean;
}

/** Diferencias detectadas al revalidar el carrito contra el servidor. */
export interface CartIssue {
    product_id: number;
    type: 'gone' | 'price' | 'stock';
    message: string;
}

export interface Paginated<T> {
    data: T[];
    current_page: number;
    last_page: number;
    total: number;
    per_page: number;
}
