import type { Database } from './database.types'

type Enums = Database['public']['Enums']

export type OfferType = Enums['offer_type']
export type ProductStatus = Enums['product_status']
export type ProductCondition = Enums['product_condition']
export type WaitlistLevel = 'none' | 'some' | 'many'
