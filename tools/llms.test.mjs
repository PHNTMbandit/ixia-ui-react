import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url)),
  docsRoot = path.join(root, 'docs', 'llms'),
  manifest = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8')),
  packageName = manifest.name,
  componentNames = readdirSync(path.join(root, 'src', 'components'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name),
  entries = [
    ...componentNames.map((name) => ({
      doc: `components/${name}.md`,
      source: `src/components/${name}/index.ts`,
      subpath: name,
    })),
    {
      doc: 'components/map-google.md',
      source: 'src/components/map/google/index.ts',
      subpath: 'map/google',
    },
    { doc: 'hooks.md', source: 'src/hooks/index.ts', subpath: 'hooks' },
    { doc: 'utils.md', source: 'src/utils/index.ts', subpath: 'utils' },
  ]

function resolveModule(fromFile, specifier) {
  const base = specifier.startsWith('@/')
    ? path.join(root, 'src', specifier.slice(2))
    : path.resolve(path.dirname(fromFile), specifier)
  for (const candidate of [base, `${base}.ts`, `${base}.tsx`, path.join(base, 'index.ts')]) {
    if (existsSync(candidate) && candidate.match(/\.tsx?$/)) {
      return candidate
    }
  }
  throw new Error(`Cannot resolve ${specifier} from ${fromFile}`)
}

/** Collects the value and type names exported by an entry point's barrel file. */
function collectExports(file, values = new Set(), types = new Set()) {
  const source = readFileSync(file, 'utf8')
  for (const [, typeOnly, names] of source.matchAll(/export\s+(type\s+)?\{([^}]*)\}/g)) {
    for (const raw of names.split(',')) {
      const name = raw.trim()
      if (!name) {
        continue
      }
      const isType = Boolean(typeOnly) || name.startsWith('type '),
        exported = name
          .replace(/^type\s+/, '')
          .split(/\s+as\s+/)
          .at(-1)
      ;(isType ? types : values).add(exported)
    }
  }
  for (const [, specifier] of source.matchAll(/export\s+\*\s+from\s+['"]([^'"]+)['"]/g)) {
    collectExports(resolveModule(file, specifier), values, types)
  }
  return { types, values }
}

const exportsBySubpath = new Map(
    entries.map((entry) => [entry.subpath, collectExports(path.join(root, entry.source))]),
  ),
  listMarkdown = (dir) =>
    readdirSync(dir, { recursive: true })
      .filter((file) => file.endsWith('.md'))
      .map((file) => path.join(dir, file)),
  docFiles = listMarkdown(docsRoot),
  localLinks = (file) =>
    [...readFileSync(file, 'utf8').matchAll(/\]\(([^)\s]+)\)/g)]
      .map((match) => match[1])
      .filter((href) => !/^[a-z]+:/i.test(href) && !href.startsWith('#'))
      .map((href) => path.resolve(path.dirname(file), href.split('#')[0]))

test('every public entry point has an LLM doc that mentions each runtime export', () => {
  const errors = []
  for (const entry of entries) {
    const docPath = path.join(docsRoot, entry.doc)
    if (!existsSync(docPath)) {
      errors.push(`${entry.subpath} is missing docs/llms/${entry.doc}`)
      continue
    }
    const doc = readFileSync(docPath, 'utf8')
    if (!doc.includes(`${packageName}/${entry.subpath}'`)) {
      errors.push(`docs/llms/${entry.doc} must show the ${packageName}/${entry.subpath} import`)
    }
    for (const name of exportsBySubpath.get(entry.subpath).values) {
      if (!new RegExp(`\\b${name}\\b`).test(doc)) {
        errors.push(`docs/llms/${entry.doc} does not mention the ${name} export`)
      }
    }
  }
  assert.deepEqual(errors, [])
})

test('LLM doc imports only use exported subpaths and names', () => {
  const importPattern = new RegExp(
    `import\\s+(type\\s+)?\\{([^}]*)\\}\\s+from\\s+['"]${packageName}/([^'"]+)['"]`,
    'g',
  )
  const errors = []
  for (const file of [path.join(root, 'llms.txt'), ...docFiles].filter(existsSync)) {
    const relative = path.relative(root, file)
    for (const [, , names, subpath] of readFileSync(file, 'utf8').matchAll(importPattern)) {
      const exported = exportsBySubpath.get(subpath)
      if (!exported) {
        errors.push(`${relative} imports from unknown subpath ${subpath}`)
        continue
      }
      for (const raw of names.split(',')) {
        const name = raw
          .trim()
          .replace(/^type\s+/, '')
          .split(/\s+as\s+/)[0]
        if (name && !exported.values.has(name) && !exported.types.has(name)) {
          errors.push(`${relative} imports ${name}, which ${subpath} does not export`)
        }
      }
    }
  }
  assert.deepEqual(errors, [])
})

test('llms.txt links every LLM doc and all local links resolve', () => {
  const index = path.join(root, 'llms.txt'),
    errors = []
  if (existsSync(index)) {
    const linked = new Set(localLinks(index))
    for (const file of docFiles) {
      if (!linked.has(file)) {
        errors.push(`llms.txt does not link ${path.relative(root, file)}`)
      }
    }
  } else {
    errors.push('llms.txt is missing')
  }
  for (const file of [index, ...docFiles].filter(existsSync)) {
    for (const target of localLinks(file)) {
      if (!existsSync(target)) {
        errors.push(`${path.relative(root, file)} links missing ${path.relative(root, target)}`)
      }
    }
  }
  assert.deepEqual(errors, [])
})

test('LLM docs are published with the package', () => {
  for (const file of ['llms.txt', 'docs/llms']) {
    assert.ok(manifest.files.includes(file), `package.json files must include ${file}`)
  }
})
