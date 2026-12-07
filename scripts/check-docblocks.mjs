import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import console from 'node:console';
import process from 'node:process';
import ts from 'typescript';

const sourceRoots = [
  'apps/web/src/server',
  ...readdirSync('packages', { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => path.join('packages', entry.name, 'src')),
];

function sourceFiles(directory) {
  try {
    return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
      const file = path.join(directory, entry.name);
      if (entry.isDirectory()) return sourceFiles(file);
      return /\.(?:ts|tsx)$/.test(file) && !/\.test\.tsx?$/.test(file)
        ? [file]
        : [];
    });
  } catch {
    return [];
  }
}

function isExported(node) {
  return Boolean(
    node.modifiers?.some(
      (modifier) =>
        modifier.kind === ts.SyntaxKind.ExportKeyword ||
        modifier.kind === ts.SyntaxKind.DefaultKeyword,
    ),
  );
}

function hasMultilineDocblock(source, node) {
  const comments =
    ts.getLeadingCommentRanges(source, node.getFullStart()) ?? [];
  return comments.some((comment) => {
    const text = source.slice(comment.pos, comment.end);
    return text.startsWith('/**') && text.includes('\n');
  });
}

const violations = [];

for (const file of sourceRoots.flatMap(sourceFiles)) {
  const source = readFileSync(file, 'utf8');
  const sourceFile = ts.createSourceFile(
    file,
    source,
    ts.ScriptTarget.Latest,
    true,
  );

  for (const statement of sourceFile.statements) {
    if (
      isExported(statement) &&
      ((ts.isFunctionDeclaration(statement) && statement.name) ||
        ts.isClassDeclaration(statement))
    ) {
      const name = statement.name?.getText(sourceFile) ?? 'default export';
      if (!hasMultilineDocblock(source, statement)) {
        violations.push(
          `${file}: exported declaration "${name}" needs a multi-line docblock`,
        );
      }
    }

    if (!ts.isVariableStatement(statement) || !isExported(statement)) continue;
    for (const declaration of statement.declarationList.declarations) {
      const initializer = declaration.initializer;
      if (
        initializer &&
        (ts.isArrowFunction(initializer) ||
          ts.isFunctionExpression(initializer)) &&
        !hasMultilineDocblock(source, statement)
      ) {
        const declarationName = declaration.name.getText(sourceFile);
        violations.push(
          `${file}: exported function "${declarationName}" needs a` +
            ' multi-line docblock',
        );
      }
    }
  }
}

if (violations.length) {
  console.error(
    `Document exported functions and classes:\n${violations.join('\n')}`,
  );
  process.exitCode = 1;
} else {
  console.log('Exported functions and classes have multi-line docblocks.');
}
