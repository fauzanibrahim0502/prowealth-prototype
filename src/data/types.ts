export type Segment = "Private" | "Prioritas" | "Non LNP"
export type Relation = "Pasangan" | "Anak" | "Orang tua" | "Saudara" | "Lainnya"
export type CustomerStatus = "Aktif" | "Dormant" | "Rekening ditutup" | "Meninggal"
export type VerifStatus = "Terverifikasi" | "Menunggu verifikasi"
export type KKQuality = "OK" | "KK kosong" | "KK konflik"
export type Consent = "Ada" | "Belum ada" | "Ditarik"

export type Product =
  | "Tabungan"
  | "Giro"
  | "Deposito"
  | "RD Pasar Uang"
  | "RD Pendapatan Tetap"
  | "RD Campuran"
  | "RD Saham"
  | "Obligasi"
  | "BRIDS - Stock"
  | "Bancassurance"

export interface Account {
  /** Shared by every owner of a joint account, so the family total counts it once. */
  id: string
  product: Product
  /** Full number. Screens show it masked until the user reveals it. */
  number: string
  balanceIDR: number
  /** Mutual fund accounts only: the total purchase amount. The balance is the market value of the units bought with it. */
  costIDR?: number
  currency?: { code: "USD"; amount: number; rate: number }
  openDate: string
  jointWithCifs?: string[]
}

export interface Customer {
  cif: string
  name: string
  segment: Segment
  kk: string | null
  kkQuality: KKQuality
  status: CustomerStatus
  gender?: "L" | "P"
  birthDate: string
  /** KTP data, fictional. */
  nik: string
  phone: string
  address: string
  guardianCif?: string
  pb: string
  branch: string
  accountOpenDate: string
  cpsAsOf: string
  accounts: Account[]
  fbiYtd: number
}

export interface FamilyLink {
  kk: string
  refreshedAt: string
  consent: { status: Consent; at?: string }
  /** `detail` names a "Lainnya" relation, for example Menantu. */
  members: { cif: string; relation: Relation; status: VerifStatus; verifiedAt?: string; detail?: string }[]
}
