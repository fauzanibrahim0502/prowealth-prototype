import { customers as baseCustomers, familyLinks as baseLinks } from "@/data/customers"
import { simulateRefresh } from "./family"

const KEY = "fcv-simulated-refresh"

export const isSimulated = () => {
  try {
    return sessionStorage.getItem(KEY) === "1"
  } catch {
    return false
  }
}
export const setSimulated = (on: boolean) => {
  try {
    if (on) sessionStorage.setItem(KEY, "1")
    else sessionStorage.removeItem(KEY)
  } catch {}
}

/** The dataset the screens read: the base data, or the dev refresh from FR-57. */
export const currentData = () => (isSimulated() ? simulateRefresh() : { customers: baseCustomers, links: baseLinks })
