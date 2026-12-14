/** Every command, in the order `revtile help` lists them. */
import type { Command } from '../command'
import { dashboard } from './dashboard'
import { doctor } from './doctor'
import { events } from './events'
import { exportCmd } from './export'
import { importCmd } from './import'
import { login, logout } from './login'
import { phone } from './phone'
import { products } from './products'
import { quickstart } from './quickstart'
import { status } from './status'
import { subs } from './subs'
import { down, up } from './up'
import { who } from './who'

export const COMMANDS: readonly Command[] = [quickstart, up, down, login, logout, status, who, subs, events, doctor, phone, products, importCmd, exportCmd, dashboard]
