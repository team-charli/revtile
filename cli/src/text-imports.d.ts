// The dashboard's own files, imported as text (`with { type: 'text' }`) so `bun build --compile` embeds them.
declare module '*.js' {
  const text: string
  export default text
}
declare module '*.jsonc' {
  const text: string
  export default text
}
