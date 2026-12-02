import { globSync, readFileSync } from "node:fs"
import { parseSync } from "vite"
import { expect, it } from "vitest"

// Comments say why in one short line; longer prose about what the code does drifts out of date.
const MAX = 100

type Comment = { file: string; line: number; text: string; block: boolean }

function commentsOf(file: string): Comment[] {
  const src = readFileSync(file, "utf8")
  const line = (pos: number) => src.slice(0, pos).split("\n").length
  // A real parser, so "//" inside a string or a regex is never taken for a comment.
  const found = file.endsWith(".css")
    ? [...src.matchAll(/\/\*([\s\S]*?)\*\//g)].map((m) => ({ start: m.index, value: m[1], block: true }))
    : parseSync(file, src).comments.map((c) => ({ start: c.start, value: c.value, block: c.type === "Block" }))
  return found.map((c) => ({ file, line: line(c.start), text: c.value.replace(/^\*/, "").trim(), block: c.block }))
}

it("keeps every comment to one short line", () => {
  const problems: string[] = []
  for (const file of globSync("src/**/*.{ts,tsx,css}")) {
    const cs = commentsOf(file)
    cs.forEach((c, i) => {
      const at = `${c.file}:${c.line}`
      if (c.text.includes("\n")) problems.push(`${at} spans more than one line`)
      else if (c.text.length > MAX) problems.push(`${at} is ${c.text.length} characters, the limit is ${MAX}`)
      const prev = cs[i - 1]
      if (prev && !prev.block && !c.block && prev.line === c.line - 1) problems.push(`${at} continues the comment above it`)
    })
  }
  expect(problems, problems.join("\n")).toEqual([])
})
