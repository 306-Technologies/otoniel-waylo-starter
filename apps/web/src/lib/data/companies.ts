import { mutate } from "@/lib/data/mutate"
import * as companies from "@/lib/data/server/companies"
import {
  SpendingPeriod,
  StoreUpdateCompany,
  StoreUpdateEmployee,
} from "@/types"
import { createServerFn } from "@tanstack/react-start"

type SpendingLimitInput = {
  amount: number
  currency_code: string
  period?: SpendingPeriod | null
}

const updateCompanyFn = createServerFn({
  method: "POST",
  strict: { output: false },
})
  .validator((data: StoreUpdateCompany) => data)
  .handler(({ data }) => companies.updateCompany(data))

const updateEmployeeFn = createServerFn({
  method: "POST",
  strict: { output: false },
})
  .validator((data: { employeeId: string; data: StoreUpdateEmployee }) => data)
  .handler(({ data }) => companies.updateEmployee(data.employeeId, data.data))

const deleteEmployeeFn = createServerFn({
  method: "POST",
  strict: { output: false },
})
  .validator((employeeId: string) => employeeId)
  .handler(({ data }) => companies.deleteEmployee(data))

const retrieveSpendingFn = createServerFn({
  method: "GET",
  strict: { output: false },
})
  .validator((currencyCode: string) => currencyCode)
  .handler(({ data }) => companies.retrieveSpending(data))

const retrieveCompanyCreditFn = createServerFn({
  method: "GET",
  strict: { output: false },
}).handler(() => companies.retrieveCompanyCredit())

const setSpendingLimitFn = createServerFn({
  method: "POST",
  strict: { output: false },
})
  .validator((data: { employeeId: string; data: SpendingLimitInput }) => data)
  .handler(({ data }) => companies.setSpendingLimit(data.employeeId, data.data))

const deleteSpendingLimitFn = createServerFn({
  method: "POST",
  strict: { output: false },
})
  .validator((data: { employeeId: string; currencyCode: string }) => data)
  .handler(({ data }) =>
    companies.deleteSpendingLimit(data.employeeId, data.currencyCode)
  )

export const updateCompany = (data: StoreUpdateCompany) =>
  mutate(() => updateCompanyFn({ data }))

export const updateEmployee = (employeeId: string, data: StoreUpdateEmployee) =>
  mutate(() => updateEmployeeFn({ data: { employeeId, data } }))

export const deleteEmployee = (employeeId: string) =>
  mutate(() => deleteEmployeeFn({ data: employeeId }))

export const retrieveSpending = (currencyCode: string) =>
  retrieveSpendingFn({ data: currencyCode })

export const retrieveCompanyCredit = () => retrieveCompanyCreditFn()

export const setSpendingLimit = (
  employeeId: string,
  data: SpendingLimitInput
) => mutate(() => setSpendingLimitFn({ data: { employeeId, data } }))

export const deleteSpendingLimit = (employeeId: string, currencyCode: string) =>
  mutate(() => deleteSpendingLimitFn({ data: { employeeId, currencyCode } }))
