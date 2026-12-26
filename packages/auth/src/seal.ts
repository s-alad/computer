import { symmetricDecrypt, symmetricEncrypt } from 'better-auth/crypto'

const key = process.env['SEAL_KEY']!

export const seal = (data: string) => symmetricEncrypt({ key, data })
export const open = (data: string) => symmetricDecrypt({ key, data })
