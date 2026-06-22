export interface Property {
  id: string
  active: boolean
  name: string
  description: string
  owner: {
    id: string
    name: string
  }
  type: 'renting'|'selling'
  city: string
  country: string
  location: {
    type: 'Point',
    /** coordinates longitude, latitude */
    coordinates: number[]
  }
  embeddings?: number[]
  rooms: number
  /** size in meters^2 */
  size: number
  /** selling or renting pricing */
  price: number
}