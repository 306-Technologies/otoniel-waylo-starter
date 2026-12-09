import { z } from "@medusajs/framework/zod"

const oneOrMany = <T extends z.ZodType>(item: T) =>
  z.union([z.array(item), item]).transform((value): z.output<T>[] => (Array.isArray(value) ? value : [value]))

const Amount = z.union([z.number(), z.string()])

const Messages = z.looseObject({
  resultCode: z.enum(["Ok", "Error"]),
  message: oneOrMany(z.looseObject({ code: z.string(), text: z.string() })).optional(),
})

export const CreateTransactionResponseSchema = z.looseObject({
  transactionResponse: z
    .looseObject({
      responseCode: z.string().optional(),
      authCode: z.string().optional(),
      transId: z.string().optional(),
      accountNumber: z.string().optional(),
      accountType: z.string().optional(),
      errors: oneOrMany(z.looseObject({ errorCode: z.string(), errorText: z.string() })).optional(),
    })
    .optional(),
  messages: Messages,
})

export const TransactionDetailsResponseSchema = z.looseObject({
  transaction: z
    .looseObject({
      transId: z.string(),
      transactionType: z.string(),
      transactionStatus: z.string(),
      authAmount: Amount.optional(),
      settleAmount: Amount.optional(),
      payment: z
        .looseObject({
          creditCard: z.looseObject({ cardNumber: z.string(), expirationDate: z.string() }).optional(),
          bankAccount: z
            .looseObject({
              accountType: z.string().optional(),
              routingNumber: z.string(),
              accountNumber: z.string(),
              nameOnAccount: z.string(),
              echeckType: z.string().optional(),
            })
            .optional(),
        })
        .optional(),
      userFields: z
        .looseObject({ userField: oneOrMany(z.looseObject({ name: z.string(), value: z.string().optional() })) })
        .optional(),
    })
    .optional(),
  messages: Messages,
})

export const WebhookNotificationSchema = z.looseObject({
  notificationId: z.string().min(1),
  eventType: z.string().min(1),
  payload: z.looseObject({ id: z.union([z.string(), z.number()]).optional() }).optional(),
})

export type CreateTransactionResponse = z.infer<typeof CreateTransactionResponseSchema>
export type TransactionDetailsResponse = z.infer<typeof TransactionDetailsResponseSchema>
