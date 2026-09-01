/** @import * as AST from 'estree' */
/** @import { BaseCompileOptions, CompileError, ParseOptions, VolarMappingsResult } from '@tsrx/core/types' */
/** @import { NonEmptyString } from '@tsrx/core/types/helpers' */

import { createRequire } from 'node:module';
import { analyzeTsrx, parseModule } from '@tsrx/core';
import { compile_to_volar_mappings as legacy_compile_to_volar_mappings } from './index.js';
import { create_native_volar_mappings } from './native-volar.js';

const require = createRequire(import.meta.url);
let projector_resolved = false;
/** @type {null | ((source: string, options: { filename: string }) => import('./native-volar.js').NativeTypecheckProjection)} */
let project_for_typecheck = null;

function get_projector() {
	if (!projector_resolved) {
		projector_resolved = true;
		try {
			const compiler = /** @type {{ projectTsrxForTypecheck?: typeof project_for_typecheck }} */ (
				require('@solidjs/compiler')
			);
			if (typeof compiler.projectTsrxForTypecheck === 'function') {
				project_for_typecheck = compiler.projectTsrxForTypecheck;
			}
		} catch (error) {
			if (
				/** @type {{ code?: string }} */ (error).code !== 'MODULE_NOT_FOUND' ||
				!String(/** @type {Error} */ (error).message).includes('@solidjs/compiler')
			) {
				throw error;
			}
		}
	}
	return project_for_typecheck;
}

/**
 * Compile Solid TSRX to compiler-owned virtual TSX plus Volar mappings.
 *
 * The native frontend recovers common incomplete editor snapshots. Syntax it
 * still cannot project retains the established JavaScript path during migration.
 *
 * @template {string} T
 * @param {string} source
 * @param {NonEmptyString<T>} filename
 * @param {ParseOptions & BaseCompileOptions} [options]
 * @returns {VolarMappingsResult}
 */
export function compile_to_volar_mappings(source, filename, options) {
	return compile_to_volar_mappings_with_projector(source, filename, options, get_projector());
}

/**
 * @template {string} T
 * @param {string} source
 * @param {NonEmptyString<T>} filename
 * @param {ParseOptions & BaseCompileOptions | undefined} options
 * @param {null | ((source: string, options: { filename: string }) => import('./native-volar.js').NativeTypecheckProjection)} projector
 * @returns {VolarMappingsResult}
 */
export function compile_to_volar_mappings_with_projector(source, filename, options, projector) {
	const errors = /** @type {CompileError[]} */ ([]);
	const comments = /** @type {AST.CommentWithLocation[]} */ ([]);
	let native_projection = null;
	if (projector) {
		try {
			native_projection = projector(source, { filename });
		} catch {
			// Unsupported snapshots retain the established JavaScript projection below.
		}
	}

	let ast;
	try {
		ast = parseModule(source, filename, {
			...options,
			collect: true,
			loose: !!options?.loose,
			preserveParens: true,
			keywordTokens: true,
			errors,
			comments,
		});
		analyzeTsrx(ast, filename, {
			collect: true,
			loose: !!options?.loose,
			typeOnly: true,
			errors,
			comments,
		});
	} catch (error) {
		if (!native_projection) {
			throw error;
		}
		errors.push(/** @type {CompileError} */ (error));
		ast = /** @type {AST.Program} */ ({
			type: 'Program',
			sourceType: 'module',
			body: [],
			start: 0,
			end: source.length,
			metadata: { path: [] },
		});
	}
	if (native_projection) {
		return create_native_volar_mappings(native_projection, ast, errors);
	}
	return legacy_compile_to_volar_mappings(source, filename, options);
}
